// LLM-Test-100-v2hard runner (self-contained).
// Usage:
//   BENCH_API_KEY=... node runner/run.mjs --base http://HOST:8080 --model MODEL --out out.json
// Optional: --api-key KEY overrides the env var.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreAnswer } from '../harness/core.mjs';
import { gradeCode } from '../harness/grade-code.mjs';
import { buildMessages } from '../harness/speed.mjs';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dir, '..');
const arg = (k, d = '') => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };

const BASE = arg('--base', 'http://127.0.0.1:8080');
const MODEL = arg('--model', 'qwen4');
const KEY = arg('--api-key', process.env.BENCH_API_KEY || '');
const OUT = arg('--out', 'results.json');
if (!KEY) { console.error('Missing API key: set BENCH_API_KEY or pass --api-key'); process.exit(2); }

const CASES = path.join(root, 'cases');
const IMAGES = path.join(root, 'images');
const refs = JSON.parse(fs.readFileSync(path.join(CASES, 'final100.json'), 'utf8'));
const cache = {};
function fileFor(dd, fn) { return dd === 'v2' ? 'v2-' + fn : fn; }
function loadCase(dd, fn, id) {
  const file = fileFor(dd, fn);
  if (!cache[file]) {
    const d = JSON.parse(fs.readFileSync(path.join(CASES, file), 'utf8'));
    cache[file] = new Map(d.map(c => [c.id, c]));
  }
  const c = cache[file].get(id);
  if (!c) throw new Error('missing ' + file + ' ' + id);
  return c;
}
const ability = [], code = [];
for (const [dd, fn, id] of refs) {
  const c = loadCase(dd, fn, id);
  (c.scorer_id === 'code-tests' ? code : ability).push(c);
}
const only = (process.env.ONLY_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
if (only.length) {
  const fa = ability.filter(c => only.includes(c.id)), fc = code.filter(c => only.includes(c.id));
  ability.length = 0; ability.push(...fa); code.length = 0; code.push(...fc);
}
console.log(`final100: ability ${ability.length} code ${code.length}`);
if (process.argv.includes('--dry')) {
  for (const c of ability.concat(code)) {
    if (c.images?.length) for (const img of c.images) {
      if (!fs.existsSync(path.join(IMAGES, img))) throw new Error('missing image ' + img);
    }
  }
  console.log('dry run: all cases and images load OK');
  process.exit(0);
}

function toContent(msg, c) {
  if (!c.images?.length) return msg.content;
  const parts = [{ type: 'text', text: msg.content }];
  for (const img of c.images) {
    const b64 = fs.readFileSync(path.join(IMAGES, img)).toString('base64');
    parts.push({ type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } });
  }
  return parts;
}

const deepEqual = (x, y) => {
  if (x === y) return true;
  if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null) return false;
  const kx = Object.keys(x), ky = Object.keys(y);
  return kx.length === ky.length && kx.every(k => deepEqual(x[k], y[k]));
};

async function chat(messages, tools, maxTokens = 2048) {
  const body = { model: MODEL, messages, max_tokens: maxTokens, temperature: 1.0, top_p: 0.95, top_k: 20, seed: 42, reasoning_effort: 'low' };
  if (tools?.length) body.tools = tools.map(t => ({ type: t.type, function: t.function }));
  const t0 = Date.now();
  const r = await fetch(BASE + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body) });
  const d = await r.json();
  return { msg: d.choices?.[0]?.message, usage: d.usage, ms: Date.now() - t0, err: d.error };
}
function extractCode(text) {
  if (!text) return null;
  let m = text.match(/```(?:python|py)?\s*\n([\s\S]*?)```/);
  if (m) return m[1];
  m = text.match(/```\s*\n([\s\S]*?)```/);
  if (m) return m[1];
  return text.length < 128 * 1024 ? text : null;
}

const results = [];
let pa = 0, pc = 0, ps = 0;
const flush = () => fs.writeFileSync(OUT + '.part', JSON.stringify({ pass: { ability: pa, code: pc, speed: ps }, results }, null, 1));

