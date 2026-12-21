# 坑速查（核對日期：2026-12-06）

| ID | 主題／來源層 | 容易誤判的地方 | 建議處理與驗證 |
|---|---|---|---|
| LLM100-001 | 工具 mock；本專案 | mock 是**位置序列**，模型用不同但合法的順序就被判 `unexpected-tool`，誤以為模型不會 | 需要順序的題在題面寫「in this order」；驗：同題 temp 1.0 多跑幾次看順序 |
| LLM100-002 | 參數大小寫；本專案 | mock 用 `ann`、題面寫 `Ann`，模型照抄題面反被判 `bad-args` | mock 一律對齊題面原文；驗：`tools/summarize.py` 前先 grep 大小寫 |
| LLM100-003 | 表名；本專案 | `query_db` 的 `table` 是字串精確比對，題面沒寫就只能猜 | 題面明寫 table 名；驗：mock 與題面逐字比對 |
| LLM100-004 | 過度指定；本專案 | 題面已給庫存／價格，mock 卻要求先 lookup＋cart，照題面走的模型被冤枉 | 要嘛題面補「先查」，要嘛刪多餘 mock；驗：照最短路徑跑一次 |
| LLM100-005 | 漏 mock；本專案 | 題面要求查 A 和 B，mock 只給 A，模型查 B 就掛 | 逐句對題面與 mock；驗：把題面每個動作數一遍 |
| LLM100-006 | temp 抖動；本專案 | 單跑 FAIL 就當能力不足，其實是 temp 1.0 採樣 | 用 pass@3；驗：同題多 seed 重跑 |
| LLM100-007 | code 判分；本專案 | 模型答案對但包 Markdown 圍欄，被判 `no-code-block` | runner 有 extractCode fallback；驗：抽一題看輸出本體 |
| LLM100-008 | 視覺 ground truth；本專案 | 模型讀圖差 1 像素（48 vs 49），誤當題目錯 | 以生成碼 manifest 為準；驗：重跑 `images/` 的生成腳本 |

| LLM100-009 | code-tests 型別；本專案 | 期望值是整數值的 float（`2.0`、`0.0`）在 JS 被 `Number.isInteger` 當 int，Python 回傳 float → types 對不上（R9C-02 ref 0/5）；題面標 `-> float` 但奇數中位數期望 int（R2C-01 ref 5/6） | 測資避免整數值 float（用 1.5／5.5 等），題面明寫奇數 int／偶數 float；驗：reference 自己先跑 `gradeCode` |

| LLM100-010 | code 判分映像；本機環境 | 本機缺 `node:24.18.0-bookworm` 映像時（`dockerImages --pull=never`），11 題 code 全回 `Candidate rejected or failed`，誤判成模型 code 0/11（Muse Ember 主跑實測） | 跑前先 `docker image inspect node:24.18.0-bookworm`；缺了先 pull（digest `sha256:5711a0d445a1…`），再用 `run-subset.mjs`＋`ONLY_IDS` 補跑 code 子集 |

## 使用這份表的限制

- 來源層幫助選擇驗證方法，不表示每條都是模型缺陷。
- 沒有重跑全部 live 流程；歷史分數不等於現行卷。
- 新問題先歸類再補來源，不要因相似錯誤碼套用過去根因。
