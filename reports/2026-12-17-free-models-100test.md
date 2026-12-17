# OpenCode Go 免費模型：困難 100 題與簡單 105 題（2026-12-17）

## 結論

- **困難卷 v1.3（100 題）**：
  - **subq-savant-1.4-free：69/100**（ability 53/84、code 11/11、speed 5/5）。
  - **iceman-contributor-free：60/100**（ability 47/84、code 8/11、speed 5/5）。
- **簡單卷 v0.1 經典卷（105 題；repo 的簡單版是 105 rows，不是 100）**：
  - **subq-savant-1.4-free：101/105**（ability 86/89、code 10/11、speed 5/5）。
  - **iceman-contributor-free：96/105**（ability 84/89、code 7/11、speed 5/5；code 有 3 題是思考吃光 4096 預算，見「簡單卷診斷」）。
- **怎麼看這兩個分數**：
  - 簡單卷兩者都不錯：subq 101 幾乎追平調校過的機隊（Q5＋v9 103、DeepSeek 1214＋v1.8 104），也高於 DeepSeek 原版裸奔 99；iceman 96 則約等於「DeepSeek 原版裸奔扣掉 code 預算」。
  - 但換到困難卷就掉下來：subq 69（約等於 DeepSeek 原版裸奔 70）、iceman 60。差距來源是**長工具鏈紀律**：困難卷有 39 題工具題與 6 題視覺題，簡單卷只有 15 題工具題、0 題圖題。
  - **subq 明顯比 iceman 強**：困難卷同題對打，subq 單獨過 13 題、iceman 單獨過 4 題；簡單卷 subq 單獨過 8 題、iceman 單獨過 3 題。
  - **共同弱點**：純文字普通題很強（困難卷無工具無圖 34/39 與 35/39；簡單卷無工具 73/74 與 72/74），但一碰到多步工具就容易 turn-limit／bad-args／unexpected-tool；困難卷兩者各有 17／22 題 turn-limit（簡單卷只有 1 題）。
  - **iceman 不能看圖**：困難卷 6 題視覺題全部被上游以 HTTP 400 `not supported for vision` 拒絕；subq 視覺 3/6。簡單卷沒有圖題，所以 iceman 的 96 分沒有吃到視覺罰分。
  - **兩者都很吃思考預算**：主卷 `max_tokens` 是 ability 2048／code 4096。單題放寬到 8192 診斷，iceman 困難卷 3 題 code 全過（code 可到 11/11）、簡單卷 3 題 code 有 2 題全過（code 可到 9/11）；這不是主卷官方口徑，見下方診斷段。
  - **結論**：subq 在簡單／一般文字題是可用的免費備援水準，但困難多步工具仍不穩，不能當正式主力；iceman 再弱一階，且官方標記會用資料訓練、非 ZDR、不支援視覺，只適合非敏感、簡單文字用途。

## 困難卷 v1.3（100 題，pass@1 單次）

卷：`no-pit-llm-test-100/v1.3`（84 ability＋11 code＋5 speed；v1.2 修正 5 題後的版本）。

| 模型 | 總分 | ability | code | speed | 備註 |
|---|---:|---:|---:|---:|---|
| subq-savant-1.4-free | **69/100** | 53/84（63.1%） | 11/11 | 5/5 | 視覺 3/6 |
| iceman-contributor-free | **60/100** | 47/84（56.0%） | 8/11 | 5/5 | 視覺 0/6（上游不支援） |
| 對照：DeepSeek 1214 原版模板（裸奔）＋v1.3 | 70/100 | 55/84 | 10/11 | 5/5 | 2026-12-16 同卷 |
| 對照：DeepSeek 1214＋no-pit v1.8＋v1.3 | 94/100 | 79/84 | 10/11 | 5/5 | 2026-12-16 同卷，有合約 |

### 分項能力（困難卷）

| 題型（題數） | subq | iceman | DS 原版（裸奔） | DS v1.8（合約） |
|---|---:|---:|---:|---:|
| 純文字、無工具、無圖（39） | 34/39（87.2%） | 35/39（89.7%） | 33/39（84.6%） | 35/39（89.7%） |
| 工具題（39） | 16/39（41.0%） | 12/39（30.8%） | 17/39（43.6%） | 39/39（100%） |
| 視覺題（6） | 3/6 | 0/6（HTTP 400） | 5/6 | 5/6 |
| code（11） | 11/11 | 8/11 | 10/11 | 10/11 |
| speed（5） | 5/5 | 5/5 | 5/5 | 5/5 |

