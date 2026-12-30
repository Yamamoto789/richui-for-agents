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

### 交付到宿主

`deliverToHost(view, host)` 根据应用程序的显示能力交付画面，也接受含有 `structuredContent.view` 的 MCP 成功响应。回调须由宿主应用程序提供。MCP 只返回数据，无法主动操控宿主，因此工具调用成功不代表用户已看到画面。

```js
import { writeFile } from 'node:fs/promises'
import { createAdapter } from './provider-tools.mjs'
const { deliverToHost } = createAdapter()
const view = {
  title: 'Tests', locale: 'zh-Hans',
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

RichUI 按下列顺序采用第一个可用的显示方式。

| 宿主提供 | 适用场景 | 必须返回 |
| --- | --- | --- |
| `displayed: true` | 画面已显示 | 无，不执行任何回调 |
| `showView(view)` | 原生结构化界面 | `{displayed: true}` |
| `html_preview({html})` 与 `html_render({html, height, title})` | T3 原始工具，两者均须提供 | 先返回 `contentHeight`，再返回 `htmlRender.attachmentId` |
| `showHtml({html, title})` | IDE 沙箱框架 | `{displayed: true}` |
| `saveHtml({html, title})` | CLI 文件 | `{path: '...'}` |
| 以上均无 | 文字备用 | 无 |

#### T3 Code

将完整的 T3 工具输出传给 `deliverToHost`。若 MCP `result` 旁有 `rich_ui_render` 的 `t3McpApp.attachmentId`，适配器会返回 `already-displayed`，跳过 HTML 工具。若宿主在显示后移除回执，请设置 `host.displayed` 为 `true`。仅在需要 HTML 备用方案时，以原名传入两个工具，先用 `html_preview` 测量，再确认 `html_render` 返回 `htmlRender.attachmentId`。

适配器按 `host.capabilities.width` 测量，宽度未知时采用 320 CSS 像素。指定 HTML 显示时，即使宿主也提供原生界面，仍走 HTML 路径。主表格会直接展开全部数据行。超过 2,000 像素时，会先将独立区段或表格连续行分开测量，再依次发送。每段各自搜索、排序和选择。联动图表与切换视角保持在一起。无法完整放入时，改用文件或文本。若宿主只支持单个画面，请设置 `host.capabilities.multipleViews=false`。多段成功时会返回按顺序排列的 `attachmentIds` 和首个 `attachmentId`。

```js
// mcpResult: rich_ui_render 的响应
// callTool: 宿主执行 T3 工具的函数
async function showInT3(mcpResult, callTool) {
  return deliverToHost(mcpResult, {
    html_preview: args => callTool('html_preview', args),
    html_render: args => callTool('html_render', args)
  })
}
```

| `status` | 含义 |
| --- | --- |
| `displayed` | 宿主已确认显示。`route` 为 `native`、`t3` 或 `html`，T3 另附 `attachmentId` |
| `saved` | 文件已保存到 `path`，请告知用户位置 |
| `text` | 将 `text` 显示给用户 |
| `already-displayed` | 无须再处理 |

显示回调失败或未返回确认时，RichUI 不会再尝试其他显示方式，以免画面重复，而是改用 `saveHtml`，最后采用文字。画面数据无效或 MCP 响应失败时会抛出错误。比较、决策等扩展画面请使用 `createAdapter({ extended: true })`。
