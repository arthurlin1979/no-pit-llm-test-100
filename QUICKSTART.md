# 快速開始

## 1. 準備

- Node.js 20+
- 本機 Docker（只有 code 題需要）
- 一個 OpenAI 相容端點（`/v1/chat/completions`）

## 2. 跑一次

```bash
cd no-pit-llm-test-100
export BENCH_API_KEY=你的金鑰
node runner/run.mjs \
  --base http://127.0.0.1:8080 \
  --model 你的模型 \
  --out results/run-$(date +%Y%m%d-%H%M).json
```

- `--api-key` 可覆蓋環境變數。
- 沒給金鑰會直接退出（exit 2），不會偷偷用預設值。

## 3. 看結果

```bash
python3 tools/summarize.py results/run-YYYYMMDD-HHMM.json
```

輸出每題的 `ms`、`prompt_tokens`、`completion_tokens`、`tok/s`，以及總時間、總 token、平均吞吐。

## 4. 判讀

- `pass: {ability, code, speed}` 是三個子集的分數。
- 官方口徑是 pass@3；單跑會有 temp 1.0 抖動。
- code 題若 Docker 沒開，會顯示 `Candidate rejected or failed` 或 `no-code-block`。
