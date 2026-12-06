# v0.1：修正前的舊卷（95 內容＋5 速度＝100 rows）

這是 2026-12-06 當天**修正之前**的原始考卷快照：同一批 100 題在抓包、去重、修 mock 之前的樣子。

## 和現行版的差別

| 項目 | v0.1（本目錄） | 現行版 |
|---|---|---|
| 題數 | 95 內容（ability 86＋code 9）＋5 速度 | 95 內容（ability 84＋code 11）＋5 速度 |
| 去重 | 未做（含 HIMG-002＝R6I-01 等重複） | 已刪 13 題、加回 R8T-01、新增 r9 十二題 |
| mock 對齊 | 未做（`bo` vs `Bo`、`ann` vs `Ann`、`apples` vs `Apples` 混雜） | 已對齊題面 |
| 設計錯題 | 含 R2T-06（qty=10 違反 "up to 9"）、R6T-03（與 R4T-04 重複） | 已刪 |
| 主觀題 | HTOL-005「Is water wet?」 | 已換「Is the sun a star?」 |
| 多餘 mock | R2T-12／HTOL-014／R2T-04 含題面沒要求的步驟 | 已修 |
| 表名 | HTOL-001 `orders`／`order` 未在題面明示 | 已明寫 |

## 怎麼用

```bash
export BENCH_API_KEY=你的金鑰
node runner/run.mjs --base http://127.0.0.1:8080 --model 你的模型 --out results/run.json
```

本目錄自帶 `runner/`＋`harness/`，可獨立跑，不依賴上層。

## 分數

- **v0.1 基準**（2026-12-06，同 5060-qwen4＋v1.2，pass@1）：**64/100 rows**（ability 53/86＋code 6/9＋speed 5/5），見 `results/run-20261206-v01-baseline.json`。
- 對照現行版 68/100：修題（去重、mock 對齊、刪設計錯題）把被冤枉的分數拿回來 **+4**。
- 注意：v0.1 的分數**包含題目 bug 造成的冤枉分**，只做歷史對照，不代表當時模型的真實能力。
