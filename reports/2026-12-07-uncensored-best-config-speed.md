# 破解版最佳配置與速度比對（Strata＋v1.3＋Loop 關，2026-12-07）

- **模型**：破解版 `Qwen4-35B-A3B-Uncensored-AD-IQ4_XS`（Jimesarrice，Heretic abliterated）
- **引擎**：Strata 0.2.28／0.1.75.1 cuda，5060 Ti 16G，ctx 524288，MTP 開
- **內容**：困難卷＝根目錄現行版（100）；基礎卷＝`v0.1/` 舊卷快照（105）
- **狀況**：原始／Loop 開／v1.3 模板（Loop 關）；temp 1.0 pass@1

## 分數×耗時總表

| 組 | 困難 100（分／耗時／avg tps） | 基礎 105（分／耗時／avg tps） |
|---|---|---|
| 原始（Loop 關） | 57／383s／46.5 | 62／352s／46.9 |
| Loop 開 | 59／562s（**+47%**）／34.2 | 62／485s（**+38%**）／30.5 |
| **v1.3（Loop 關）** | **79／411s（+7%）**／46.6 | **95／324s（−8%）**／36.1 |

## prefill／decode

| | prefill | decode |
|---|---|---|
| 原始 | 3.17–3.20K t/s | ~125 tok/s |
| Loop 開 | 1.93–2.21K（−34%） | 83–87（−33%） |
| v1.3 | 2.9–3.2K（同一檔） | ~114–125（同一檔） |

## 結論：破解版最佳解＝Strata＋v1.3＋Loop 關

分數最高（79／95）、速度無代價（prefill 同一檔、整場 +7%／−8% 噪聲級）、
Loop 只會變慢（−33%）零實益。跟官方包同一 pattern（模板有效、Loop 無效）。

## 結果檔

- `results/run-20261207-v12-strata-unc{,-loop,-v13}.json`
- `v0.1/results/run-20261207-v01-strata-unc{,-loop,-v13}.json`
- 單題分析見 `2026-12-07-npq4-v13-strata-result.md`（turn-limit 22→1）
