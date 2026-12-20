# 不踩坑-LLM-Test-100

[English](./README.en.md) | 中文版

> 一套 LLM agent 可靠度考卷，分成「困難版」與「簡單版」：**困難版 v1.3 是 100 rows**（95 題內容＋5 題速度），**簡單版 v0.1 經典卷是 105 rows**（ability 89＋code 11＋speed 5）。用來量模型在 temp 1.0 下的工具紀律、推理、視覺與輸出格式，不是拿來刷分的送分題。

## 題庫版本（簡單版／困難版）

| 版本 | 目錄 | 規模 | 內容組成 | 題型特色 | 建議用途 |
|---|---|---:|---|---|---|
| **困難版 v1.3** | [`v1.3/`](./v1.3/) | 100 rows | ability 84＋code 11＋speed 5（95 內容＋5 速度） | 39 題工具、6 題視覺；v1.2 修正 5 題題面／grader 瑕疵 | 主要評測卷；量 agent 多步工具、長上下文與困難推理 |
| **簡單版 v0.1 經典卷** | [`v0.1/`](./v0.1/) | 105 rows | ability 89＋code 11＋speed 5 | 15 題工具、0 題視覺；以基礎推理／格式為主 | 快速回歸、入門比較、觀察基本工具與格式紀律 |
| 上一版 v1.2 | 根目錄 `cases/`、`runner/` | 100 rows | ability 84＋code 11＋speed 5 | v1.3 修正前的困難卷；與 v1.3 差 5 題瑕疵 | 舊報告對照與相容性；新跑建議用 v1.3 |

- `v1.3/` 與 `v0.1/` 都是自包含目錄（自帶 `cases/`、`harness/`、`images/`、`runner/`、`results/`），可獨立執行。
- 困難版把工具題從 15 題加到 39 題、加入 6 題視覺題，並把題目改寫成更長的多步推理；簡單版則集中在基礎能力與輸出格式。
- 根目錄保留上一版 v1.2 作為舊結果對照；新的困難卷跑 `v1.3/`，簡單卷跑 `v0.1/`。

## 為什麼有這個專案

模型跑分很常見，但多數 benchmark 有兩個毛病：一是題目彼此重複，二是判分器把「照題面走最短路徑」的正確答案判錯。這份考卷是從實戰踩坑裡長出來的——每一題都經過窮舉、BFS、本地執行或生成碼對帳，題目之間做過雜湊去重，mock 與題面逐步對齊。

它量的是**可靠度**：模型在 temp 1.0 下，能不能照著要求把多步工具、格式、視覺、邏輯做完。會掛的地方就是真弱點；不會因為題目寫錯而冤枉模型。

## 內容組成

### 困難版 v1.3（100 rows）

| 類別 | 題數 | 判分方式 |
|---|---|---|
| exact-json | 73 | 結構＋值完全相等 |
| exact-text | 11 | 逐字相等 |
| code-tests | 11 | Docker 內執行單元測試 |
| **內容合計** | **95** | |
| 速度（32K–192K） | 5 | needle 三欄位比對 |
| **總計** | **100 rows** | |

- 工具題 39、視覺題 6，其餘為純推理／文字。
- v1.3 修正 5 題瑕疵（HTOL-005、HTOL-010、HDF-008、R2C-01、R9C-02），詳見 [`v1.3/README.md`](./v1.3/README.md)。

### 簡單版 v0.1 經典卷（105 rows）

| 類別 | 題數 | 判分方式 |
|---|---|---|
| ability（cases 26＋basic 20＋extension objective 32＋extension tools 11） | 89 | JSON／文字精確比對＋工具 mock |
| code-tests | 11 | Docker 內執行單元測試 |
| speed（32K–192K） | 5 | needle 三欄位比對 |
| **總計** | **105 rows** | |

- 工具題 15、無視覺題；沒有圖片題，純文字模型也能完整跑完。
- 詳細說明見 [`v0.1/README.md`](./v0.1/README.md)。

## 先從這裡讀

- [QUICKSTART.md](./QUICKSTART.md)：怎麼跑一次
- [v1.3/README.md](./v1.3/README.md)：困難版 v1.3 的修正與驗證狀態
- [v0.1/README.md](./v0.1/README.md)：簡單版 v0.1 經典卷說明
- [PITFALLS.md](./PITFALLS.md)：這份考卷的坑（位置匹配、表名、大小寫、temp 抖動）
- [BLOCKS.md](./BLOCKS.md)：題目區塊與驗證狀態
- [SOURCES.md](./SOURCES.md)：來源與證據邊界
- [catalogue/](./catalogue/INDEX.md)：逐題紀錄
- [catalogue/records.md](./catalogue/records.md)：歷次實測紀錄與結果檔

## 最小操作方式

