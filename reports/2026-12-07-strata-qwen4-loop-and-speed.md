# Strata 的 Qwen4「重複計算」與本輪速度實測（2026-12-07）

## 一、Strata 對 Qwen4 的「重複計算」支援：有，兩種，別搞混

### 1. Loop Adapter（遞迴深度，真正多算一遍）— 你問的應該是這個

- **檔案**：`Qwen4-35B-A3B-Loop.safetensors`（147 MB，官方 pack 內附）
- **作用**：把 core layers `[16,32)` 再跑一次（`--loop-passes 2`）。官方說法是「每個詞想兩遍：更慢，但更接近原始模型」。
- **預設**：**關閉**。要開才下載並掛上。
- **引擎支援**：我們的 0.1.75.1 有 `--loop-adapter FILE`、`--loop-passes N`（2..8，Qwen4 dual-coda 只支援 2..3）、`--loop-coda universal|compact`。
- **成本**：T=2 約 +268 MiB VRAM（FP32 adapter）、decode 明顯變慢；不重複任何權重（共用同一份量化權重與 expert cache），只多配置每輪的 GDN/QSA 狀態。
- **per-request 控制**：serve 層可送 `loop_passes: 1|N`，單一請求切回單遍（有 lazy T=1 CUDA graph，0 額外啟動 VRAM）。
- **限制**：adapter 是對**官方 Qwen4-35B-A3B** 訓練的。我們現在跑的是社群 abliterated 重打包（Jimesarrice／AtomicChat），權重已改過，硬掛效果未知，需實測。

### 2. Prefix / KV 重用（不重算同一段 prompt）

- `strata_prefix` / `STRATA_AUTO_PREFIX=1`：同一段 prompt 前綴只讀一次，之後釘住 checkpoint 重用。
- 相關：`--prompt-cache-dense-tail`、`--cache-suffix-reuse`（v0.1.45 起的堆疊 flags，預設全關）。
- 這一種才是「避免重複計算」，對 agent 多輪、長 system prompt 很有感。

**一句話**：Loop＝故意多算一遍換品質；prefix reuse＝不要重算換速度。兩者相反，別混用。

## 二、本輪速度實測（5060 Ti 16G，Strata uncensored，ctx 524288）

### Prefill（runner 內建 5 檔，prompt_tokens ÷ 總秒數）

| 檔位 | 100 題場 | v0.1 場 | basalt v1.2（同卡） |
|---|---|---|---|
| 32K | 3,195 t/s | 3,170 t/s | 4,204 t/s |
| 64K | 3,200 t/s | 3,206 t/s | 4,462 t/s |
| 128K | 2,992 t/s | 2,974 t/s | 4,304 t/s |
| 160K | 2,930 t/s | 2,927 t/s | 4,293 t/s |
| 192K | 2,836 t/s | 2,836 t/s | 4,125 t/s |

- Strata 約 basalt 的 **69–72%**，且隨長度略降（3.2K → 2.8K）
- 兩場數字幾乎一致（差 <1%），可信度高

### Decode（單輪、completion ≥200 token、純文字）

| | 列數 | 平均 | 最快 | 最慢 |
|---|---|---|---|---|
| 100 題場 | 14 | **126.1 tok/s** | 138.4（R7F-01） | 118.4（R2L-02） |
| v0.1 場 | 8 | **125.0 tok/s** | 146.1（V2-Q040） | 111.7（V2-Q046） |
| 含圖列（參考） | 3 | 112.9 | 121.1 | 102.6 |

- 兩場一致在 **125 tok/s** 上下，非常穩
- 對照 basalt：v1.2 純文字 132.9、裸考 157.1（但那兩場分母列不同，僅供參考）
- 社群在 RTX 5090 的報告是 ~157 tok/s；我們 16G 卡 125 tok/s 合理

### 整體（含多輪工具與思考）

| | 總耗時 | prompt tokens | completion tokens | 平均 tok/s |
|---|---|---|---|---|
| 100 題場 | 383.4 s | 596,925 | 17,820 | 46.48 |
| v0.1 場 | 351.9 s | 600,227 | 16,509 | 46.92 |

## 三、結論

1. Qwen4 的 Loop（遞迴 2 遍）**可用但預設關**，147MB，值得在官方包上試；我們這顆 abliterated 重打包效果未知。
2. 若要「省重算」應該用 prefix reuse（`STRATA_AUTO_PREFIX=1`），不是 Loop。
3. 速度定位：**prefill 慢 basalt 約 30%、decode 約 125 tok/s**。短對話差異不大，長 prompt（>128K）會被 prefill 拖慢。

## 四、證據

- 結果 JSON：`no-pit-llm-test-100/results/run-20261207-v12-strata-unc.json`、`no-pit-llm-test-100/v0.1/results/run-20261207-v01-strata-unc.json`
- 官方文件：`docs/LOOPED_ADAPTER.md`（v0.2.28）、`terminal/strata_control/qwen4_family.py`
- Loop 檔：`strata-engine/Qwen4-35B-A3B-Strata/Qwen4-35B-A3B-Loop.safetensors`（147.4 MB）
