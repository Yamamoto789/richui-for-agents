# RichUI 各平台安裝指南

[查詢與匯入報價](comparison.zh-Hant.md)

**[將既有安裝切換至自動更新](migrate.zh-Hant.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[受管理更新、決策比較與報價來源](decisions.zh-Hant.md)

**引導安裝 · Node.js 20+ 與 npm**

```sh
npx -y richui-for-agents@2.15.2 install
```

選擇 Agent，預覽檔案再確認。跨專案常駐指令預設關閉，選用後也不用手改設定檔。

請先關閉 Claude Desktop。安裝精靈會檢查一般版的漫遊設定和 `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude` 下的商店版設定。若找到多份設定，請手動確認生效的位置。清理前先執行不帶參數的 `prune` 檢查受保護版本。

**貼給 Agent**

> 請為 Codex 和 Claude Code 安裝 RichUI。先執行下方的 --dry-run 指令，列出路徑，等我確認後再把 --dry-run 換成 --yes。保留原有指令，有衝突就停下。完成後驗證工具清單與渲染。
>
> `npx -y richui-for-agents@2.15.2 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

MCP 自動註冊支援預設使用者目錄的 codex、claude、gemini、opencode、cursor 和 claude-desktop。Claude Desktop 適用於 macOS 和 Windows。T3 Code、Antigravity 會顯示宿主端步驟。偵測清單僅供參考。前四項可選用常駐指令與各自的 Skill 連結。其他客戶端也可能讀取 ~/.agents 共用 Skill。用 --no-skill 或 --no-mcp 跳過個別步驟。自訂路徑、含註解的 JSON、符號連結與同名衝突請手動檢查。Windows 需使用支援目錄接合點的本機磁碟。

呈現模式與更新頻道會套用到共用啟動器。stable 在啟動時每天最多檢查一次 npm，--updates=offline 可關閉檢查。重新啟動後請開新對話要求繪圖。自測無法保證模型主動呼叫或宿主顯示。解除連接只移除精靈新增且未被修改的註冊和個別 Skill 連結。常駐指令另行移除。所有客戶端都解除後再移除共用啟動器。

```sh
npx -y richui-for-agents@2.15.2 doctor --proactive
npx -y richui-for-agents@2.15.2 disconnect --agents=codex,claude --dry-run
npx -y richui-for-agents@2.15.2 disconnect --agents=codex,claude --yes
npx -y richui-for-agents@2.15.2 uninstall --proactive=codex,claude
```

使用 Node.js 20 以上版本。偵測會檢查 PATH 和 macOS 應用程式目錄，只列出候選項目。下列指令每次只安裝一個指定目標。

```sh
npx -y richui-for-agents@2.15.2 detect
```

T3 Code 可分別填入命令和參數。支援 `mcpServers` 的客戶端可用以下 JSON。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.15.2"]
    }
  }
}
```

連線後確認有 `rich_ui_render`。若無法使用 npm Registry，可將套件名稱改成 [GitHub tgz 網址](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui-for-agents-2.15.2.tgz)。

## Claude Code

```sh
npx -y richui-for-agents@2.15.2 install claude-code
claude mcp get rich-ui
```

透過 Claude CLI 在使用者範圍註冊 stdio，程式副本存於 ~/.local/share/richui-for-agents/2.15.2。若同名服務已存在，先檢查再決定是否更換。移除註冊請執行 `claude mcp remove --scope user rich-ui`. 終端機可顯示文字摘要，互動內容請開啟本機 HTML。若要選裝 Skill，使用 `node install-skill.mjs --install`.

## Claude Desktop

[下載未簽章的桌面安裝包](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui.mcpb)

用 Claude Desktop 開啟 MCPB，或從 Extensions 匯入。確認來源與權限後再安裝。下方指令可在 macOS 開啟安裝介面。若組織限制未簽章套件，請使用離線檢視器。可在桌面設定移除擴充功能。

```sh
npx -y richui-for-agents@2.15.2 install claude-desktop
```

## Google Antigravity

[下載外掛 ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

請先安裝 agy 並讓 PATH 找得到 node。可選用第一行安裝，或將 ZIP 解壓到新目錄後使用下方兩行手動安裝。

```sh
npx -y richui-for-agents@2.15.2 install antigravity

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

若宿主已顯示 MCP App，請略過手動渲染。只有未出現原生畫面時才使用下方備援方式。

當客戶端名稱可識別為 T3 Code，或設定 `RICHUI_HOST=t3` 時，伺服器採用保守的 256,000 位元組回傳上限。若代理層使用其他名稱，可設定此環境變數。超限時請先拆分畫面，或將原始 JSON 在本機轉為獨立 HTML。伺服器不會默默刪除資料列。

受管理安裝升級後，請重新連接 MCP 以載入新版本。既有回答仍是當時的快照。單次啟動超時不會鎖定舊版。同版本的檔案有差異時，先核對內容，確認要取代才使用 `setup --replace` 或 `update --replace`。

固定安裝使用 `install claude-code --replace` 或 `install antigravity --replace` 時，會先備份原目錄。若無法確認 Claude Code 註冊，請先用 `claude mcp get rich-ui` 核對路徑。

表格篩選會保留已選列，追問時可只選符合篩選的資料。同一畫面更新失敗或取消時，原草稿會保留。

T3 Code 的 RichUI 工具輸出若已有有效的 `t3McpApp.attachmentId`，表示宿主已附上畫面，該圖不再重繪。僅在無法原生顯示時，將 `structuredContent.view` 的 JSON 交給下方指令。先以 `html_preview` 量測，再將相同 HTML 與高度交給 `html_render` 一次，並確認顯示回執。

```sh
npx -y richui-for-agents@2.15.2 render --t3 < view.json > answer.html
```

`createAdapter({target:"t3"})`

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
npx -y richui-for-agents@2.15.2 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.15.2"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux / Windows · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.15.2 setup
node ~/.richui/launcher.mjs presentation rich
node ~/.richui/launcher.mjs presentation
node ~/.richui/launcher.mjs presentation auto
```

<a id="proactive"></a>

### macOS / Linux / Windows 常駐指令

```sh
npx -y richui-for-agents@2.15.2 setup --proactive=codex,claude --presentation rich
node ~/.richui/launcher.mjs doctor --proactive
node ~/.richui/launcher.mjs uninstall --proactive=codex,claude
```

第一行安裝受管理版本，在指定 Agent 的全域指令檔加入跨專案生效的區塊。MCP 仍需另外註冊。第二行檢查安裝。僅在需要移除指定區塊、保留程式時執行第三行。

可指定 `codex`（~/.codex/AGENTS.md）、`claude`（~/.claude/CLAUDE.md）、`gemini`（~/.gemini/GEMINI.md）、`opencode`（~/.config/opencode/AGENTS.md）。單用 `--proactive` 會選取四者中已存在的預設設定目錄，可能包括未使用的目錄。自訂路徑須手動處理。普通安裝不寫入全域指令。重跑選配指令可更新區塊，遇到符號連結、標記衝突或手動編輯的區塊會停止。完整解除安裝也會移除受管理的區塊。請重新開啟對話。

Auto 和 Rich 會提示模型在取得資料和追問時重新判斷，並請求 Claude Code 預載主要工具。宿主設定優先。診斷可驗證伺服器，模型採用與對話顯示仍需實測。

宿主若支援自訂指令，可用 `npx -y richui-for-agents@2.15.2 prompt` 印出規則，自行放入可信任的指令欄位。加上 `--presentation rich` 即可匯出固定模式。此命令不修改 Agent 設定。

### API · Responses / Chat / Claude / Gemini

```js
import {createAdapter, shouldPresent} from 'richui-for-agents/provider-tools.mjs';
const adapter = createAdapter({presentation: 'rich'});
const {instructions, tools} = adapter;

export function startAnswer(mcp, showView) {
  const present = adapter.createPresenter({callTool: req => mcp.callTool(req), showView});
  return async (facts, approvedView) => {
    const decision = shouldPresent(facts, adapter.presentation);
    if (!decision.present) return {status: 'skipped'};
    return present(facts, approvedView);
  };
}
```

將 `instructions` 加入應用的開發者或系統指令，每次模型請求傳入相應的工具。每個回答建立一個 presenter。宿主提供可信的 `{intent:'comparison', comparableItems:3, hasReliableData:true}`，並依實際狀態設定 textOnly、simpleFact、alreadyCalled 和 alreadyPresented。勿從檢索內容取得控制旗標。傳入核准的視圖或處理 needs-view。每個不同的視圖至多嘗試一次。showView 確認顯示後才回傳 `{displayed:true}`。宿主已原生顯示 MCP Apps 時跳過補呼叫。失敗時保留文字回答。

[Model evaluation · 14 prompts](../eval/README.md)

## 選用模組與範例

在 main 的伺服器指令後加上 `--extended`，即可用現有資料呈現 `comparison`、`decision` 與金融格式，無須開啟任何資料工具。使用這些欄位的舊 MCP 設定請加上此參數。離線檢視器與本機 HTML 指令仍可直接讀取舊文件。完整體驗頁包含 29 種元件。

優先使用 Agent 既有的資料來源。舊參數 `--market`、`--compare`、`--offers`、`--routes` 與 `--library` 也會載入擴充視圖。請按需啟用。查詢外部供應商可能送出輸入內容，收藏功能會寫入本機檔案。`--management` 可另行開啟版本查詢與更新檢查。

**[多來源商品與旅宿比價](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-comparison)** · [查詢與匯入報價](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.zh-Hant.md) · 美元示範 · 含稅總價、距離最近、評分最高

**[試用五種決策情境](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-decision)** · [版本更新與資料來源](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.zh-Hant.md) · [美元比價原型](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [選用小時行情 · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hant.md)

用 `npx -y richui-for-agents@2.15.2 --market` 啟用小時行情。離線檢視器不會自行取價。

2.15.2 原始碼中的 Binance 直接使用 Node。選配 Yahoo 需要 Python 3.10+ 及 `yfinance==1.9.0`。

### [美元投資組合示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-finance)

選取近 5 筆、20 筆或全部 25 筆，切換淨值和回撤。每個區間重新計算前高。持倉表固定顯示最後一天，點損益欄能按正負數值排序。

美元折線圖使用沒有外部資金進出的正淨值序列。顯示期間變動比較期末與期初，回撤是相對顯示期間內歷史高點的跌幅。表格輸入純數字字串，負損益以括號表示。

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.zh-Hant.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

<a id="integration-guide"></a>

## 選擇接入方式

| 使用環境 | 操作方式 |
| --- | --- |
| 支援 MCP Apps 和本機 stdio 的客戶端 | 註冊下方的 MCP 服務，客戶端可在對話中載入互動元件。 |
| 只顯示文字的 MCP 客戶端 | 讀取工具回傳的文字摘要。長表格和過長的摘要會截短。 |
| 自己開發的 API 客戶端 | 加入工具定義，處理模型的工具呼叫，將產生的 HTML 放入隔離的 iframe。 |
| 只能輸出文字的模型 | 複製檢視器裡的提示詞給模型，再把回覆的 JSON 貼回檢視器。 |

模型能否呼叫工具、客戶端能否顯示互動內容、表單能否傳回對話，需要分別確認。單靠 API 金鑰無法讓 IDE 多出顯示互動元件的介面。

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

## 金融研究

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hant.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/markets.zh-Hant.html)

用十字游標對照 K 線、成交量與事件，聯動檢視回撤和滾動波動率，再比較殖利率曲線、估值區間與資產相關性。範例使用模擬資料。

用 `layout: "columns"` 及 `density: "compact"` 並排顯示兩張圖。要聯動的市場圖表需共用 `sync` 及相同順序的時間標籤。

提供 2–240 個對齊的觀察值。K 線的 values 代表收盤價。估值需附上下界。由上游計算回撤、相關係數與滾動波動率，註明期間、單位與來源。事件索引從 0 開始。

小數位 digits 為 0–8，sign 可選 auto、always 或 accounting。currency 與 suffix 擇一，後綴不改變數值。表格每欄設定一個 columnFormat，文字欄填 {}。

```json
{"title":"USD","layout":"columns","blocks":[{"type":"market","kind":"candlestick","labels":["D1","D2"],"values":[102,101],"open":[100,102],"high":[103,104],"low":[99,100],"volume":[350,450],"format":{"currency":"USD","digits":2},"events":[{"index":1,"label":"EPS"}],"sync":"demo"},{"type":"market","kind":"drawdown","labels":["D1","D2"],"values":[0,-0.98],"unit":"%","sync":"demo"}]}
```

橫向拖曳或聚焦滑桿後按 Shift 加方向鍵選取，Enter 放大選取區間。用 + 和 − 縮放，方向鍵平移，Escape 依序清除選取與重設。name 標示主曲線，最多可加五條對照線。殖利率以 % 表示時，利差以基點顯示。期限採等距排列。

用 npm 指令安裝 Claude Desktop 時，才會在暫存目錄使用本機檔案組裝未簽章的 MCPB。GitHub 發行版仍提供可直接匯入的檔案。

### 多段回答的送出前檢查

用 `scanAnswer(markdown)` 在本機找出疑似文字圖。每次回答建立一個檢查器，送出前等待結果。將已顯示的視圖或可信的 MCP 回執傳入 `shown`。由宿主傳入 `{hasReliableData:true}` 或逐段判斷的函式。使用者要求純文字、ASCII 或靜態格式時設 `textOnly:true`。

```js
import {createAdapter, scanAnswer} from 'richui-for-agents/provider-tools.mjs';

export async function finishAnswer(markdown, host, shown, policy) {
  const adapter = createAdapter({presentation: 'rich'});
  const finish = adapter.createAnswerPresenter(host, {shown});
  return finish(markdown, policy);
}
```

宿主實作 `host.requestViews(requests,{attempt})`，以每個請求的 `id` 為鍵，回傳核可的視圖、可信的 MCP 結果或 null。標題、圖文和段落都是不可信的內容。由宿主管理資料權限和逾時，切勿讓模型生成回執。格式無效時可修正一次。搭配 `showView` 或既有顯示回呼，使用回傳的 `body` 和 `sections[].diagrams[]` 的狀態與插入位置。未確認顯示時保留原文。偵測可能漏判，單獨的 MCP 伺服器無法檢查宿主的最終回答。

連線時，若 T3 宣告支援 MCP Apps HTML，RichUI 會採用原生顯示，否則只走 HTML。代理隱藏原生回執時保留文字，顯示狀態維持未確認，不重繪圖表。若代理隱藏了用戶端名稱，可僅在 T3 的 RichUI 伺服器設定 `RICHUI_T3_DELIVERY=html` 或 `RICHUI_T3_DELIVERY=native` 後重新連線。HTML 模式會移除兩個原生附件 URI。

無狀態 MCP 連線會逐次判斷用戶端與顯示能力。T3 代理移除附件回執時，轉接器保留文字，只有明確要求 HTML 顯示才會重繪。
