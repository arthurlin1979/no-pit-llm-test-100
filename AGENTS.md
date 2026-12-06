# AI 入口（核對日期：2026-12-06）

1. 先讀 `README.md` 再動手；本 repo 只含考卷、判分與結果，不含模型權重。
2. 跑之前先讀 `QUICKSTART.md`；金鑰只放 `BENCH_API_KEY` 或 `--api-key`，不要寫進檔案。
3. 改題目或 mock 後，跑 `tools/summarize.py` 前的自檢：JSON 合法、scorer 合法、tool 題有 mock、非 tool 題無 mock。
4. 任何分數都要能回溯到 `results/` 內的 JSON；不要手寫分數。
5. 新坑進 `PITFALLS.md`（ID 用 `LLM100-NNN` 續編）。
6. 不記錄金鑰、私人路徑、客戶資料。
7. 題目變更要同步更新 `catalogue/records.md` 與 `BLOCKS.md` 的驗證狀態。

範圍與授權：見 [README.md](./README.md) 與 [NOTICE](./NOTICE)。
