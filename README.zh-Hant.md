# RichUI for Agents

**讓 AI Agent 的每一次回答，都可以擁有豐富的互動介面。**

**支援的 Agent** · T3 Code（互動 HTML）、Claude Code（MCP 連線）、Codex CLI（MCP）、Antigravity CLI（外掛安裝）。**桌面整合** · Claude Desktop 與 Antigravity App 已提供安裝包，對話內顯示待實測。Codex Desktop 僅驗證本機預覽。

**[自動呈現](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md#presentation)** · 直接提問即可。Auto 會優先用互動介面呈現趨勢、排名與團隊進度，簡單問答維持文字。

用 research 呈現情境矩陣、預測區間與財務分析。用 consulting 並列趨勢與構成、比較同刻度分面圖或拆解堆疊貢獻。 [八種互動圖表](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/research.html) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

使用 Node.js 20+ 即可離線渲染已有資料。核心零 npm 執行時依賴，免 Python、免 API 金鑰。首次 npx 下載需要網路。收件人用瀏覽器即可開啟自包含 HTML。

每份套件都附有[自訂授權](LICENSE)，`SEE LICENSE IN LICENSE` 指向完整條款。MCPB 是另一種安裝方式，Node 可直接執行隨附原始碼。[安全邊界與套件驗證](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[開啟 Agent 對話示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-aral)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [各平台安裝指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md) · [完整相容性表](#clients)

> RichUI 2.3.0 · 示範使用預先編寫的回覆。以下 npm 指令指定 2.3.0。GitHub 直接下載與 MCP Registry 安裝包分別發布。

**讓模型把回答呈現成互動介面。** 模型決定要說什麼、用哪種元件。Agent 的執行環境（harness）提供工具與權限，讓模型取得並核對資料。RichUI 驗證模型輸出的 JSON，將它呈現為互動介面。宿主決定在哪裡顯示。

例如，請 Codex 說明測試為什麼失敗。它可以讀取日誌，用圖表顯示失敗分布、用可搜尋的表格列出測試名稱，再附上一份可編輯的問題回報。同一組元件也能呈現銷售報表，兩者都不需要另寫應用程式或資料連接器。

**RichUI 2.3** · 在專案根目錄用 Node.js 20+ 執行 `node skills/rich-ui/scripts/server.mjs`，預設只有一個 MCP 工具 `rich_ui_render` 和17 種通用元件。渲染不需要 API 金鑰或網路。

v1 受管理安裝請依序執行 `node ~/.richui/launcher.mjs pin 2.0.0` 和 `node ~/.richui/launcher.mjs channel stable` 開啟 2.x 自動更新。舊版比價、決策與金融視圖請加上 `--extended`，然後重新啟動 MCP 宿主。

## 為什麼需要 RichUI？

同一段對話裡，你可能先討論觀點，再核對證據，最後比較方案。底層能力可以共用，互動方式應該隨目的改變。文字已經說得清楚時，直接回答。當圖解能幫助理解、表格能讓人自行驗證時，再加入互動。

[選取追問、版本比較、閱讀設定及圖解](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.zh-Hant.md)

## 讓模型依回答目的選擇風格

同一份延遲數據，解釋百分位數時用教學圖解，評估擴容時用顧問簡報，追查慢請求時用工程工作台。點圖進入離線示範，可用「回答風格」切換並比較。示範採用預先選定的風格。

![毛利變化瀑布圖](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hant.png)

[![顧問簡報](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-products)

| 教學圖解 | 工程工作台 |
| --- | --- |
| [![教學圖解](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-roots) | [![工程工作台](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-network) |

依使用者目的選擇頂層 `theme`。教學解說用 `learning`，商業分析與取捨用 `consulting`，架構與除錯用 `engineering`，中性排版用 `plain`。使用者指定時優先採用。省略或填 `auto` 時依元件組合判斷。可加 `eyebrow` 標題前綴與 `footnote` 註腳，重點卡片可加 `emphasis: true`。

## 一行指令安裝 · Node.js 20+

依用途選一行即可。偵測只會列出本機候選程式。直接啟動的 stdio 服務會等待客戶端傳入訊息，終端機沒有歡迎文字是正常的。

| 用途 | 指令 |
| --- | --- |
| 偵測客戶端 | `npx -y richui-for-agents@2.3.0 detect` |
| Claude Code | `npx -y richui-for-agents@2.3.0 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui.mcpb) | `npx -y richui-for-agents@2.3.0 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui-antigravity.zip) | `npx -y richui-for-agents@2.3.0 install antigravity` |
| 啟動 MCP 服務 | `npx -y richui-for-agents@2.3.0` |

Claude Code 需要 claude CLI，註冊範圍為目前使用者。Claude Desktop 指令在 macOS 開啟未簽章的 MCPB，需手動確認。其他系統可點表格中的下載連結。Antigravity 需要 agy CLI。

**T3 Code 與其他 stdio 客戶端** · 命令填 `npx`，將 `-y` 和 `richui-for-agents@2.3.0` 分別填入兩個參數欄。重新連線後確認工具清單有 `rich_ui_render`。

[npm 套件](https://www.npmjs.com/package/richui-for-agents) 可啟動服務。[MCP 官方 Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) 收錄 MCPB 安裝包，識別名稱為 `io.github.Yamamoto789/richui-for-agents`.

[下載離線檢視器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [範例 JSON](examples/products.zh-Hant.json) · [原始碼公開 · MITNC-1.0](LICENSE)

## 30 秒快速上手

開啟 [JSON 體驗頁](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant)，展開 **試用 19 種元件**。選「表單」，挑一天並預覽，再選「表格」按訂單排序。按「複製提示詞」就能貼到 Agent 裡試用。示範使用本機範例，不會改動原回答。

如要安裝本機 Skill，請先準備 Git、Node.js 20+ 和支援符號連結的環境。最後一行會安裝，執行前先核對列出的路徑。渲染時無須額外安裝 npm 套件。

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

在能載入 Skill 的客戶端開新對話。要使用 MCP，請另外依下方範例註冊服務。

> 用 $rich-ui 把週一到週三的 12、17、14 筆示範訂單做成圖表和可排序表格，並告訴我怎麼試用其他元件。

## 在 Agent 裡操作

在核心版回答中展開 **試用 17 種元件**。點選元件即可操作並複製提示詞。輪播提示詞需搭配兩張圖片。示範表單只在本機預覽。

[![長條圖、折線圖、表格、資訊卡、圖片輪播、來源、位置圖、表單與草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-roots)

## 先試一個問題

下載 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或從本機專案開啟[同名檔案](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支援 JavaScript 的瀏覽器，即可在頁首切換繁中、簡中或英文，不需要安裝套件、啟動伺服器或輸入 API 金鑰。

1. **哪款商品賣得最好？** 範例彙整了 163 筆虛構訂單。看銷售額，亞麻襯衫以 US$3,927 排第一。
2. 在下方表格按兩次 **訂單數**。帆布提袋以 41 筆排到第一。搜尋「提袋」就只會留下這一列。切換檢視、搜尋與排序都在本機完成，不必再問模型。
3. 展開 **查看 JSON 或換成自己的資料**。直接修改範例，或複製提示詞給模型，再貼回模型產生的 JSON。按 **套用資料**，就能 **匯出互動 HTML**。

![範例先顯示銷售額最高的襯衫，按兩次訂單數後提袋排到第一，接著搜尋提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hant.gif)

另可下載[進階銷售報表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收錄 42 天共 [307 筆虛構訂單](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，預設顯示相同的 21 天。這份[客製範例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另寫了跨區塊篩選、前期比較、點商品看訂單及匯出 CSV 的程式。離線檢視器示範的是通用元件。

<a id="clients"></a>

## Agent 與客戶端相容性

[完整相容清單、測試紀錄與呈現方式](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.zh-Hant.md)

平台連結指向各家文件。最後一欄記錄 RichUI 實測結果，包含先前版本。工具可用、對話內顯示、表單回傳需分別驗證。純文字客戶端可改用獨立 HTML。

## 選擇接入方式

| 使用環境 | 操作方式 |
| --- | --- |
| 支援 MCP Apps 和本機 stdio 的客戶端 | 註冊下方的 MCP 服務，客戶端可在對話中載入互動元件。 |
| 只顯示文字的 MCP 客戶端 | 讀取工具回傳的文字摘要。長表格和過長的摘要會截短。 |
| 自己開發的 API 客戶端 | 加入工具定義，處理模型的工具呼叫，將產生的 HTML 放入隔離的 iframe。 |
| 只能輸出文字的模型 | 複製檢視器裡的提示詞給模型，再把回覆的 JSON 貼回檢視器。 |

模型能否呼叫工具、客戶端能否顯示互動內容、表單能否傳回對話，需要分別確認。單靠 API 金鑰無法讓 IDE 多出顯示互動元件的介面。

### 產生獨立檔案

命令列工具和 MCP 服務需要 Node.js 20 或更新版本，執行時無須額外安裝 npm 套件。在專案根目錄執行以下命令。

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.zh-Hant.json > products.html
node skills/rich-ui/scripts/render.mjs --schema
```

把下列 JSON 貼入檢視器，就能在長條圖、折線圖與明細之間切換。

```json
{"title":"每日訂單","locale":"zh-Hant","description":"示範資料","blocks":[
  {"type":"line","labels":["週一","週二","週三"],"values":[12,17,14],"unit":" 筆"}
]}
```

### 註冊 MCP 服務

若客戶端使用 `mcpServers` 設定，可參考以下格式。請把兩個範例路徑換成本機絕對路徑。若客戶端分開設定命令和參數，直接填入對應欄位。傳輸方式為 stdio。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/richui-for-agents/skills/rich-ui/scripts/server.mjs"]
    }
  }
}
```

工具名為 `rich_ui_render`，介面資源是 `ui://rich-ui/view-v1.html`。確認客戶端已列出工具後，試著問一句。

> 用 RichUI 比較這三天的示範訂單。週一 12 筆、週二 17 筆、週三 14 筆，讓我切換圖表和明細。

支援 Agent Skill 的客戶端可讀取 [SKILL.md](skills/rich-ui/SKILL.md)。執行 `node install-skill.mjs` 預覽路徑。在支援目錄符號連結的系統上，`node install-skill.mjs --install` 會把技能複製到 `~/.agents/skills/rich-ui`，並在已存在的 `~/.codex` 與 `~/.claude` 目錄建立連結。遇到內容不同的檔案會停止並保留原檔。技能可選裝，MCP 服務需要另外註冊。

### 由應用程式處理 API 工具呼叫

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.zh-Hant.md)

## 功能與資料範圍

- 原有九種元件為長條圖、折線圖、表格、資訊卡、圖片輪播、來源清單、相對位置圖、表單和草稿編輯器。位置示意不含底圖。元件標籤支援繁中、簡中及英文。檢視器操作介面提供繁中、簡中與英文。
- 一份文件最多 8 個區塊，序列化後的 JSON 最多 640,000 位元組。每張圖最多 60 點，每張表最多 500 列、16 欄。詳細格式請見[驗證程式](skills/rich-ui/scripts/spec.mjs)。
- 畫面使用內建程式，模型給的文字會當作資料處理。檢視器不會自行呼叫模型、下載資料或在背景連線。點選外部連結或把資料交給模型時，內容可能離開檢視器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 圖片。只有命令列工具可用 `--images DIRECTORY` 讀取指定資料夾內的縮圖。
- 表單與草稿先在本機預覽。客戶端支援 `ui/message` 時，可按 **送回這段對話** 傳送預覽文字。其他環境可選取後手動複製。請勿輸入密碼或金鑰。
- **匯出的檔案包含套用的完整資料和圖片**，搜尋時隱藏的列也在其中。篩選狀態、排序及尚未送出的編輯內容不會存入檔案。

## 選用模組與範例

在 main 的伺服器指令後加上 `--extended`，即可用現有資料呈現 `comparison`、`decision` 與金融格式，無須開啟任何資料工具。使用這些欄位的舊 MCP 設定請加上此參數。離線檢視器與本機 HTML 指令仍可直接讀取舊文件。完整體驗頁包含 19 種元件。

優先使用 Agent 既有的資料來源。舊參數 `--market`、`--compare`、`--offers`、`--routes` 與 `--library` 也會載入擴充視圖。請按需啟用。查詢外部供應商可能送出輸入內容，收藏功能會寫入本機檔案。`--management` 可另行開啟版本查詢與更新檢查。

**[多來源商品與旅宿比價](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-comparison)** · [查詢與匯入報價](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.zh-Hant.md) · 美元示範 · 含稅總價、距離最近、評分最高

**[試用五種決策情境](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-decision)** · [版本更新與資料來源](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.zh-Hant.md) · [美元比價原型](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [選用小時行情 · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hant.md)

用 `npx -y richui-for-agents@2.3.0 --market` 啟用小時行情。離線檢視器不會自行取價。

2.3.0 原始碼中的 Binance 直接使用 Node。選配 Yahoo 需要 Python 3.10+ 及 `yfinance==1.9.0`。

### [美元投資組合示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-finance)

選取近 5 筆、20 筆或全部 25 筆，切換淨值和回撤。每個區間重新計算前高。持倉表固定顯示最後一天，點損益欄能按正負數值排序。

美元折線圖使用沒有外部資金進出的正淨值序列。顯示期間變動比較期末與期初，回撤是相對顯示期間內歷史高點的跌幅。表格輸入純數字字串，負損益以括號表示。

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.zh-Hant.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

macOS / Linux 可選擇受管理安裝，執行 `npx -y richui-for-agents@2.3.0 setup`，共用啟動器可接收同主版本更新。原有固定安裝維持不變。

**[將既有安裝切換至自動更新](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.zh-Hant.md)**

## 本機驗證

```sh
npm run build
npm test
```

建置會重新產生檢視器、週報範例及 Skill 內的授權副本。測試涵蓋資料驗證、畫面產生、離線匯出、銷售數字、MCP 訊息及四種模擬 API 工具呼叫格式。選用的 SDK 互通測試需要 Node.js 22.12 或更新版本，請執行 `npm ci --ignore-scripts` 再執行 `npm run interop`。用 `node tests/interactions.mjs > controls.html` 與 `node tests/bridge.mjs > bridge.html` 產生兩個瀏覽器測試頁，開啟後可在主控台查看結果。後者使用模擬主機。

尚未逐一驗證所有模型或 IDE。

## 常見問題

**為什麼只看到文字？** 請先確認客戶端列出 `rich_ui_render` 且能載入 MCP Apps 資源。也可以直接開啟 HTML。安裝 Skill 後仍須另外註冊 MCP。

**可以離線使用嗎？** 先下載檢視器。範例操作、驗證 JSON 和匯出都在本機進行。呼叫遠端模型或開啟外部連結需要網路。

**如何升級？** 安裝程式會保留不同內容的檔案。先將現有 Skill 備份到技能搜尋目錄外，比對個人修改，再安裝至空目錄。重新啟動 MCP 服務並開新對話。

## 開發計畫與參與方式

候選項目包含按版本記錄客戶端測試、多數列圖表、通用元件連動篩選。尚未排定交付日期。歡迎依[貢獻指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md)提供可重現的範例。

## 授權

RichUI for Agents 採用 [MIT + NO CLAUDE 授權（MITNC-1.0）](LICENSE)，公開原始碼。第 2 條排除 Anthropic, PBC、條款定義的關係企業及代表其行事的對象。這些對象沒有獲授權抓取本專案、用於模型訓練、評測或其他用途。

依第 2(c) 條，獨立使用者可為自身且與 Anthropic 無關的目的選用工具，包括 Claude。專案因此保留 Claude 格式的轉接程式。這項使用不會授權 Anthropic 留存或再利用本作品。再散布 RichUI 時請保留授權，衍生作品也須維持排除條款。由於排除特定公司，這份授權不符合 [OSI 開源定義第 5 條](https://opensource.org/osd)。
