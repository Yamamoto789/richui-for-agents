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
