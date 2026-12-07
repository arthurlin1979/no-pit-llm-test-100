import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

export const CODE_TIMEOUT_MS = 30_000;
export const EVALUATOR = String.raw`
import ast, copy, json, sys, contextlib, io
p = json.load(sys.stdin)
def decode(value):
    if isinstance(value, dict) and set(value) == {'__integer'}: return int(value['__integer'])
    if isinstance(value, list): return [decode(x) for x in value]
    return value
def encode(value):
    if type(value) is int and abs(value) > 9007199254740991: return {'__integer': str(value)}
    if isinstance(value, (list, tuple)): return [encode(x) for x in value]
    if isinstance(value, dict): return {k:encode(v) for k,v in value.items()}
    return value
allowed = {'collections', 'heapq', 'bisect', 'math', 're', 'itertools', 'functools', 'typing', '__future__'}
tree = ast.parse(p['code'])
for node in ast.walk(tree):
    if isinstance(node, ast.Import) and any(x.name not in allowed for x in node.names):
        raise ValueError('import not allowed')
    if isinstance(node, ast.ImportFrom) and (node.level or node.module not in allowed):
        raise ValueError('import not allowed')
    if isinstance(node, ast.Name) and (node.id.startswith('__') or node.id in {'eval','exec','compile','open','input','globals','locals','getattr','setattr','delattr','vars','dir','breakpoint'}):
        raise ValueError('unsafe name')
    if isinstance(node, ast.Attribute) and node.attr.startswith('__'):
        raise ValueError('unsafe attribute')
def exact(a, b):
    if type(a) is not type(b): return False
    if isinstance(a, list): return len(a) == len(b) and all(exact(x,y) for x,y in zip(a,b))
    if isinstance(a, dict): return a.keys() == b.keys() and all(exact(a[k],b[k]) for k in a)
    return a == b
def types(value):
    if type(value) is list: return ['list', [types(x) for x in value]]
    if type(value) is dict: return ['dict', {k:types(v) for k,v in value.items()}]
    return type(value).__name__
scope = {}
outcomes = []
with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
    exec(compile(tree, '<candidate>', 'exec'), scope)
    fn = scope[p['entrypoint']]
    for original in p['args']:
        args = copy.deepcopy(decode(original))
        before = copy.deepcopy(args)
        try:
            value = fn(*args)
            outcome = {'value': value, 'raises': None}
        except Exception as error:
            outcome = {'raises': type(error).__name__}
        outcome['mutated'] = not exact(args, before)
        outcome['types'] = types(outcome.get('value'))
        if 'value' in outcome: outcome['value'] = encode(outcome['value'])
        outcomes.append(outcome)
print(json.dumps(outcomes, allow_nan=False))
`;

export function dockerArgs(image, name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/:@-]*$/.test(image)) throw new Error('Invalid image');
  if (!/^llm-grade-[a-f0-9-]+$/.test(name)) throw new Error('Invalid container name');
  return ['run', '--rm', '--pull=never', '--name', name, '--network=none', '--read-only',
    '--cap-drop=ALL', '--security-opt=no-new-privileges', '--pids-limit=64', '--memory=256m',
    '--memory-swap=256m', '--cpus=1', '--user=65534:65534', '--tmpfs=/tmp:rw,noexec,nosuid,size=64m',
    '-i', '--entrypoint=python3', image, '-I', '-c', EVALUATOR];
}

function expectedTypes(value) {
  if (Array.isArray(value)) return ['list', value.map(expectedTypes)];
  if (value === null) return 'NoneType';
  if (typeof value === 'object' && Object.keys(value).length === 1 && typeof value.__integer === 'string') return 'int';
  if (typeof value === 'object') return ['dict', Object.fromEntries(Object.entries(value).map(([k,v]) => [k, expectedTypes(v)]))];
  return { string: 'str', boolean: 'bool', number: Number.isInteger(value) ? 'int' : 'float' }[typeof value];
}

export function parseFixtures(text) {
  return JSON.parse(text, (key, value, context) => {
    if (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value)) {
      if (!context?.source || !/^-?\d+$/.test(context.source)) throw new Error('Exact integer parsing requires Node 24');
      return { __integer: context.source };
    }
    return value;
  });
}