```bash
export BENCH_API_KEY=你的金鑰

# 困難版 v1.3（推薦）
cd v1.3
node runner/run.mjs --base http://127.0.0.1:8080 --model 你的模型 --out results/run.json

# 簡單版 v0.1 經典卷
cd ../v0.1
node runner/run.mjs --base http://127.0.0.1:8080 --model 你的模型 --out results/run.json
```

- 上一版 v1.2 仍可在根目錄用 `node runner/run.mjs ...` 執行（目錄結構與 v1.3 相同，差在 5 題修正）。
- code 題需要本機 Docker（`gradeCode` 會起容器跑 Python）。
- 參數固定：temperature 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low。
- 官方口徑是 pass@3；單次跑會有 temp 1.0 的採樣抖動。

## 實測報告列表

目前 repo 內的題庫報告依日期由新到舊列出（點擊報告名稱可看完整條件、逐題分析與原始結果檔路徑）：

| 日期 | 報告 | 題庫 | 模型／設定 | 重點 |
|---|---|---|---|---|
| 2026-12-20 | [5096 Basalt DQ8 雙卷（v9＋ESP）](./reports/2026-12-20-5096-basalt-dq8-100test.md) | v1.3＋v0.1 | Basalt v0.10.0＋Qwen3.8-FN-NVFP4-DQ8（官方原版 pack＋v9 模板）＋ESP（5096 RTX 5090 32G） | 最佳合併困難 94/100；簡單 104/105（原始單次 88/100、99/105）；code 11/11／10/11；prefill 9.0k tok/s；視覺 5/6 |
| 2026-12-20 | [5096 Basalt DQ6_K 雙卷（v9＋ESP）](./reports/2026-12-20-5096-basalt-dq6k-100test.md) | v1.3＋v0.1 | Basalt v0.10.0＋Qwen3.8-FN-NVFP4-DQ6_K（官方原版 pack＋v9 模板）＋ESP（5096 RTX 5090 32G） | 困難 90/100；簡單 102/105；code 11/11／10/11；prefill 8.1k tok/s；視覺 3/6 |
| 2026-12-17 | [OpenCode Go 免費模型雙卷](./reports/2026-12-17-free-models-100test.md) | v1.3＋v0.1 | subq-savant-1.4-free；iceman-contributor-free（OpenCode Go API，裸考） | 困難 69／60；簡單 101／96；iceman 不支援視覺、code 受 4096 預算限制 |
| 2026-12-16 | [DeepSeek 1214＋v1.8 四格全卷對照](./reports/2026-12-16-ds1214-v18-four-grid.md) | v1.3＋v0.1 | DeepSeek 1214 oQ2.5h；原版模板 vs no-pit v1.8 合約 | 困難 70→94；簡單 99→104 |
| 2026-12-16 | [DeepSeek 1214 v1.8 規則與 v1.3 題庫修正](./reports/2026-12-16-ds1214-v18-bench-v13.md) | v1.3 | DeepSeek 1214＋no-pit-deepseek v1.8 | 修 5 題瑕疵＋補 7 條規則；重測 5/5 PASS |
| 2026-12-16 | [DeepSeek 1214＋v1.7 合約前後對比](./reports/2026-12-16-ds1214-v17-100test.md) | v1.2＋v0.1 | DeepSeek 1214 oQ2.5h＋v1.7 合約 | 困難 66→87；簡單 99→103；turn-limit 18→0 |
| 2026-12-16 | [DeepSeek 1214 雙卷基線](./reports/2026-12-16-ds1214-100test-baseline.md) | v1.2＋v0.1 | DeepSeek 1214 oQ2.5h（Mac Studio 512G／oMLX）裸奔 | 簡單 99/105；困難 66/100；對照 Q5 裸奔 76／65 |
| 2026-12-15 | [UD-Q5_K_XL vs UD-Q4_K_XL 四方對照](./reports/2026-12-15-q5-vs-q4-100test.md) | v1.2＋v0.1 | Qwen3.8 Flash Next Q5（5090 32G）vs Q4 基準（5060 Ti 16G）；裸奔 vs v9 模板 | 困難 65→87／64→88；簡單 76→103／74→101；Q5≈Q4 |
| 2026-12-07 | [破解版最佳配置與速度比對](./reports/2026-12-07-uncensored-best-config-speed.md) | v1.2＋v0.1 | Qwen4 35B uncensored（Strata／5060 Ti）；原始／Loop／v1.3 | 困難 57／59／79；簡單 62／62／95；最佳＝v1.3＋Loop 關 |
| 2026-12-07 | [破解版 Strata 觀察](./reports/2026-12-07-uncensored-strata-observation.md) | v1.2＋v0.1 | 同上；三組設定×兩卷 | 模板 +22／+33；Loop 無效；失敗主因協議紀律 |
| 2026-12-07 | [官方 Compact 8 場矩陣](./reports/2026-12-07-official-compact-8group.md) | v1.2＋v0.1 | 官方 Qwen4-35B-A3B-Compact.strata（Strata／5060 Ti）；raw／Loop／v1.3／v1.3＋Loop | 困難 48→62；簡單 72→89；Loop 四組零差異；圖形路徑 invalid |
| 2026-12-07 | [no-pit-qwen4 v1.3 在 Strata 實測](./reports/2026-12-07-npq4-v13-strata-result.md) | v1.2 | Qwen4 35B uncensored（Strata／5060 Ti）裸奔 vs v1.3 合約 | 57→79；turn-limit 22→1 |
| 2026-12-07 | [Strata Qwen4 Loop 開／關 A/B](./reports/2026-12-07-strata-loop-ab.md) | v1.2＋v0.1 | Qwen4 35B uncensored＋Loop adapter | 簡單 62→62；困難 57→59（噪聲）；prefill −34%、decode −33% |
| 2026-12-07 | [Strata uncensored on 5060 雙卷](./reports/2026-12-07-strata-uncensored-5060.md) | v1.2＋v0.1 | Qwen4 35B uncensored（Strata 0.2.28／5060 Ti 16G）裸考 | 簡單 62/105；困難 57/100；22/43 失敗是平行 tool call |
| 2026-12-07 | [Strata Qwen4 Loop 與速度](./reports/2026-12-07-strata-qwen4-loop-and-speed.md) | 說明／v1.2 | Strata 0.2.28／5060 Ti；Loop adapter vs prefix reuse | prefill 3.2K→2.8K t/s；decode 約 125 tok/s |

