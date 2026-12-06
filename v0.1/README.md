# v0.1：經典卷（ability 89＋code 11＋speed 5）

這是 LLM-Test-100 改版之前用的經典考卷：ability 89（cases 26＋basic 20＋extension objective 32＋extension tools 11）＋code 11（docker 判分）＋5 題速度。

## 和現行版的差別

| 項目 | v0.1（本目錄，經典卷） | 現行版（repo 根目錄） |
|---|---|---|
| ability | 89（26＋20＋32＋11） | 84（去重＋重寫後） |
| code | 11 | 11 |
| speed | 5（32K／64K／128K／160K／192K） | 5 |
| 題目 | v2／v2hard 初代混合卷 | 去重、mock 對齊、刪設計錯題、新增 r9 盲區題 |

## 怎麼用

```bash
export BENCH_API_KEY=你的金鑰
node runner/run.mjs --base http://127.0.0.1:8080 --model 你的模型 --out results/run.json
```

本目錄自帶 `runner/`＋`harness/`，可獨立跑，不依賴上層。

## 分數

- **v0.1 經典卷實跑**（2026-12-06 23:35，同 5060-qwen4＋v1.2，pass@1）：**98/105 rows**（ability 85/89＋code 9/11＋speed 4/5），見 `results/run-20261206-v01-classic.json`。
- 舊數據另可參考 Obsidian：`AIout/Benchmarks/LLM-114/` 歷代跑分、`OpenClaw/Reports/2026-12-01-5060-basalt-89-ability-final.md`（同卡 89 卷裸考 59→加合約 87）。
