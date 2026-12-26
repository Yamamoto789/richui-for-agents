# RichUI by agent

[Compare live or supplied offers](comparison.en.md)

**[Migrate an existing installation to automatic updates](migrate.en.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[Managed updates, decisions and offer providers](decisions.en.md)

Use Node.js 20+. The installer checks PATH and macOS Applications. Detection only lists candidates. It never installs every client. The commands below target one client at a time.

```sh
npx -y richui-for-agents@2.2.0 detect
```

For T3 Code, set command and arguments separately. Clients that accept `mcpServers` can use this JSON.

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.2.0"]
    }
  }
}
```

Check for `rich_ui_render` after connecting. If npm is unavailable, substitute the [GitHub tarball URL](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui-for-agents-2.2.0.tgz) for the package name.

## Claude Code

```sh
npx -y richui-for-agents@2.2.0 install claude-code
claude mcp get rich-ui
```

Registers the stdio server at user scope using the Claude CLI. The local snapshot stays in ~/.local/share/richui-for-agents/2.2.0 even after the npx cache expires. If the name exists, inspect it before changing anything. To remove the registration run `claude mcp remove --scope user rich-ui`. The terminal can show text and link to a local HTML export. For the optional Skill use `node install-skill.mjs --install`.

## Claude Desktop

[Download the unsigned desktop bundle](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui.mcpb)

Open the MCPB with Claude Desktop or import it through Extensions. Review the source and permissions before confirming. On macOS the following command opens the installer. If organizational rules block unsigned packages, use the offline viewer. Remove the extension from Claude Desktop settings.

```sh
npx -y richui-for-agents@2.2.0 install claude-desktop
```

## Google Antigravity

[Download plugin ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.2.0/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

Install agy and put node on PATH. Choose the installer below or extract the ZIP into a new folder and run the two manual commands instead.

```sh
npx -y richui-for-agents@2.2.0 install antigravity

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
npx -y richui-for-agents@2.2.0 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.2.0"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.2.0 setup
node ~/.richui/launcher.mjs presentation rich
node ~/.richui/launcher.mjs presentation
node ~/.richui/launcher.mjs presentation auto
```

### API · Responses / Chat / Claude / Gemini

```js
import {createAdapter} from 'richui-for-agents/provider-tools.mjs';
const {instructions, tools} = createAdapter({presentation: 'auto'});
```

[Model evaluation · 14 prompts](../eval/README.md)
