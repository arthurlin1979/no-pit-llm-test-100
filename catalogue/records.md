# 實測紀錄（核對日期：2026-12-06）

只記「跑出來的」，不寫推測。每次跑完把 JSON 放 `results/`，這裡記摘要。

## 2026-12-06 21:38 — 5060-qwen4（現行卷，pass@1）

- 環境：basalt 0.6.2、ctx 524288、v1.2 合約、temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low。
- 分數：**68/100 rows**（ability 55/84＋code 8/11＋speed 5/5）。
- 耗時：265.9 秒（74 個有 `ms` 的列）；completion 11,189 tokens；平均 42.08 tok/s。
- 速度 prefill：32K 4,204／64K 4,462／128K 4,304／160K 4,293／192K 4,125 t/s。
- 失敗 32 題，錯誤分類：
  - `bad-args` 9：HTOL-014、R2T-04、R2T-09、R4T-01、R4T-04、R4T-05、R8T-03、R8T-07、HTOL-010。
  - `unexpected-tool` 5：HTOL-001、HTOL-005、TOL-012、R5T-05、R8T-09。
  - `turn-limit` 1：R2T-12。
  - 語意／格式 17：HIMG-009、HOPS-004、R6I-01、LOG-003、HMATH-010、R2L-05、R3T-04、HDF-017、HFMT-011、IMG-006、R5L-01、R3F-04、R9T-02、R9I-01、R2C-01、R2C-02、R9C-02。
- 備註：本輪 ability 列只記 completion tokens，prompt tokens 未捕捉；新版 runner 已補齊。

## 2026-12-06 22:12 — 5060-qwen4（同卷裸考，無合約，pass@1）

- 環境：同上一輪，但 encoder 還原成無合約（git HEAD），重啟後跑同一份 100 題。
- 分數：**61/100 rows**（ability 51/84＋code 8/11＋speed 2/5）。
- 耗時：266.1 秒；completion 13,251 tokens；平均 49.8 tok/s。
- 對照：有合約 68/100 → 裸考 61/100，差 **+7**；17 題翻紅、10 題翻黑。
- 直接效果：speed 2/5→5/5（無合約時 JSON 被包或加前言，needle 比對失敗）。
- 備註：跑完已把 v1.2 貼回 5060 並重啟，伺服器未留在裸考狀態。

## 歷史：2026-12-06 首跑（舊 95 內容卷）

- 分數：61/100 rows（ability 49/84＋code 7/11＋speed 5/5）。
- 與現行卷不可直接比：中間修了 2 個設計錯題與 7 個 mock／題面 bug。

## 判讀原則

- 單次 FAIL 不等於能力不足；temp 1.0 會飄，官方口徑 pass@3。
- code 題失敗先看是不是包了 Markdown 圍欄（extractCode fallback 已處理）。
- 工具題失敗先看 mock 位置與題面順序是否一致（見 PITFALLS LLM100-001～005）。