- 工具題 subq 過 16 題，iceman 過 12 題；扣掉圖題後的 ability 為 subq 50/78（64.1%）、iceman 47/78（60.3%）。
- 兩者都答錯的硬題包括 HOPS-004（狀態追蹤）、HMATH-010（算術），以及 R3L-01（主卷思考預算內沒答出，見診斷）。

### 失敗分類（困難卷）

| 類型 | subq（31 題失敗） | iceman（40 題失敗） |
|---|---:|---:|
| 答案錯／空白（semantic fail） | 8 | 4 |
| turn-limit（工具呼叫超過 9 輪） | 17 | 22 |
| bad-args（工具參數不符 mock） | 3 | 5 |
| unexpected-tool（叫錯工具或順序） | 3 | 0 |
| 視覺不支援（HTTP 400） | 0 | 6 |
| Incomplete answer（code 題沒回出可評分內容） | 0 | 3 |

- **subq 失敗清單（31）**
  - 答案錯（8）：HIMG-009、HOPS-004、R3L-01、HMATH-010、R2L-05、HFMT-011、IMG-006、R9I-01
  - turn-limit（17）：HTOL-014、R4T-01、R4T-03、R4T-04、R5T-05、R6T-04、R7T-05、R8T-03、R8T-07、HTOL-007、HTOL-010、HTOL-011、R7T-08、R4T-08、TOL-011、R2T-01、R3T-02
  - bad-args（3）：R2T-04、R2T-09、R8T-06
  - unexpected-tool（3）：R2T-12、R4T-05、TOL-012
- **iceman 失敗清單（40）**
  - 視覺不支援（6）：HIMG-009、R6I-01、IMG-006、IMG-008、R2I-03、R9I-01
  - 答案錯（4）：HOPS-004、R3L-01、HMATH-010、FMT-002
  - turn-limit（22）：HTOL-001、R2T-04、R2T-12、R4T-01、R4T-03、R4T-04、R4T-05、R6T-04、R7T-05、R8T-03、R8T-05、R8T-07、R3T-04、HTOL-007、HTOL-011、R7T-08、R4T-08、TOL-011、R2T-01、R3T-02、R8T-01、R9T-02
  - bad-args（5）：HTOL-014、R2T-09、R5T-05、R8T-06、R8T-09
  - code Incomplete answer（3）：R2C-02、HCOD-001、R5C-02

### 逐題對打（困難卷）

- 兩者都 PASS：56 題
- 只有 subq PASS：13 題（FMT-002、HCOD-001、HTOL-001、IMG-008、R2C-02、R2I-03、R3T-04、R5C-02、R6I-01、R8T-01、R8T-05、R8T-09、R9T-02）
- 只有 iceman PASS：4 題（HFMT-011、HTOL-010、R2L-05、TOL-012）

### 困難卷思考預算診斷（非主卷口徑）

主卷的 `max_tokens` 依原 runner：ability 2048、code 4096、speed 256。針對因輸出預算疑似不足而失敗的題目，單獨用 `max_tokens: 8192` 重跑一次（其餘參數相同、temp 1.0 seed 42）：

- **iceman code 3 題全過**：R2C-02（5/5，reasoning 2,377 tok）、HCOD-001（6/6，reasoning 2,806 tok）、R5C-02（6/6，reasoning 4,173 tok）；`finish_reason: stop`。因此 iceman 的 code 能力在預算足夠時是 11/11，主卷 8/11 是 4096 預算限制。
- **R3L-01 兩者都過**（subq reasoning 6,156 tok／iceman 6,894 tok），主卷 2048 下兩者都因思考吃光而沒答出。
- **subq 的 R2L-05 仍失敗**：8192 全被 reasoning 吃光（`finish_reason: length`，content 空）；HOPS-004、HMATH-010、HFMT-011 仍答錯。
- **iceman 的 HOPS-004、HMATH-010、FMT-002 仍答錯**。
- 僅供判讀，不計入主卷分數；若把上述診斷通過的題目算進去，subq 約 70/100、iceman 約 64/100，仍遠低於 DeepSeek 1214＋v1.8 的 94/100。

## 簡單卷 v0.1 經典卷（105 題，pass@1 單次）

卷：`no-pit-llm-test-100/v0.1`（ability 89＋code 11＋speed 5；無視覺題，工具題 15 題；repo 的簡單版為 105 rows）。

