# 實測紀錄（核對日期：2026-12-06）

只記「跑出來的」，不寫推測。每次跑完把 JSON 放 `results/`，這裡記摘要。

## 2026-12-06 21:38 — 5060-qwen4（現行卷，pass@1）

- 環境：basalt 0.6.2、ctx 524288、v1.2 合約、temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low。
- 分數：**68/100 rows**（ability 55/84＋code 8/11＋speed 5/5）。
- 耗時：265.9 秒（74 個有 `ms` 的列）；completion 11,189 tokens；平均 42.08 tok/s。
- 速度 prefill：32K 4,204／64K 4,462／128K 4,304／160K 4,293／192K 4,125 t/s。
- 失敗 32 題，錯誤分類：
  - `bad-args` 9：HTOL-014、R2T-04、R2T-09、R4T-01、R4T-04、R4T-05、R8T-03、R8T-07、HTOL-010。
  - `unexpected-tool` 5：HTOL-001、HTOL-005、TOL-012、R5T-05、R8T-09。
  - `turn-limit` 1：R2T-12。
  - 語意／格式 17：HIMG-009、HOPS-004、R6I-01、LOG-003、HMATH-010、R2L-05、R3T-04、HDF-017、HFMT-011、IMG-006、R5L-01、R3F-04、R9T-02、R9I-01、R2C-01、R2C-02、R9C-02。
- 備註：本輪 ability 列只記 completion tokens，prompt tokens 未捕捉；新版 runner 已補齊。

## 2026-12-06 22:12 — 5060-qwen4（同卷裸考，無合約，pass@1）

- 環境：同上一輪，但 encoder 還原成無合約（git HEAD），重啟後跑同一份 100 題。
- 分數：**61/100 rows**（ability 51/84＋code 8/11＋speed 2/5）。
- 耗時：266.1 秒；completion 13,251 tokens；平均 49.8 tok/s。
- 對照：有合約 68/100 → 裸考 61/100，差 **+7**；17 題翻紅、10 題翻黑。
- 直接效果：speed 2/5→5/5（無合約時 JSON 被包或加前言，needle 比對失敗）。
- 備註：跑完已把 v1.2 貼回 5060 並重啟，伺服器未留在裸考狀態。
- v0.1（2026-12-06，同 v1.2 合約）：64/100 rows（ability 53/86＋code 6/9＋speed 5/5）；見 `v0.1/`。

## 歷史：2026-12-06 首跑（舊 95 內容卷）

- 分數：61/100 rows（ability 49/84＋code 7/11＋speed 5/5）。
- 與現行卷不可直接比：中間修了 2 個設計錯題與 7 個 mock／題面 bug。

## 逐題時間與吞吐（`tools/summarize.py`）

每題記 `ms`、`prompt_tokens`、`completion_tokens`、`tokens_per_sec`；最後印總計、平均、最快、最慢。

- v1.2（21:38）：69 個有時間的列，平均 **62.68 tok/s**；最快 R3L-01（185.04 tok/s，ms=8371）；最慢 R2T-10（3.86 tok/s，ms=2072，completion 僅 8——固定延遲主導，tok/s 會被小輸出拉低）。
- 裸考（22:12）：59 個有時間的列，平均 **94.04 tok/s**；最快 HLOG-009（201.24 tok/s）；最慢 HTOL-001（2.47 tok/s）。
- 注意：這個 tok/s 混了多輪工具來回＋思考時間，不是純 decode 速度；兩個平均的分母列集合不同，不可直接比快慢。純吞吐看速度題的 prefill_tps。

## 判讀原則

- 單次 FAIL 不等於能力不足；temp 1.0 會飄，官方口徑 pass@3。
- code 題失敗先看是不是包了 Markdown 圍欄（extractCode fallback 已處理）。
- 工具題失敗先看 mock 位置與題面順序是否一致（見 PITFALLS LLM100-001～005）。

## 2026-12-07 — Strata uncensored（跨引擎對照，非本 repo 常駐模型）

