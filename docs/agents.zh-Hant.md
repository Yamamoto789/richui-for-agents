# RichUI 各平台安裝指南

[查詢與匯入報價](comparison.zh-Hant.md)

**[將既有安裝切換至自動更新](migrate.zh-Hant.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[受管理更新、決策比較與報價來源](decisions.zh-Hant.md)

使用 Node.js 20 以上版本。偵測會檢查 PATH 和 macOS 應用程式目錄，只列出候選項目。下列指令每次只安裝一個指定目標。

```sh
npx -y richui-for-agents@2.2.0 detect
```

T3 Code 可分別填入命令和參數。支援 `mcpServers` 的客戶端可用以下 JSON。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.2.0"]
    }
  }
}
```

連線後確認有 `rich_ui_render`。若無法使用 npm Registry，可將套件名稱改成 [GitHub tgz 網址](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui-for-agents-2.2.0.tgz)。

## Claude Code

```sh
npx -y richui-for-agents@2.2.0 install claude-code
claude mcp get rich-ui
```

透過 Claude CLI 在使用者範圍註冊 stdio，程式副本存於 ~/.local/share/richui-for-agents/2.2.0。若同名服務已存在，先檢查再決定是否更換。移除註冊請執行 `claude mcp remove --scope user rich-ui`. 終端機可顯示文字摘要，互動內容請開啟本機 HTML。若要選裝 Skill，使用 `node install-skill.mjs --install`.

## Claude Desktop

[下載未簽章的桌面安裝包](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui.mcpb)

用 Claude Desktop 開啟 MCPB，或從 Extensions 匯入。確認來源與權限後再安裝。下方指令可在 macOS 開啟安裝介面。若組織限制未簽章套件，請使用離線檢視器。可在桌面設定移除擴充功能。

```sh
npx -y richui-for-agents@2.2.0 install claude-desktop
```

## Google Antigravity

[下載外掛 ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

請先安裝 agy 並讓 PATH 找得到 node。可選用第一行安裝，或將 ZIP 解壓到新目錄後使用下方兩行手動安裝。

```sh
npx -y richui-for-agents@2.2.0 install antigravity

# Manual / 手動 / 手动
agy plugin validate ./richui-antigravity --strict
agy plugin install ./richui-antigravity
```

- **Inline** · `rich_ui_render` — 在對話顯示，依主機上限要求高度，內嵌最高 780 px。較長內容可捲動。
- **Side panel** · `rich_ui_workspace` — 請 Agent 在側欄開啟自訂資料。以下是工具參數範例。
- **Full page** · 從 Plugins → RichUI Workspace 開啟。手動開啟會顯示預設美元範例。CLI 僅回傳文字。可從 Plugins 移除外掛。

```json
{"view":{"title":"USD demo","locale":"zh-Hant","blocks":[{"type":"bar","labels":["A","B"],"values":[120,95],"unit":" USD"}]}}
```

## T3 Code · Codex · 其他客戶端

依首頁 MCP 設定填入絕對路徑。T3 可用原生 HTML。終端機可用下方指令匯出獨立檔案。Claude Web 無法直接連到本機 stdio 套件，本專案未提供公開的遠端 MCP 或帳號。

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.zh-Hant.json > demo.html
```

> 用 RichUI 將 120 美元和 95 美元兩筆虛構銷售做成圖表及可排序表格。

虛構金額範例預設使用美元。實際資料保留原幣別，沒有套用匯率。

<a id="presentation"></a>

## 自動呈現

直接提問即可。Auto 會優先用互動介面呈現趨勢、排名與團隊進度，簡單問答維持文字。

> 依 p95 延遲排列三個服務，單位 ms。東區 115、中區 180、西區 95。

- Auto（預設）優先用互動介面呈現結構化分析。
- Rich 也適用小型比較、架構與原理解釋。
- Minimal 僅在互動能顯著減少操作時主動呈現。
- Explicit 等使用者指定 RichUI 或要求互動介面。

MCP 啟動時依序採用命令列、RICHUI_PRESENTATION、已儲存設定、auto。變更後請重新啟動宿主。單獨使用 Skill 時預設 Auto，可由宿主或使用者指定。API 宿主直接傳入 createAdapter 選項。呈現由模型決定，使用者指定格式優先，介面不可用時退回文字。不額外調用模型、監控對話或收集遙測。

### MCP · CLI

```sh
npx -y richui-for-agents@2.2.0 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.2.0"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.2.0 setup
node ~/.richui/launcher.mjs presentation rich
node ~/.richui/launcher.mjs presentation
node ~/.richui/launcher.mjs presentation auto
```

### API · Responses / Chat / Claude / Gemini

```js
import {createAdapter} from 'richui-for-agents/provider-tools.mjs';
const {instructions, tools} = createAdapter({presentation: 'auto'});
```

[Model evaluation · 14 prompts](../eval/README.md)
