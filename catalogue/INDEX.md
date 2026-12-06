# 逐題索引（核對日期：2026-12-06）

100 rows＝95 內容＋5 速度。題庫在 `cases/`，ref 在每個 case 的 `reference_answer`。

## 依判分方式

| 判分 | 題數 | 檔案 |
|---|---|---|
| exact-json | 73 | `cases/*.json` |
| exact-text | 11 | `cases/*.json` |
| code-tests | 11 | `cases/r2cod.json`、`r5.json`、`r7.json`、`hcod.json`、`r9.json` |
| 速度 | 5 | runner 內建 |

## 依區塊

| 區塊 | 代表 ID | 驗證 |
|---|---|---|
| 工具編排 | HTOL-*、R2T-*～R9T-*、TOL-* | mock 對齊＋算術自洽 |
| 邏輯推理 | HLOG-001/005/006/007/008、R2L-01/02/05、R3L-01、R5L-01、R6L-01、R9L-01、LOG-003 | 窮舉唯一／BFS |
| 數學 | HLOG-003/011、HMATH-010、R2L-08、R3M-03、R6M-04、R9M-01、HLOG-002/009/010 | 重算 |
| 視覺 | HIMG-009、R6I-01、R2I-03、IMG-006、IMG-008、R9I-01 | 對 manifest |
| 精確格式 | FMT-*、HDF-*、HFMT-*、R3F-*、R7F-01、R9F-01 | 逐字 |
| 程式碼 | R2C-01～04、R5C-01/02、R7C-01/02、HCOD-001、R9C-01/02 | 本地執行 |

## 檔案對照

- `cases/final100.json`：95 組 `(dataset, file, id)`，runner 讀這份。
- `cases/*.json`：v2hard 題庫；`cases/v2-*.json`：v2 舊庫被引用的 5 檔。
- `images/`：6 張視覺題底圖。
- `results/`：每次跑的 JSON（含逐題時間與 token）。