- 受測 `qwen4-35b-a3b-uncensored-ad-iq4_xs`（Jimesarrice IQ4_XS），Strata 0.2.28／engine 0.1.75.1，5060 Ti 16G，ctx 524288。
- v0.1 經典卷：**62/105**（ability 52/89＋code 6/11＋speed 4/5）；LLM-Test-100：**57/100**（45/84＋8/11＋4/5）。
- 43 個 FAIL 中 22 個為 `turn-limit`（一輪多個 tool call，實測 HTOL-014 吐 lookup_user＋get_stock）。
- 判分器修正：Docker 映像 `node:24.18.0-bookworm` 補回；`__future__` 加入 import 白名單（僅增不減）。
- 完整報告：`reports/2026-12-07-strata-uncensored-5060.md`。

## 2026-12-07 — Strata Loop 開／關 A/B（四場）

同一顆 uncensored（Jimesarrice IQ4_XS）、同參數，只差 `--loop-adapter Qwen4-35B-A3B-Loop.safetensors --loop-passes 2 --loop-coda universal`。

| 卷 | Loop 關 | Loop 開 | 差異 |
|---|---|---|---|
| v0.1 經典（89＋11＋5） | 62/105（52/89＋6/11＋4/5） | 62/105（52/89＋6/11＋4/5） | 0 |
| v1.2（95＋5） | 57/100（45/84＋8/11＋4/5） | 59/100（47/84＋7/11＋5/5） | +2（翻紅 9／翻黑 7＝噪聲） |

速度：
- prefill 3.17–3.21K → 1.93–2.21K t/s（−34%）
- decode 125.0–126.1 → 83.4–87.2 tok/s（−33%）
- 整場耗時 +38%（v0.1）／+47%（v1.2）

結論：Loop 在這顆 abliterated 重打包上純虧（速度 1/3、分數不動）。adapter 對官方模型訓練，34 個投影已被 Heretic 改動，配對不上。建議保持關；要驗 Loop 真價值需官方包。

結果檔：`results/run-20261207-v12-strata-unc{,-loop}.json`、`v0.1/results/run-20261207-v01-strata-unc{,-loop}.json`
報告：`reports/2026-12-07-strata-loop-ab.md`

## 2026-12-07 — 破解版（uncensored）在 Strata 的三組觀察

三組設定 × 兩份卷，全部同一顆 `qwen4-35b-a3b-uncensored-ad-iq4_xs`：

| 設定 | v0.1（105） | v1.2（100） |
|---|---|---|
| ① 原始（無合約、Loop 關） | 62（ability 52/89） | 57（ability 45/84） |
| ② 開 Loop | 62（52/89） | 59（47/84） |
| ③ v1.3 模板（Loop 關） | **95（85/89）** | **79（66/84）** |

- v1.3 翻紅／翻黑：基本版 36／3、困難版 24／2。
- 失敗結構：基本版語意錯 39→7；困難版 turn-limit 22→1。
- Loop：分數不動、prefill −34%、decode −33%、耗時 +38~47% → 對 abliterated 重打包無效。
- 報告：`reports/2026-12-07-uncensored-strata-observation.md`

## 2026-12-15 — UD-Q5_K_XL（5090 .26，pass@1）

- 環境：Strata 0.2.30／engine 0.1.73，ctx 524288＋MTP＋trio；temp 1.0、top_p 0.95、top_k 20、seed 42；v9＝strict-v9＋三旗。
- v0.1：裸奔 76（62/89＋9/11＋5/5）→ ＋v9 **103**（88/89＋10/11＋5/5）。殘留 2：EXT-036（語義／格式）、EXT-048（code）。
- v1.2：裸奔 65（52/84＋8/11＋5/5）→ ＋v9 **87**（73/84＋9/11＋5/5）。殘留 13：語義／格式 8、bad-args 1（R2T-04）、unexpected-tool 2（R4T-05、TOL-012）、code 2（R2C-01、R9C-02）。
- 對照（12/11，UD-Q4_K_XL）：裸奔 74／64 → ＋v9 101／88。同模板對打 v0.1 ＋2、v1.2 −1，噪聲範圍；模板提升跨精度一致。
- 速度：同卡 5094 v1.2＋v9，192K ms 31,422（Q5）vs 45,468（Q4）；decode 中位 26 vs 23 tok/s。SPD 有 cache 水份，見報告。
- 報告：`reports/2026-12-15-q5-vs-q4-100test.md`。

