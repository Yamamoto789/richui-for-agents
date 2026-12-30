# RichUI for Agents

**Give every AI agent response a rich, interactive interface.**

**Agent support** · T3 Code displays interactive HTML. Codex CLI and Claude Code connect over MCP. Antigravity CLI installs the plugin. Gemini CLI, OpenCode CLI, Cline CLI, Continue CLI and Goose passed tool discovery checks. [Desktop, IDE and in-chat test results](#clients)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[Open the Agent demo](https://yamamoto789.github.io/richui-for-agents/#en-research)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [Agent setup](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md) · [All clients](#clients)

[Order flow](https://yamamoto789.github.io/richui-for-agents/#en-flow) · [Dispatch time in three steps](https://yamamoto789.github.io/richui-for-agents/#en-timing) · [Edit the flow JSON](https://yamamoto789.github.io/richui-for-agents/viewer.html#en-flow) · [Sensor architecture](https://yamamoto789.github.io/richui-for-agents/viewer.html#en-network)

**Your agent supplies the data and chooses the view.** RichUI validates one JSON document and turns it into charts, sortable tables and forms. The same answer can appear inside a compatible host or travel as a standalone HTML file.

**Guided install · Node.js 20+ and npm**

```sh
npx -y richui-for-agents@2.15.3 install
```

Choose your agents, preview the files and confirm once. Cross-project instructions are optional and off by default. No manual edits required.

**Paste into an agent**

> Install RichUI for Codex and Claude Code. Preview the command below with --dry-run. Show me the paths and ask before replacing --dry-run with --yes. Keep my existing instructions, stop on conflicts, then check tool discovery and rendering.
>
> `npx -y richui-for-agents@2.15.3 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

Start the MCP server with Node.js 20+ and npm. It waits for a client on stdio. The first download needs internet access.

```sh
npx -y richui-for-agents@latest
```

**[Optional persistent instructions](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md#proactive)** · macOS / Linux / Windows · `setup --proactive=codex,claude` · `doctor --proactive`

The default server exposes one tool, `rich_ui_render`, with **28 core components**. Rendering supplied data works offline with zero runtime npm dependencies, no Python and no API keys.

### Action cards

[Try all eight actions](https://yamamoto789.github.io/richui-for-agents/#en-actions) · [Host integration](docs/actions.md)

Choose a format, approve a draft, and watch delivery update separately. A completed request collapses into a receipt. You can reopen its details. Confirmation, approval, selection, input, authentication, secure input, status and retry share one `action` block. The demo simulates the host and never sends anything.

Live actions require an opted-in host. Only the host handles passwords and authorization. Opening a link or submitting a request never proves success. Plain HTML offers copyable non-sensitive replies. Standard MCP installation alone does not grant permission to run actions.

**Agent guides** · Use `frameworkId` for the analytical rule and `framework` for a translated label. MCP resources include `richui://guide/components` and guides for business, finance, presentation, engineering, science and interaction. The Skill loads each guide on demand. Existing views still work.

[Evaluate a host](https://github.com/Yamamoto789/richui-for-agents/tree/main/evals) with 100 multilingual prompts. The offline scorer checks saved responses. The fixtures do not measure any model.

**[Business strategy](https://yamamoto789.github.io/richui-for-agents/#en-strategy)** · [Framework guide](skills/rich-ui/frameworks.md) · [Example JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.en.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/strategy.en.html)

Ask which product to invest in, how to expand or what volume covers costs. The agent selects a lens from your question and evidence. Switch supplied perspectives, inspect assumptions and edit inputs locally. Missing costs stay blank. The offline demo uses fictional USD data and preset questions. New qualitative analysis requires your agent.

`quadrant` · `canvas` · `relationship` · `tree` · `funnel` · `scorecard` · `process` · `scenario`

For a data flow, use a `process` block. Put `via` on a receiving stage and `modules` inside a stage to make its parts selectable. [Engineering guide](skills/rich-ui/references/engineering.md)

**[Branching flows](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** use `edges` between node labels for conditions, parallel paths and joins. Select a node to inspect incoming and outgoing links. Auto and Rich ask the agent to check each section for diagrams. Enforced preflight requires integration by the host.

<details><summary>Business strategy</summary>

![Business strategy](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.en.png)

</details>

**[Financial research](https://yamamoto789.github.io/richui-for-agents/#en-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.en.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/markets.en.html)

Drag across candles to inspect price, volume, events and rolling risk together. Compare yields, valuation bands and correlations. All data is simulated.

**[RichUI v2.15.3](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v2.15.3)** · [Eight interactive charts](https://yamamoto789.github.io/richui-for-agents/#en-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

Why did gross profit grow more slowly than sales? Open the waterfall to inspect each channel’s contribution. The demo uses scripted replies and simulated USD figures.

[![Gross profit waterfall](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-research)

## One-command setup · Node.js 20+

Use `@latest` for the current npm release. The commands below pin the version for repeatable installs. `detect` only lists local clients.

| Target | Command |
| --- | --- |
| Detect clients | `npx -y richui-for-agents@2.15.3 detect` |
| Claude Code | `npx -y richui-for-agents@2.15.3 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/richui.mcpb) | `npx -y richui-for-agents@2.15.3 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/richui-antigravity.zip) | `npx -y richui-for-agents@2.15.3 install antigravity` |
| Start MCP over stdio | `npx -y richui-for-agents@2.15.3` |

Claude Code requires the claude CLI and registers at user scope. On macOS the desktop command opens the unsigned MCPB for confirmation. On other platforms use the download link. Antigravity needs the agy CLI.

**T3 Code and other stdio hosts** · Set the command to `npx` and pass `-y` and `richui-for-agents@2.15.3` as separate arguments. Check for `rich_ui_render` after reconnecting.

The [npm package](https://www.npmjs.com/package/richui-for-agents) starts the server. The [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) distributes the MCPB under `io.github.Yamamoto789/richui-for-agents`.

[Download viewer](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [Sample JSON](examples/products.en.json) · [Source-available · MITNC-1.0](LICENSE)

## 30-second quick start

Open the [JSON playground](https://yamamoto789.github.io/richui-for-agents/viewer.html#en) and expand **Suggested examples**, then choose **All 30 components**. Pick **Form**, choose a day and preview your answer. Switch to **Table** and sort by orders. Copy a prompt to reuse it in your agent. The tour uses local samples and keeps your original reply intact.

### Explore the sales example

Download [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) or open the [copy in this repository](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html) locally in a browser with JavaScript enabled. It opens with 163 simulated orders already summarized. No server, API key or Node.js installation is needed.

1. Which product sold best? The revenue chart puts the linen shirt first at US$3,927.
2. Click **Orders** twice in the table. The canvas tote moves to first place with 41 orders. Search for **tote** to isolate the row.
3. Expand **View JSON or use your own data**. Edit the example or copy the prompt for your model. Paste a valid response, press **Apply JSON**, then **Export HTML**. Sorting and searching work locally without another model call.

![The sample reply first shows the highest revenue, then sorts by order count and searches for canvas totes.](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.en.gif)

The [advanced dashboard](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html) is a separate [custom example](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html) in Traditional Chinese. It contains [307 simulated orders](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv) over 42 days and starts with the same 21-day period. Linked filters, product drill-down, comparisons with the previous period and CSV export come from that example’s own code. The offline viewer uses the standard blocks.

## Install the optional Skill

For a local Skill install on a system with Git, Node.js 20+ and symlinks, review the destinations before the last command. The renderer needs no npm runtime dependencies.

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

Open a fresh session in a client that discovers Skills. To use MCP, register the server separately as shown below.

> Use $rich-ui to show 12, 17 and 14 orders on Monday through Wednesday as a chart and sortable table. Show me how to explore the other components.

The optional [Skill](skills/rich-ui/SKILL.md) installs to `~/.agents/skills/rich-ui` and links to existing Codex and Claude profiles. The installer stops if files conflict.

## Inside an agent

Open **Suggested examples** to see three options selected locally from the component types and table structure. A workflow suggests Process, Table and Cards. A table of dated values suggests a trend chart. Preview sample data and copy a prompt for the current answer, or browse **All 28 components** for example prompts. The selection sends nothing to the agent.

[![Bar, line, table, cards, gallery, sources, locations, form and draft](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.en.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#en)

## Why RichUI?

A conversation can move from discussing an idea to checking evidence and comparing options. The same agent can support all three. Keep ordinary conversation in text. Add an interface when it helps someone inspect, understand or change something.

For example, ask Codex to explain a failed test run. It can read the logs and compose a chart of failures, a searchable table of test names and an editable bug report. The same components work for a sales report. Neither task needs a new app or data connector.

## How the agent chooses a view

**[Automatic presentation](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md#presentation)** · Ask naturally. Auto favors one useful view for trends, rankings and project reports, without a RichUI keyword. Simple questions stay conversational.

The model decides whether to call the tool. Pass `--presentation rich` to encourage charts for smaller comparisons, `--presentation minimal` for occasional use, or `--presentation explicit` to wait for a request. Reconnect after changing server arguments.

Set `theme` to `research` for forecasts and financial analysis, `consulting` for business decisions, `learning` for explanations, `engineering` for diagnostics or `plain` for a neutral layout. With `auto` or no theme, RichUI uses the mix of components.

All layouts use the host’s primary colour when available. Without a host colour, each layout keeps its own light and dark palette. High contrast, distinct series and status colours remain independent.

Optional view fields control layout independently of the theme. Use `density` (compact, normal, comfortable), `contrast` (auto, normal, high) and `interaction` (minimal, standard, rich). Minimal hides follow-up controls. Charts still respond to input.

[![Present a finding](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-products)

| Explain a concept | Trace a system |
| --- | --- |
| [![Explain a concept](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-roots) | [![Trace a system](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-network) |

[Selection, revisions, reading controls and illustrations](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.en.md)

<a id="clients"></a>

## Agent and client compatibility

[Full client matrix, test evidence and display routes](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.en.md)

Claude Desktop and Antigravity App have installable packages. In-chat display remains unverified for both and for Codex Desktop, where only local preview was tested. The client matrix includes earlier builds.

Hosts can restrict inline HTML and JavaScript, request a theme, or disable follow-up controls through [host capabilities](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md#delivery--宿主交付).

In T3 Code, the answer presenter attempts each distinct view once per answer, even when two sections describe the same diagram differently. If the native receipt is missing, it keeps the original text and skips HTML replay. It previews HTML only on the HTML delivery path.

For full-height tables and flows, set `RICHUI_T3_DELIVERY=html` on the T3 server only and reconnect. This requires both HTML tools. Native frames remain subject to the host height limit.

## Integrate with an agent

[Integration options, verification, FAQ and roadmap](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md#integration-guide)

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

The tool is `rich_ui_render`. Read its build-specific UI resource URI from `_meta.ui.resourceUri`. Confirm that the tool is listed, then try this request.

> Use RichUI to compare these sample daily orders. Monday had 12, Tuesday 17 and Wednesday 14. Let me switch between a chart and the numbers.

### Handle model API calls

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.en.md)

## Capabilities and limits

| Task | Core components |
| --- | --- |
| Compare values and trends | `bar`, `line`, `multiline`, `stacked`, `multiples`, `scatter` |
| Explain changes and scenarios | `waterfall`, `composite`, `forecast`, `matrix` |
| Financial research | `market`, `correlation` |
| Inspect records and evidence | `table`, `cards`, `gallery`, `sources`, `map` |
| Review and edit | `form`, `editor` |

[Component fields](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/components.md) · The same definitions drive model guidance, validation, interactive examples and text output. Existing JSON and tool names still work.

- `map` shows relative positions without a basemap. The controls support English, Traditional Chinese and Simplified Chinese.
- A document can have up to 8 blocks and 640,000 bytes of serialized JSON. A chart has up to 60 points. A table has up to 500 rows and 16 columns. For a full field reference, see [the validator](skills/rich-ui/scripts/spec.mjs).
- The renderer uses its own scripts. Model-supplied text stays data. The offline viewer does not query a model, download datasets or make background requests. Following external links and sending content to a model can share data outside the viewer.
- The MCP tool accepts embedded PNG, JPEG and WebP images. Only the CLI has an optional `--images DIRECTORY` mode that reads local thumbnails by filename.
- Review forms and drafts locally. In a host supporting `ui/message`, an explicit **Send to chat** action can return reviewed text. Otherwise, copy the text yourself. Keep secrets out.
- **An exported page includes all applied data and images**, including rows hidden by search. The export excludes current filters, sort order and unsent edits.

## Optional extensions and examples

Add `--extended` for **30 components**. It enables `comparison`, `decision` and financial formatting for supplied data. The viewer and HTML CLI also accept these documents. Data tools stay off.

[Market data](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.en.md) · Enable `--market` separately to fetch prices. Binance uses Node.js by default. Yahoo Finance requires Python and `yfinance`.

The default renderer starts no worker. Optional network and local library operations run in short-lived child processes with selected environment variables and time and output limits. They retain the OS permissions of the parent. [Security boundaries](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

## Updates

On macOS / Linux / Windows, run `npx -y richui-for-agents@latest setup` and point the host at the shared launcher. The stable channel checks for same-major updates on startup at most once per day. Reconnect to load a new build. Fixed commands and imported bundles update separately.

### Check the managed installation

```sh
node "$HOME/.richui/launcher.mjs" doctor
```

**[Migrate an existing installation to automatic updates](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.en.md)**

## License

RichUI for Agents is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Section 2 excludes Anthropic, PBC, its defined affiliates and parties acting on their behalf. For example, it grants them no permission to scrape this project, train on it or use it for evaluation.

Independent users may use their chosen tools, including Claude, for their own non-Anthropic purposes under Section 2(c). The Claude adapter supports those users. This grants Anthropic no rights to retain or reuse the work. When redistributing RichUI, keep the license and preserve the exclusion in derivative works. The company-specific restriction means this license falls outside the [Open Source Definition, section 5](https://opensource.org/osd).
