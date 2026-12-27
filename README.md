# RichUI for Agents

**Give every AI agent response a rich, interactive interface.**

**Supported agents** · T3 Code (interactive HTML), Claude Code (MCP connection), Codex CLI (MCP) and Antigravity CLI (plugin installation). **Desktop packages** · Claude Desktop and Antigravity App. Their in-chat UI still needs a live check. Codex Desktop was tested in local preview only.

**[Automatic presentation](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md#presentation)** · Ask naturally. Auto favors one useful view for trends, rankings and project reports, without a RichUI keyword. Simple questions stay conversational.

Use research for scenario matrices, forecasts and financial exhibits. Use consulting for a trend with its breakdown, shared-scale panels or stacked contributions. [Eight interactive charts](https://yamamoto789.github.io/richui-for-agents/#en-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

Render supplied data offline with Node.js 20+. Zero runtime npm dependencies, no Python or API keys for rendering. The first npx download needs internet access. Open a self-contained report in a browser without installing RichUI.

The [custom license](LICENSE) ships with every package. `SEE LICENSE IN LICENSE` points to its full terms. The MCPB is an alternative installer. Node runs the included source directly. [Security boundaries and package checks](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[Open the Agent demo](https://yamamoto789.github.io/richui-for-agents/#en-research)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [Agent setup](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md) · [All clients](#clients)

[Component fields](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/components.md) · The same definitions drive model guidance, validation, interactive examples and text output. Existing JSON and tool names still work.

Optional view fields control layout independently of the theme. Use `density` (compact, normal, comfortable), `contrast` (auto, normal, high) and `interaction` (minimal, standard, rich). Minimal hides follow-up controls. Charts still respond to input.

Hosts can restrict inline HTML and JavaScript, request a theme, or disable follow-up controls through [host capabilities](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md#delivery--宿主交付).

Network and library calls run in separate, short-lived processes when enabled. See the security boundary below.

> RichUI 2.7.0 · The demo uses scripted replies. The npm commands below target 2.7.0. Direct GitHub downloads and MCP Registry bundles have separate release schedules.

**RichUI helps models present answers as interactive interfaces.** The model chooses what to show. The agent runtime (harness) supplies tools, permissions and verified data. RichUI validates the model’s JSON and renders it. The host decides where it appears.

For example, ask Codex to explain a failed test run. It can read the logs and compose a chart of failures, a searchable table of test names and an editable bug report. The same components work for a sales report. Neither task needs a new app or data connector.

**RichUI 2.3** · With Node.js 20+, run `node skills/rich-ui/scripts/server.mjs` from this checkout for one MCP tool, `rich_ui_render`, and 17 general components. It works without API keys or network access.

For v1 managed installs, run `node ~/.richui/launcher.mjs pin 2.0.0` then `node ~/.richui/launcher.mjs channel stable` for automatic 2.x updates. Add `--extended` for legacy comparison, decision and finance views. Restart the MCP host.

## Why RichUI?

A conversation can move from discussing an idea to checking evidence and comparing options. The same agent can support all three. Keep ordinary conversation in text. Add an interface when it helps someone inspect, understand or change something.

[Selection, revisions, reading controls and illustrations](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.en.md)

## One answer, different goals

The model chooses a style from the purpose of the question. For the same latency figures, it can teach percentiles, present a capacity recommendation or investigate slow requests. Select an image to try the style menu. The offline demo uses preselected examples.

![Gross profit waterfall](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.en.png)

[![Present a finding](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-products)

| Explain a concept | Trace a system |
| --- | --- |
| [![Explain a concept](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-roots) | [![Trace a system](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-network) |

Choose the top-level `theme` for the user’s goal. Use `learning` for teaching, `consulting` for findings and trade-offs, `engineering` for debugging or architecture, and `plain` for a neutral view. Respect explicit requests. Omit it or use `auto` to fall back to the block mix. Optional `eyebrow` and `footnote` provide context. Set `emphasis: true` on a key card.

## One-command setup · Node.js 20+

Choose one row. Detection only reports local candidates. A running stdio server waits for an MCP client and does not print a welcome message.

| Target | Command |
| --- | --- |
| Detect clients | `npx -y richui-for-agents@2.7.0 detect` |
| Claude Code | `npx -y richui-for-agents@2.7.0 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.7.0/richui.mcpb) | `npx -y richui-for-agents@2.7.0 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.7.0/richui-antigravity.zip) | `npx -y richui-for-agents@2.7.0 install antigravity` |
| Start MCP over stdio | `npx -y richui-for-agents@2.7.0` |

Claude Code requires the claude CLI and registers at user scope. On macOS the desktop command opens the unsigned MCPB for confirmation. On other platforms use the download link. Antigravity needs the agy CLI.

**T3 Code and other stdio hosts** · Set the command to `npx` and pass `-y` and `richui-for-agents@2.7.0` as separate arguments. Check for `rich_ui_render` after reconnecting.

The [npm package](https://www.npmjs.com/package/richui-for-agents) starts the server. The [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) distributes the MCPB under `io.github.Yamamoto789/richui-for-agents`.

[Download viewer](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [Sample JSON](examples/products.en.json) · [Source-available · MITNC-1.0](LICENSE)

## 30-second quick start

Open the [JSON playground](https://yamamoto789.github.io/richui-for-agents/viewer.html#en) and expand **Try 19 components**. Pick **Form**, choose a day and preview your answer. Switch to **Table** and sort by orders. Copy a prompt to reuse it in your agent. The tour uses local samples and keeps your original reply intact.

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

Open **Try 17 components** in a core reply. Choose a component to see its controls and copy its prompt. Gallery prompts need two images. Demo forms stay local.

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

[Full client matrix, test evidence and display routes](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.en.md)

The links describe host capabilities. Only the last column records RichUI tests, including earlier builds. Tool discovery, an interactive view and form replies require separate checks. For text-only hosts, open a standalone HTML export.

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

For clients that load agent skills, see [SKILL.md](skills/rich-ui/SKILL.md). Run `node install-skill.mjs` to review destinations. On systems that support directory symlinks, `node install-skill.mjs --install` copies the skill into `~/.agents/skills/rich-ui` and links it into existing `~/.codex` and `~/.claude` profiles. Conflicting files are preserved and stop the install. Skill installation is optional and does not register MCP.

### Handle model API calls

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.en.md)

## Capabilities and limits

- The original nine blocks cover `bar`, `line`, `table`, `cards`, `gallery`, `sources`, `map`, `form` and `editor`.  Locations show relative positions without a basemap. Interface labels support English and Traditional and Simplified Chinese. Viewer controls support the same three languages.
- A document can have up to 8 blocks and 640,000 bytes of serialized JSON. A chart has up to 60 points. A table has up to 500 rows and 16 columns. For a full field reference, see [the validator](skills/rich-ui/scripts/spec.mjs).
- The renderer uses its own scripts. Model-supplied text stays data. The offline viewer does not query a model, download datasets or make background requests. Following external links and sending content to a model can share data outside the viewer.
- The MCP tool accepts embedded PNG, JPEG and WebP images. Only the CLI has an optional `--images DIRECTORY` mode that reads local thumbnails by filename.
- Review forms and drafts locally. In a host supporting `ui/message`, an explicit **Send to chat** action can return reviewed text. Otherwise, copy the text yourself. Keep secrets out.
- **An exported page includes all applied data and images**, including rows hidden by search. The export excludes current filters, sort order and unsent edits.

## Optional extensions and examples

On main, add `--extended` to the server command to render supplied `comparison`, `decision` and financial data without enabling any data tools. The offline viewer and local HTML CLI still accept older documents. Existing MCP integrations using these fields should add this flag. The full playground includes 19 components.

[Binance · Yahoo Finance · USD · MCP](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.en.md)

Optional managed installation on macOS/Linux runs `npx -y richui-for-agents@2.7.0 setup` and uses the shared launcher for same-major updates. Existing fixed installs stay fixed.

**[Migrate an existing installation to automatic updates](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.en.md)**

## License

RichUI for Agents is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Section 2 excludes Anthropic, PBC, its defined affiliates and parties acting on their behalf. For example, it grants them no permission to scrape this project, train on it or use it for evaluation.

Independent users may use their chosen tools, including Claude, for their own non-Anthropic purposes under Section 2(c). The Claude adapter supports those users. This grants Anthropic no rights to retain or reuse the work. When redistributing RichUI, keep the license and preserve the exclusion in derivative works. The company-specific restriction means this license falls outside the [Open Source Definition, section 5](https://opensource.org/osd).
