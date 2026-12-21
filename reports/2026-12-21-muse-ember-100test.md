# Muse Ember 1.1 雙卷實測（2026-12-21）

## 結論

- **簡單卷 v0.1（105 題）：102/105** — ability 87/89、code 10/11、speed 5/5。
- **困難卷 v1.3（100 題）：71/100** — ability 55/84、code 11/11、speed 5/5。
- 速度：兩卷逐題中位數約 190–209 tok/s；短探針 TTFT 約 1.1–2.2 秒（數學題 8.93 秒為離群高點）。
- code 兩卷都接近滿分（僅簡單卷 EXT-048 一題失敗，已知 fixture 題，DeepSeek＋v1.8 同題也失敗）；困難卷短板仍是多步工具鏈紀律（turn-limit 15 題）與少數硬題答案錯（10 題）。
- 對照困難卷 v1.3：DeepSeek 1214＋v1.8（合約模板）94、DeepSeek 原版裸奔 70、subq-savant-1.4-free 69、**Muse Ember 71**、iceman-contributor-free 60；簡單卷 v0.1：DeepSeek＋v1.8 104、Q5＋v9 103、**Muse Ember 102**、subq 101、DeepSeek 裸奔 99、iceman 96。

## 模型與呼叫方式

- 模型：`muse-ember-1.1`（Meta Muse Ember 1.1，2026-12-16 發布）；OpenCode Go 模型清單 metadata：`canonical_id=meta/muse-ember-1.1`，context 1,048,576、output 上限 270,000，支援 tools、vision（image/video/pdf 輸入）、reasoning（minimal–max）。
- 本次測試入口：本機 opencodex 代理 `http://127.0.0.1:10100`，模型名 `opencode-go/muse-ember-1.1`，runner 參數與其他模型相同（ability max_tokens 2048、code 4096、speed 256，temp 1.0、seed 42、reasoning_effort low）。
- 直連官方端點實測（2026-12-21）：`https://opencode.ai/zen/go/v1/chat/completions` 與 `https://opencode.ai/inference/go/openai/v1/chat/completions` 均可，但**必須帶 `x-opencode-session: <UUID>` header**，否則回 400 `MissingSessionID`；Responses API（`https://opencode.ai/inference/go/openai/v1/responses`）為官方 recommended，實測 1.31 秒回 42。
- 計費：走 Go 額度（`billing_source=go`）；模型清單標價 input 0.07、output 0.35（cache read 0.002）；`limited_regions=true`、`zdr=false`、`training=false`。

## 速度探針（2026-12-21，經 opencodex，reasoning_effort low）

| 探針 | 時間 | completion tokens | 結果 |
|---|---:|---:|---|
| 數學 12345×6789 | 8.93 s | 308 | 83810205 正確 |
| 簡單 code（add 函式） | 1.11 s | 138 | 正確 |
| 工具呼叫 get_weather | 1.18 s | 84 | 參數正確 |
| 4K tokens 長文檢索 | 2.18 s | 119 | 37 正確 |

## 簡單卷 v0.1（105 題，pass@1 單次；主跑＋code 補跑合併）

| 模型 | 總分 | ability | code | speed | 時間 | 平均 tok/s |
|---|---:|---:|---:|---:|---:|---:|
| **Muse Ember 1.1** | **102/105（97.1%）** | 87/89 | 10/11 | 5/5 | 289.6 s（主跑） | 138.0 |
| DeepSeek 1214＋v1.8 | 104/105 | 89/89 | 10/11 | 5/5 | — | — |
| Q5＋v9 | 103/105 | 88/89 | 10/11 | 5/5 | — | — |
| subq-savant-1.4-free | 101/105 | 86/89 | 10/11 | 5/5 | 800.7 s | 28.2 |
| DeepSeek 原版裸奔 | 99/105 | 84/89 | 10/11 | 5/5 | — | — |
| iceman-contributor-free | 96/105 | 84/89 | 7/11 | 5/5 | — | — |

