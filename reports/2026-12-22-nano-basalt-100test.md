# Mistral 5 Nano（Basalt 破解包）雙卷實測與模板後成績（2026-12-22）

## 結論

- **Basalt 原生模板**：簡單卷 **100/105**、困難卷 **70/100**（與 Mac oMLX 原生 100／71 幾乎相同，引擎差異不改變分數檔位）。
- **Basalt＋紀律模板**：困難卷 **86/100**（ability 71/84、code 10/11、speed 5/5）；逐題對照翻盤 17、退步 1（FMT-010）。模板效果在 Basalt 上同樣成立（原生 70 → 模板 86，+16），與 Mac oMLX 的 71 → 89 對應。
- **速度（5096 RTX 5090，Basalt）**：原生與模板後幾乎相同——prefill 62K 約 5.1 秒（約 11K tok/s）、decode 1024 tokens 約 4.3 秒（約 240 tok/s）、工具題 0.6 秒級；雙卷總時原生 173＋178 秒、模板後困難卷 225 秒。規則只讓工具題 prompt 增加約 170 tokens（93→263），不影響純文字速度。
- **重要發現（模板套用方式）**：Basalt 的 mistral5 模板是**引擎內建 renderer**（`serve/models/mistral5.py`，`uses_template_source=False`），**不讀 pack 的 `tokenizer/chat_template.jinja` 區段**。先前在 pack 尾端追加模板區段（patch-basalt-template.py）被引擎忽略（工具題 prompt 仍 93 tokens）；改為 patch 引擎 renderer 注入同一組規則後才生效（263 tokens）。測試結束後引擎與 pack 都已還原，5096 正式 DQ8 服務已恢復（LiteLLM 5/0 已驗證）。

## 測試條件

- 主機：5096（RTX 5090 32GB，186GB RAM），Basalt **v0.10.0**（≥0.9.0 門檻）。
- 權重：`samurai-hps/NemoChonk-Nano-95B-A7B-Uncensored-MXFP4-Basalt` 單檔 `NemoChonk-Nano-95B-A7B-Uncensored-MXFP4-MTP.basalt`（59,214,119,861 bytes），下到 `~/basalt-downloads/`；sha256 `730ca09746d05c22affc0877a7946bef930c34238cb66d5352a9773f0ddea1ed`（與 HF blob 雜湊一致，2026-12-22 驗證）。
- 測試實例：獨立 config `basalt_config.nano-test.json`（port 8081、alias `nano-95b-uncensored`、`max-context=524288`、`kv=int8`、`vision=dynamic`、MTP spec 4、max-running 2）；測前停 `basalt-8080` 正式服務，測後停止實例並恢復正式服務。
- 載入實況：52.0 GiB 權重 25–26 秒載完（cuda0 4.3 GiB＋RAM 專家 47.7 GiB），slots 2 × 524288 context。
- Runner 參數與其他模型相同：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low；ability max_tokens 2048、code 4096、speed 256。Basalt 端點無需 API key。

## 速度探針（5096, Basalt, 單請求）

| 探針 | 原生模板 | 紀律模板後 |
|---|---|---|
| 數學（12345×6789） | 1.23 s、112 completion tokens、正確 | 0.76 s、116 tokens、正確 |
| 工具呼叫 get_weather | 0.59 s、參數正確 | 1.61 s、prompt 93→263 tokens、參數正確 |
| prefill 15K（prompt 13,435） | 1.89 s | 1.95 s |
| prefill 62K（prompt 53,635） | 5.12 s | 5.10 s |
| decode 1024 tokens | 4.29 s（約 240 tok/s） | 4.35 s |

官方包 README 的 basalt-bench 數字（decode MTP on 283／447／268 tok/s、prefill 11,620 tok/s @16K）與本次探針同量級；差異來自工作負載定義。

## 簡單卷 v0.1（原生模板，pass@1 單次）

- ability **85/89**、code **10/11**、speed **5/5** = **100/105**；總時間 172,869 ms、prompt 472,368、completion 22,103、平均 127.86 tok/s、逐題中位數 141.8 tok/s。
- 失敗 5 題全為答案錯：V2-Q022、EXT-019、EXT-029、EXT-051、EXT-048（已知 fixture 題）。無 turn-limit。
- 與 Mac oMLX 原生（100/105，總時間 1,058.6 s）同分、速度約 6.1 倍差距來自平台（5090 Basalt vs M3 Ultra oMLX prefill 850 tok/s）。

## 困難卷 v1.3（原生模板，pass@1 單次）

