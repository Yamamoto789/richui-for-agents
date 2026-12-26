## Agent 与客户端相容性

平台链接指向各家文件。最后一栏记录 RichUI 实测结果，包含先前版本。工具可用、对话内显示、表单回传需分别验证。纯文字客户端可改用独立 HTML。

### Agent 开发环境（ADE）

| 客户端 | 接入方式 | RichUI 验证进度 |
| --- | --- | --- |
| T3 Code | Skill + MCP + HTML | 互动 HTML 与 MCP 结构化数据通过 |
| Codex Desktop | Skill + MCP | 本机预览通过，内嵌待测 |
| [Antigravity App](https://antigravity.google/docs/mcp-apps/) | 插件提供内嵌、侧栏及全页入口 | 安装包验证通过，桌面画面待测 |
| [Conductor](https://www.conductor.build/docs/reference/mcp) | 依所选 Agent 的 MCP 设置接入 | 待实测 |
| [OpenCode Desktop](https://opencode.ai/docs/mcp-servers/) | 本地 MCP 命令数组 | 待实测 |

### IDE 与编辑器

| 客户端 | 接入方式 | RichUI 验证进度 |
| --- | --- | --- |
| [VS Code Copilot](https://code.visualstudio.com/docs/agents/run/manage-mcp-servers) | mcp.json · stdio | 仅验证注册及 SDK 重放 |
| [Cursor](https://cursor.com/docs/context/mcp) / Windsurf | 先确认目前版本的本机 MCP 支持 | 待实测 |
| [Zed](https://zed.dev/docs/ai/mcp) | `context_servers` · stdio | 待实测 |
| [Kiro IDE](https://kiro.dev/docs/mcp/) | 本机 stdio | 待实测 |
| [Cline](https://docs.cline.bot/mcp/mcp-overview) / [Continue](https://docs.continue.dev/customize/deep-dives/mcp) | 本机 stdio | 待实测 |

**历史平台** · [Roo Code](https://github.com/RooCodeInc/Roo-Code-Docs/blob/main/docs/sunset.md) 公告于 2026 年 5 月 15 日终止服务，已排除于现行支持目标。

### CLI 与程序开发 Agent

| 客户端 | 接入方式 | RichUI 验证进度 |
| --- | --- | --- |
| Claude Code | MCP / Skill | 服务连接通过 |
| Codex CLI | MCP + HTML | 工具调用与资源读取通过 |
| Antigravity CLI | agy plugin | 严格验证与隔离安装通过 |
| Cline CLI / Continue CLI | stdio | 已验证工具探索，IDE 扩充另计 |
| [Gemini CLI](https://geminicli.com/docs/tools/mcp-server/) / [OpenCode CLI](https://opencode.ai/docs/mcp-servers/) | 本机 stdio | 已验证工具探索，内嵌介面待测 |
| [Goose](https://goose-docs.ai/docs/tutorials/custom-extensions/) | MCP 扩充功能 | 已验证工具探索，内嵌介面待测 |

### 聊天客户端与自架应用

| 客户端 | 接入方式 | RichUI 验证进度 |
| --- | --- | --- |
| Claude Desktop | MCPB / stdio | 未签名软件包的格式验证通过，内嵌待测 |
| [Cherry Studio](https://github.com/CherryHQ/cherry-studio-docs/blob/main/i18n/english/advanced-basic/mcp/config.md) | 本机 stdio | 待实测 |
| [Chatbox](https://releases.chatboxai.app/en/guide/work-mode/configuration) | 桌面版 Work Mode · stdio | 待实测 |
| [LibreChat](https://www.librechat.ai/docs/configuration/librechat_yaml/object_structure/mcp_servers) | 在服务器或容器内运行 npx | 待实测 |
| [Open WebUI](https://docs.openwebui.com/features/tools/mcp/) | 需另设 Streamable HTTP 转接服务 | 待实测 |
| 自建 Agent | API + iframe | 模拟调用及本机 HTML 通过 |

### 模型 API 格式

| 模型系列 | 格式 | 验证进度 |
| --- | --- | --- |
| GPT 与兼容端点 | Responses 或 Chat Completions | 两种格式皆已模拟，另有一次 T3 中的 GPT-6.3 Astra 真实工具调用 |
| Claude | Messages | 模拟工具区块 |
| Gemini | Function calling | 模拟 Part |
| 其他文字模型 | 把 JSON 贴进查看器 | 需符合格式 |

### 如何选择显示方式

| 方式 | 适用场景 | 限制 |
| --- | --- | --- |
| Markdown | 简短静态回答 | 无本机筛选 |
| RichUI | 跨客户端重用互动回答 | 组件格式固定 |
| 客制 HTML | 连动筛选或特殊视觉设计 | 需自行维护程序与隔离环境 |

### 数据流程

```mermaid
flowchart LR
  A["Model / Agent"] --> B["MCP · API · JSON"]
  B --> C["验证 JSON"]
  C --> D["RichUI"]
  D --> E["MCP Apps"]
  D --> F["HTML / Viewer"]
  C --> G["MCP 文字摘要"]
```
