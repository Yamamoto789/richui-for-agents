# RichUI for Agents

[繁體中文](README.zh-Hant.md) · [Download viewer](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [Sample JSON](examples/products.en.json) · [Source-available · MITNC-1.0](LICENSE)

**Turn an AI reply into a chart you can inspect, a table you can sort, or a form you can review.** The model supplies structured data. RichUI validates it and draws the interface with built-in components.

## Try it without an account

Download [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) or open the [copy in this repository](viewer.html) locally in a browser with JavaScript enabled. It opens with 163 simulated orders already summarized. No server, API key or Node.js installation is needed.

1. Which product sold best? The revenue chart puts the linen shirt first at A$3,927.
2. Click **Orders** twice in the table. The canvas tote moves to first place with 41 orders. Search for **tote** to isolate the row.
3. Expand **View JSON or use your own data**. Edit the example or copy the prompt for your model. Paste a valid response, press **Apply JSON**, then **Export HTML**. Sorting and searching work locally without another model call.

![The sample reply first shows the highest revenue, then sorts by order count and searches for canvas totes.](assets/demo.en.gif)

The [advanced dashboard](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html) is a separate [custom example](examples/sales.html) in Traditional Chinese. It contains [307 simulated orders](examples/sales-sample.csv) over 42 days and starts with the same 21-day period. Linked filters, product drill-down, comparisons with the previous period and CSV export come from that example’s own code. The offline viewer uses the standard blocks.

## Integrate with an agent

| Where the reply appears | How to use RichUI |
| --- | --- |
| A client that supports MCP Apps and local stdio | Register the server below. The client can display the tool’s UI resource inline. |
| A text-only MCP client | Read the summary in the tool result. Long tables and summaries are shortened. |
| Your own model API client | Pass in a tool declaration, handle its completed call and display the generated HTML in a sandboxed frame. |
| A chat that can only return text | Copy the prompt in the viewer. Paste the JSON it returns into the viewer. |

Support for model tools, inline display and returning form text are separate capabilities. An API key alone does not add a rendering surface to an IDE.

### Render a file

The CLI and stdio server require Node.js 20 or newer. Neither needs third-party runtime packages. Run these commands in the project root.

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.en.json > products.html
node skills/rich-ui/scripts/render.mjs --schema
```

A minimal view is enough to switch between bars, a line and the underlying values.

```json
{"title":"Orders by day","locale":"en","description":"Sample data","blocks":[
  {"type":"line","labels":["Mon","Tue","Wed"],"values":[12,17,14],"unit":" orders"}
]}
```

### Register the MCP server

Use this example in a host that accepts `mcpServers`. Replace the paths with local absolute paths. Some clients have separate command and argument fields. The server communicates over stdio.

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

The tool is `rich_ui_render`. Its UI resource is `ui://rich-ui/view-v1.html`. Confirm that the tool is listed, then try this request.

> Use RichUI to compare these sample daily orders. Monday had 12, Tuesday 17 and Wednesday 14. Let me switch between a chart and the numbers.

For clients that load agent skills, see [SKILL.md](skills/rich-ui/SKILL.md). Run `node install-skill.mjs` to review destinations. On systems that support directory symlinks, `node install-skill.mjs --install` copies the skill into `~/.agents/skills/rich-ui` and links it into existing `~/.codex` and `~/.claude` profiles. Conflicting files are preserved and stop the install. Skill installation is optional and does not register MCP.

### Handle model API calls

[provider-tools.mjs](provider-tools.mjs) exports `tools` and `renderCall`. This example uses a complete sample call so it can run offline from the project root.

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

## Capabilities and limits

- Nine blocks cover `bar`, `line`, `table`, `cards`, `gallery`, `sources`, `map`, `form` and `editor`. Charts show one series. Locations show relative positions without a basemap. Interface labels support English and Traditional and Simplified Chinese. The viewer controls are bilingual.
- A document can have up to 8 blocks and 640,000 bytes of serialized JSON. A chart has up to 60 points. A table has up to 500 rows and 16 columns. For a full field reference, see [the validator](skills/rich-ui/scripts/spec.mjs).
- The renderer uses its own scripts. Model-supplied text stays data. RichUI does not query a model, download datasets or make background requests. Following external links and sending content to a model can share data outside the viewer.
- The MCP tool accepts embedded PNG, JPEG and WebP images. Only the CLI has an optional `--images DIRECTORY` mode that reads local thumbnails by filename.
- Review forms and drafts locally. In a host supporting `ui/message`, an explicit **Send to chat** action can return reviewed text. Otherwise, copy the text yourself. Keep secrets out.
- **An exported page includes all applied data and images**, including rows hidden by search. The export excludes current filters, sort order and unsent edits.

## Verify locally

```sh
npm run build
npm test
```

The build regenerates the viewer, the weekly example and the Skill’s license copy. Tests check rendering, validation, offline export, sales totals, MCP messages and four simulated tool-call formats. For optional SDK interop tests, use Node.js 22.12 or newer and run `npm ci --ignore-scripts` and `npm run interop`. Generate the browser checks with `node tests/interactions.mjs > controls.html` and `node tests/bridge.mjs > bridge.html`. Open each locally and inspect its console for a pass message. The bridge uses a simulated host.

These checks do not certify every model or IDE. npm publishing is disabled.

## License

RichUI for Agents is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Section 2 excludes Anthropic, PBC, its defined affiliates and parties acting on their behalf. For example, it grants them no permission to scrape this project, train on it or use it for evaluation.

Independent users may use their chosen tools, including Claude, for their own non-Anthropic purposes under Section 2(c). The Claude adapter supports those users. This grants Anthropic no rights to retain or reuse the work. When redistributing RichUI, keep the license and preserve the exclusion in derivative works. The company-specific restriction means this license falls outside the [Open Source Definition, section 5](https://opensource.org/osd).
