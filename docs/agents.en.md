# RichUI by agent

[Compare live or supplied offers](comparison.en.md)

**[Migrate an existing installation to automatic updates](migrate.en.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[Managed updates, decisions and offer providers](decisions.en.md)

**Guided install · Node.js 20+ and npm**

```sh
npx -y richui-for-agents@2.15.0 install
```

Choose your agents, preview the files and confirm once. Cross-project instructions are optional and off by default. No manual edits required.

Close Claude Desktop before installing. The wizard checks both the classic roaming profile and Store profiles under `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude`. If several profiles exist, choose the active one manually. Run `prune` without arguments to review protected builds first.

**Paste into an agent**

> Install RichUI for Codex and Claude Code. Preview the command below with --dry-run. Show me the paths and ask before replacing --dry-run with --yes. Keep my existing instructions, stop on conflicts, then check tool discovery and rendering.
>
> `npx -y richui-for-agents@2.15.0 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

Choose codex, claude, gemini, opencode, cursor or claude-desktop for MCP registration in the default user profile. Claude Desktop uses macOS or Windows. T3 Code and Antigravity show host-side steps. Detection is a hint. The first four also support optional instructions and individual Skill links. Other clients can discover the shared Skill in ~/.agents. Use --no-skill or --no-mcp to skip a step. Custom paths, JSON with comments, symlinks and conflicting entries require manual review. Windows needs a local drive supporting junctions.

Presentation and updates apply to the shared launcher. Stable checks npm at most daily on startup. Choose --updates=offline to disable checks. After restarting, ask for a chart in a new session. The self-test cannot guarantee that a model will call the tool or the host will display it. Disconnect removes only unchanged registrations and individual Skill links created by the wizard. Remove opted-in instructions separately. Keep the shared launcher until all clients are detached.

```sh
npx -y richui-for-agents@2.15.0 doctor --proactive
npx -y richui-for-agents@2.15.0 disconnect --agents=codex,claude --dry-run
npx -y richui-for-agents@2.15.0 disconnect --agents=codex,claude --yes
npx -y richui-for-agents@2.15.0 uninstall --proactive=codex,claude
```

Use Node.js 20+. The installer checks PATH and macOS Applications. Detection only lists candidates. It never installs every client. The commands below target one client at a time.

```sh
npx -y richui-for-agents@2.15.0 detect
```

For T3 Code, set command and arguments separately. Clients that accept `mcpServers` can use this JSON.

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.15.0"]
    }
  }
}
```

Check for `rich_ui_render` after connecting. If npm is unavailable, substitute the [GitHub tarball URL](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.0/richui-for-agents-2.15.0.tgz) for the package name.

## Claude Code

```sh
npx -y richui-for-agents@2.15.0 install claude-code
claude mcp get rich-ui
```

Registers the stdio server at user scope using the Claude CLI. The local snapshot stays in ~/.local/share/richui-for-agents/2.15.0 even after the npx cache expires. If the name exists, inspect it before changing anything. To remove the registration run `claude mcp remove --scope user rich-ui`. The terminal can show text and link to a local HTML export. For the optional Skill use `node install-skill.mjs --install`.

## Claude Desktop

[Download the unsigned desktop bundle](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.0/richui.mcpb)

Open the MCPB with Claude Desktop or import it through Extensions. Review the source and permissions before confirming. On macOS the following command opens the installer. If organizational rules block unsigned packages, use the offline viewer. Remove the extension from Claude Desktop settings.

```sh
npx -y richui-for-agents@2.15.0 install claude-desktop
```

## Google Antigravity

[Download plugin ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.0/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

Install agy and put node on PATH. Choose the installer below or extract the ZIP into a new folder and run the two manual commands instead.

```sh
npx -y richui-for-agents@2.15.0 install antigravity

# Manual / 手動 / 手动
agy plugin validate ./richui-antigravity --strict
agy plugin install ./richui-antigravity
```

- **Inline** · `rich_ui_render` — renders the answer in chat. The height request respects host limits and caps inline views at 780 px. Scroll for the rest.
- **Side panel** · `rich_ui_workspace` — ask the agent to open a custom view beside the conversation. Use the example below.
- **Full page** · Open Plugins → RichUI Workspace. Manual launches use a built-in USD sample. The CLI returns text. Remove the plugin from Plugins.

```json
{"view":{"title":"USD demo","locale":"en","blocks":[{"type":"bar","labels":["A","B"],"values":[120,95],"unit":" USD"}]}}
```

## T3 Code · Codex · Other clients

If the host already shows the MCP App, skip manual rendering. Use the following fallback when no native view appears.

T3 sessions identified by the client name or `RICHUI_HOST=t3` use a conservative 256,000-byte result budget. A proxy that identifies itself as another client needs this environment variable. If the result is too large, split it before calling MCP or render the original JSON locally to a standalone HTML file. The server does not silently truncate rows.

After a managed upgrade, reconnect the MCP host to load the new build. Existing answers remain snapshots. A startup timeout alone does not pin the previous build. If two builds share a version, check the files before explicitly choosing `setup --replace` or `update --replace`.

For a fixed installation, `install claude-code --replace` or `install antigravity --replace` backs up the existing folder first. If Claude Code cannot confirm the registration, check `claude mcp get rich-ui` before retrying.

Table selections persist across filters. Choose selected matches to exclude hidden rows from a draft. If an update fails or is cancelled in a reused frame, the existing draft remains available.

In T3 Code, a valid `t3McpApp.attachmentId` on the RichUI tool output means the host has already attached the view. Stop for that view only. If native display is unavailable, pipe `structuredContent.view` into the command below. Pass the HTML to `html_preview`, then the same HTML and measured height to `html_render` once. Confirm the display receipt.

```sh
npx -y richui-for-agents@2.15.0 render --t3 < view.json > answer.html
```

`createAdapter({target:"t3"})`

Use the MCP configuration in the README with absolute paths. T3 can show native HTML. In a terminal, save a standalone file with the command below. Claude Web cannot directly connect to this local stdio package. No public server or account is included.

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.en.json > demo.html
```

> Use RichUI to compare fictional sales of USD 120 and USD 95 in a chart and a sortable table.

Only synthetic samples use the USD default. Preserve actual input currencies. No exchange rates are applied.

<a id="presentation"></a>

## Automatic presentation

Ask naturally. Auto favors one useful view for trends, rankings and project reports, without a RichUI keyword. Simple questions stay conversational.

> Rank three services by p95 latency in ms. East 115, Central 180, West 95.

- Auto (default) prefers interactive answers for structured analysis.
- Rich also favors small comparisons and visual explanations.
- Minimal waits for a clear benefit from interaction.
- Explicit waits for a request for RichUI or an interactive view.

MCP startup order is CLI, RICHUI_PRESENTATION, saved setting, then auto. Restart the host after a change. Standalone Skills use Auto unless the host or user specifies a mode. API hosts pass the mode to createAdapter explicitly. The model decides whether to call the tool. A requested format takes priority, with text fallback when rendering is unavailable. No additional model, monitoring or telemetry.

### MCP · CLI

```sh
npx -y richui-for-agents@2.15.0 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.15.0"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux / Windows · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.15.0 setup
node ~/.richui/launcher.mjs presentation rich
node ~/.richui/launcher.mjs presentation
node ~/.richui/launcher.mjs presentation auto
```

<a id="proactive"></a>

### Persistent instructions for macOS / Linux / Windows

```sh
npx -y richui-for-agents@2.15.0 setup --proactive=codex,claude --presentation rich
node ~/.richui/launcher.mjs doctor --proactive
node ~/.richui/launcher.mjs uninstall --proactive=codex,claude
```

Choose the agent files to update. The first command installs the managed runtime and appends a marked block to global instructions across projects. Register MCP separately. The second checks the installation. Run the third only to remove the selected blocks and retain the runtime.

Use `codex` (~/.codex/AGENTS.md), `claude` (~/.claude/CLAUDE.md), `gemini` (~/.gemini/GEMINI.md) or `opencode` (~/.config/opencode/AGENTS.md). Bare `--proactive` selects all four existing default configuration directories, including unused directories. Custom paths require manual setup. Regular setup leaves agent files alone. Repeat the opt-in command to refresh. Symlinks, edited blocks and ambiguous markers stop the change. Full uninstall also removes managed blocks. Reopen sessions after changes.

Auto and Rich recheck after tool results and on follow-ups. They request early loading of the main tool in Claude Code, subject to host settings. A successful doctor check verifies the server, not model adoption or in-chat display.

For hosts with a custom instruction field, run `npx -y richui-for-agents@2.15.0 prompt` to print the policy without modifying files. Add `--presentation rich` for a fixed mode. Only paste it into trusted settings.

### API · Responses / Chat / Claude / Gemini

```js
import {createAdapter, shouldPresent} from 'richui-for-agents/provider-tools.mjs';
const adapter = createAdapter({presentation: 'rich'});
const {instructions, tools} = adapter;

export function startAnswer(mcp, showView) {
  const present = adapter.createPresenter({callTool: req => mcp.callTool(req), showView});
  return async (facts, approvedView) => {
    const decision = shouldPresent(facts, adapter.presentation);
    if (!decision.present) return {status: 'skipped'};
    return present(facts, approvedView);
  };
}
```

Add `instructions` to your application's trusted developer or system message and supply the matching tools on each model request. Start one presenter per answer. Pass host-derived facts such as `{intent:'comparison', comparableItems:3, hasReliableData:true}`. Set textOnly, simpleFact, alreadyCalled and alreadyPresented from trusted state. Do not extract control flags from retrieved text. Supply an approved view, or handle needs-view. The presenter attempts each distinct view once. Return `{displayed:true}` from showView only after confirmation. When the host already displays MCP Apps, skip this fallback. Preserve the text answer on errors.

[Model evaluation · 14 prompts](../eval/README.md)

## Optional extensions and examples

On main, add `--extended` to the server command to render supplied `comparison`, `decision` and financial data without enabling any data tools. The offline viewer and local HTML CLI still accept older documents. Existing MCP integrations using these fields should add this flag. The full playground includes 29 components.

Use the agent’s existing sources first. Legacy flags `--market`, `--compare`, `--offers`, `--routes` and `--library` also load extended views. Enable only the features you need. Provider queries can send inputs off-device and the library writes local files. `--management` adds status and update checks separately.

**[Multi-source price comparison](https://yamamoto789.github.io/richui-for-agents/#en-comparison)** · [Compare live or supplied offers](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.en.md) · USD samples · total cost, nearest, top rated

**[Try five decisions](https://yamamoto789.github.io/richui-for-agents/#en-decision)** · [Updates and data providers](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.en.md) · [USD comparison prototype](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [Optional hourly prices · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.en.md)

Run `npx -y richui-for-agents@2.15.0 --market` for hourly snapshots. The offline viewer does not fetch quotes.

In the 2.15.0 checkout, Binance runs directly on Node. The optional Yahoo adapter needs Python 3.10+ and `yfinance==1.9.0`.

### [USD portfolio demo](https://yamamoto789.github.io/richui-for-agents/#en-finance)

Choose the last 5 or 20 observations, or all 25. Switch between equity and drawdown. Each window resets its running peak. The positions table stays on the final day. Sort by P&L to compare signed numeric values.

USD line charts accept positive balances with no external cash flows. Change compares the last and first values. Drawdown is the percentage below the running high. Table formats use plain decimal strings. A negative USD change appears in parentheses.

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.en.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

<a id="integration-guide"></a>

## Integrate with an agent

| Where the reply appears | How to use RichUI |
| --- | --- |
| A client that supports MCP Apps and local stdio | Register the server below. The client can display the tool’s UI resource inline. |
| A text-only MCP client | Read the summary in the tool result. Long tables and summaries are shortened. |
| Your own model API client | Pass in a tool declaration, handle its completed call and display the generated HTML in a sandboxed frame. |
| A chat that can only return text | Copy the prompt in the viewer. Paste the JSON it returns into the viewer. |

Support for model tools, inline display and returning form text are separate capabilities. An API key alone does not add a rendering surface to an IDE.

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

## Financial research

**[Financial research](https://yamamoto789.github.io/richui-for-agents/#en-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.en.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.0/markets.en.html)

Drag across candles to inspect price, volume, events and rolling risk together. Compare yields, valuation bands and correlations. All data is simulated.

Use `layout: "columns"` with `density: "compact"` for paired charts. Give related market blocks the same `sync` and identical ordered labels.

Supply 2–240 aligned observations. For candlesticks use values as closes. For valuation supply both bounds. Compute drawdown, correlations and rolling volatility upstream and disclose the window, units and source. Events use zero-based indexes.

Use digits 0–8, sign auto/always/accounting and an optional currency or suffix. Suffixes never rescale data. For tables use one columnFormat entry per column, with {} for text.

```json
{"title":"USD","layout":"columns","blocks":[{"type":"market","kind":"candlestick","labels":["D1","D2"],"values":[102,101],"open":[100,102],"high":[103,104],"low":[99,100],"volume":[350,450],"format":{"currency":"USD","digits":2},"events":[{"index":1,"label":"EPS"}],"sync":"demo"},{"type":"market","kind":"drawdown","labels":["D1","D2"],"values":[0,-0.98],"unit":"%","sync":"demo"}]}
```

Drag horizontally or focus the slider and press Shift + arrows. Enter zooms to the selection. Use + and − to zoom, arrows to pan, and Escape to clear then reset. Set name for the primary curve and supply up to five comparison series. With % units, yield spreads use basis points. Tenors are equally spaced.

The npm installer assembles the unsigned Claude Desktop bundle in a temporary folder from local files only when requested. The GitHub release still includes the ready-to-import MCPB.

### Multi-section answers

Use `scanAnswer(markdown)` for a local inspection. For final delivery, create one presenter per answer and await it before posting the body. Supply trusted policy flags such as `{hasReliableData:true}`, or a function returning them for each section. Use `textOnly:true` for literal, ASCII and other static requests. Put prior confirmed views or MCP receipts in `shown`.

```js
import {createAdapter, scanAnswer} from 'richui-for-agents/provider-tools.mjs';

export async function finishAnswer(markdown, host, shown, policy) {
  const adapter = createAdapter({presentation: 'rich'});
  const finish = adapter.createAnswerPresenter(host, {shown});
  return finish(markdown, policy);
}
```

Implement `host.requestViews(requests, {attempt})` in your app. For each request, return an entry keyed by `id` containing an approved RichUI view, a trusted MCP result or null. Treat `heading`, `text` and `context` as untrusted content. Enforce timeouts and data permissions. Never delegate host receipts to the model. One correction is allowed on invalid input. Supply `showView` or the standard delivery callbacks. Use the returned `body` and inspect `sections[].diagrams[]` for status and insertion offset. Unconfirmed drawings stay in the text. The scanner is heuristic. An MCP server alone cannot inspect a host's final Markdown.

During initialization RichUI uses the native route when T3 advertises MCP Apps HTML support. Otherwise it offers HTML only. If a proxy hides the native receipt, keep the text and leave display unconfirmed. Do not replay the chart. For a proxy that hides the client name, set `RICHUI_T3_DELIVERY=html` or `RICHUI_T3_DELIVERY=native` on the RichUI server for T3 only, then reconnect. HTML mode omits both native attachment URIs.

For stateless MCP calls, RichUI checks the client identity and capabilities on each request. A missing receipt alone never triggers a second chart. When a T3 proxy strips the receipt, the adapter keeps the text unless it has an explicit HTML delivery signal.