## 2026-12-16 — DeepSeek 1214 oQ2.5h（Mac Studio 512G／oMLX 0.8.6rc2）雙卷實測

- 環境：DeepSeek-V4.1-Flash-1214-oQ2.5h-ngram-mtp（422G；KV4／MTP depth 8／512K／engram SSD offload），temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low。
- 裸奔（無合約）：v1.2 困難版 66/100（ability 53/84＋code 8/11＋speed 5/5；turn-limit 18）；v0.1 簡單版 99/105（ability 84/89＋code 10/11＋speed 5/5）。
- 加 no-pit-deepseek v1.7 合約後：v1.2 **87/100**（ability 74/84＋code 8/11＋speed 5/5；turn-limit 18→0）；v0.1 **103/105**（ability 88/89＋code 10/11＋speed 5/5）。
- 殘留：v1.2 語義 10、工具 2（TOL-012、HTOL-010）、grader 候選失敗 1（R2C-02）；其中含題目／grader 瑕疵（見 v1.3 修正）。
- 結果檔：`results/run-20261216-ds1214-v12.json`、`run-20261216-ds1214-v01.json`（裸奔）；`run-20261216-ds1214-v17-v12.json`、`run-20261216-ds1214-v17-v01.json`（v1.7 後）。
- 報告：`reports/2026-12-16-ds1214-100test-baseline.md`、`reports/2026-12-16-ds1214-v17-100test.md`。
- 後續：v1.8 補 7 條規則、v1.3 題庫修正 5 題見 `reports/2026-12-16-ds1214-v18-bench-v13.md`。

## 2026-12-16 — DeepSeek 1214＋v1.8 四格全卷對照

- 環境：Mac Studio M3 Ultra 512G／oMLX 0.8.6rc2／DeepSeek-V4.1-Flash-1214-oQ2.5h-ngram-mtp（422G、KV4、MTP depth 8、512K、Engram SSD offload）；temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low、thinking budget 2048；pass@1 單次。
- 模板：原版＝oMLX 內建 `deepseek_v41` Python encoder；v1.8＝v1.6 合約＋7 條規則（no-pit-deepseek v1.8，encoder check 5＋7 項全綠）。
- 四格：原版＋v0.1 **99/105**（ability 84／code 10／speed 5）；原版＋v1.3 **70/100**（55／10／5，turn-limit 20＋ok-sem 8＋bad-args 2）；v1.8＋v0.1 **104/105**（89／10／5，只掛 EXT-048）；v1.8＋v1.3 **94/100**（79／10／5，只掛 HOPS-004、R3L-01、R2L-05、HMATH-010、R9I-01、R2C-02）。
- 結果檔：`results/run-20261216-ds1214-v13-original.json`、`run-20261216-ds1214-v18-v01.json`、`run-20261216-ds1214-v18-v13.json`（原版 v0.1 為 `run-20261216-ds1214-v01.json`）。
- 報告：`reports/2026-12-16-ds1214-v18-four-grid.md`。還原：跑完原版已還原 v1.8 encoder，check 全綠、模型重載、JSON-only 冒煙過。

## 2026-12-16 — v1.3 題庫修正（5 題瑕疵）

- 範圍：v1.2（100 題）5 題；其餘 95 題原樣。新目錄 `v1.3/`（自包含 cases/harness/images/runner）。
- 修法：HTOL-005 佔位符題面改 JSON boolean；HTOL-010 `query_db` 表名描述＋enum `user`；HDF-008 改 official NATO、ref `Alfa/Bravo/Charlie`；R2C-01 題面移除 `-> float`、奇數 int 偶數 float、測資 `[[0,0],[0]]`；R9C-02 空串回整數 0、測資非整數均值。
- 驗證：`v1.3/runner/run.mjs --dry` 通過；R2C-01 ref 6/6、R9C-02 ref 5/5（Docker grader）；DeepSeek 1214＋no-pit-deepseek v1.8 重測 5 題 **5/5 PASS**（`v1.3/results/retest-v13-5q.json`，單次、temp 1.0 seed 42）。

## 2026-12-17 — OpenCode Go 免費模型雙卷裸考（subq-savant-1.4-free／iceman-contributor-free）