- 主跑：ability 87/89、speed 5/5、總時間 289,632 ms、prompt 470,304、completion 39,974 tokens、平均 138.02 tok/s；逐題 tokens_per_sec 中位數 209.2（22.9–364.7）。
- code 補跑（Docker 映像修好後以 `run-subset.mjs` 重跑 11 題，參數相同）：**10/11**，僅 EXT-048 失敗。
- 失敗分類：ability 答案錯 2 題（V2-Q022、EXT-044）；code 失敗 1 題（EXT-048，已知 v0.1 fixture 問題）。
- 注意：主跑當下 code 顯示 0/11 是**判分環境問題**（本機缺 `node:24.18.0-bookworm` 映像，11 題全被回 `Candidate rejected or failed`），補跑後 10/11 才是模型成績；已拉映像（digest `sha256:5711a0d445a1…`）並記入 PITFALLS LLM100-010。

## 困難卷 v1.3（100 題，pass@1 單次）

| 模型 | 總分 | ability | code | speed | 時間 | 平均 tok/s |
|---|---:|---:|---:|---:|---:|---:|
| DeepSeek 1214＋v1.8 | 94/100 | 79/84 | 10/11 | 5/5 | 1567.3 s | 21.0 |
| **Muse Ember 1.1** | **71/100** | 55/84 | 11/11 | 5/5 | 365.1 s | 141.6 |
| DeepSeek 原版裸奔 | 70/100 | 55/84 | 10/11 | 5/5 | — | — |
| subq-savant-1.4-free | 69/100 | 53/84 | 11/11 | 5/5 | 1147.7 s | 28.5 |
| iceman-contributor-free | 60/100 | 47/84 | 8/11 | 5/5 | — | — |

- 主跑：總時間 365,063 ms、prompt 483,497、completion 51,687 tokens、平均 141.58 tok/s；逐題中位數 189.5 tok/s（19.2–346.1）。
- 失敗分類（29 題）：turn-limit 15、答案錯（semantic）10、bad-args 3、unexpected-tool 1。
  - turn-limit：R2T-04、R4T-01、R4T-03、R4T-04、R4T-05、R6T-04、R7T-05、R8T-07、HTOL-007、HTOL-011、R7T-08、R4T-08、TOL-011、R2T-01、R3T-02
  - 答案錯：HIMG-009、R3L-01、HMATH-010、R2L-05、R2T-08、HDF-002、HLOG-006、R9T-01、R9I-01、R9T-05
  - bad-args：R2T-09、R5T-05、R8T-06；unexpected-tool：TOL-012
- speed 5 題全過（32K–192K 長前綴檢索）；視覺題 6 題中 HIMG-009、R9I-01 答錯。

## 判讀

- **速度是真快**：困難卷總時間 365 秒 vs subq 1,148 秒（約 3.1×）、DeepSeek＋v1.8 1,567 秒（約 4.3×）；但平均 tok/s 為 completion tokens／總時間，含 TTFT 與工具等待，不能直接當純 decode 速率。
- **能力定位**：簡單卷已達我方調校機隊水準（102 vs 103–104）；困難卷 71 與 DeepSeek 裸奔同級、略勝上次免費模型，差距主要在多步工具鏈紀律（15 題 turn-limit），不是知識或 code（code 11/11 全過）。
- **使用建議**：適合作為快速備援／子任務模型（coding subtasks、routing、extraction、文件與圖片理解為官方定位）；多步工具鏈長任務仍應優先我方合約模板（v1.8/v9）機隊，直至官方模板紀律或我們的合約進到該模型。
- ChatGPT.app 端：2026-12-21 已用 `ocx sync --restart-codex` 同步 catalog（含 `opencode-go/muse-ember-1.1`），並完整重啟 ChatGPT.app（新 PID 11369，23:42 啟動），選單可選到 Muse Ember。

## 原始結果

- 簡單卷主跑：`v0.1/results/run-20261221-muse-ember-v01.json`
- 簡單卷 code 補跑：`v0.1/results/run-20261221-muse-ember-v01-code11.json`
- 困難卷：`v1.3/results/run-20261221-muse-ember-v13.json`
- 口徑提醒：pass@1 單次（temp 1.0、seed 42、reasoning_effort low）；分數解讀請同時看失敗分類，單跑有抖動。
