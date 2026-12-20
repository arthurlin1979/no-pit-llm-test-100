# no-pit LLM-Test-100

[中文版](./README.md) | English

> An LLM agent reliability exam with two papers: the **hard v1.3 (100 rows: 95 content questions + 5 speed checks)** and the **easy v0.1 classic (105 rows: 89 ability + 11 code + 5 speed)**. It measures tool discipline, reasoning, vision and output format at temp 1.0 — not a free-points quiz.

## Papers (easy / hard)

| Paper | Directory | Size | Composition | Traits | When to use |
|---|---|---:|---|---|---|
| **Hard v1.3** | [`v1.3/`](./v1.3/) | 100 rows | ability 84 + code 11 + speed 5 (95 content + 5 speed) | 39 tool items, 6 vision items; fixes 5 prompt/grader defects from v1.2 | Main benchmark: multi-step tools, long context and hard reasoning |
| **Easy v0.1 classic** | [`v0.1/`](./v0.1/) | 105 rows | ability 89 + code 11 + speed 5 | 15 tool items, no vision items; focuses on basic reasoning/format | Quick regression, onboarding, basic tool and format discipline |
| Previous v1.2 | root `cases/`, `runner/` | 100 rows | ability 84 + code 11 + speed 5 | Hard paper before the v1.3 fixes; differs from v1.3 by 5 defective items | Comparing old reports and compatibility; use v1.3 for new runs |

- `v1.3/` and `v0.1/` are self-contained directories (`cases/`, `harness/`, `images/`, `runner/`, `results/`) and can run independently.
- The hard paper raises tool items from 15 to 39, adds 6 vision items and rewrites questions into longer multi-step reasoning; the easy paper focuses on basic competence and output format.
- The root keeps v1.2 for comparing old results; run `v1.3/` for the new hard paper and `v0.1/` for the easy classic.

## Why this exists

Most model benchmarks have two flaws: questions duplicate each other, and the scorer marks a correct shortest-path answer as wrong. This exam grew out of real field notes. Every answer is verified by brute force, BFS, local execution or against the generator that produced the image; questions are hash-deduplicated; mocks are aligned with the prompt step by step.

It measures **reliability**: whether a model at temp 1.0 can finish multi-step tools, format, vision and logic as asked. Where it fails is a real weakness; it does not punish a model for a badly written question.

## Composition

### Hard v1.3 (100 rows)

| Category | Items | Scoring |
|---|---|---|
| exact-json | 73 | structural + value equality |
| exact-text | 11 | character-exact |
| code-tests | 11 | unit tests in Docker |
| **content total** | **95** | |
| speed (32K–192K) | 5 | needle three-field match |
| **total** | **100 rows** | |

- 39 tool items, 6 vision items, the rest pure reasoning/text.
- v1.3 fixes 5 defective items (HTOL-005, HTOL-010, HDF-008, R2C-01, R9C-02); see [`v1.3/README.md`](./v1.3/README.md).

### Easy v0.1 classic (105 rows)

| Category | Items | Scoring |
|---|---|---|
| ability (cases 26 + basic 20 + extension objective 32 + extension tools 11) | 89 | exact JSON/text + tool mocks |
| code-tests | 11 | unit tests in Docker |
| speed (32K–192K) | 5 | needle three-field match |
| **total** | **105 rows** | |

- 15 tool items, no vision items; a text-only model can complete the whole paper.
- See [`v0.1/README.md`](./v0.1/README.md) for details.

## Start here

- [QUICKSTART.md](./QUICKSTART.md)
- [v1.3/README.md](./v1.3/README.md): hard v1.3 fixes and verification status
- [v0.1/README.md](./v0.1/README.md): easy v0.1 classic notes
- [PITFALLS.md](./PITFALLS.md)
- [BLOCKS.md](./BLOCKS.md)
- [SOURCES.md](./SOURCES.md)
- [catalogue/](./catalogue/INDEX.md)
- [catalogue/records.md](./catalogue/records.md): benchmark records and result files

## Minimal usage

```bash
export BENCH_API_KEY=your-key

# Hard v1.3 (recommended)
cd v1.3
node runner/run.mjs --base http://127.0.0.1:8080 --model your-model --out results/run.json

# Easy v0.1 classic
cd ../v0.1
node runner/run.mjs --base http://127.0.0.1:8080 --model your-model --out results/run.json
```

