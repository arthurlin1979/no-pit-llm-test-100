# Strata Qwen4 Loop 開／關 A/B：v0.1 與 v1.2（2026-12-07）

受測：`qwen4-35b-a3b-uncensored-ad-iq4_xs`（Jimesarrice IQ4_XS，abliterated 重打包）
平台：Strata 0.2.28／engine 0.1.75.1 cuda，5060 Ti 16G（僅 GPU 0），ctx 524288，int8 KV，MTP，vision on
參數：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low
Loop：`--loop-adapter Qwen4-35B-A3B-Loop.safetensors --loop-passes 2 --loop-coda universal`

## 一、分數並排

| 卷 | Loop 關 | Loop 開 | 差異 |
|---|---|---|---|
| **v0.1 經典（89＋11＋5）** | **62／105** | **62／105** | **0** |
| ├ ability | 52／89 | 52／89 | 0 |
| ├ code | 6／11 | 6／11 | 0 |
| └ speed | 4／5 | 4／5 | 0 |
| **v1.2（95＋5＝100）** | **57／100** | **59／100** | **+2** |
| ├ ability | 45／84 | 47／84 | +2 |
| ├ code | 8／11 | 7／11 | −1 |
| └ speed | 4／5 | 5／5 | +1 |

**判讀：Loop 對分數幾乎沒有影響。** v0.1 完全同分；v1.2 +2 在單次 temp 1.0 的噪聲範圍內（翻紅 9、翻黑 7，淨 +2）。

翻轉明細：
- v1.2：+9（FMT-010、HLOG-001、R2L-05、R3F-04、R6I-01、R6L-01、R8T-09、R9T-04、SPD-192000）／−7（HLOG-006、HLOG-007、R2C-03、R2L-08、R5L-01、R9M-01、TOL-012）
- v0.1：+9／−9，兩邊完全抵銷

## 二、速度並排

### Prefill（t/s）

| 檔位 | v0.1 關 | v0.1 開 | v1.2 關 | v1.2 開 |
|---|---|---|---|---|
| 32K | 3,170 | 2,075 | 3,195 | 2,207 |
| 64K | 3,206 | 2,186 | 3,200 | 2,187 |
| 128K | 2,974 | 2,071 | 2,992 | 2,068 |
| 160K | 2,927 | 2,031 | 2,930 | 2,031 |
| 192K | 2,836 | 1,933 | 2,836 | 1,953 |

→ Loop 讓 prefill 掉 **約 34%**

### Decode（單輪、completion ≥200、純文字）

| | 平均 | 最快 | 最慢 |
|---|---|---|---|
| v0.1 Loop 關 | **125.0** | 146.1 | 111.7 |
| v0.1 Loop 開 | **83.4** | 100.5 | 73.3 |
| v1.2 Loop 關 | **126.1** | 138.4 | 118.4 |
| v1.2 Loop 開 | **87.2** | 101.2 | 81.0 |

→ Loop 讓 decode 掉 **約 33%**

### 整場耗時

| | Loop 關 | Loop 開 | 增幅 |
|---|---|---|---|
| v0.1 | 351.9 s | 484.8 s | +38% |
| v1.2 | 383.4 s | 562.4 s | +47% |

## 三、結論

**Loop 在我們這顆 abliterated 重打包上，是純虧：速度掉 1/3，分數沒動。**

原因很可能是 adapter 對不上：
1. `Qwen4-35B-A3B-Loop.safetensors` 是對**官方 Qwen4-35B-A3B** 訓練的 recurrent-depth adapter。
2. 我們跑的是 AtomicChat → Jimesarrice 的 abliterated 重打包，34 個投影矩陣被 Heretic 改過。
3. Adapter 假設的 core layer 行為已經偏移，多跑一遍只是把偏移再算一遍。

**建議：**
- 要驗 Loop 的真正效果，得在**官方未改模型**上跑（Compact/Balanced/Ultra 任一）——那才是官方數據的適用範圍。
- 現行 abliterated 部署：**保持 Loop 關**。

## 四、證據

- `no-pit-llm-test-100/results/run-20261207-v12-strata-unc.json`（關）
- `no-pit-llm-test-100/results/run-20261207-v12-strata-unc-loop.json`（開）
- `no-pit-llm-test-100/v0.1/results/run-20261207-v01-strata-unc.json`（關）
- `no-pit-llm-test-100/v0.1/results/run-20261207-v01-strata-unc-loop.json`（開）
- Loop 檔：`strata-engine/Qwen4-35B-A3B-Strata/Qwen4-35B-A3B-Loop.safetensors`（147.4 MB）

單次跑、temp 1.0；官方口徑 pass@3。