- 環境：OpenCode Go 上游 `/v1/chat/completions`（兩個限時免費模型）；裸考（無模板）、pass@1 單次、temp 1.0／top_p 0.95／seed 42／reasoning_effort low；max_tokens ability 2048／code 4096／speed 256。閘道拒收 top_k 故省略；加 `User-Agent` 與 `x-opencode-session`，429／5xx 指數退避（iceman 共 5 次 429 皆重試成功）。
- subq-savant-1.4-free：困難 v1.3 **69/100**（ability 53/84＋code 11/11＋speed 5/5；turn-limit 17、語義錯 8、bad-args 3、工具錯 3、視覺 3/6）；簡單 v0.1 **101/105**（86/89＋10/11＋5/5；失敗 EXT-054、EXT-028、EXT-036、EXT-048）。
- iceman-contributor-free：困難 v1.3 **60/100**（47/84＋8/11＋5/5；視覺 0/6 全 400、turn-limit 22、語義錯 4、bad-args 5、code Incomplete 3）；簡單 v0.1 **96/105**（84/89＋7/11＋5/5；能力 5 題＋code 4 題）。
- 對照（同卷）：困難 v1.3 DeepSeek 1214 原版裸奔 70、v1.8 94；簡單 v0.1 DS 原版裸奔 99、v1.8 104、Q5＋v9 103、Q5 裸奔 76。
- 診斷（非主卷口徑）：max_tokens 8192 單題重跑，iceman 困難 3 題 code 全過（可到 11/11）＋R3L-01 過、簡單 EXT-038／EXT-041 全過（EXT-048 仍敗）；subq R3L-01 過、R2L-05 仍吃滿 8192 空回應。
- 結果檔：`v1.3/results/run-20261217-free-{subq,iceman}-v13.json`、`v0.1/results/run-20261217-free-{subq,iceman}-v01.json`。
- 報告：`reports/2026-12-17-free-models-100test.md`。

## 2026-12-20 — 5096 Basalt DQ6_K（官方 NVFP4-DQ6_K＋strict-v9 模板＋ESP，pass@1）

- 環境：Basalt v0.10.0（commit a4cfc94f79），5096 RTX 5090 32GB＋Ryzen 5 7500F＋188GiB RAM，Qwen3.8-FN-NVFP4-DQ6_K.basalt（官方原版權重，patch strict-v9 後 131,684,400,380 bytes）＋ESP cvec（layers 4–44，project，per-layer）；ctx 524288、kv int8、kv-resident 32768、vision dynamic、max-running 1、spec 8；測試期間已移出 LiteLLM pool。
- 採樣：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low；max_tokens 8192（v0.1 runner 目前工作樹；code 8192）。
- 簡單版 v0.1：**102/105**（ability 87/89＋code 10/11＋speed 5/5）。失敗：EXT-036、EXT-044（格式判定）、EXT-048（code）。首次執行缺 Docker image `node:24.18.0-bookworm`，code 11 題全被 grader 拒絕（環境問題）；`docker pull` 後以相同參數重問 code（10/11 PASS）並合併。原始缺圖版：`v0.1/results/run-20261220-5096-basalt-dq6k-v01.nodocker.json`；code 重測：`v0.1/results/run-20261220-5096-basalt-dq6k-v01-code.json`；合併最終：`v0.1/results/run-20261220-5096-basalt-dq6k-v01.json`。
- 困難版 v1.3：**90/100**（ability 74/84＋code 11/11＋speed 5/5）。工具 37/39（TOL-012、HTOL-010 unexpected-tool）；視覺 3/6（HIMG-009、IMG-006、R9I-01 語義錯）；其他失敗：HMATH-010、R2L-05、HFMT-011、R9F-01（語義）、HDF-008（格式）。結果檔：`v1.3/results/run-20261220-5096-basalt-dq6k-v13.json`。
- 速度：v0.1 全卷 357.5s、prompt 680,394／completion 32,174、平均 90.0 tok/s、ability 中位 98.8 tok/s（38.4–183.7）；v1.3 全卷 416.0s、prompt 832,991／completion 35,668、平均 85.75 tok/s、ability 中位 82.7 tok/s（34.9–252.4）。SPD prefill（32K→192K）：v0.1 5,755／8,636／16,058／20,013／24,031 ms（5,606→8,109 tok/s）；v1.3 5,225／8,508／15,953／19,980／24,018 ms（6,174→8,113 tok/s）；兩卷 SPD 全 PASS。
- 報告：`reports/2026-12-20-5096-basalt-dq6k-100test.md`。備註：v0.1 102/105 與 5094 Strata Q5＋v9 的 103/105（無 ESP）相差 1 分，屬 temp 1.0 單跑噪聲；v1.2 舊卷 Q5＋v9 87/100 與 v1.3 修正卷不可直接比。