- The previous v1.2 still runs from the repo root with `node runner/run.mjs ...` (same layout as v1.3, differing by the 5 fixed items).
- Code items need local Docker (`gradeCode` starts a container).
- Fixed params: temperature 1.0, top_p 0.95, top_k 20, seed 42, reasoning_effort low.
- Official metric is pass@3; a single run carries temp 1.0 sampling noise.

## Benchmark reports

All benchmark reports currently in the repo, newest first (click a report for conditions, analysis and raw result paths):

| Date | Report | Paper | Model / setup | Highlights |
|---|---|---|---|---|
| 2026-12-20 | [5096 Basalt DQ8, both papers (v9 + ESP)](./reports/2026-12-20-5096-basalt-dq8-100test.md) | v1.3 + v0.1 | Basalt v0.10.0 + Qwen3.8-FN-NVFP4-DQ8 (official pack + v9 template) + ESP (5096 RTX 5090 32G) | Best-of-retest hard 94/100; easy 104/105 (single-run 88/100, 99/105); code 11/11 / 10/11; prefill 9.0k tok/s; vision 5/6 |
| 2026-12-20 | [5096 Basalt DQ6_K, both papers (v9 + ESP)](./reports/2026-12-20-5096-basalt-dq6k-100test.md) | v1.3 + v0.1 | Basalt v0.10.0 + Qwen3.8-FN-NVFP4-DQ6_K (official pack + v9 template) + ESP (5096 RTX 5090 32G) | Hard 90/100; easy 102/105; code 11/11 / 10/11; prefill 8.1k tok/s; vision 3/6 |
| 2026-12-17 | [OpenCode Go free models, both papers](./reports/2026-12-17-free-models-100test.md) | v1.3 + v0.1 | subq-savant-1.4-free; iceman-contributor-free (OpenCode Go API, raw run) | Hard 69 / 60; easy 101 / 96; iceman has no vision support and hit the 4096 code budget |
| 2026-12-16 | [DeepSeek 1214 + v1.8 four-grid comparison](./reports/2026-12-16-ds1214-v18-four-grid.md) | v1.3 + v0.1 | DeepSeek 1214 oQ2.5h; original template vs no-pit v1.8 contract | Hard 70 -> 94; easy 99 -> 104 |
| 2026-12-16 | [DeepSeek 1214 v1.8 rules and v1.3 paper fixes](./reports/2026-12-16-ds1214-v18-bench-v13.md) | v1.3 | DeepSeek 1214 + no-pit-deepseek v1.8 | Fixes 5 defective items + adds 7 rules; retest 5/5 PASS |
| 2026-12-16 | [DeepSeek 1214 + v1.7 contract before/after](./reports/2026-12-16-ds1214-v17-100test.md) | v1.2 + v0.1 | DeepSeek 1214 oQ2.5h + v1.7 contract | Hard 66 -> 87; easy 99 -> 103; turn-limit 18 -> 0 |
| 2026-12-16 | [DeepSeek 1214 dual-paper baseline](./reports/2026-12-16-ds1214-100test-baseline.md) | v1.2 + v0.1 | DeepSeek 1214 oQ2.5h (Mac Studio 512G / oMLX), raw | Easy 99/105; hard 66/100; vs Q5 raw 76 / 65 |
| 2026-12-15 | [UD-Q5_K_XL vs UD-Q4_K_XL four-way comparison](./reports/2026-12-15-q5-vs-q4-100test.md) | v1.2 + v0.1 | Qwen3.8 Flash Next Q5 (5090 32G) vs Q4 baseline (5060 Ti 16G); raw vs v9 template | Hard 65 -> 87 / 64 -> 88; easy 76 -> 103 / 74 -> 101; Q5 ~ Q4 |
| 2026-12-07 | [Uncensored best config and speed comparison](./reports/2026-12-07-uncensored-best-config-speed.md) | v1.2 + v0.1 | Qwen4 35B uncensored (Strata / 5060 Ti); raw / Loop / v1.3 | Hard 57 / 59 / 79; easy 62 / 62 / 95; best = v1.3 with Loop off |
| 2026-12-07 | [Uncensored Strata observations](./reports/2026-12-07-uncensored-strata-observation.md) | v1.2 + v0.1 | Same model; 3 settings x 2 papers | Template +22 / +33; Loop no effect; failures mainly protocol discipline |
| 2026-12-07 | [Official Compact 8-run matrix](./reports/2026-12-07-official-compact-8group.md) | v1.2 + v0.1 | Official Qwen4-35B-A3B-Compact.strata (Strata / 5060 Ti); raw / Loop / v1.3 / v1.3+Loop | Hard 48 -> 62; easy 72 -> 89; Loop zero effect in all groups; vision path invalid |
| 2026-12-07 | [no-pit-qwen4 v1.3 on Strata](./reports/2026-12-07-npq4-v13-strata-result.md) | v1.2 | Qwen4 35B uncensored (Strata / 5060 Ti), raw vs v1.3 contract | 57 -> 79; turn-limit 22 -> 1 |
| 2026-12-07 | [Strata Qwen4 Loop on/off A/B](./reports/2026-12-07-strata-loop-ab.md) | v1.2 + v0.1 | Qwen4 35B uncensored + Loop adapter | Easy 62 -> 62; hard 57 -> 59 (noise); prefill -34%, decode -33% |
| 2026-12-07 | [Strata uncensored on 5060, both papers](./reports/2026-12-07-strata-uncensored-5060.md) | v1.2 + v0.1 | Qwen4 35B uncensored (Strata 0.2.28 / 5060 Ti 16G), raw | Easy 62/105; hard 57/100; 22 of 43 failures were parallel tool calls |
| 2026-12-07 | [Strata Qwen4 Loop and speed](./reports/2026-12-07-strata-qwen4-loop-and-speed.md) | notes / v1.2 | Strata 0.2.28 / 5060 Ti; Loop adapter vs prefix reuse | prefill 3.2K -> 2.8K t/s; decode about 125 tok/s |

