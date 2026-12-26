# RichUI 各平台安装指南

[查询与汇入报价](comparison.zh-Hans.md)

**[将既有安装切换至自动更新](migrate.zh-Hans.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[受管理更新、决策比较与报价来源](decisions.zh-Hans.md)

使用 Node.js 20 以上版本。侦测会检查 PATH 和 macOS 应用程序目录，只列出候选项目。下列指令每次只安装一个指定目标。

```sh
npx -y richui-for-agents@2.3.0 detect
```

T3 Code 可分别填入命令和参数。支持 `mcpServers` 的客户端可用以下 JSON。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.3.0"]
    }
  }
}
```

连接后确认有 `rich_ui_render`。若无法使用 npm Registry，可将软件包名称改成 [GitHub tgz 网址](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui-for-agents-2.3.0.tgz)。

## Claude Code

```sh
npx -y richui-for-agents@2.3.0 install claude-code
claude mcp get rich-ui
```

通过 Claude CLI 在使用者范围注册 stdio，程序副本存于 ~/.local/share/richui-for-agents/2.3.0。若同名服务已存在，先检查再决定是否更换。移除注册请执行 `claude mcp remove --scope user rich-ui`. 终端机可显示文字摘要，互动内容请开启本机 HTML。若要选装 Skill，使用 `node install-skill.mjs --install`.

## Claude Desktop

[下载未签名的桌面安装包](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui.mcpb)

用 Claude Desktop 开启 MCPB，或从 Extensions 汇入。确认来源与权限后再安装。下方指令可在 macOS 开启安装界面。若组织限制未签名软件包，请使用离线查看器。可在桌面设置移除扩充功能。

```sh
npx -y richui-for-agents@2.3.0 install claude-desktop
```

## Google Antigravity

[下载插件 ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

请先安装 agy 并让 PATH 找得到 node。可选用第一行安装，或将 ZIP 解压到新目录后使用下方两行手动安装。

```sh
npx -y richui-for-agents@2.3.0 install antigravity

# Manual / 手動 / 手动
agy plugin validate ./richui-antigravity --strict
agy plugin install ./richui-antigravity
```

- **Inline** · `rich_ui_render` — 在对话显示，依主机上限要求高度，内嵌最高 780 px。较长内容可卷动。
- **Side panel** · `rich_ui_workspace` — 请 Agent 在侧栏开启自订数据。以下是工具参数示例。
- **Full page** · 从 Plugins → RichUI Workspace 开启。手动开启会显示默认美元示例。CLI 仅回传文字。可从 Plugins 移除插件。

```json
{"view":{"title":"USD demo","locale":"zh-Hans","blocks":[{"type":"bar","labels":["A","B"],"values":[120,95],"unit":" USD"}]}}
```

## T3 Code · Codex · 其他客户端

依首页 MCP 设置填入绝对路径。T3 可用原生 HTML。终端机可用下方指令导出独立文件。Claude Web 无法直接连到本机 stdio 软件包，本项目未提供公开的远端 MCP 或帐号。

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.zh-Hans.json > demo.html
```

> 用 RichUI 将 120 美元和 95 美元两笔虚构销售做成图表及可排序表格。

虚构金额示例默认使用美元。实际数据保留原币别，没有应用汇率。

<a id="presentation"></a>

## 自动呈现

直接提问即可。Auto 会优先用交互界面展示趋势、排名和团队进度，简单问答保持文字。

> 按 p95 延迟排列三个服务，单位 ms。东区 115、中区 180、西区 95。

- Auto（默认）优先用交互界面展示结构化分析。
- Rich 也适用小型比较、架构与原理解释。
- Minimal 仅在交互能显著减少操作时主动展示。
- Explicit 等用户指定 RichUI 或要求交互界面。

MCP 启动时依次采用命令行、RICHUI_PRESENTATION、已保存设置、auto。更改后请重启宿主。单独使用 Skill 时默认 Auto，可由宿主或用户指定。API 宿主直接传入 createAdapter 选项。呈现由模型决定，用户指定格式优先，界面不可用时退回文字。不额外调用模型、监控对话或收集遥测。

### MCP · CLI

```sh
npx -y richui-for-agents@2.3.0 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.3.0"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.3.0 setup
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
