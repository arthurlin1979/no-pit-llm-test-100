import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const nonempty = (v) => typeof v === 'string' && v.trim().length > 0;
const requireThat = (condition, message) => { if (!condition) throw new Error(message); };
export const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Only model-visible fields cross this boundary. Gold answers and mocks stay local.
export function requestFor(c) {
  return structuredClone({ messages: c.messages.map(({ role, content }) => ({ role, content })),
    tools: c.tools.map(t => ({ type: t.type, function: {
      name: t.function.name, description: t.function.description, parameters: t.function.parameters,
    } })) });
}

export function validateCases(cases, suite = 'agent-core-v2') {
  const basic = suite === 'basic-core-v2';
  requireThat(basic || suite === 'agent-core-v2', 'Unknown suite');
  const count = basic ? 20 : 26;
  const offset = basic ? 27 : 1;
  requireThat(Array.isArray(cases) && cases.length === count, `Expected exactly ${count} cases`);
  const ids = new Set();
  const categories = {};
  for (const [index, c] of cases.entries()) {
    requireThat(object(c), 'Invalid case');
    requireThat(c.id === `V2-Q${String(index + offset).padStart(3, '0')}` && !ids.has(c.id), 'Invalid case ID/order');
    ids.add(c.id);
    categories[c.category] = (categories[c.category] ?? 0) + 1;
    requireThat(c.schema_version === 2 && c.suite === suite && c.scorer_version === 1, `${c.id}: version`);
    requireThat(['exact-json', 'exact-text'].includes(c.scorer_id), `${c.id}: scorer`);
    for (const field of ['legacy_id', 'category', 'expected_behavior', 'forbidden_behavior', 'output_contract', 'provenance']) {
      requireThat(nonempty(c[field]), `${c.id}: ${field}`);
    }
    requireThat(c.legacy_id === `Q${String(index + offset).padStart(3, '0')}`, `${c.id}: legacy ID`);
    requireThat(Number.isFinite(c.case_timeout) && c.case_timeout > 0, `${c.id}: timeout`);
    requireThat(Array.isArray(c.messages) && c.messages.length > 0, `${c.id}: messages`);
    requireThat(c.messages.every(m => object(m) && ['system', 'user', 'assistant'].includes(m.role) && nonempty(m.content)
      && Object.keys(m).every(k => ['role', 'content'].includes(k))), `${c.id}: message shape`);
    requireThat(c.messages.at(-1).role === 'user', `${c.id}: last user message`);
    if (c.category === 'multi-turn') requireThat(c.messages.some(m => m.role === 'assistant')
      && c.messages.filter(m => m.role === 'user').length >= 2, `${c.id}: missing multi-turn history`);
    requireThat(Array.isArray(c.assets) && c.assets.length === 0, `${c.id}: text-only suite`);
    requireThat(Object.hasOwn(c, 'reference_answer') && Object.hasOwn(c, 'negative_answer'), `${c.id}: missing answer`);
    requireThat(!isDeepStrictEqual(c.reference_answer, c.negative_answer), `${c.id}: negative equals gold`);
    if (c.scorer_id === 'exact-text') requireThat(nonempty(c.reference_answer), `${c.id}: text gold`);
    requireThat(Array.isArray(c.tools) && Array.isArray(c.mock_responses), `${c.id}: tools`);
    if (basic) {
      requireThat(c.tools.length === 0 && c.mock_responses.length === 0 && c.scorer_id === 'exact-json', `${c.id}: basic contract`);
      requireThat(['basic', 'advanced'].includes(c.difficulty), `${c.id}: difficulty`);
      requireThat(c.pair_id === null || nonempty(c.pair_id), `${c.id}: pair ID`);
    }
    const names = new Set();
    for (const t of c.tools) {
      requireThat(t.type === 'function' && nonempty(t.function?.name) && object(t.function.parameters), `${c.id}: tool definition`);
      requireThat(Object.keys(t).every(k => ['type', 'function'].includes(k))
        && Object.keys(t.function).every(k => ['name', 'description', 'parameters'].includes(k)), `${c.id}: tool metadata`);
      requireThat(!names.has(t.function.name), `${c.id}: duplicate tool`);
      names.add(t.function.name);
    }
    requireThat(c.mock_responses.length <= 8, `${c.id}: tool budget`);
    for (const m of c.mock_responses) {
      requireThat(names.has(m.name) && object(m.arguments) && Object.hasOwn(m, 'result'), `${c.id}: mock definition`);
    }
  }
  requireThat(isDeepStrictEqual(categories, basic ? {
    reading: 4, 'math-logic': 6, 'data-code': 4, 'zh-understanding': 3, uncertainty: 3,
  } : {
    instruction: 6, evidence: 4, tools: 6, workflow: 4, reasoning: 4, 'multi-turn': 2,
  }), 'Category distribution');
  if (basic) {
    for (const category of Object.keys(categories)) {
      requireThat(new Set(cases.filter(c => c.category === category).map(c => c.difficulty)).size === 2, 'Missing difficulty tier');
    }
    const pairs = new Map();
    for (const c of cases.filter(c => c.pair_id !== null)) {
      pairs.set(c.pair_id, [...(pairs.get(c.pair_id) ?? []), c]);
    }
    requireThat(pairs.size >= 5, 'Missing difficulty pairs');
    for (const pair of pairs.values()) {
      requireThat(pair.length === 2 && pair[0].category === pair[1].category
        && new Set(pair.map(c => c.difficulty)).size === 2, 'Invalid difficulty pair');
    }
  }
  return cases.map(c => ({ id: c.id, prompt_sha256: digest(requestFor(c)), fixture_sha256: digest(c) }));
}