- ability **55/84**、code **10/11**、speed **5/5** = **70/100**；總時間 178,044 ms、prompt 469,156、completion 17,624、平均 98.99 tok/s、中位數 139.3 tok/s。
- 失敗分類（30 題）：turn-limit 18、答案錯 8、bad-args 2、unexpected-tool 1、code Candidate rejected 1（R2C-02）。

## 模板套用過程（重要：pack patch 無效、引擎 patch 需知）

1. 先以 `patch-basalt-template.py` 在 pack 尾端追加 `tokenizer/chat_template.jinja` 區段（原始包本無此區段，n_sections 8→9），備份 `.hdr-bak`／`.size-bak` 已留。載入後工具題 prompt 仍為 93 tokens——**引擎忽略此區段**。
2. 解析 pack header 確認區段：tokenizer 四件套＋experts＋experts.layout＋gguf＋meta JSON（無 chat_template 字串）；引擎 binary 含硬編碼 `[TOOL_CALLS]`。
3. 查 Basalt 原始碼（`serve/models/mistral5.py`）：`render_spans` 為引擎自帶 renderer，`uses_template_source=False`（5096 本機副本與 GitHub main 一致）。模板不在 pack 內。
4. 改 patch 引擎：備份 `mistral5.py.bak-20261222-orig`，新增 `DISCIPLINE_RULES` 常數；在 `render_spans` 中——無 system 且有 tools 時於開頭插入一個 system 區塊，在既有 system 內容後追加規則（僅 tools 條件）。`py_compile` 通過（中間一次跳脫錯誤已由編譯檢查攔下並還原重打，未載入壞碼）。
5. 驗證：工具題 prompt 93→263 tokens、數學題 prompt 34 不變，工具呼叫與答案皆正確。
6. 測後清理：引擎檔案還原備份、pack header 回滾＋截斷回原始大小（59,214,119,861 bytes）、Nano 實例關閉、DQ8 正式服務重啟並實打驗證（回 42）、LiteLLM healthy 5／unhealthy 0。

## 困難卷模板後（子集 → 全卷）

- **子集**（原生 Basalt 失敗的工具相關 21 題）：**17/21 翻盤**。仍失敗：R2T-09、R8T-06（bad-args）、TOL-012（unexpected-tool）、R7T-08（答案錯）。子集 completion 僅 5,224 tokens。
- **全卷**：ability **71/84**、code **10/11**、speed **5/5** = **86/100**；總時間 224,825 ms、prompt 516,210、completion 22,157、平均 98.55 tok/s、中位數 119.8 tok/s。
- 逐題對照（vs 原生 Basalt 70）：翻盤 **17**（HOPS-004、R2T-04、R3L-01、R4T-01、R4T-03、R4T-04、R6T-04、R7T-05、R8T-03、R8T-07、HTOL-007、HTOL-011、R7T-08、R4T-08、TOL-011、R2T-01、R3T-02）；退步 1（FMT-010）；仍失敗 13（HIMG-009、R2T-09、R4T-05、TOL-012、R5T-05、R7F-01、R8T-06、HMATH-010、HDF-008、HTOL-010、IMG-006、R9I-01、R2C-02）。
- 子集與全卷的翻盤差異（R4T-05、R5T-05 子集過、全卷未過；HOPS-004、R3L-01 全卷翻盤）顯示 temp 1.0 下約 ±2 題抖動，86 分帶此不確定性。

## 對照總表

| 場景 | 簡單卷 | 困難卷 | 備註 |
|---|---:|---:|---|
| Nano Mac oMLX 原生 | 100/105 | 71/100 | 見 `2026-12-22-nano-100test.md` |
| Nano Mac oMLX＋模板 | 99/105 | 89/100 | 合併最佳 101／90 |
| **Nano Basalt 原生** | **100/105** | **70/100** | 本報告 |
| **Nano Basalt＋模板（引擎 patch）** | （未跑） | **86/100** | 本報告；簡單卷模板版未跑，預期與原生持平（Mac 經驗 −1±2） |
| Qwen DQ8＋v9（Basalt 5096） | 104/105（合併） | 94/100（合併） | 單次主跑 99／88 |

## 原始結果

- Basalt 原生：`v0.1/results/run-20261222-nano-basalt-v01.json`、`v1.3/results/run-20261222-nano-basalt-v13.json`
- Basalt 模板子集：`v1.3/results/run-20261222-nano-basalt-v13-tpl-subset21.json`
- Basalt 模板全卷：`v1.3/results/run-20261222-nano-basalt-v13-tpl.json`
- 口徑：pass@1 單次（runner 標準參數、reasoning_effort low）；速度探針為單請求量測，runner 平均 tok/s = completion ÷ 總時間（含 prefill 等待），不可與探針 generation 速率直接互比。