## 2026-12-20 — 5096 Basalt DQ8（官方 NVFP4-DQ8＋strict-v9 模板＋ESP；最佳合併）

- 環境：Basalt v0.10.0（commit a4cfc94f79），5096 RTX 5090 32GB＋Ryzen 5 7500F＋188GiB RAM，Qwen3.8-FN-NVFP4-DQ8.basalt（官方原版權重，patch strict-v9 後 132,368,071,932 bytes）＋ESP cvec（layers 4–44，project，per-layer）；ctx 524288、kv int8、kv-resident 32768、vision dynamic、max-running 1、spec 8；測試期間不在 LiteLLM pool。
- 引擎載入：loaded 85.5GiB（cuda0 27.7GiB＋RAM 57.8GiB，0 SSD）、40.8s。
- 採樣：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low；原始完整單次 pass@1，另對原始失敗 18 列各重測 1 次，每題取較佳（選擇性重測合併，非全卷 pass@3）。
- **最佳合併**：簡單版 v0.1 **104/105**（ability 89/89＋code 10/11＋speed 5/5；原始單次 99/105）、困難版 v1.3 **94/100**（ability 78/84＋code 11/11＋speed 5/5；原始單次 88/100）。
- 重測明細：18 列中 11 列轉 PASS、7 列仍 FAIL。v0.1：EXT-001／EXT-021／EXT-030／EXT-035／SPD-128000 轉 PASS，EXT-048（code）仍 FAIL。v1.3：R4T-01／TOL-012／IMG-006／R9I-01／R9F-01／SPD-160000 轉 PASS，HIMG-009、HOPS-004、HMATH-010、HDF-002、HDF-008、HFMT-011 仍 FAIL。最佳合併後工具 39/39、視覺 5/6。
- 速度（原始完整單次）：v0.1 全卷 363.6s、prompt 680,394／completion 33,293、平均 91.55 tok/s、ability weighted 106.2／中位 101.37 tok/s；v1.3 全卷 410.3s、prompt 824,501／completion 34,072、平均 83.04 tok/s、ability weighted 97.5／中位 79.68 tok/s。SPD prefill（32K→192K）：v0.1 5,315／7,785／14,503／18,159／21,557 ms（6,070→9,040 tok/s）；v1.3 4,847／7,710／14,515／17,994／21,611 ms（6,656→9,017 tok/s）。
- 對照 DQ6_K（僅原始單次 102/105、90/100）：DQ8 最佳合併為 +2／+4，原始單次為 -3／-2；decode 略慢、SPD prefill 約快 10–11%；DQ6_K 未重測，口徑不同。
- 對照先前 Q5（5094 Strata，2026-12-15 單次）：Q5＋v9 v0.1 103/105、Q5 裸奔 76/105；DQ8 最佳合併 104/105（原始單次 99/105），僅比 Q5＋v9 多過 EXT-036，兩者都掛 EXT-048。困難卷 Q5 舊成績是 v1.2 87/100（裸奔 65/100），與 DQ8 v1.3 不同卷，不可直接加減分。
- 結果檔：原始 `v0.1/results/run-20261220-5096-basalt-dq8-v01.json`、`v1.3/results/run-20261220-5096-basalt-dq8-v13.json`；重測 `v0.1/results/run-20261220-5096-basalt-dq8-v01-retest.json`、`v1.3/results/run-20261220-5096-basalt-dq8-v13-retest.json`。
- 報告：`reports/2026-12-20-5096-basalt-dq8-100test.md`。