## Early baseline (2026-12-06, v1.2 and old v0.1 snapshot)

| Version | Score | Note |
|---|---|---|
| First run (old 95-content paper) | 61/100 rows | ability 49/84 + code 7/11 + speed 5/5; historical only |
| v1.2 paper, raw (2026-12-06 22:12, no contract) | **61/100 rows** | ability 51/84 + code 8/11 + speed 2/5 |
| v1.2 paper (2026-12-06 21:38, v1.2 contract) | **68/100 rows** | ability 55/84 + code 8/11 + speed 5/5 |
| Old v0.1 paper (2026-12-06, same v1.2 contract) | **64/100 rows** | ability 53/86 + code 6/9 + speed 5/5; historical only |
| v0.1 classic paper (ability 89 + code 11 + speed 5) | **98/105 rows** | ability 85/89 + code 9/11 + speed 4/5; see [`v0.1/`](./v0.1/) |
| With vs without | **+7** | ability +4, speed +3, code 0 |

> The +7 has 17 items flipped to pass and 10 to fail (temp 1.0 noise); speed 2/5 -> 5/5 is a direct format effect, and gains concentrate in JSON-output items. The cleanest comparison is Ability 89's 66 -> 87 (+21), where 19 items died purely on fences.

After the first run, 2 design bugs and 7 mock/prompt bugs were fixed, so the old score is not the current paper's score. Use the newest file under the relevant version's `results/` directory.

## Time and tokens

Each row records `ms`, `prompt_tokens`, `completion_tokens` and `tokens_per_sec` where available. `tools/summarize.py` prints a per-question table plus totals.

Early baseline (2026-12-06 21:38, v1.2):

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

## The no-pit family

Sibling "no-pit" open-source repos, cross-linked from every homepage:

| Repo | What it covers |
|---|---|
| [no-pit-llm-test-100](https://github.com/arthurlin1979/no-pit-llm-test-100) (this repo) | LLM agent exam: hard v1.3 (100 items) + easy v0.1 (105 items), scorer and benchmark reports |
| [no-pit-qwen38](https://github.com/arthurlin1979/no-pit-qwen38) | Qwen3.8 output templates (chat template) |
| [no-pit-qwen4](https://github.com/arthurlin1979/no-pit-qwen4) | Qwen4-35B-A3B output-discipline contract (encoder injection + tool discipline) |
| [no-pit-glm](https://github.com/arthurlin1979/no-pit-glm) | GLM-5.3-Flash three-layer defense (output discipline + OpenAI-compatible proxy) |
| [no-pit-deepseek](https://github.com/arthurlin1979/no-pit-deepseek) | DeepSeek V4.1 Flash / Maya-DS output contract, slots cache and reapply scripts |
| [no-pit-google-workspace](https://github.com/arthurlin1979/no-pit-google-workspace) | Google Workspace integration field guide for AI agents |
