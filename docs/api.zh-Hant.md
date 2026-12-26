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