| 模型 | 總分 | ability | code | speed | 備註 |
|---|---:|---:|---:|---:|---|
| subq-savant-1.4-free | **101/105（96.2%）** | 86/89 | 10/11 | 5/5 | 無圖題；code 1 題為 EXT-048 已知 fixture |
| iceman-contributor-free | **96/105（91.4%）** | 84/89 | 7/11 | 5/5 | code 3 題 Incomplete answer（4096 預算） |
| 對照：DeepSeek 1214 原版模板（裸奔） | 99/105 | 84/89 | 10/11 | 5/5 | 2026-12-16 同卷 |
| 對照：DeepSeek 1214＋no-pit v1.8 | 104/105 | 89/89 | 10/11 | 5/5 | 2026-12-16 同卷 |
| 對照：Q5＋v9 | 103/105 | 88/89 | 10/11 | 5/5 | 2026-12-15 同卷 |
| 對照：Q5 裸奔 | 76/105 | 62/89 | 9/11 | 5/5 | 2026-12-15 同卷 |

### 分項能力（簡單卷）

| 題型（題數） | subq | iceman | DS 原版（裸奔） | DS v1.8 | Q5＋v9 |
|---|---:|---:|---:|---:|---:|
| 無工具純文字（74） | 73/74（98.6%） | 72/74（97.3%） | 72/74 | 74/74 | 74/74 |
| 工具題（15） | 13/15（86.7%） | 12/15（80.0%） | 12/15 | 15/15 | 14/15 |
| code（11） | 10/11 | 7/11 | 10/11 | 10/11 | 10/11 |
| speed（5） | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |

- 簡單卷 iceman 的能力分布和 DeepSeek 原版裸奔幾乎相同（ability 84/89、plain 72/74、tool 12/15）；差別是 code 少 3 題（思考預算）。
- subq 的簡單卷分數落在「已調校機隊」附近：比 DeepSeek 原版裸奔高 2 分、比 Q5＋v9 低 2 分、比 DS＋v1.8 低 3 分。

### 失敗分類（簡單卷）

| 類型 | subq（4 題失敗） | iceman（9 題失敗） |
|---|---:|---:|
| 答案錯（semantic fail；含 EXT-048 code tests 未過） | 3（能力 2＋code 1） | 3（能力） |
| turn-limit | 1 | 1 |
| bad-args | 0 | 1 |
| code Incomplete answer（沒回出可評分內容） | 0 | 3 |
| code Candidate rejected or failed（測試未過） | 0 | 1（EXT-047） |

- **subq 失敗清單（4）**：EXT-054（能力答案錯）、EXT-028（能力答案錯）、EXT-036（turn-limit）、EXT-048（code 測試未過；已知 v0.1 fixture 問題，DS＋v1.8 同題也失敗）。
- **iceman 失敗清單（9）**：
  - 能力：EXT-005、EXT-026、EXT-033（答案錯）；EXT-039（turn-limit）；EXT-046（bad-args）
  - code：EXT-038、EXT-041、EXT-048（Incomplete answer）；EXT-047（Candidate rejected or failed）
- 逐題對打：兩者都過 93 題；只有 subq 過 8 題（EXT-005、EXT-026、EXT-033、EXT-038、EXT-039、EXT-041、EXT-046、EXT-047）；只有 iceman 過 3 題（EXT-028、EXT-036、EXT-054）；兩者都沒過 1 題（EXT-048）。

### 簡單卷思考預算診斷（非主卷口徑）

iceman 簡單卷 3 題 code Incomplete answer 用 `max_tokens: 8192` 單獨重跑：

- EXT-038：7/7 PASS（reasoning 5,127 tok）
- EXT-041：7/7 PASS（reasoning 2,978 tok）
- EXT-048：3/9 仍 FAIL（reasoning 4,247 tok；此題為 v0.1 已知 fixture 問題，DS＋v1.8 也失敗）
- 因此 iceman 簡單卷若給到 8192 code 預算，可再加 2 題，約 **98/105**；仍低於 subq 101/105。僅供判讀，不計入主卷分數。

## 速度與穩定性

