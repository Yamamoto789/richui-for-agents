# RichUI for Agents

**讓 AI Agent 的每一次回答，都可以擁有豐富的互動介面。**

**支援的 Agent** · T3 Code 可顯示互動 HTML，Codex CLI 與 Claude Code 可透過 MCP 連線，Antigravity CLI 可安裝外掛。Gemini CLI、OpenCode CLI、Cline CLI、Continue CLI 和 Goose 已通過工具探索測試。[桌面版、IDE 與對話內顯示實測](#clients)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[開啟 Agent 對話示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-research)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [各平台安裝指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md) · [完整相容性表](#clients)

[訂單分支流程](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-flow) · [出貨時間三段分析](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-timing) · [編輯流程圖 JSON](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant-flow) · [感測系統架構](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant-network)

**讓模型把回答呈現成互動介面。** Agent 取得並核對資料，模型選擇元件。RichUI 驗證一份 JSON，將它轉成圖表、可排序的表格和表單。相容的客戶端可在對話內顯示，收件人也能用瀏覽器開啟獨立 HTML。

**引導安裝 · Node.js 20+ 與 npm**

```sh
npx -y richui-for-agents@2.15.2 install
```

選擇 Agent，預覽檔案再確認。跨專案常駐指令預設關閉，選用後也不用手改設定檔。

**貼給 Agent**

> 請為 Codex 和 Claude Code 安裝 RichUI。先執行下方的 --dry-run 指令，列出路徑，等我確認後再把 --dry-run 換成 --yes。保留原有指令，有衝突就停下。完成後驗證工具清單與渲染。
>
> `npx -y richui-for-agents@2.15.2 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

使用 Node.js 20+ 和 npm 啟動 MCP 服務。首次下載需要網路，啟動後會靜候客戶端透過 stdio 連線。

```sh
npx -y richui-for-agents@latest
```

**[選配常駐指令](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md#proactive)** · macOS / Linux / Windows · `setup --proactive=codex,claude` · `doctor --proactive`

預設只提供 `rich_ui_render` 一個工具，內含 **28 種核心元件**。已有資料可離線渲染，免裝額外 npm 執行時套件、Python，也不需要 API 金鑰。

### 互動請求

[試用八種操作](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-actions) · [宿主接入指南](docs/actions.md)

先選格式，再核准草稿，另看交付進度。操作完成後卡片會收成一行，點「詳細內容」可回看。確認、審批、選擇、一般輸入、登入、私密輸入、狀態與重試共用 `action` 元件。範例由本機模擬，不會實際傳送資料。

實際操作需要宿主接入並授權。登入與機密由宿主處理，開啟連結或送出請求都不代表成功。獨立 HTML 可複製非敏感回覆。安裝 MCP 本身不會授予執行權限。

**模型指引** · `frameworkId` 決定分析規則，`framework` 顯示翻譯名稱。MCP 提供 `richui://guide/components` 和商業、金融、呈現、工程、科學與交互六份指引，Skill 可按需讀取。舊版資料仍可使用。

[跨模型評估](https://github.com/Yamamoto789/richui-for-agents/tree/main/evals/README.zh-Hant.md)提供 100 道多語題目，可離線評估已擷取的回應。範例資料僅供驗證工具。

**[商業策略](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-strategy)** · [框架指南](skills/rich-ui/frameworks.md) · [範例 JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.zh-Hant.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/strategy.zh-Hant.html)

直接問「該投哪條產品線」「怎麼擴張」或「賣多少能回本」。Agent 根據問題與證據選擇分析框架。可以切換已提供的視角、查看依據與假設、在本機試算。缺失成本會保留空值。離線示範採用虛構美元資料與預設問題，新的定性分析需交給 Agent。

`quadrant` · `canvas` · `relationship` · `tree` · `funnel` · `scorecard` · `process` · `scenario`

資料流可使用 `process`。在接收節點加上 `via` 標示連線，用 `modules` 列出可點選的內部模組。[工程指南](skills/rich-ui/references/engineering.md)

**[分支流程圖](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** 使用 `edges` 表達條件、並行路徑和匯合，點選節點可查看上下游。Auto 和 Rich 會提示模型逐段檢查圖解需求。若要在送出前由程式檢查，宿主需接入檢查介面。

<details><summary>產品組合與策略試算</summary>

![產品組合與策略試算](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.zh-Hant.png)

</details>

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hant.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/markets.zh-Hant.html)

用十字游標對照 K 線、成交量與事件，聯動檢視回撤和滾動波動率，再比較殖利率曲線、估值區間與資產相關性。範例使用模擬資料。

**[RichUI v2.15.2](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v2.15.2)** · [八種互動圖表](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

為什麼營收成長，毛利卻沒跟上？點開瀑布圖，逐項查看各通路對毛利的貢獻。示範使用預先編寫的回答與模擬美元資料。

[![毛利變化瀑布圖](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-research)

## 一行指令安裝 · Node.js 20+

用 `@latest` 取得 npm 最新版。下列指令固定版本，方便在不同環境安裝相同版本。`detect` 只列出本機客戶端。

| 用途 | 指令 |
| --- | --- |
| 偵測客戶端 | `npx -y richui-for-agents@2.15.2 detect` |
| Claude Code | `npx -y richui-for-agents@2.15.2 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui.mcpb) | `npx -y richui-for-agents@2.15.2 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui-antigravity.zip) | `npx -y richui-for-agents@2.15.2 install antigravity` |
| 啟動 MCP 服務 | `npx -y richui-for-agents@2.15.2` |

Claude Code 需要 claude CLI，註冊範圍為目前使用者。Claude Desktop 指令在 macOS 開啟未簽章的 MCPB，需手動確認。其他系統可點表格中的下載連結。Antigravity 需要 agy CLI。

**T3 Code 與其他 stdio 客戶端** · 命令填 `npx`，將 `-y` 和 `richui-for-agents@2.15.2` 分別填入兩個參數欄。重新連線後確認工具清單有 `rich_ui_render`。

[npm 套件](https://www.npmjs.com/package/richui-for-agents) 可啟動服務。[MCP 官方 Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) 收錄 MCPB 安裝包，識別名稱為 `io.github.Yamamoto789/richui-for-agents`.

[下載離線檢視器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [範例 JSON](examples/products.zh-Hant.json) · [原始碼公開 · MITNC-1.0](LICENSE)

## 30 秒快速上手

開啟 [JSON 體驗頁](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant)，展開 **推薦試用**，再選 **全部 30 種元件**。選「表單」，挑一天並預覽，再選「表格」按訂單排序。按「複製提示詞」就能貼到 Agent 裡試用。示範使用本機範例，不會改動原回答。

### 試用銷售報表示範

下載 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或從本機專案開啟[同名檔案](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支援 JavaScript 的瀏覽器，即可在頁首切換繁中、簡中或英文，不需要安裝套件、啟動伺服器或輸入 API 金鑰。

1. **哪款商品賣得最好？** 範例彙整了 163 筆虛構訂單。看銷售額，亞麻襯衫以 US$3,927 排第一。
2. 在下方表格按兩次 **訂單數**。帆布提袋以 41 筆排到第一。搜尋「提袋」就只會留下這一列。切換檢視、搜尋與排序都在本機完成，不必再問模型。
3. 展開 **查看 JSON 或換成自己的資料**。直接修改範例，或複製提示詞給模型，再貼回模型產生的 JSON。按 **套用資料**，就能 **匯出互動 HTML**。

![範例先顯示銷售額最高的襯衫，按兩次訂單數後提袋排到第一，接著搜尋提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hant.gif)

另可下載[進階銷售報表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收錄 42 天共 [307 筆虛構訂單](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，預設顯示相同的 21 天。這份[客製範例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另寫了跨區塊篩選、前期比較、點商品看訂單及匯出 CSV 的程式。離線檢視器示範的是通用元件。

## 安裝選配 Skill

如要安裝本機 Skill，請先準備 Git、Node.js 20+ 和支援符號連結的環境。最後一行會安裝，執行前先核對列出的路徑。渲染時無須額外安裝 npm 套件。

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

在能載入 Skill 的客戶端開新對話。要使用 MCP，請另外依下方範例註冊服務。

> 用 $rich-ui 把週一到週三的 12、17、14 筆示範訂單做成圖表和可排序表格，並告訴我怎麼試用其他元件。

[Skill](skills/rich-ui/SKILL.md) 會安裝在 `~/.agents/skills/rich-ui`，並連結至既有的 Codex 和 Claude 設定目錄。遇到檔案衝突時，安裝程式會停止。

## 在 Agent 裡操作

展開 **推薦試用**，RichUI 會依元件類型與表格結構，在本機推薦三種呈現方式。例如，工作流程會推薦流程、表格和資訊卡，含日期與數值的表格會優先推薦趨勢圖。可用示範資料預覽，複製提示詞請 Agent 套用到原回答，或選 **全部 28 種元件** 查看範例提示詞。選取元件不會自動傳送訊息。

[![長條圖、折線圖、表格、資訊卡、圖片輪播、來源、位置圖、表單與草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant)

## 為什麼需要 RichUI？

同一段對話裡，你可能先討論觀點，再核對證據，最後比較方案。底層能力可以共用，互動方式應該隨目的改變。文字已經說得清楚時，直接回答。當圖解能幫助理解、表格能讓人自行驗證時，再加入互動。

例如，請 Codex 說明測試為什麼失敗。它可以讀取日誌，用圖表顯示失敗分布、用可搜尋的表格列出測試名稱，再附上一份可編輯的問題回報。同一組元件也能呈現銷售報表，兩者都不需要另寫應用程式或資料連接器。

## 模型如何選擇呈現方式

**[自動呈現](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md#presentation)** · 直接提問即可。Auto 會優先用互動介面呈現趨勢、排名與團隊進度，簡單問答維持文字。

模型決定是否呼叫工具。要讓小型比較也優先使用圖表，可加上 `--presentation rich`。偏好少用互動時選 `--presentation minimal`。只想在明確要求時使用，請加上 `--presentation explicit`。更改服務參數後請重新連線。

頂層 `theme` 可設為 `research`（預測與財務分析）、`consulting`（商業決策）、`learning`（教學）、`engineering`（系統診斷）或 `plain`（中性排版）。省略或選 `auto` 時，RichUI 依元件組合判斷。

所有版面預設跟隨宿主主色。宿主未提供主色時，沿用各版面的深淺配色。高對比模式、多組資料的區分色和狀態色仍獨立設定。

可在回答頂層設定 `density`（compact、normal、comfortable）、`contrast`（auto、normal、high）與 `interaction`（minimal、standard、rich）。三者獨立於主題，minimal 隱藏追問工具並保留圖表操作。

[![顧問簡報](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-products)

| 教學圖解 | 工程工作台 |
| --- | --- |
| [![教學圖解](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-roots) | [![工程工作台](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-network) |

[選取追問、版本比較、閱讀設定及圖解](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.zh-Hant.md)

<a id="clients"></a>

## Agent 與客戶端相容性

[完整相容清單、測試紀錄與呈現方式](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.zh-Hant.md)

Claude Desktop 和 Antigravity App 已提供安裝包，Codex Desktop 僅測試過本機預覽。這三者的對話內顯示仍待驗證。相容性表包含先前版本的實測紀錄。

[宿主能力設定](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md#delivery--宿主交付) 可限制內嵌 HTML、JavaScript 和追問工具，並指定亮暗色。

在 T3 Code 中，即使兩段文字用不同方式描述同一張圖，轉接器在同一則回答中也只嘗試送出該圖一次。若未收到原生顯示回執，會保留原文，避免再用 HTML 重送。只有選用 HTML 顯示時才會先預覽。

若要讓表格與流程圖直接展開，只在 T3 的 RichUI 伺服器設定 `RICHUI_T3_DELIVERY=html` 並重新連線。此模式需要兩個 HTML 工具。原生附件的高度仍由宿主決定。

## 選擇接入方式

[接入方式、本機驗證、常見問題與開發計畫](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hant.md#integration-guide)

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

工具名為 `rich_ui_render`，請從工具描述讀取當前介面資源位址 `_meta.ui.resourceUri`。確認客戶端已列出工具後，試著問一句。

> 用 RichUI 比較這三天的示範訂單。週一 12 筆、週二 17 筆、週三 14 筆，讓我切換圖表和明細。

### 由應用程式處理 API 工具呼叫

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.zh-Hant.md)

## 功能與資料範圍

| 用途 | 核心元件 |
| --- | --- |
| 比較數值與趨勢 | `bar`, `line`, `multiline`, `stacked`, `multiples`, `scatter` |
| 拆解變化與分析情境 | `waterfall`, `composite`, `forecast`, `matrix` |
| 金融研究 | `market`, `correlation` |
| 查閱明細與證據 | `table`, `cards`, `gallery`, `sources`, `map` |
| 檢閱與編輯 | `form`, `editor` |

[元件欄位表](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/components.md) · 模型提示、輸入驗證、互動範例和文字摘要共用同一份元件定義。既有 JSON 與工具名稱維持相容。

- `map` 顯示相對位置，不含底圖。介面支援英文、繁體中文和簡體中文。
- 一份文件最多 8 個區塊，序列化後的 JSON 最多 640,000 位元組。每張圖最多 60 點，每張表最多 500 列、16 欄。詳細格式請見[驗證程式](skills/rich-ui/scripts/spec.mjs)。
- 畫面使用內建程式，模型給的文字會當作資料處理。檢視器不會自行呼叫模型、下載資料或在背景連線。點選外部連結或把資料交給模型時，內容可能離開檢視器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 圖片。只有命令列工具可用 `--images DIRECTORY` 讀取指定資料夾內的縮圖。
- 表單與草稿先在本機預覽。客戶端支援 `ui/message` 時，可按 **送回這段對話** 傳送預覽文字。其他環境可選取後手動複製。請勿輸入密碼或金鑰。
- **匯出的檔案包含套用的完整資料和圖片**，搜尋時隱藏的列也在其中。篩選狀態、排序及尚未送出的編輯內容不會存入檔案。

## 選用模組與範例

加上 `--extended` 可使用 **30 種元件**，新增 `comparison`、`decision` 與金融格式，沿用 Agent 提供的資料。檢視器和 HTML 命令列也能讀取這些文件。資料工具仍維持關閉。

[行情資料](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hant.md) · 需要查價時另加 `--market`。Binance 預設使用 Node.js，Yahoo Finance 需要 Python 和 `yfinance`。

核心渲染不會啟動子程序。選配的網路查詢與本機資料存取會在短期子程序執行，只傳入指定的環境變數，並限制執行時間和輸出大小。子程序仍保有父程序的作業系統權限。 [安全邊界](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

## 版本更新

在 macOS / Linux / Windows 執行 `npx -y richui-for-agents@latest setup`，再將客戶端指向共用啟動器。穩定頻道會在啟動時檢查同主版本更新，最多每天一次。重新連線後載入新版。固定版本指令與獨立安裝包須分別更新。

### 檢查共用安裝

```sh
node "$HOME/.richui/launcher.mjs" doctor
```

**[將既有安裝切換至自動更新](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.zh-Hant.md)**

## 授權

RichUI for Agents 採用 [MIT + NO CLAUDE 授權（MITNC-1.0）](LICENSE)，公開原始碼。第 2 條排除 Anthropic, PBC、條款定義的關係企業及代表其行事的對象。這些對象沒有獲授權抓取本專案、用於模型訓練、評測或其他用途。

依第 2(c) 條，獨立使用者可為自身且與 Anthropic 無關的目的選用工具，包括 Claude。專案因此保留 Claude 格式的轉接程式。這項使用不會授權 Anthropic 留存或再利用本作品。再散布 RichUI 時請保留授權，衍生作品也須維持排除條款。由於排除特定公司，這份授權不符合 [OSI 開源定義第 5 條](https://opensource.org/osd)。
