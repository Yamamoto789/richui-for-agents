# RichUI for Agents

**Give every AI agent response a rich, interactive interface.**

**Supported agents** · T3 Code (interactive HTML), Claude Code (MCP connection), Codex CLI (MCP) and Antigravity CLI (plugin installation). **Desktop packages** · Claude Desktop and Antigravity App. Their in-chat UI still needs a live check. Codex Desktop was tested in local preview only.

**[Automatic presentation](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md#presentation)** · Ask naturally. Auto favors one useful view for trends, rankings and project reports, without a RichUI keyword. Simple questions stay conversational.

Render supplied data offline with Node.js 20+. Zero runtime npm dependencies, no Python or API keys for rendering. The first npx download needs internet access. Open a self-contained report in a browser without installing RichUI.

The [custom license](LICENSE) ships with every package. `SEE LICENSE IN LICENSE` points to its full terms. The MCPB is an alternative installer. Node runs the included source directly. [Security boundaries and package checks](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[Open the Agent demo](https://yamamoto789.github.io/richui-for-agents/#en-aral)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [Agent setup](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md) · [All clients](#clients)

> RichUI 2.2.0 · The demo uses scripted replies. The npm commands below target 2.2.0. Direct GitHub downloads and MCP Registry bundles have separate release schedules.

**RichUI helps models present answers as interactive interfaces.** The model chooses what to show. The agent runtime (harness) supplies tools, permissions and verified data. RichUI validates the model’s JSON and renders it. The host decides where it appears.

For example, ask Codex to explain a failed test run. It can read the logs and compose a chart of failures, a searchable table of test names and an editable bug report. The same components work for a sales report. Neither task needs a new app or data connector.

**RichUI 2.1** · With Node.js 20+, run `node skills/rich-ui/scripts/server.mjs` from this checkout for one MCP tool, `rich_ui_render`, and nine general components. It works without API keys or network access.

For v1 managed installs, run `node ~/.richui/launcher.mjs pin 2.0.0` then `node ~/.richui/launcher.mjs channel stable` for automatic 2.x updates. Add `--extended` for legacy comparison, decision and finance views. Restart the MCP host.

## Why RichUI?

A conversation can move from discussing an idea to checking evidence and comparing options. The same agent can support all three. Keep ordinary conversation in text. Add an interface when it helps someone inspect, understand or change something.

In the 2.1 preview, select a passage in a RichUI answer and choose **Ask about selection**. Edit the draft and review it before sending. Only hosts with text messaging can receive it. Otherwise, copy the reviewed text. The offline demo replays scripted replies.

**Read as text** shows the original data, including every table row. Switch back to recover filters, drafts and chart selections within the same view. Click a section heading to collapse it or expand a source domain to inspect its URL. The host controls conversation history and permissions.

Switch steps or annotations and return to resume a figure question. Each annotation keeps its own draft while the answer stays open. Select a passage and press Ctrl+Enter or ⌘+Enter to draft a question. Close it to return to the highlighted passage.

In the offline demo, enter an exact example name, prompt or shortcut such as `sales` to open it. Other keywords only suggest examples. In Weighted choices, draft a question with current filters, weights, the top three and saved options. Switching languages or navigating back preserves decision settings during the session. Downloaded HTML includes these settings and saved options. Reading links omit them.

**History & reading** in the [demo](https://yamamoto789.github.io/richui-for-agents/#en-network) lets you compare session branches, save a style and opt into reading position memory. Use **Edit & branch** on a message to start a new version. You can also quote the assistant’s prose. For another device, copy a reading link. It excludes messages and form entries. Cancel an edit to recover the draft you were writing. Each branch keeps its own unsent message until you reload the demo.

Switching languages keeps the current conversation and draft. Follow-up keywords can suggest another example without opening it. If the host rejects a message, you can retry directly. After a timeout, check the conversation before resending to avoid duplicates.

Figures use thin leaders with names in the margins. Narrow screens can switch to a numbered key. Charts label values directly when space allows. [Host integration, source previews and TikZ export](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md) · [Print sample](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/leader-example.pdf)

## Keep exploring the same answer

1. In [Sales performance](https://yamamoto789.github.io/richui-for-agents/#en-products), drag across a chart or choose **From** and **To**. Check rows in the separate table, then choose **Ask across selections**. Review and edit the combined draft before sending. In [Portfolio review](https://yamamoto789.github.io/richui-for-agents/#en-finance), the selection follows dates across equity and drawdown views. Drawdown uses the peak in the displayed period.
2. **Undo** and **Redo** appear after a change. Each component remembers its baseline and up to 30 recent states, including range, filter, sort, row selection, weights or saved choices where applicable. Changing a restored version clears redo. History stays in this open view and cannot recall sent messages.
3. **Compare versions** shows the baseline, adjacent and latest available snapshots. Select a version to restore it. Try changing distance weight in [Weighted choices](https://yamamoto789.github.io/richui-for-agents/#en-decision).
4. Choose **Compare order counts instead** below the sales answer. Only the chart changes. Compare it with your original chart while keeping the table filter. [Host integration](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md#reviseblock) requires an existing frame for in-place updates.
5. **Key results** folds titled sections after the first. Open one section or expand all without resetting controls.
6. In **History & reading**, save compact spacing, monochrome charts, numbered labels, expanded range controls, initial focus, style and reading position on this device. These preferences belong to the demo host.

Standalone tables retain checked rows across pages and filters. The draft reports omitted rows for long selections. Reduce the selection if combined text exceeds 16,000 characters. The offline demo has scripted replies. A connected host must support messages to receive a reviewed question.

## One answer, different goals

The model chooses a style from the purpose of the question. For the same latency figures, it can teach percentiles, present a capacity recommendation or investigate slow requests. Select an image to try the style menu. The offline demo uses preselected examples.

[![Present a finding](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-products)

| Explain a concept | Trace a system |
| --- | --- |
| [![Explain a concept](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-roots) | [![Trace a system](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-network) |

Choose the top-level `theme` for the user’s goal. Use `learning` for teaching, `consulting` for findings and trade-offs, `engineering` for debugging or architecture, and `plain` for a neutral view. Respect explicit requests. Omit it or use `auto` to fall back to the block mix. Optional `eyebrow` and `footnote` provide context. Set `emphasis: true` on a key card.

## Illustrated answers · 2.1

Try the [agent demo](https://yamamoto789.github.io/richui-for-agents/#en-aral) or inspect the [example requests](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/illustrations.mjs) and [image credits](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/README.md). Compare two NASA Aral Sea observations with a slider, explore an Earthrise photograph with numbered points, trace a request through a network, or inspect an AI illustration of plant propagation. Select a point to draft a follow-up. Review before sending in supported hosts, or copy the text. Images are never sent with that question.

Gallery `mode` supports `steps`, `layers`, `split` and `wipe`. The last two need exactly two images. Align the pair before using the slider. Each item can have up to 12 `points` with x/y as percentages from the top left. Keep the entire view under 640,000 bytes. The optional JS helper accepts your own tools and approval callback. Missing or rejected images are returned in `missing`. Use a source link or text instead.

```js
import { prepareIllustrations, createAdapter } from './provider-tools.mjs'
async function answer({ generate, search, review }) {
  const { images, missing } = await prepareIllustrations([
    { id: 'coast', kind: 'web', prompt: 'NASA Aral Sea, August 2014' },
    { id: 'sketch', kind: 'generated', prompt: 'Illustrate a watershed' }
  ], { generate, search, review })
  if (missing.length) return { missing }
  return createAdapter({ images }).present({
    title: 'Water', locale: 'en', blocks: [{ type: 'gallery', mode: 'steps', items: [
      { image: 'coast', title: 'Observation', points: [{ x: 22, y: 52, label: 'West', detail: 'Water remains here.' }] },
      { image: 'sketch', title: 'Concept' }
    ] }]
  })
}
```

## One-command setup · Node.js 20+

Choose one row. Detection only reports local candidates. A running stdio server waits for an MCP client and does not print a welcome message.

| Target | Command |
| --- | --- |
| Detect clients | `npx -y richui-for-agents@2.2.0 detect` |
| Claude Code | `npx -y richui-for-agents@2.2.0 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui.mcpb) | `npx -y richui-for-agents@2.2.0 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui-antigravity.zip) | `npx -y richui-for-agents@2.2.0 install antigravity` |
| Start MCP over stdio | `npx -y richui-for-agents@2.2.0` |

Claude Code requires the claude CLI and registers at user scope. On macOS the desktop command opens the unsigned MCPB for confirmation. On other platforms use the download link. Antigravity needs the agy CLI.

**T3 Code and other stdio hosts** · Set the command to `npx` and pass `-y` and `richui-for-agents@2.2.0` as separate arguments. Check for `rich_ui_render` after reconnecting.

The [npm package](https://www.npmjs.com/package/richui-for-agents) starts the server. The [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) distributes the MCPB under `io.github.Yamamoto789/richui-for-agents`.

[Download viewer](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [Sample JSON](examples/products.en.json) · [Source-available · MITNC-1.0](LICENSE)

## 30-second quick start

Open the [JSON playground](https://yamamoto789.github.io/richui-for-agents/viewer.html#en) and expand **Try 11 components**. Pick **Form**, choose a day and preview your answer. Switch to **Table** and sort by orders. Copy a prompt to reuse it in your agent. The tour uses local samples and keeps your original reply intact.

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

Open **Try 9 components** in a core reply. Choose a component to see its controls and copy its prompt. Gallery prompts need two images. Demo forms stay local.

[![Bar, line, table, cards, gallery, sources, locations, form and draft](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-roots)

## Try it without an account

Download [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) or open the [copy in this repository](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html) locally in a browser with JavaScript enabled. It opens with 163 simulated orders already summarized. No server, API key or Node.js installation is needed.

1. Which product sold best? The revenue chart puts the linen shirt first at US$3,927.
2. Click **Orders** twice in the table. The canvas tote moves to first place with 41 orders. Search for **tote** to isolate the row.
3. Expand **View JSON or use your own data**. Edit the example or copy the prompt for your model. Paste a valid response, press **Apply JSON**, then **Export HTML**. Sorting and searching work locally without another model call.

![The sample reply first shows the highest revenue, then sorts by order count and searches for canvas totes.](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.en.gif)

The [advanced dashboard](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html) is a separate [custom example](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html) in Traditional Chinese. It contains [307 simulated orders](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv) over 42 days and starts with the same 21-day period. Linked filters, product drill-down, comparisons with the previous period and CSV export come from that example’s own code. The offline viewer uses the standard blocks.

<a id="clients"></a>

## Agent and client compatibility

The links describe host capabilities. Only the last column records RichUI tests, including earlier builds. Tool discovery, an interactive view and form replies require separate checks. For text-only hosts, open a standalone HTML export.

### Agentic development environments (ADEs)

| Client | Integration | RichUI evidence |
| --- | --- | --- |
| T3 Code | Skill + MCP + HTML | Interactive HTML and structured MCP data |
| Codex Desktop | Skill + MCP | Local preview only, inline UI unverified |
| [Antigravity App](https://antigravity.google/docs/mcp-apps/) | Plugin with inline, side and full-page routes | Package validated, desktop UI unverified |
| [Conductor](https://www.conductor.build/docs/reference/mcp) | Configure MCP in the selected agent host | Untested |
| [OpenCode Desktop](https://opencode.ai/docs/mcp-servers/) | Local MCP command array | Untested |

### IDEs and editors

| Client | Integration | RichUI evidence |
| --- | --- | --- |
| [VS Code Copilot](https://code.visualstudio.com/docs/agents/run/manage-mcp-servers) | mcp.json · stdio | Registration + SDK replay only |
| [Cursor](https://cursor.com/docs/context/mcp) / Windsurf | Check local MCP in your build | Untested |
| [Zed](https://zed.dev/docs/ai/mcp) | `context_servers` · stdio | Untested |
| [Kiro IDE](https://kiro.dev/docs/mcp/) | Local stdio | Untested |
| [Cline](https://docs.cline.bot/mcp/mcp-overview) / [Continue](https://docs.continue.dev/customize/deep-dives/mcp) | Local stdio | Untested |

**Legacy** · [Roo Code](https://github.com/RooCodeInc/Roo-Code-Docs/blob/main/docs/sunset.md) announced shutdown on May 15, 2026. Excluded from current targets.

### CLI and coding agents

| Client | Integration | RichUI evidence |
| --- | --- | --- |
| Claude Code | MCP / Skill | Server connection verified |
| Codex CLI | MCP + HTML | Tool calls and resource reads |
| Antigravity CLI | agy plugin | Strict validation and isolated install |
| Cline CLI / Continue CLI | stdio | Tool discovery verified separately from IDE extensions |
| [Gemini CLI](https://geminicli.com/docs/tools/mcp-server/) / [OpenCode CLI](https://opencode.ai/docs/mcp-servers/) | Local stdio | Tool discovery verified, inline UI untested |
| [Goose](https://goose-docs.ai/docs/tutorials/custom-extensions/) | MCP extension | Tool discovery verified, inline UI untested |

### Chat clients and self-hosted apps

| Client | Integration | RichUI evidence |
| --- | --- | --- |
| Claude Desktop | MCPB / stdio | Unsigned manifest validated, inline UI unverified |
| [Cherry Studio](https://github.com/CherryHQ/cherry-studio-docs/blob/main/i18n/english/advanced-basic/mcp/config.md) | Local stdio | Untested |
| [Chatbox](https://releases.chatboxai.app/en/guide/work-mode/configuration) | Desktop Work Mode · stdio | Untested |
| [LibreChat](https://www.librechat.ai/docs/configuration/librechat_yaml/object_structure/mcp_servers) | Run npx on the server or inside its container | Untested |
| [Open WebUI](https://docs.openwebui.com/features/tools/mcp/) | Requires a separate Streamable HTTP bridge | Untested |
| Custom agents | API + iframe | Simulated calls and local HTML |

### Model API formats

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

- Nine core blocks cover `bar`, `line`, `table`, `cards`, `gallery`, `sources`, `map`, `form` and `editor`. Charts show one series. Locations show relative positions without a basemap. Interface labels support English and Traditional and Simplified Chinese. Viewer controls support the same three languages.
- A document can have up to 8 blocks and 640,000 bytes of serialized JSON. A chart has up to 60 points. A table has up to 500 rows and 16 columns. For a full field reference, see [the validator](skills/rich-ui/scripts/spec.mjs).
- The renderer uses its own scripts. Model-supplied text stays data. The offline viewer does not query a model, download datasets or make background requests. Following external links and sending content to a model can share data outside the viewer.
- The MCP tool accepts embedded PNG, JPEG and WebP images. Only the CLI has an optional `--images DIRECTORY` mode that reads local thumbnails by filename.
- Review forms and drafts locally. In a host supporting `ui/message`, an explicit **Send to chat** action can return reviewed text. Otherwise, copy the text yourself. Keep secrets out.
- **An exported page includes all applied data and images**, including rows hidden by search. The export excludes current filters, sort order and unsent edits.

## Optional extensions and examples

On main, add `--extended` to the server command to render supplied `comparison`, `decision` and financial data without enabling any data tools. The offline viewer and local HTML CLI still accept older documents. Existing MCP integrations using these fields should add this flag. The full playground includes 11 components.

Use the agent’s existing sources first. Legacy flags `--market`, `--compare`, `--offers`, `--routes` and `--library` also load extended views. Enable only the features you need. Provider queries can send inputs off-device and the library writes local files. `--management` adds status and update checks separately.

**[Multi-source price comparison](https://yamamoto789.github.io/richui-for-agents/#en-comparison)** · [Compare live or supplied offers](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.en.md) · USD samples · total cost, nearest, top rated

**[Try five decisions](https://yamamoto789.github.io/richui-for-agents/#en-decision)** · [Updates and data providers](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.en.md) · [USD comparison prototype](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [Optional hourly prices · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.en.md)

Run `npx -y richui-for-agents@2.2.0 --market` for hourly snapshots. The offline viewer does not fetch quotes.

In the 2.2.0 checkout, Binance runs directly on Node. The optional Yahoo adapter needs Python 3.10+ and `yfinance==1.9.0`.

### [USD portfolio demo](https://yamamoto789.github.io/richui-for-agents/#en-finance)

Choose the last 5 or 20 observations, or all 25. Switch between equity and drawdown. Each window resets its running peak. The positions table stays on the final day. Sort by P&L to compare signed numeric values.

USD line charts accept positive balances with no external cash flows. Change compares the last and first values. Drawdown is the percentage below the running high. Table formats use plain decimal strings. A negative USD change appears in parentheses.

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.en.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

Optional managed installation on macOS/Linux runs `npx -y richui-for-agents@2.2.0 setup` and uses the shared launcher for same-major updates. Existing fixed installs stay fixed.

**[Migrate an existing installation to automatic updates](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.en.md)**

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

Proposed work includes versioned client tests, multi-series charts and linked filters for standard blocks. These are ideas without release dates. [Contribute a reproducible example](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md).

## License

RichUI for Agents is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Section 2 excludes Anthropic, PBC, its defined affiliates and parties acting on their behalf. For example, it grants them no permission to scrape this project, train on it or use it for evaluation.

Independent users may use their chosen tools, including Claude, for their own non-Anthropic purposes under Section 2(c). The Claude adapter supports those users. This grants Anthropic no rights to retain or reuse the work. When redistributing RichUI, keep the license and preserve the exclusion in derivative works. The company-specific restriction means this license falls outside the [Open Source Definition, section 5](https://opensource.org/osd).
