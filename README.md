# RichUI for Agents

**Supported agents** · T3 Code (interactive HTML), Claude Code (MCP connection), Codex CLI (MCP) and Antigravity CLI (plugin installation). **Desktop packages** · Claude Desktop and Antigravity App. Their in-chat UI still needs a live check. Codex Desktop was tested in local preview only.

**[Install by agent](docs/agents.en.md)** · [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v1.4.0/richui.mcpb) · [Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v1.4.0/richui-antigravity.zip) · [USD playground](https://yamamoto789.github.io/richui-for-agents/#en)

[English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**Give your AI agent an interactive interface.**

Ask which product sold best, then switch from revenue to order count without another model call. RichUI turns validated JSON from different models into nine interactive components. Use them in a compatible IDE or agent, embed them in your app, or share a single HTML file.

**[Open playground](https://yamamoto789.github.io/richui-for-agents/#en)** · [Download viewer](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [Sample JSON](examples/products.en.json) · [Source-available · MITNC-1.0](LICENSE)

## MCP startup · Node.js 20+

Start the stdio server with the first command. Use the second to detect installed clients. The GitHub release tarball also works as the package argument.

```sh
npx -y richui-for-agents@1.4.0
npx -y richui-for-agents@1.4.0 detect
```

## [Optional hourly prices · Binance / yfinance](docs/market.en.md)

The source checkout can fetch Binance Spot and Yahoo Finance via yfinance. Enable network access explicitly with `--market`. Existing 1.3 downloads and the offline viewer do not fetch prices.

## [USD portfolio demo](https://yamamoto789.github.io/richui-for-agents/#en-finance)

Choose the last 5 or 20 observations, or all 25. Switch between equity and drawdown. Each window resets its running peak. The positions table stays on the final day. Sort by P&L to compare signed numeric values.

USD line charts accept positive balances with no external cash flows. Change compares the last and first values. Drawdown is the percentage below the running high. Table formats use plain decimal strings. A negative USD change appears in parentheses.

[JSON](examples/finance.en.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

## 30-second quick start

Open the playground and expand **Try 9 components**. Pick **Form**, choose a day and preview your answer. Switch to **Table** and sort by orders. Copy a prompt to reuse it in your agent. The tour uses local samples and keeps your original reply intact.

For a local Skill install on a system with Git, Node.js 20+ and symlinks, review the destinations before the last command. The renderer needs no npm runtime dependencies.

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

Open a fresh session in a client that discovers Skills. To use MCP, register the server separately as shown below.

> Use $rich-ui to show 12, 17 and 14 orders on Monday through Wednesday as a chart and sortable table. Show me how to explore the other components.

## Inside an agent

In a rendered RichUI 1.1 reply, open **Try 9 components** below the title. Each tile below shows a real control and its prompt. If copying is blocked, select the prompt manually. The gallery prompt needs two images. Demo forms stay local. For real forms, review the text before sending it to a supported host.

[![Bar, line, table, cards, gallery, sources, locations, form and draft](assets/components.en.png)](https://yamamoto789.github.io/richui-for-agents/#en)

## Try it without an account

Download [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) or open the [copy in this repository](viewer.html) locally in a browser with JavaScript enabled. It opens with 163 simulated orders already summarized. No server, API key or Node.js installation is needed.

1. Which product sold best? The revenue chart puts the linen shirt first at US$3,927.
2. Click **Orders** twice in the table. The canvas tote moves to first place with 41 orders. Search for **tote** to isolate the row.
3. Expand **View JSON or use your own data**. Edit the example or copy the prompt for your model. Paste a valid response, press **Apply JSON**, then **Export HTML**. Sorting and searching work locally without another model call.

![The sample reply first shows the highest revenue, then sorts by order count and searches for canvas totes.](assets/demo.en.gif)

The [advanced dashboard](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html) is a separate [custom example](examples/sales.html) in Traditional Chinese. It contains [307 simulated orders](examples/sales-sample.csv) over 42 days and starts with the same 21-day period. Linked filters, product drill-down, comparisons with the previous period and CSV export come from that example’s own code. The offline viewer uses the standard blocks.

## Compatibility and evidence

These are the integration paths and checks performed on this project. Host checks cover earlier builds. The 1.1 tests exercise the local renderer and a simulated MCP Apps host. Check your own client version and account before relying on inline display.

| Client | Route to try | What we verified |
| --- | --- | --- |
| T3 Code | Skill + native HTML preview | Interactive HTML displayed. MCP also returned structured data |
| Codex Desktop | Skill + local preview | Local preview only. In-chat display unverified |
| Codex CLI | MCP + HTML file | Local tool and resource access |
| Claude Desktop | MCPB | Manifest validated, unsigned. UI unverified |
| Antigravity App / CLI | Plugin with inline, side and full-page routes | Strict CLI validation and isolated install passed. UI unverified |
| Claude Code | MCP or Skill | Server connection only |
| Cursor, VS Code Copilot | Try local stdio and MCP Apps if available | Each client awaits an end-to-end test |
| Gemini CLI, Windsurf, OpenCode | Check local MCP support or open the HTML file | Each client awaits an end-to-end test |
| Custom agents | API adapter + sandboxed iframe | Simulated calls and local HTML |

| Model family | Adapter | Evidence |
| --- | --- | --- |
| GPT and compatible endpoints | Responses or Chat Completions | Both formats simulated. One live GPT-6.3 Astra tool call in T3 |
| Claude | Messages | Simulated tool block |
| Gemini | Function calling | Simulated Part |
| Other text models | Paste JSON into the viewer | Valid input required |

### Choosing a rendering approach

| Approach | When it fits | Trade-off |
| --- | --- | --- |
| Markdown | Short static answers | No local filters |
| RichUI | Reusable views across clients | Fixed component schema |
| Custom HTML | Linked filters or bespoke visuals | You maintain the code and isolation |

### Data flow

```mermaid
flowchart LR
  A["Model / Agent"] --> B["MCP · API · JSON"]
  B --> C["Validate JSON"]
  C --> D["RichUI"]
  D --> E["MCP Apps"]
  D --> F["HTML / Viewer"]
  C --> G["Text summary via MCP"]
```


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

- Nine blocks cover `bar`, `line`, `table`, `cards`, `gallery`, `sources`, `map`, `form` and `editor`. Charts show one series. Locations show relative positions without a basemap. Interface labels support English and Traditional and Simplified Chinese. Viewer controls support the same three languages.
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

These checks do not certify every model or IDE.

## FAQ

**Why do I see text only?** Check that the host lists `rich_ui_render` and loads MCP Apps resources. Otherwise use the HTML file. Installing a Skill alone does not register MCP.

**Can I work offline?** Download the viewer first. Sample browsing, JSON validation and export run locally. Model requests and external links need their own connection.

**How do I upgrade?** The installer preserves conflicting files. Back up your current Skill outside the discovery directory, compare local changes, then install into an empty destination. Restart the MCP process and open a new session.

## Roadmap and contributions

Proposed work includes versioned client tests, multi-series charts and linked filters for standard blocks. These are ideas without release dates. [Contribute a reproducible example](CONTRIBUTING.md).

## License

RichUI for Agents is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Section 2 excludes Anthropic, PBC, its defined affiliates and parties acting on their behalf. For example, it grants them no permission to scrape this project, train on it or use it for evaluation.

Independent users may use their chosen tools, including Claude, for their own non-Anthropic purposes under Section 2(c). The Claude adapter supports those users. This grants Anthropic no rights to retain or reuse the work. When redistributing RichUI, keep the license and preserve the exclusion in derivative works. The company-specific restriction means this license falls outside the [Open Source Definition, section 5](https://opensource.org/osd).
