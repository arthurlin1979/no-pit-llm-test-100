# v1.3：100 題修正版（2026-12-16）

從 v1.2（repo 根目錄）複製的完整自包含快照（cases／harness／images／runner）。只修 5 題有題面／評分器瑕疵的題目，其他 95 題原樣未動；harness 未改。

## 修了什麼

| 題 | v1.2 的問題 | v1.3 的修法 |
|---|---|---|
| HTOL-005 | 題面寫 `{"answer": B}`（B 是無效佔位符；ref 是 `true`） | 題面改為 `{"answer": true or false} (use a JSON boolean)`；ref 不變 |
| HTOL-010 | `query_db` 的 `table` 沒指定，題面與描述都沒寫，ref 卻要求 `"user"`（模型猜 `users` 被判 bad-args） | `query_db` 工具描述註明 `the users table is 'user'`，`table` 參數加 `enum: ["user"]` |
| HDF-008 | 題面要 NATO 字母、ref 寫 `Alpha`，但 NATO 官方拼法是 `Alfa`（模型寫官方拼法反被判錯） | 題面改「official NATO phonetic alphabet words」，ref 改 `Alfa\nBravo\nCharlie` |
| R2C-01 | 題面標註 `-> float` 但測資期望奇數長度回 int（`2`、`1`）→ 自然回 float 的解與 ref 型別不一致，原本 ref 也只過 5/6（測資 `[[0,0],[0,0]]` 期望 `0` 撞 float `0.0` 型別） | 題面移除 `-> float`、明寫「奇數回 int、偶數回 float」；測資 `[[0,0],[0,0]]` 改 `[[0,0],[0]]` 期望 `0` |
| R9C-02 | 所有期望值都是整數值的 float（`2.0`、`0.0`、`5.0`、`25.0`），JS 端 type 檢查把它們當 int，Python 回傳 float → ref 0/5 | 題面改「空串回整數 0（非 0.0）」；ref 空串回 `0`；測資改非整數均值 `1.5`／`5.5`／`-0.5`／`26.25`，空串期望 `0` |

## 怎麼跑

```bash
export BENCH_API_KEY=你的金鑰
node runner/run.mjs --base http://HOST:8080 --model 你的模型 --out results/run.json
```

本目錄自帶 `runner/`＋`harness/`＋`cases/`＋`images/`，可獨立跑，不依賴上層。

## 驗證狀態（2026-12-16）

- 題目 JSON 全數可讀；`node runner/run.mjs --dry` 通過；5 題改動見上表。
- 5 題 reference 檢查：R2C-01、R9C-02 以本地 Docker grader 驗過全部測試通過；HTOL-005／HTOL-010／HDF-008 題面與 ref 對齊。
- 模型重測結果（DeepSeek 1214＋no-pit-deepseek v1.8，2026-12-16）：**5/5 PASS**（HTOL-005、HTOL-010、HDF-008、R2C-01 6/6、R9C-02 5/5），見 `results/retest-v13-5q.json`（單次、temp 1.0 seed 42，只測 5 題，非全卷）。
