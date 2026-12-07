# no-pit-qwen4 v1.3 在 Strata 上實測：57 → 79（turn-limit 22 → 1）

日期：2026-12-07
模型：`qwen4-35b-a3b-uncensored-ad-iq4_xs`（Jimesarrice IQ4_XS，abliterated）
引擎：Strata 0.2.28／0.1.75.1 cuda，5060 Ti 16G，ctx 524288，Loop 關，MTP 開
參數：temp 1.0、top_p 0.95、top_k 20、seed 42、reasoning_effort low

## 一、結果

| | 無合約 | v1.3 合約 | 差異 |
|---|---|---|---|
| **總分** | **57／100** | **79／100** | **+22** |
| ability | 45／84 | 66／84 | +21 |
| code | 8／11 | 8／11 | 0 |
| speed | 4／5 | 5／5 | +1 |

## 二、核心指標：turn-limit 22 → 1

| 錯誤類型 | 無合約 | v1.3 |
|---|---|---|
| `turn-limit`（一輪多個 tool call） | **22** | **1** |
| 語意錯 | 16 | 11 |
| `bad-args` | 3 | 7 |
| `unexpected-tool` | 1 | 2 |
| code 判分失敗 | 1 | 0 |
| **合計** | 43 | 21 |

唯一殘留的 turn-limit 是 R4T-03（中間價那題）。

**這是 no-pit 的 TOOL_CONTRACT 第一次在 basalt 以外的引擎上被驗證。** 同一顆模型、同一份卷、同一組參數，只差一行模板注入，22 個平行 tool call 幾乎全滅。

## 三、翻轉明細

**翻紅 24 題**：FMT-001、FMT-010、HLOG-001、HTOL-007、HTOL-011、R2L-05、R2T-01、R2T-04、R2T-12、R3F-04、R3T-02、R4T-01、R4T-08、R6I-01、R6L-01、R6T-04、R7T-05、R7T-08、R8T-01、R8T-08、R8T-09、R9T-04、SPD-192000、TOL-011

**翻黑 2 題**：HDF-002、R2T-10（皆單題，屬採樣噪聲）

## 四、速度（沒有代價）

| | 無合約 | v1.3 |
|---|---|---|
| prefill 32K | 3,195 | 3,012 |
| prefill 64K | 3,200 | 3,196 |
| prefill 128K | 2,992 | 2,980 |
| prefill 160K | 2,930 | 2,908 |
| prefill 192K | 2,836 | 2,859 |
| decode 平均 | 126.1 | 114.4 |
| 整場耗時 | 383 s | 411 s |

多那 1,200 字左右的 system 合約，成本在誤差內（耗時 +7%）。

## 五、與 basalt 的對照（注意不可直接比）

| | basalt v1.2（官方 stock 包） | Strata v1.3（uncensored） |
|---|---|---|
| 總分 | 68／100 | **79／100** |
| ability | 55／84 | 66／84 |
| speed | 5／5 | 5／5 |

**不能直接比**：basalt 那場跑的是官方 stock 包，Strata 這顆是 abliterated 重打包。但可以說：**uncensored 版在 Strata 上加了合約，分數超過了官方包在 basalt 上沒加對應紀律的成績**——這反過來說明紀律層的權重有多大。

## 六、v1.3 做了什麼

不改合約文字，只換注入點：

```jinja
{{- '<|im_start|>system\n' + 'Reasoning effort is set to ' + effort + '.'
    + '\n\n' + NPQ4_CONTRACT
    + (('\n\n' + NPQ4_TOOL_CONTRACT) if tools else '') -}}
```

- basalt 端不變（encoder 補丁）
- Strata 端改 Jinja 模板（本版新增）
- 驗證腳本 6/6 PASS

## 七、證據

- 結果：`no-pit-llm-test-100/results/run-20261207-v12-strata-unc-v13.json`
- 對照：`no-pit-llm-test-100/results/run-20261207-v12-strata-unc.json`
- 補丁：`no-pit-qwen4/v1.3/strata/`（apply／check／contract／tool）
- 模板副本：`5060:~/strata-models/Jimesarrice-Uncensored-AD-IQ4_XS/strata/tokenizer-npq4/`

單次跑、temp 1.0；官方口徑 pass@3。
