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
