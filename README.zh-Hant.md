# RichUI for Agents

[English](README.md) · [下載離線檢視器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [範例 JSON](examples/products.zh-Hant.json) · [原始碼公開 · MITNC-1.0](LICENSE)

**讓 AI 的回答變成能查數值的圖表、可排序的表格，或填完能先預覽的表單。** 模型提供結構化資料，RichUI 驗證內容後，用內建元件畫出介面。

## 先試一個問題

下載 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或從本機專案開啟[同名檔案](viewer.html)。使用支援 JavaScript 的瀏覽器，即可在頁首切換繁體中文或英文，不需要安裝套件、啟動伺服器或輸入 API 金鑰。

1. **哪款商品賣得最好？** 範例彙整了 163 筆虛構訂單。看銷售額，亞麻襯衫以 A$3,927 排第一。
2. 在下方表格按兩次 **訂單數**。帆布提袋以 41 筆排到第一。搜尋「提袋」就只會留下這一列。切換檢視、搜尋與排序都在本機完成，不必再問模型。
3. 展開 **查看 JSON 或換成自己的資料**。直接修改範例，或複製提示詞給模型，再貼回模型產生的 JSON。按 **套用資料**，就能 **匯出互動 HTML**。

![範例先顯示銷售額最高的襯衫，按兩次訂單數後提袋排到第一，接著搜尋提袋。](assets/demo.zh-Hant.gif)

另可下載[進階銷售報表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收錄 42 天共 [307 筆虛構訂單](examples/sales-sample.csv)，預設顯示相同的 21 天。這份[客製範例](examples/sales.html)另寫了跨區塊篩選、前期比較、點商品看訂單及匯出 CSV 的程式。離線檢視器示範的是通用元件。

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

[provider-tools.mjs](provider-tools.mjs) 匯出 `tools` 與 `renderCall`。以下示範使用完整的模擬呼叫，能在專案根目錄離線執行。

```js
import { tools, renderCall } from './provider-tools.mjs'
const declarations = tools.responses
const call = {
  type: 'function_call', name: 'rich_ui_render', call_id: 'demo',
  arguments: JSON.stringify({
    title: '示範訂單', locale: 'zh-Hant',
    blocks: [{ type: 'bar', labels: ['週一', '週二'], values: [12, 17] }]
  })
}
const { html, reply } = renderCall('responses', call)
```

把 `declarations` 加入模型請求的工具清單，只處理名稱為 `rich_ui_render` 的完整呼叫。應用程式負責處理錯誤，將 `html` 放入隔離的 iframe，例如設定 `sandbox="allow-scripts"` 後指定 `srcdoc`，並依 API 格式把 `reply` 和所需的對話內容送入下一輪請求。

| 格式 | 輸入 | 回傳 |
| --- | --- | --- |
| `responses` | Responses 的 function call | `function_call_output` |
| `chat` | Chat Completions 的一筆工具呼叫 | 工具訊息 |
| `claude` | `tool_use` 區塊 | `tool_result` 區塊 |
| `gemini` | 包含 `functionCall` 的 Part | 包含 `functionResponse` 的 Part |

## 功能與資料範圍

- 九種區塊為長條圖、折線圖、表格、資訊卡、圖片輪播、來源清單、相對位置圖、表單和草稿編輯器。每張圖顯示一組數列。位置示意不含底圖。元件標籤支援繁中、簡中及英文。檢視器操作介面提供繁中與英文。
- 一份文件最多 8 個區塊，序列化後的 JSON 最多 640,000 位元組。每張圖最多 60 點，每張表最多 500 列、16 欄。詳細格式請見[驗證程式](skills/rich-ui/scripts/spec.mjs)。
- 畫面使用內建程式，模型給的文字會當作資料處理。檢視器不會自行呼叫模型、下載資料或在背景連線。點選外部連結或把資料交給模型時，內容可能離開檢視器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 圖片。只有命令列工具可用 `--images DIRECTORY` 讀取指定資料夾內的縮圖。
- 表單與草稿先在本機預覽。客戶端支援 `ui/message` 時，可按 **送回這段對話** 傳送預覽文字。其他環境可選取後手動複製。請勿輸入密碼或金鑰。
- **匯出的檔案包含套用的完整資料和圖片**，搜尋時隱藏的列也在其中。篩選狀態、排序及尚未送出的編輯內容不會存入檔案。

## 本機驗證

```sh
npm run build
npm test
```

建置會重新產生檢視器、週報範例及 Skill 內的授權副本。測試涵蓋資料驗證、畫面產生、離線匯出、銷售數字、MCP 訊息及四種模擬 API 工具呼叫格式。選用的 SDK 互通測試需要 Node.js 22.12 或更新版本，請執行 `npm ci --ignore-scripts` 再執行 `npm run interop`。用 `node tests/interactions.mjs > controls.html` 與 `node tests/bridge.mjs > bridge.html` 產生兩個瀏覽器測試頁，開啟後可在主控台查看結果。後者使用模擬主機。

尚未逐一驗證所有模型或 IDE。套件已停用 npm 發布。

## 授權

RichUI for Agents 採用 [MIT + NO CLAUDE 授權（MITNC-1.0）](LICENSE)，公開原始碼。第 2 條排除 Anthropic, PBC、條款定義的關係企業及代表其行事的對象。這些對象沒有獲授權抓取本專案、用於模型訓練、評測或其他用途。

依第 2(c) 條，獨立使用者可為自身且與 Anthropic 無關的目的選用工具，包括 Claude。專案因此保留 Claude 格式的轉接程式。這項使用不會授權 Anthropic 留存或再利用本作品。再散布 RichUI 時請保留授權，衍生作品也須維持排除條款。由於排除特定公司，這份授權不符合 [OSI 開源定義第 5 條](https://opensource.org/osd)。