| 指標 | subq（困難 v1.3） | iceman（困難 v1.3） | subq（簡單 v0.1） | iceman（簡單 v0.1） |
|---|---:|---:|---:|---:|
| 模型請求時間合計（`total_ms`） | 1,147,667 ms（約 19 分） | 1,031,349 ms（約 17 分） | 800,698 ms（約 13 分） | 1,020,422 ms（約 17 分） |
| ability 中位／最長 | 6.48s／55.68s | 5.99s／30.92s | 4.58s／16.63s | 5.13s／31.24s |
| code 中位／最長 | 14.75s／99.14s | 43.35s／68.22s | 23.44s／50.62s | 30.44s／70.12s |
| completion tokens | 32,741 | 36,911 | 22,578 | 40,191 |
| `summary.avg_tokens_per_sec` | 28.53（ability 25.86） | 35.79（ability 35.39） | 28.20（ability 28.35） | 39.39（ability 44.41） |
| speed 5 題 | 5/5 | 5/5 | 5/5 | 5/5 |
| 重試 | 0 次 | 1 次 HTTP 429（退避後成功） | 0 次 | 4 次 HTTP 429（全部退避後成功） |

- 兩個卷、兩個模型都採序列（每個模型一次一個請求），兩模型同時各跑一條；困難卷約 17:37–17:57 CST，簡單卷約 18:13–18:30 CST。
- 免費端點偶爾回 HTTP 429 `The inference service is overloaded`，本次全部靠 2 秒起的指數退避重試成功；總共 5 次（都在 iceman）。
- speed 題的 prompt tokens 實際約 24K–147K（runner 依 `target/42.08` 估記錄數，非精確目標 token 數），全部命中可答；因免費端點有快取與雲端排程，prefill 數字只記在原始 JSON，不當本地 prefill 基準。

## 條件與限制

- **題庫**：困難卷（100 題）為 `v1.3/`；簡單卷（經典卷 105 題）為 `v0.1/`。全部 pass@1 單次，temp 1.0、top_p 0.95、seed 42、`reasoning_effort: low`；`max_tokens` ability 2048、code 4096、speed 256。
- **端點**：兩個模型都透過環境變數 `BENCH_API_KEY` 直接呼叫 OpenCode Go 上游 `https://opencode.ai/inference/go/openai/v1/chat/completions`；金鑰未寫入任何檔案或報告。
- **參數差異（重要）**：OpenCode Go 閘道拒絕 `top_k`（HTTP 400：`top_k: cannot be represented by openai-responses`），所以兩個模型的請求都**省略 top_k**；其餘參數與原 runner 相同。為配合上游另加 `User-Agent` 與 `x-opencode-session` header，並對 429／5xx／網路錯誤做指數退避重試。
- **沒有注入模板**：兩個模型都是裸 API 呼叫（題面原樣送出，無 no-pit v1.8 合約），所以與表中「DS 原版裸奔」同層比較；沒有測「套模板後」的分數。
- **簡單卷限制**：簡單卷沒有視覺題、工具題只有 15 題（困難卷 39 題與 6 題圖題），所以簡單卷高分不代表困難多步工具可靠；EXT-048 是 v0.1 已知 fixture 問題（DS＋v1.8 也失敗，Q5＋v9 失敗的兩題之一）。
- **輸出格式**：依原 runner 對訊息結構的處理；iceman 的 `reasoning_content` 與 subq 的 reason 欄位都只計入 usage，不影響判分。
- 單次 pass@1、temp 1.0；±2 題抖動不可排除，未跑 pass@3。
- 免費模型本身限制：兩個都是 OpenCode Go 的限時免費模型、需 Go 訂閱；iceman 標記 `training: true`、非 ZDR；subq 為 beta 且保留請求防濫用。不要把敏感資料送進去。
- code 題以 Docker `node:24.18.0-bookworm` 判分。

## 檔案與驗證

- 困難卷原始結果：
  - `v1.3/results/run-20261217-free-subq-v13.json`（sha256 `04a4cf4c0361609936c73a301977e6000699e1615176b434ec42cedd84d7d6f0`）
  - `v1.3/results/run-20261217-free-iceman-v13.json`（sha256 `08be28fb49e8fc3e6e86f1e2e1e22e9cb5fbb3f5d189813c3625c0357ab1f1e9`）
- 簡單卷原始結果：
  - `v0.1/results/run-20261217-free-subq-v01.json`（sha256 `6ee8285166a78bdad668b1b4a7b94d51618cf745acd6cb0bea16dacfad271a73`）
  - `v0.1/results/run-20261217-free-iceman-v01.json`（sha256 `a2f4397f599df708ede39efe9c7a906690e4bde975f964c459756cb97607495f`）
- 四份結果 JSON 都通過 JSON 驗證、rows 與 unique ids 相符（困難 100、簡單 105）；`tools/summarize.py` 可讀，pass 與 runner 一致。
- 工作檔與診斷 log 留在本機、未入庫；本報告位於 `reports/2026-12-17-free-models-100test.md`。