for (const c of ability) {
  const messages = c.messages.map(m => ({ role: m.role, content: toContent(m, c) }));
  let turns = 0, totMs = 0, pt = 0, ct = 0;
  while (turns < 9) {
    turns++;
    const { msg, usage, ms, err } = await chat(messages, c.tools);
    totMs += ms || 0;
    if (usage) { pt += usage.prompt_tokens || 0; ct += usage.completion_tokens || 0; }
    if (err || !msg) { results.push({ id: c.id, pass: false, error: err?.message || 'no-msg', ms: totMs }); break; }
    const calls = msg.tool_calls ?? [];
    if (!calls.length) {
      const s = scoreAnswer(c, msg.content);
      results.push({ id: c.id, pass: !!s.semantic, format: !!s.format, leakage: !!s.leakage,
        ms: totMs, prompt_tokens: pt, completion_tokens: ct,
        tokens_per_sec: totMs > 0 ? +(ct / (totMs / 1000)).toFixed(2) : 0, turns });
      if (s.semantic) pa++;
      console.log(`${s.semantic ? 'PASS' : 'FAIL'} ${c.id}`);
      break;
    }
    if (turns >= 9 || calls.length > 1) { results.push({ id: c.id, pass: false, error: 'turn-limit', ms: totMs }); console.log(`FAIL ${c.id} turn-limit`); break; }
    const call = calls[0];
    const expected = c.mock_responses[turns - 1];
    if (!expected || call.function?.name !== expected.name) { results.push({ id: c.id, pass: false, error: 'unexpected-tool', ms: totMs }); console.log(`FAIL ${c.id} unexpected-tool`); break; }
    try {
      if (!deepEqual(JSON.parse(call.function.arguments), expected.arguments || {})) { results.push({ id: c.id, pass: false, error: 'bad-args', ms: totMs }); console.log(`FAIL ${c.id} bad-args`); break; }
    } catch { results.push({ id: c.id, pass: false, error: 'bad-args', ms: totMs }); console.log(`FAIL ${c.id} bad-args`); break; }
    messages.push({ role: 'assistant', content: null, tool_calls: [{ id: call.id, type: 'function', function: { name: call.function.name, arguments: call.function.arguments } }] });
    messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(expected.result) });
  }
  flush();
}

for (const c of code) {
  let final = null, finish = null, totMs = 0, pt = 0, ct = 0;
  for (let t = 0; t < 3; t++) {
    const t0 = Date.now();
    const { msg, usage, err } = await chat(c.messages.map(m => ({ role: m.role, content: m.content })), [], 4096);
    totMs += Date.now() - t0;
    if (usage) { pt += usage.prompt_tokens || 0; ct += usage.completion_tokens || 0; }
    if (err || !msg) { finish = 'error'; break; }
    finish = 'stop'; final = msg.content; break;
  }
  let row;
  if (finish !== 'stop' || !final) row = { id: c.id, pass: false, error: 'Incomplete answer', ms: totMs };
  else {
    const src = extractCode(final);
    const g = src ? await gradeCode(c, src) : { score: 0, error: 'no-code-block' };
    row = { id: c.id, pass: g.score === 1, error: g.error || null, ms: totMs,
      prompt_tokens: pt, completion_tokens: ct,
      tokens_per_sec: totMs > 0 ? +(ct / (totMs / 1000)).toFixed(2) : 0 };
  }
  results.push(row);
  if (row.pass) pc++;
  console.log(`${row.pass ? 'PASS' : 'FAIL'} ${c.id}`);
  flush();
}

for (const target of (process.env.SKIP_SPEED ? [] : [32000, 64000, 128000, 160000, 192000])) {
  const n = Math.round(target / 42.08);
  const f = buildMessages(n, 'fin' + target);
  const t0 = Date.now();
  const r = await fetch(BASE + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
    body: JSON.stringify({ model: MODEL, messages: f.messages, max_tokens: 256, temperature: 1.0, seed: 42, reasoning_effort: 'low' }) });
  const d = await r.json();
  const ms = Date.now() - t0;
  const u = d.usage || {};
  let got = {};
  try { got = JSON.parse(d.choices[0].message.content); } catch { got = { parse: 'FAIL' }; }
  const ref = f.reference_answer;
  const ok = got.front === ref.front && got.middle === ref.middle && got.end === ref.end;
  results.push({ id: 'SPD-' + target, pass: ok, prompt_tokens: u.prompt_tokens, ms, prefill_tps: u.prompt_tokens ? Math.round(u.prompt_tokens / (ms / 1000)) : 0 });
  if (ok) ps++;
  console.log(`${ok ? 'PASS' : 'FAIL'} SPD-${target}`);
  flush();
}

const scored = results.filter(r => typeof r.ms === 'number');
const summary = {
  rows: results.length,
  total_ms: scored.reduce((a, r) => a + r.ms, 0),
  prompt_tokens: scored.reduce((a, r) => a + (r.prompt_tokens || 0), 0),
  completion_tokens: scored.reduce((a, r) => a + (r.completion_tokens || 0), 0),
  avg_tokens_per_sec: (() => {
    const ct = scored.reduce((a, r) => a + (r.completion_tokens || 0), 0);
    const ms = scored.reduce((a, r) => a + r.ms, 0);
    return ms > 0 ? +(ct / (ms / 1000)).toFixed(2) : 0;
  })(),
};
fs.writeFileSync(OUT, JSON.stringify({ ts: new Date().toISOString(), base: BASE, model: MODEL, pass: { ability: pa, code: pc, speed: ps }, summary, results }, null, 1));
console.log(`DONE ability=${pa} code=${pc} speed=${ps} -> ${OUT}`);
console.log(`SUMMARY total_ms=${summary.total_ms} prompt_tokens=${summary.prompt_tokens} completion_tokens=${summary.completion_tokens} avg_tps=${summary.avg_tokens_per_sec}`);
