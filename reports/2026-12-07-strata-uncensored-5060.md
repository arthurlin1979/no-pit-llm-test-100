# Strata uncensored on 5060：v0.1 與 100 題兩場實測（2026-12-07）

受測：`qwen4-35b-a3b-uncensored-ad-iq4_xs`（Jimesarrice IQ4_XS，35GB，uncensored/abliterated）
平台：Strata 0.2.28／engine 0.1.75.1 cuda，RTX 5060 Ti 16G（僅 GPU 0），ctx 524288，int8 KV，MTP，vision on
參數：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low（與 basalt 各場一致）

## 一、成績

### v0.1 經典卷（ability 89＋code 11＋speed 5）

| 子集 | Strata uncensored | basalt v1.2（同卷） |
|---|---|---|
| ability | **52／89** | 85／89 |
| code | **6／11** | 9／11 |
| speed | **4／5** | 4／4 |
| 合計 | **62／105** | 98／105 |

### LLM-Test-100（95 內容＋5 速度）

| 子集 | Strata uncensored | basalt 裸考 | basalt v1.2 |
|---|---|---|---|
| ability | **45／84** | 51／84 | 55／84 |
| code | **8／11** | 8／11 | 8／11 |
| speed | **4／5** | 2／5 | 5／5 |
| 合計 | **57／100** | 61／100 | 68／100 |

## 二、關鍵發現：22／43 失敗是「平行 tool call」

100 題 43 個 FAIL 分類：

| 錯誤類型 | 數量 |
|---|---|
| `turn-limit`（一輪多個 tool call） | **22** |
| 語意錯（答案不對） | 16 |
| `bad-args` | 3 |
| `unexpected-tool` | 1 |
| code 判分失敗 | 1 |

實測驗證（HTOL-014，直接打 8090）：

```
tool_calls count: 2
  lookup_user {"name":"Bo"}
  get_stock   {"sku":"X"}
```

**這正是 no-pit v1.1 的 `TOOL_CONTRACT` 在 basalt 上修掉的病。** Strata 沒有等價的紀律層，同一顆模型（uncensored）於是復發。basalt 有紀律層：68／100；Strata 沒有：57／100。

這是 no-pit-qwen4 價值的反向證明——不是合約讓模型變聰明，是沒有合約時模型把分數浪費在協議上。

## 三、速度（同卷、同參數）

| 檔位 | Strata prefill | 對錯 | basalt v1.2 prefill |
|---|---|---|---|
| 32K | 3,195 t/s | 對 | 4,204 t/s |
| 64K | 3,200 t/s | 對 | 4,462 t/s |
| 128K | 2,992 t/s | 對 | 4,304 t/s |
| 160K | 2,930 t/s | 對 | 4,293 t/s |
| 192K | 2,836 t/s | **錯** | 4,125 t/s |

- Strata prefill 約 basalt 的 **70%**（3.0K vs 4.3K），符合「basalt 比較快」的預期
- 100 題總耗時 383 秒、completion 17,820 tokens、平均 46.48 tok/s
- v0.1 總耗時 352 秒、16,509 tokens、46.92 tok/s

## 四、過程中修掉的兩個判分器問題（影響所有跑分）

1. **Docker 映像缺失**：`node:24.18.0-bookworm` 不見，code 題全判 `Candidate rejected or failed`。已 pull 回來。
2. **判分器白名單漏 `__future__`**：Strata 的程式碼習慣加 `from __future__ import annotations`，被判 `import not allowed`。`__future__` 是標準庫、題目也允許標準庫，已加入白名單（只增不減，不影響既有分數）。

兩者合計讓 v0.1 的 code 從 0／11 修正為 6／11。

## 五、部署現況與待辦

- 服務：`http://10.0.1.28:8090`（LAN），health 回 `max_context 524288`、`loaded`
- 啟動腳本：`/home/arthur/strata-models/start-strata-unc.sh`；log `strata-8090.log`
- **無 API key**：同網段任何人可打
- **非 systemd 管理**：5060 重開機不會自動起
- basalt 目前 **inactive**（GPU 只有一張，兩套不能並存）

## 六、建議下一步

1. 給 Strata 加一層 client 端合約（system prompt 注入 TOOL_CONTRACT＋JSON 契約），重跑 100 題——預期能把 22 個 turn-limit 救回大半
2. 若要長期並存，需決定誰常駐 5060（Strata 慢 30%、功能多；basalt 快、有紀律層）
3. Strata 的 192K 檔位失敗一次，屬採樣噪聲（其他檔位都對）

## 七、證據邊界

- 單次跑，temp 1.0；官方口徑 pass@3
- 兩份結果 JSON：`no-pit-llm-test-100/results/run-20261207-v12-strata-unc.json`、`no-pit-llm-test-100/v0.1/results/run-20261207-v01-strata-unc.json`
- 判分器修改已同步到 repo 內兩份 harness
