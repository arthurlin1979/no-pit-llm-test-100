# 不踩坑-LLM-Test-100

[English](./README.en.md) | 中文版

> 一套 100 rows 的 LLM 硬考卷：95 題內容＋5 題速度。用來量 agent 可靠性、工具紀律與輸出格式，不是拿來刷分的送分題。

## 為什麼有這個專案

模型跑分很常見，但多數 benchmark 有兩個毛病：一是題目彼此重複，二是判分器把「照題面走最短路徑」的正確答案判錯。這份考卷是從實戰踩坑裡長出來的——每一題都經過窮舉、BFS、本地執行或生成碼對帳，題目之間做過雜湊去重，mock 與題面逐步對齊。

它量的是**可靠度**：模型在 temp 1.0 下，能不能照著要求把多步工具、格式、視覺、邏輯做完。會掛的地方就是真弱點；不會因為題目寫錯而冤枉模型。

## 內容組成

| 類別 | 題數 | 判分方式 |
|---|---|---|
| exact-json | 73 | 結構＋值完全相等 |
| exact-text | 11 | 逐字相等 |
| code-tests | 11 | Docker 內執行單元測試 |
| **內容合計** | **95** | |
| 速度（32K–192K） | 5 | needle 三欄位比對 |
| **總計** | **100 rows** | |

- 工具題 39、視覺題 6，其餘為純推理／文字。
- 跨引擎實測：[`reports/2026-12-07-strata-uncensored-5060.md`](./reports/2026-12-07-strata-uncensored-5060.md)（Strata uncensored 57/100 vs basalt 68/100）
- 速度與 Loop 支援：[`reports/2026-12-07-strata-qwen4-loop-and-speed.md`](./reports/2026-12-07-strata-qwen4-loop-and-speed.md)（prefill 2.8–3.2K、decode ~125 tok/s）
- Loop A/B：[`reports/2026-12-07-strata-loop-ab.md`](./reports/2026-12-07-strata-loop-ab.md)（v0.1 62→62、v1.2 57→59；速度 −33%）
- 官方包 8 場矩陣：[`reports/2026-12-07-official-compact-8group.md`](./reports/2026-12-07-official-compact-8group.md)（模型＝官方 Compact.strata／引擎＝Strata／內容＝現行困難卷＋v0.1 基礎卷／狀況＝原始・Loop・v1.3・v1.3+Loop：v1.3 +14／+17，Loop 四組零差異，圖形 invalid）
- 破解版最佳配置：[`reports/2026-12-07-uncensored-best-config-speed.md`](./reports/2026-12-07-uncensored-best-config-speed.md)（模型＝Jimesarrice uncensored／引擎＝Strata／狀況＝原始・Loop・v1.3：79／95，Loop +38～47% 耗時零實益，v1.3 速度同檔）
- 題庫目錄：`cases/`；圖：`images/`；runner：`runner/run.mjs`；判分：`harness/`。
- **版本**：[`v0.1/`](./v0.1/) 是修正前的舊卷快照（95 內容、含已知 bug）；[`v1.3/`](./v1.3/) 是 2026-12-16 修正版（修 5 題，見 [v1.3/README.md](./v1.3/README.md)）；根目錄（v1.2）保留為上一版。

- 最新（2026-12-16）：DeepSeek 1214 oQ2.5h 雙卷 — [基線報告](./reports/2026-12-16-ds1214-100test-baseline.md)（v1.2 66／v0.1 99）與 [v1.7 合約後](./reports/2026-12-16-ds1214-v17-100test.md)（v1.2 87／v0.1 103）；raw 在 `results/run-20261216-ds1214-*.json`；v1.8＋v1.3 收尾見 [報告](./reports/2026-12-16-ds1214-v18-bench-v13.md)。
- 2026-12-16 四格全卷（v1.8 模板×v1.3／v0.1）：[報告](./reports/2026-12-16-ds1214-v18-four-grid.md)（原版 99／70、v1.8 104／94）；raw 新增 `results/run-20261216-ds1214-v18-*.json`、`run-20261216-ds1214-v13-original.json`。
- 2026-12-17 免費模型雙卷（OpenCode Go API，裸考）：[報告](./reports/2026-12-17-free-models-100test.md)（subq-savant-1.4-free 困難 69/100、簡單 101/105；iceman-contributor-free 困難 60/100、簡單 96/105）；raw 在 `v1.3/results/run-20261217-free-*.json`、`v0.1/results/run-20261217-free-*.json`。

