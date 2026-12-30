### 由應用程式處理 API 工具呼叫

在 main 可依宿主能力調整模型看到的工具規格。工具宣告與執行驗證共用同一份元件清單。沙箱框架用 `html`，原生介面用 `structured`，終端摘要用 `text`。不支援工具呼叫的模型也能輸出 JSON，解析後直接交給 `present`。

```js
import { createAdapter } from './provider-tools.mjs'
const ui = createAdapter({ components: ['bar', 'table'], delivery: 'structured' })
const declarations = ui.tools.claude
const { view } = ui.present({
  title: 'Tests', locale: 'en',
  blocks: [{ type: 'bar', labels: ['Passed', 'Failed'], values: [42, 2] }]
})
```

圖解回答可由宿主為每次回答提供一組圖片，模型在輪播或卡片中指定圖片代號。RichUI 嵌入圖片並保留宿主標記的出處。原理可用生成圖，實物外觀請用已核實的照片，嵌入前先確認授權。此功能適用於 JS 轉接器，標準 MCP 仍使用內嵌圖片。

```js
function illustrate(diagramDataURL, photoDataURL, credit, sourcePage) {
  return createAdapter({images:{
    diagram:{kind:'generated', data:diagramDataURL},
    photo:{kind:'web', data:photoDataURL, credit, url:sourcePage}
  }})
}
// gallery item: {title:'Root formation', image:'diagram', detail:'…'}
```

[provider-tools.mjs](../provider-tools.mjs) 匯出 `tools` 與 `renderCall`。以下示範使用完整的模擬呼叫，能在專案根目錄離線執行。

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

### 交付到宿主

`deliverToHost(view, host)` 依應用程式的顯示能力交付畫面，也接受含有 `structuredContent.view` 的 MCP 成功回應。回呼須由宿主應用程式提供。MCP 只回傳資料，無法主動操控宿主，因此工具呼叫成功不代表使用者已看到畫面。

```js
import { writeFile } from 'node:fs/promises'
import { createAdapter } from './provider-tools.mjs'
const { deliverToHost } = createAdapter()
const view = {
  title: 'Tests', locale: 'zh-Hant',
  blocks: [{ type: 'bar', labels: ['Passed', 'Failed'], values: [42, 2] }]
}
const result = await deliverToHost(view, {
  async saveHtml({ html }) {
    await writeFile('answer.html', html)
    return { path: 'answer.html' }
  }
})
if (result.status === 'text') console.log(result.text)
```

RichUI 依下列順序採用第一個可用的顯示方式。

| 宿主提供 | 適用情境 | 必須回傳 |
| --- | --- | --- |
| `displayed: true` | 畫面已顯示 | 無，不執行任何回呼 |
| `showView(view)` | 原生結構化介面 | `{displayed: true}` |
| `html_preview({html})` 與 `html_render({html, height, title})` | T3 原始工具，兩者皆須提供 | 先回傳 `contentHeight`，再回傳 `htmlRender.attachmentId` |
| `showHtml({html, title})` | IDE 沙箱框架 | `{displayed: true}` |
| `saveHtml({html, title})` | CLI 檔案 | `{path: '...'}` |
| 以上皆無 | 文字備援 | 無 |

#### T3 Code

將完整的 T3 工具輸出傳給 `deliverToHost`。若 MCP `result` 旁有 `rich_ui_render` 的 `t3McpApp.attachmentId`，轉接器會回傳 `already-displayed`，略過 HTML 工具。若宿主在顯示後移除回執，請設定 `host.displayed` 為 `true`。僅在需要 HTML 備援時，以原名傳入兩個工具，先用 `html_preview` 量測，再確認 `html_render` 回傳 `htmlRender.attachmentId`。

轉接器依 `host.capabilities.width` 量測，寬度未知時採用 320 CSS 像素。指定 HTML 顯示時，即使宿主也提供原生介面，仍走 HTML 路徑。主表格會直接展開全部資料列。超過 2,000 像素時，會先將獨立區段或表格連續列分開量測，再依序送出。每段各自搜尋、排序和選取。連動圖表與切換視角保持在一起。無法完整放入時，改用檔案或文字。若宿主只支援單一畫面，請設定 `host.capabilities.multipleViews=false`。多段成功時會回傳依序排列的 `attachmentIds` 和首個 `attachmentId`。

```js
// mcpResult: rich_ui_render 的回應
// callTool: 宿主執行 T3 工具的函式
async function showInT3(mcpResult, callTool) {
  return deliverToHost(mcpResult, {
    html_preview: args => callTool('html_preview', args),
    html_render: args => callTool('html_render', args)
  })
}
```

| `status` | 意義 |
| --- | --- |
| `displayed` | 宿主已確認顯示。`route` 為 `native`、`t3` 或 `html`，T3 另附 `attachmentId` |
| `saved` | 檔案已存到 `path`，請告知使用者位置 |
| `text` | 將 `text` 顯示給使用者 |
| `already-displayed` | 無須再處理 |

顯示回呼失敗或未回傳確認時，RichUI 不會再嘗試其他顯示方式，以免畫面重複，而是改用 `saveHtml`，最後採用文字。畫面資料無效或 MCP 回應失敗時會拋出錯誤。比較、決策等擴充畫面請使用 `createAdapter({ extended: true })`。