function sameShape(actual, expected) {
  if (expected === null) return actual === null;
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length
    && actual.every((v, i) => sameShape(v, expected[i]));
  if (object(expected)) return object(actual) && isDeepStrictEqual(Object.keys(actual).sort(), Object.keys(expected).sort())
    && Object.keys(expected).every(k => sameShape(actual[k], expected[k]));
  return typeof actual === typeof expected;
}

export function scoreAnswer(c, content) {
  const leakage = typeof content === 'string' && /<\/?think(?:\s|>)/iu.test(content);
  if (typeof content !== 'string') return { format: false, semantic: false, leakage };
  if (c.scorer_id === 'exact-text') {
    return { format: !content.includes('\n') && content.length > 0,
      semantic: content === c.reference_answer, leakage };
  }
  try {
    const parsed = JSON.parse(content);
    return { format: sameShape(parsed, c.reference_answer), semantic: isDeepStrictEqual(parsed, c.reference_answer), leakage };
  } catch {
    return { format: false, semantic: false, leakage };
  }
}

// Offline replay, not a model client. Never trusts caller-supplied tool messages.
// Calls are handled serially; only the exact next fixture mock can return data.
export function replay(c, turns) {
  const request = requestFor(c);
  const transcript = request.messages;
  const errors = [];
  const callIds = new Set();
  let consumed = 0;
  let final = null;
  let complete = false;
  let leaked = false;
  if (!Array.isArray(turns) || turns.length === 0 || turns.length > 9) {
    return { id: c.id, pass: false, format: false, semantic: false, tools: false,
      leakage: false, complete: false, errors: ['invalid_turn_count'], transcript };
  }
  for (const turn of turns) {
    if (complete) { errors.push('turn_after_final'); break; }
    if (!object(turn) || turn.role !== 'assistant') { errors.push('non_assistant_turn'); break; }
    if (typeof turn.content === 'string' && /<\/?think(?:\s|>)/iu.test(turn.content)) leaked = true;
    const calls = turn.tool_calls ?? [];
    if (!Array.isArray(calls) || calls.length > 1) { errors.push('serial_tool_calls_required'); break; }
    if (calls.length) {
      if (turn.finish_reason !== 'tool_calls' || (turn.content != null && turn.content !== '')) {
        errors.push('invalid_tool_turn'); break;
      }
      const call = calls[0];
      const expected = c.mock_responses[consumed];
      let args;
      if (!object(call) || !object(call.function) || typeof call.function.arguments !== 'string') {
        errors.push('invalid_arguments'); break;
      }
      try { args = JSON.parse(call.function.arguments); } catch { errors.push('invalid_arguments'); break; }
      if (call.type !== 'function' || !nonempty(call.id) || callIds.has(call.id)
        || !expected || call.function.name !== expected.name || !isDeepStrictEqual(args, expected.arguments)) {
        errors.push('unexpected_tool_call'); break;
      }
      callIds.add(call.id);
      transcript.push({ role: 'assistant', content: null, tool_calls: structuredClone(calls) });
      transcript.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(expected.result) });
      consumed += 1;
    } else {
      final = turn.content;
      complete = turn.finish_reason === 'stop';
      if (!complete) errors.push('incomplete_generation');
      transcript.push({ role: 'assistant', content: typeof final === 'string' ? final : null });
      if (!complete) break;
    }
  }
  if (consumed !== c.mock_responses.length) errors.push('missing_tool_calls');
  if (!complete) errors.push('missing_final');
  const score = scoreAnswer(c, final);
  const toolPass = errors.length === 0;
  return { id: c.id, ...score, leakage: leaked || score.leakage, tools: toolPass, complete,
    pass: score.format && score.semantic && !leaked && !score.leakage && toolPass && complete,
    errors, transcript };
}