## 早期基線（2026-12-06，v1.2 與舊 v0.1 快照）

| 版本 | 分數 | 備註 |
|---|---|---|
| 首跑（舊 95 內容卷） | 61/100 rows | ability 49/84＋code 7/11＋speed 5/5；僅歷史參考 |
| v1.2 卷裸考（2026-12-06 22:12，無合約） | **61/100 rows** | ability 51/84＋code 8/11＋speed 2/5 |
| v1.2 卷（2026-12-06 21:38，v1.2 合約） | **68/100 rows** | ability 55/84＋code 8/11＋speed 5/5 |
| v0.1 舊卷（2026-12-06，同 v1.2 合約） | **64/100 rows** | ability 53/86＋code 6/9＋speed 5/5；僅歷史參考 |
| v0.1 經典卷（ability 89＋code 11＋speed 5） | **98/105 rows** | ability 85/89＋code 9/11＋speed 4/5；見 [`v0.1/`](./v0.1/) |
| 有 vs 沒有 | **+7** | ability +4、speed +3、code 0 |

> +7 有 17 題翻紅、10 題翻黑（temp 1.0 噪聲）；speed 2/5→5/5 是格式紀律的直接效果，翻紅集中在 JSON 輸出題。最乾淨的對照是 Ability 89 的 66→87（+21），因為那份有 19 題純粹死於圍欄。

首跑後修了 2 個設計錯題與 7 個 mock／題面 bug，所以舊分數不等於現行卷分數。各版的乾淨基準以各自 `results/` 內最新檔為準。

## 時間與 token

每題的結果都記 `ms`、`prompt_tokens`、`completion_tokens`、`tokens_per_sec`（能算的就填）。`tools/summarize.py` 會輸出逐題表與總計。

早期基線（2026-12-06 21:38，v1.2）：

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

## no-pit 家族

同系列「不踩坑」開放原始碼 repo，首頁互相連結：

| Repo | 內容 |
|---|---|
| [no-pit-llm-test-100](https://github.com/arthurlin1979/no-pit-llm-test-100) （本 repo） | LLM agent 考卷：困難版 v1.3（100 題）＋簡單版 v0.1（105 題）、判分與實測報告 |
| [no-pit-qwen38](https://github.com/arthurlin1979/no-pit-qwen38) | Qwen3.8 系列輸出模板（chat template） |
| [no-pit-qwen4](https://github.com/arthurlin1979/no-pit-qwen4) | Qwen4-35B-A3B 輸出紀律合約（encoder 注入＋工具紀律） |
| [no-pit-glm](https://github.com/arthurlin1979/no-pit-glm) | GLM-5.3-Flash 三層防護（輸出紀律＋OpenAI 相容 proxy） |
| [no-pit-deepseek](https://github.com/arthurlin1979/no-pit-deepseek) | DeepSeek V4.1 Flash／Maya-DS 輸出合約、slots cache 與重套腳本 |
| [no-pit-google-workspace](https://github.com/arthurlin1979/no-pit-google-workspace) | Google Workspace 整合踩坑指南（AI agent 角度） |