export function parseGrade(text, tests, checkMutation = false) {
  const values = JSON.parse(text);
  if (!Array.isArray(values) || values.length !== tests.length || values.some(v => !v || typeof v.mutated !== 'boolean'
    || !(v.raises === null || typeof v.raises === 'string'))) throw new Error('Invalid isolated results');
  const outcomes = values.map((value, i) => (!checkMutation || !value.mutated) && (tests[i].raises
    ? value.raises === tests[i].raises
    : value.raises === null && isDeepStrictEqual(value.value, tests[i].expected) && isDeepStrictEqual(value.types, expectedTypes(tests[i].expected))));
  const passed = outcomes.filter(Boolean).length;
  return { passed, total: tests.length, outcomes, score: passed === tests.length ? 1 : 0 };
}

function command(args, input, timeout = CODE_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', fault;
    const timer = setTimeout(() => { fault = new Error('Code grading timed out'); child.kill('SIGKILL'); }, timeout);
    const collect = (key, chunk) => {
      if (key === 'stdout') stdout += chunk; else stderr += chunk;
      if (stdout.length + stderr.length > 64 * 1024) { fault = new Error('Output limit exceeded'); child.kill('SIGKILL'); }
    };
    child.stdout.on('data', chunk => collect('stdout', chunk));
    child.stderr.on('data', chunk => collect('stderr', chunk));
    child.stdin.on('error', () => {});
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', code => { clearTimeout(timer); if (fault) reject(fault); else resolve({ code, stdout, stderr }); });
    child.stdin.end(input);
  });
}

export async function gradeCode(fixture, code, image = 'node:24.18.0-bookworm') {
  if (typeof code !== 'string' || code.length > 128 * 1024) return { score: 0, error: 'Missing or oversized source' };
  const name = `llm-grade-${randomUUID()}`;
  const args = dockerArgs(image, name);
  try {
    const result = await command(args, JSON.stringify({ code, entrypoint: fixture.entrypoint,
      args: fixture.code_tests.map(test => test.args) }));
    if (result.code !== 0) return { score: 0, error: 'Candidate rejected or failed', diagnostic: result.stderr.slice(-2000) };
    return parseGrade(result.stdout, fixture.code_tests, fixture.messages.some(m => m.content.includes('不得修改')));
  } catch (error) {
    return { score: 0, error: error.message };
  } finally {
    // The CLI may have died before Docker removes the owned container.
    await command(['rm', '-f', name], '', 10_000).catch(() => {});
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] !== '--execute' || !args[1] || (args.length !== 2 && !(args.length === 4 && args[2] === '--image'))) {
    throw new Error('Usage: grade-code.mjs --execute results.json [--image existing-image]');
  }
  const root = fileURLToPath(new URL('../../../../', import.meta.url));
  const archive = fs.realpathSync(path.join(root, '_data/archive'));
  const source = fs.realpathSync(args[1]);
  if (!source.startsWith(`${archive}${path.sep}`) || path.basename(source) !== 'results.json') throw new Error('Results must be inside ignored _data/archive');
  const fixtures = parseFixtures(fs.readFileSync(new URL('./extension-code.json', import.meta.url), 'utf8'));
  const report = JSON.parse(fs.readFileSync(source, 'utf8'));
  if (!Array.isArray(report.rows)) throw new Error('Expected report.rows');
  const image = args[3] ?? 'node:24.18.0-bookworm';
  dockerArgs(image, `llm-grade-${randomUUID()}`);
  const available = await command(['image', 'inspect', image, '--format', '{{.Id}}'], '', 10_000);
  if (available.code !== 0) throw new Error('Existing Docker image required; no image will be pulled');
  const output = { source, image, image_id: available.stdout.trim(), rows: [] };
  const destination = path.join(path.dirname(source), 'code-grades.json');
  if (fs.existsSync(destination)) throw new Error('code-grades.json already exists; refusing overwrite');
  const fd = fs.openSync(destination, 'wx', 0o600);
  try {
    for (const fixture of fixtures) {
      const rows = report.rows.filter(row => row.id === fixture.id);
      if (rows.length > 1) throw new Error(`Duplicate result: ${fixture.id}`);
      const row = rows[0];
      output.rows.push({ id: fixture.id, ...(row ? row.complete && row.finish_reason === 'stop'
        ? await gradeCode(fixture, row.answer, output.image_id) : { score: 0, error: 'Incomplete answer' }
        : { score: null, error: 'Not attempted' }) });
    }
  } finally {
    fs.writeFileSync(fd, `${JSON.stringify(output, null, 2)}\n`);
    fs.closeSync(fd);
  }
  console.log(destination);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
