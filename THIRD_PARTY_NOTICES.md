# 第三方邊界

- **matplotlib**：視覺題底圖由 matplotlib 生成；圖檔為本專案產物，不含第三方資料。
- **Python 3**：程式題判分在 Docker 容器內以 Python 3 執行；容器映像為 `node:24.18.0-bookworm`（runner 預設）。
- **Node.js**：runner 與 harness 使用 Node.js 內建模組（`fs`、`path`、`crypto`、`child_process`），未引入第三方套件。
- **Docker**：程式題判分需要本機 Docker；未隨 repo 散布映像。
- **經典題型**：騎士與間諜、過河、稱幣、Cheryl 生日等屬公有領域謎題，本專案以自行改寫的表述收錄。

本專案未包含任何模型權重、推論引擎或客戶資料。
