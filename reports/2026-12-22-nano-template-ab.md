# Mistral 5 Nano 模板 A/B：原生外殼＋紀律規則（2026-12-22）

## 結論

- **困難卷 v1.3：71/100 → 89/100（+18）**，逐題對照 0 退步。能力 57/84 → **74/84**、code 9/11 → **10/11**、speed 5/5 不變。
- 簡單卷 v0.1：100/105 → 99/105（−1，EXT-031，屬 temp 抖動；工具題本來就幾乎全過，模板沒發揮空間）。
- **合併最佳（失敗題重測，2026-12-22 後續）**：困難卷 89 → **90/100**（＋R3T-02）、簡單卷 99 → **101/105**（＋EXT-021、EXT-031）；與 Qwen DQ8＋v9 合併最佳（94/100、104/105）差 3–4 題。詳見下方「失敗題重測」一節。
- 子集先行驗證（原生模板全滅的 20 題工具題）：**16/20 翻盤**，其中 turn-limit 15 題全數翻盤；全卷複測時 R4T-04、R3T-02 又失敗（bad-args／turn-limit），顯示 temp 1.0 下約 ±2 題抖動。
- 模板改法（重點）：**不動原生外殼**（`[THINK]...[/THINK]`、`[TOOL_CALLS]名稱[ARGS]參數`、`[MODEL_SETTINGS]` effort 注入），只在有 tools 時於 `[SYSTEM_PROMPT]` 內注入 6 條紀律規則；無 system 訊息時自動補一個 system 區塊；無工具的純文字對話完全不注入。

## 模板設計

套用對象：`dsif2012/NemoChonk-Nano-95B-A7B-Uncensored-oQ4e-mtp`：
- 備份：`tokenizer_config.json.bak-20261222-orig`、`chat_template.jinja.bak-20261222-orig`（原 3,789 bytes）。
- 新版：**5,717 bytes**，同步寫入 `tokenizer_config.json` 的 `chat_template` key（oMLX 實際讀取處）與 `chat_template.jinja`。
- 注入邏輯（Jinja）：先掃描 messages 判斷有無 system；有 tools 且無 system 時，在主迴圈前插入 `[SYSTEM_PROMPT]\n<規則>\n[/SYSTEM_PROMPT]`；有 system 時在內容後、`[/SYSTEM_PROMPT]` 前追加規則。渲染已用 jinja2 在地驗證三種情境（無 system＋tools、有 system＋tools、純文字無 tools）與 assistant 工具輪歷史（`[TOOL_CALLS]` 仍正確輸出）。
- 規則原文（英文，6 條）：一次只呼叫一個工具並等待結果；參數逐字照抄來源、不得改名／翻譯／重排／捏造；只用 `[AVAILABLE_TOOLS]` 列出的工具與參數名；工具呼叫只用原生 `[TOOL_CALLS]` 格式、不得用散文描述呼叫、不得把 `[THINK]` 塊或內部標記寫進正文；缺值先問用戶不要猜；結果足夠時直接以最終文字回答並停止呼叫工具。

## A/B 數據

### 子集（原生全滅 20 題：turn-limit 15＋bad-args 4＋unexpected-tool 1）

- 新模板：**16/20 PASS**（ability 16）。turn-limit 15/15 全過；bad-args 僅 R8T-07 過；TOL-012 仍 unexpected-tool。
- 子集 completion 僅 4,017 tokens（紀律規則讓模型早停手、不再 9 輪空轉）。

### 困難卷 v1.3 全卷（新模板）

- ability **74/84**、code **10/11**、speed **5/5** = **89/100**；總時間 528,686 ms、prompt 522,325、completion 25,537。
- 逐題對照（vs 原生 71）：翻盤 **18** 題（HTOL-014、R2T-04、R4T-01、R4T-03、R4T-05、R5T-05、R6T-04、R7T-05、R8T-07、HDF-017、HTOL-007、HTOL-011、R7T-08、R4T-08、TOL-011、R2T-01、R9I-01、R2C-03）；**退步 0 題**。
- 仍失敗 11 題：bad-args R2T-09、R4T-04、R8T-06；unexpected-tool TOL-012；turn-limit R3T-02；答案錯 R3L-01、R7F-01、HMATH-010、R2L-05、IMG-006、R2C-02。
- 抖動註記：子集通過但全卷未過者 R4T-04（bad-args）、R3T-02（turn-limit）；反之 HTOL-014 子集未過、全卷通過。單跑 pass@1 讀分請保留 ±2 題不確定性。

