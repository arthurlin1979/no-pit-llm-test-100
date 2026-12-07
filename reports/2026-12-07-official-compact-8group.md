# 官方 Compact 8 場矩陣（Strata，2026-12-07）

- **模型**：官方 `Qwen4-35B-A3B-Compact.strata`＋PLE-Q8_0＋MTP（11.5G＋21.8G），SHA256 全對
- **引擎**：Strata 0.2.28／engine 0.1.75.1 cuda，RTX 5060 Ti 16G（僅 GPU 0）
- **內容**：困難卷＝根目錄現行版（95 內容＋5 速度＝100）；基礎卷＝`v0.1/` 舊卷快照（105）
- **狀況**：原始／Loop 開／v1.3 模板／v1.3＋Loop，共 8 場；temp 1.0 pass@1
- **參數**：ctx 524288，kv int8＋kv-resident 20480，reasoning_effort low

## 總表

| 組 | 困難 100（ability／code／speed） | 基礎 105（ability／code／speed） |
|---|---|---|
| ① 原始（Loop 關） | 48（41／4／3） | 72（65／4／3） |
| ② Loop 開 | 48（41／4／3） | 72（65／4／3） |
| ③ **v1.3 模板（Loop 關）** | **62（55／2／5）** | **89（80／4／5）** |
| ④ v1.3＋Loop | 62（55／2／5） | 89（80／4／5） |

## v1.3 效果（③ vs ①）

- 困難 +14：翻紅 22（R2T-12、R4T-01、R5T-05、R7T-05、R7T-06、R8T-03、R8T-07、R8T-08、HTOL-011、R5L-01、R7T-08、R3L-03、R4T-08、R2T-01、R2T-10、R3T-02、FMT-001、HLOG-001、HLOG-008、R8T-01、SPD-160000、SPD-192000）、翻黑 8（HOPS-004、R3T-04、HDF-002、HFMT-006、R9F-01、R9M-01、HCOD-001、R7C-01）
- 基礎 +17：翻紅 23（EXT-001、EXT-011、EXT-015、EXT-022、EXT-027、EXT-036、EXT-045、EXT-050、V2-Q003、V2-Q004、V2-Q007、V2-Q008、V2-Q010、V2-Q015、V2-Q020、V2-Q024、V2-Q029、V2-Q034、V2-Q040、V2-Q041、V2-Q046、SPD-160000、SPD-192000）、翻黑 6（V2-Q036、EXT-019、EXT-034、EXT-039、EXT-037、EXT-043）
- speed 兩卷 3/5→5/5；code 困難卷 4→2（噪聲級，待 pass@3）

## Loop 四組對照（② vs ①、④ vs ③）：全部零差異

困難 677→651s、基礎 536→510s、v1.3 困難 641→641s、v1.3 基礎 490→490s——翻紅翻黑全 0，耗時噪聲級。**Loop 保持關閉。**

## 圖形題：invalid（不計入比較）

6 題（HIMG-009、R6I-01、IMG-006、IMG-008、R2I-03、R9I-01）四組全掛，
同一錯 `400 expected: GEN …`。根因是上游已知限制（Strata #8036：
`strata-q4-lite` 在 CUDA 上對 `.strata` 無圖片路徑，
`STRATA_BUILD_FLAG_READY["vision"]=False`）。圖形能力以 GGUF 路線為準
（同卡破解版 GGUF＋mmproj 4/6 過，見 `2026-12-07-strata-uncensored-5060.md`）。

## 結果檔

- `results/run-20261207-official-{raw,loop,v13,v13loop}-strict.json`
- `v0.1/results/run-20261207-official-{raw,loop,v13,v13loop}-basic.json`
