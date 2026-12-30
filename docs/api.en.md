### Handle model API calls

On main, match the model’s tool schema to the host. Both discovery and validation use the same component list. Choose `html` for a sandboxed frame, `structured` for a native UI, or `text` for a terminal summary. A model without tool calling can return JSON directly to `present`.

```js
import { createAdapter } from './provider-tools.mjs'
const ui = createAdapter({ components: ['bar', 'table'], delivery: 'structured' })
const declarations = ui.tools.claude
const { view } = ui.present({
  title: 'Tests', locale: 'en',
  blocks: [{ type: 'bar', labels: ['Passed', 'Failed'], values: [42, 2] }]
})
```

For illustrated answers, the host can supply a per-answer image map. The model selects IDs in gallery or cards. RichUI embeds the supplied images and preserves the host’s attribution. Use generated diagrams for concepts and verified photographs for real appearance. Check rights before embedding. This feature belongs to the JS adapter. Standard MCP still takes embedded images.

```js
function illustrate(diagramDataURL, photoDataURL, credit, sourcePage) {
  return createAdapter({images:{
    diagram:{kind:'generated', data:diagramDataURL},
    photo:{kind:'web', data:photoDataURL, credit, url:sourcePage}
  }})
}
// gallery item: {title:'Root formation', image:'diagram', detail:'…'}
```

[provider-tools.mjs](../provider-tools.mjs) exports `tools` and `renderCall`. This example uses a complete sample call so it can run offline from the project root.

```js
import { tools, renderCall } from './provider-tools.mjs'
const declarations = tools.responses
const call = {
  type: 'function_call', name: 'rich_ui_render', call_id: 'demo',
  arguments: JSON.stringify({
    title: 'Sample orders', locale: 'en',
    blocks: [{ type: 'bar', labels: ['Mon', 'Tue'], values: [12, 17] }]
  })
}
const { html, reply } = renderCall('responses', call)
```

Include `declarations` in your model request. Pass only a completed `rich_ui_render` call to the adapter. Your application handles errors, displays `html` in a sandboxed iframe such as `sandbox="allow-scripts"` with `srcdoc`, and returns `reply` in the next request with the required conversation context.

| Adapter | Input | Response |
| --- | --- | --- |
| `responses` | Responses function call | `function_call_output` |
| `chat` | One Chat Completions tool call | Tool message |
| `claude` | `tool_use` block | `tool_result` block |
| `gemini` | Part containing `functionCall` | Part containing `functionResponse` |

### Deliver to the host

`deliverToHost(view, host)` hands a view to whatever your application can display. It also accepts a successful MCP response containing `structuredContent.view`. Your application must supply the callbacks. MCP returns data and cannot operate the host, so a successful tool call does not mean the user saw the view.

```js
import { writeFile } from 'node:fs/promises'
import { createAdapter } from './provider-tools.mjs'
const { deliverToHost } = createAdapter()
const view = {
  title: 'Tests', locale: 'en',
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

RichUI uses the first display option available in this order.

| Host provides | Suited to | Must return |
| --- | --- | --- |
| `displayed: true` | View already shown | Nothing, no callback runs |
| `showView(view)` | Native structured UI | `{displayed: true}` |
| `html_preview({html})` and `html_render({html, height, title})` | Original T3 tools, both required | `contentHeight`, then `htmlRender.attachmentId` |
| `showHtml({html, title})` | Sandboxed frame in an IDE | `{displayed: true}` |
| `saveHtml({html, title})` | CLI file | `{path: '...'}` |
| None of these | Text fallback | Nothing |

#### T3 Code

Pass the complete T3 tool output to `deliverToHost`. A `t3McpApp.attachmentId` for `rich_ui_render` beside the MCP `result` returns `already-displayed` without invoking HTML tools. If the host strips the receipt after displaying the app, set `host.displayed` to `true`. For the HTML fallback, pass both T3 tools under their original names. The adapter previews the HTML and requires `htmlRender.attachmentId` from the renderer.

The adapter measures at `host.capabilities.width` or 320 CSS pixels if unknown. The HTML-only route bypasses native display even if both are available. Primary tables start with all rows visible. Beyond 2,000 px the adapter measures independent sections or consecutive table ranges before sending anything. Search, sort and selections apply to each range separately. Linked charts and perspectives stay together. If no complete layout fits, delivery falls back to a file or text. Use `host.capabilities.multipleViews=false` for a single frame. Successful multi-part results include ordered `attachmentIds` and the first `attachmentId`.

```js
// mcpResult: the rich_ui_render response
// callTool: your host function that runs a T3 tool
async function showInT3(mcpResult, callTool) {
  return deliverToHost(mcpResult, {
    html_preview: args => callTool('html_preview', args),
    html_render: args => callTool('html_render', args)
  })
}
```

| `status` | Meaning |
| --- | --- |
| `displayed` | The host confirmed display. `route` is `native`, `t3` or `html`. T3 also returns `attachmentId` |
| `saved` | File written to `path`. Tell the user where it is |
| `text` | Show `text` to the user |
| `already-displayed` | Nothing more to do |

If a display callback fails or returns no confirmation, RichUI does not try another display method, which avoids duplicates. It moves to `saveHtml`, then text. An invalid view or a failed MCP response throws an error. For comparison, decision or other extended views, use `createAdapter({ extended: true })`.
