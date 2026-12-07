# no-pit LLM-Test-100

[中文版](./README.md) | English

> A 100-row hard exam for LLMs: 95 content questions + 5 speed checks. It measures agent reliability, tool discipline and output format — not a free-points quiz.

## Why this exists

Most model benchmarks have two flaws: questions duplicate each other, and the scorer marks a correct shortest-path answer as wrong. This exam grew out of real field notes. Every answer is verified by brute force, BFS, local execution or against the generator that produced the image; questions are hash-deduplicated; mocks are aligned with the prompt step by step.

It measures **reliability**: whether a model at temp 1.0 can finish multi-step tools, format, vision and logic as asked. Where it fails is a real weakness; it does not punish a model for a badly written question.

## Composition

| Category | Items | Scoring |
|---|---|---|
| exact-json | 73 | structural + value equality |
| exact-text | 11 | character-exact |
| code-tests | 11 | unit tests in Docker |
| **content total** | **95** | |
| speed (32K–192K) | 5 | needle three-field match |
| **total** | **100 rows** | |

- 39 tool items, 6 vision items, the rest pure reasoning/text.
- Cross-engine run: [`reports/2026-12-07-strata-uncensored-5060.md`](./reports/2026-12-07-strata-uncensored-5060.md) (Strata uncensored 57/100 vs basalt 68/100)
- Speed and Loop support: [`reports/2026-12-07-strata-qwen4-loop-and-speed.md`](./reports/2026-12-07-strata-qwen4-loop-and-speed.md) (prefill 2.8-3.2K, decode ~125 tok/s)
- Loop A/B: [`reports/2026-12-07-strata-loop-ab.md`](./reports/2026-12-07-strata-loop-ab.md) (v0.1 62->62, v1.2 57->59; speed -33%)
- Official 8-group matrix: [`reports/2026-12-07-official-compact-8group.md`](./reports/2026-12-07-official-compact-8group.md) (model = official Compact.strata / engine = Strata / papers = current strict + v0.1 basic / conditions = raw, Loop, v1.3, v1.3+Loop: v1.3 +14/+17, Loop zero effect in all 4, vision invalid)
- Uncensored best config: [`reports/2026-12-07-uncensored-best-config-speed.md`](./reports/2026-12-07-uncensored-best-config-speed.md) (model = Jimesarrice uncensored / engine = Strata / conditions = raw, Loop, v1.3: 79/95, Loop +38-47% wall time for nothing, v1.3 same speed band)
- Layout: `cases/`, `images/`, `runner/run.mjs`, `harness/`.
- **Versions**: [`v0.1/`](./v0.1/) is the pre-fix snapshot (95 content, with known bugs); the root is the current paper.

## Start here

- [QUICKSTART.md](./QUICKSTART.md)
- [PITFALLS.md](./PITFALLS.md)
- [BLOCKS.md](./BLOCKS.md)
- [SOURCES.md](./SOURCES.md)
- [catalogue/](./catalogue/INDEX.md)

## Minimal usage

```bash
export BENCH_API_KEY=your-key
node runner/run.mjs --base http://127.0.0.1:8080 --model your-model --out out.json
```

- Code items need local Docker (`gradeCode` starts a container).
- Fixed params: temperature 1.0, top_p 0.95, top_k 20, seed 42, reasoning_effort low.
- Official metric is pass@3; a single run carries temp 1.0 sampling noise.

## Scores

| Version | Score | Note |
|---|---|---|
| First run (old 95-content paper) | 61/100 rows | ability 49/84 + code 7/11 + speed 5/5; historical only |
| Current paper, naked (2026-12-06 22:12, no contract) | **61/100 rows** | ability 51/84 + code 8/11 + speed 2/5 |
| Current paper (2026-12-06 21:38, v1.2 contract) | **68/100 rows** | ability 55/84 + code 8/11 + speed 5/5 |
| v0.1 old paper (2026-12-06, same v1.2 contract) | **64/100 rows** | ability 53/86 + code 6/9 + speed 5/5; see [`v0.1/`](./v0.1/) (pre-fix snapshot, superseded by the classic paper) |
| v0.1 classic paper (ability 89 + code 11 + speed 5) | **98/105 rows** | ability 85/89 + code 9/11 + speed 4/5; see [`v0.1/`](./v0.1/); OB holds the LLM-114 archives |
| With vs without | **+7** | ability +4, speed +3, code 0 |

> The +7 has 17 items flipped to pass and 10 to fail (temp 1.0 noise); speed 2/5 -> 5/5 is a direct format effect, and gains concentrate in JSON-output items. The cleanest comparison is Ability 89's 66 -> 87 (+21), where 19 items died purely on fences.

After the first run, 2 design bugs and 7 mock/prompt bugs were fixed, so the old score is not the current paper's score. Use the newest file in `results/`.

## Time and tokens

Each row records `ms`, `prompt_tokens`, `completion_tokens` and `tokens_per_sec` where available. `tools/summarize.py` prints a per-question table plus totals.

Current-paper baseline (2026-12-06 21:38):

- Total time **265.9 s** over 74 rows with `ms`
- completion **11,189 tokens**, average **42.08 tok/s**
- Speed prefill: 32K 4,204 / 64K 4,462 / 128K 4,304 / 160K 4,293 / 192K 4,125 t/s

> This run captured `completion_tokens` only for ability rows; `prompt_tokens` was not recorded. The current runner captures both, so one re-run yields full prompt/completion and overall throughput.

## Known limits

1. **Tool mocks are positional.** A different but legal order is marked unexpected-tool. Items that need order say "in this order".
2. **Table names are exact strings.** Prompts state them; otherwise the intent is unique (cart/user/orders).
3. **temp 1.0 noise.** Vision counting, code and exact-text can drift on a single run; use pass@3.
4. **Real model weaknesses.** Topological counting, very dense point counting, multi-step tool skipping at high temperature — these are what the exam measures.

## License

MIT. Third-party boundaries: [NOTICE](./NOTICE) and [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## Scope and maintenance

- This repo holds the paper, scorer and results only; no model weights.
- Historical scores are as-measured, not a guarantee; re-run when the model or GPU changes.
- Sibling repos: [`no-pit-qwen4`](https://github.com/arthurlin1979/no-pit-qwen4) / [`no-pit-qwen38`](https://github.com/arthurlin1979/no-pit-qwen38) / [`no-pit-glm`](https://github.com/arthurlin1979/no-pit-glm) / [`no-pit-deepseek`](https://github.com/arthurlin1979/no-pit-deepseek).