## 先從這裡讀

- [QUICKSTART.md](./QUICKSTART.md)：怎麼跑一次
- [PITFALLS.md](./PITFALLS.md)：這份考卷的坑（位置匹配、表名、大小寫、temp 抖動）
- [BLOCKS.md](./BLOCKS.md)：題目區塊與驗證狀態
- [SOURCES.md](./SOURCES.md)：來源與證據邊界
- [catalogue/](./catalogue/INDEX.md)：逐題紀錄

## 最小操作方式

```bash
export BENCH_API_KEY=你的金鑰
node runner/run.mjs --base http://127.0.0.1:8080 --model 你的模型 --out out.json
```

- code 題需要本機 Docker（`gradeCode` 會起容器跑 Python）。
- 參數固定：temperature 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low。
- 官方口徑是 pass@3；單次跑會有 temp 1.0 的採樣抖動。

## 分數

| 版本 | 分數 | 備註 |
|---|---|---|
| 首跑（舊 95 內容卷） | 61/100 rows | ability 49/84＋code 7/11＋speed 5/5；僅歷史參考 |
| 現行卷裸考（2026-12-06 22:12，無合約） | **61/100 rows** | ability 51/84＋code 8/11＋speed 2/5 |
| 現行卷（2026-12-06 21:38，v1.2 合約） | **68/100 rows** | ability 55/84＋code 8/11＋speed 5/5 |
| v0.1 舊卷（2026-12-06，同 v1.2 合約） | **64/100 rows** | ability 53/86＋code 6/9＋speed 5/5；見 [`v0.1/`](./v0.1/)（修正前快照，已被經典卷取代） |
| v0.1 經典卷（ability 89＋code 11＋speed 5） | **98/105 rows** | ability 85/89＋code 9/11＋speed 4/5；見 [`v0.1/`](./v0.1/)；OB 另有 LLM-114 歷代存檔 |
| 有 vs 沒有 | **+7** | ability +4、speed +3、code 0 |

> +7 有 17 題翻紅、10 題翻黑（temp 1.0 噪聲）；speed 2/5→5/5 是格式紀律的直接效果，翻紅集中在 JSON 輸出題。最乾淨的對照是 Ability 89 的 66→87（+21），因為那份有 19 題純粹死於圍欄。

首跑後修了 2 個設計錯題與 7 個 mock／題面 bug，所以舊分數不等於現行卷分數。現行卷的乾淨基準以 `results/` 內最新檔為準。

## 時間與 token

每題的結果都記 `ms`、`prompt_tokens`、`completion_tokens`、`tokens_per_sec`（能算的就填）。`tools/summarize.py` 會輸出逐題表與總計。

現行卷基準（2026-12-06 21:38）：

- 總耗時 **265.9 秒**（74 個有 `ms` 的列）
- completion **11,189 tokens**，平均 **42.08 tok/s**
- 速度題 prefill：32K 4,204／64K 4,462／128K 4,304／160K 4,293／192K 4,125 t/s

> 這輪的 ability 列只記了 `completion_tokens`，`prompt_tokens` 未捕捉；新版 runner 已補齊。重跑一次就能拿到完整 prompt/completion 與總吞吐。

## 已知限制

1. **工具 mock 是位置序列**：模型若用不同但合法的順序，會被判 unexpected-tool。需要順序的題已在題面寫明「in this order」。
2. **表名是字串精確比對**：題面已明寫 table 名稱；沒寫的由題意唯一決定（cart／user／orders）。
3. **temp 1.0 抖動**：視覺計數、code、逐字格式在單次跑會飄，官方口徑用 pass@3。
4. **模型真弱點**：拓撲計數、超密點陣計數、高溫下多步工具跳步——這些是量測目標，不是題目錯。

## 授權

MIT。第三方邊界見 [NOTICE](./NOTICE) 與 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

## 範圍與維護

- 本 repo 只含考卷、判分與結果，不含任何模型權重。
- 歷史分數是當時實測，不是現行保證；換模型／換卡請重跑。
- 同系列：[`no-pit-qwen4`](https://github.com/arthurlin1979/no-pit-qwen4)／[`no-pit-qwen38`](https://github.com/arthurlin1979/no-pit-qwen38)／[`no-pit-glm`](https://github.com/arthurlin1979/no-pit-glm)／[`no-pit-deepseek`](https://github.com/arthurlin1979/no-pit-deepseek)。
