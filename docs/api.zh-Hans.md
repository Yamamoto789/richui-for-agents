### 由应用程序处理 API 工具调用

在 main 可依宿主能力调整模型看到的工具规格。工具宣告与执行验证共用同一份组件清单。沙箱框架用 `html`，原生界面用 `structured`，终端摘要用 `text`。不支持工具呼叫的模型也能输出 JSON，解析后直接交给 `present`。

```js
import { createAdapter } from './provider-tools.mjs'
const ui = createAdapter({ components: ['bar', 'table'], delivery: 'structured' })
const declarations = ui.tools.claude
const { view } = ui.present({
  title: 'Tests', locale: 'en',
  blocks: [{ type: 'bar', labels: ['Passed', 'Failed'], values: [42, 2] }]
})
```

图解回答可由宿主为每次回答提供一组图片，模型在轮播或卡片中指定图片代号。RichUI 嵌入图片并保留宿主标记的出处。原理可用生成图，实物外观请用已核实的照片，嵌入前先确认授权。此功能适用于 JS 适配器，标准 MCP 仍使用内嵌图片。

```js
function illustrate(diagramDataURL, photoDataURL, credit, sourcePage) {
  return createAdapter({images:{
    diagram:{kind:'generated', data:diagramDataURL},
    photo:{kind:'web', data:photoDataURL, credit, url:sourcePage}
  }})
}
// gallery item: {title:'Root formation', image:'diagram', detail:'…'}
```

[provider-tools.mjs](../provider-tools.mjs) 导出 `tools` 与 `renderCall`。以下示范使用完整的模拟调用，能在项目根目录离线执行。

```js
import { tools, renderCall } from './provider-tools.mjs'
const declarations = tools.responses
const call = {
  type: 'function_call', name: 'rich_ui_render', call_id: 'demo',
  arguments: JSON.stringify({
    title: '示范订单', locale: 'zh-Hans',
    blocks: [{ type: 'bar', labels: ['周一', '周二'], values: [12, 17] }]
  })
}
const { html, reply } = renderCall('responses', call)
```

把 `declarations` 加入模型请求的工具清单，只处理名称为 `rich_ui_render` 的完整调用。应用程序负责处理错误，将 `html` 放入隔离的 iframe，例如设置 `sandbox="allow-scripts"` 后指定 `srcdoc`，并依 API 格式把 `reply` 和所需的对话内容送入下一轮请求。

| 格式 | 输入 | 返回 |
| --- | --- | --- |
| `responses` | Responses 的 function call | `function_call_output` |
| `chat` | Chat Completions 的一笔工具调用 | 工具消息 |
| `claude` | `tool_use` 区块 | `tool_result` 区块 |
| `gemini` | 包含 `functionCall` 的 Part | 包含 `functionResponse` 的 Part |