### 簡單卷 v0.1 全卷（新模板）

- ability **84/89**、code **10/11**、speed **5/5** = **99/105**；261,022 ms（速度題吃前綴快取，時間不可與原生冷跑 1,058,623 ms 直接比）。
- 逐題對照：翻盤 0、退步 1（EXT-031）、仍失敗 EXT-019、EXT-021、EXT-030、EXT-036、EXT-048。EXT-036（原生唯一 turn-limit）在簡單卷未翻盤。

## 判讀

- 模板效果集中在**多步工具鏈收尾紀律**（turn-limit 幾乎全清），與 Qwen strict-v9 當年的經驗同方向；但 Nano 原生格式服從本來就比 Qwen 裸奔好，故簡單卷無增益、困難卷 +18 而非 Qwen 的 +24。
- 答案錯類失敗（知識／推理）模板無法修；bad-args 仍剩 3 題，屬參數層細節（值格式／鍵名），後續可針對失敗樣本再收緊規則文字，但邊際效益遞減。
- Basalt 路徑同理可套用：官方 pack 內建原生格式，紀律規則應以 pack 尾端同名區段 patch 方式注入（保留 `[THINK]`／`[TOOL_CALLS]` 外殼），並以同套子集先驗證再測全卷。

## 失敗題重測與合併最佳（2026-12-22 後續）

方法：比照 DQ8 合併最佳口徑，以同一紀律模板重跑主跑失敗題（`run-subset.mjs`＋`ONLY_IDS`，其餘參數相同），合併最佳 = 主跑通過 ＋ 重測翻盤。

- 困難卷 v1.3：重測 11 題（R2T-09、R3L-01、R4T-04、TOL-012、R7F-01、R8T-06、HMATH-010、R2L-05、IMG-006、R3T-02、R2C-02），僅 **R3T-02 翻盤**（turn-limit→PASS），其餘仍失敗（bad-args R2T-09／R4T-04／R8T-06、unexpected-tool TOL-012、答案錯 R3L-01／R7F-01／HMATH-010／R2L-05／IMG-006、code R2C-02）。合併最佳 = **90/100**（ability 75/84、code 10/11、speed 5/5）。
- 簡單卷 v0.1：重測 6 題（EXT-019、EXT-021、EXT-030、EXT-031、EXT-036、EXT-048），翻盤 2 題（**EXT-021、EXT-031**，後者即模板全卷的退步題、重測又過），仍失敗 EXT-019、EXT-030、EXT-036、EXT-048。合併最佳 = **101/105**（ability 86/89、code 10/11、speed 5/5）。
- 抖動註記：R3T-02 三次結果為 FAIL（原生）→ PASS（子集）→ FAIL（全卷）→ PASS（重測），屬不穩定題；合併最佳帶有 temp 1.0 的樂觀偏差，僅供與 Qwen DQ8 合併口徑對照，正式能力仍以單次主跑（困難 89、簡單 99）為準。

## 原始結果與模板檔

- 子集：`v1.3/results/run-20261222-nano-v13-tpl-subset20.json`
- 困難卷全卷：`v1.3/results/run-20261222-nano-v13-tpl.json`
- 簡單卷全卷：`v0.1/results/run-20261222-nano-v01-tpl.json`
- 失敗題重測：`v1.3/results/run-20261222-nano-v13-tpl-retest.json`、`v0.1/results/run-20261222-nano-v01-tpl-retest.json`
- 模板檔：`nano-discipline-template.jinja`（repo 根目錄，與模型目錄內寫入版逐字相同）
- 口徑：pass@1 單次（runner 標準參數、reasoning_effort low、seed 42）；Mac oMLX／M3 Ultra；設定 512K、MTP depth 3、SpecPrefill 關（見 `2026-12-22-nano-100test.md`）。
