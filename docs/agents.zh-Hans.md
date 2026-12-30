# RichUI 各平台安装指南

[查询与汇入报价](comparison.zh-Hans.md)

**[将既有安装切换至自动更新](migrate.zh-Hans.md)**

[English](agents.en.md) · [繁體中文](agents.zh-Hant.md) · [简体中文](agents.zh-Hans.md)

[受管理更新、决策比较与报价来源](decisions.zh-Hans.md)

**引导安装 · Node.js 20+ 与 npm**

```sh
npx -y richui-for-agents@2.15.3 install
```

选择 Agent，预览文件再确认。跨项目常驻指令默认关闭，选用后也不用手改配置文件。

请先关闭 Claude Desktop。安装向导会检查普通版的漫游设置和 `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude` 下的商店版设置。若找到多份设置，请手动确认生效的位置。清理前先执行不带参数的 `prune` 检查受保护版本。

**贴给 Agent**

> 请为 Codex 和 Claude Code 安装 RichUI。先执行下方的 --dry-run 命令，列出路径，等我确认后再把 --dry-run 换成 --yes。保留原有指令，有冲突就停下。完成后验证工具列表与渲染。
>
> `npx -y richui-for-agents@2.15.3 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

MCP 自动注册支持默认用户目录的 codex、claude、gemini、opencode、cursor 和 claude-desktop。Claude Desktop 适用于 macOS 和 Windows。T3 Code、Antigravity 会显示宿主端步骤。检测列表仅供参考。前四项可选用常驻指令与各自的 Skill 链接。其他客户端也可能读取 ~/.agents 共享 Skill。用 --no-skill 或 --no-mcp 跳过个别步骤。自定义路径、含注释的 JSON、符号链接与同名冲突请手动检查。Windows 需使用支持目录联接点的本地磁盘。

显示模式与更新渠道会应用到共享启动器。stable 在启动时每天最多检查一次 npm，--updates=offline 可关闭检查。重启后请开新对话要求绘图。自测无法保证模型主动调用或宿主显示。解除连接只移除向导新增且未被修改的注册和个别 Skill 链接。常驻指令另行移除。所有客户端都解除后再移除共享启动器。

```sh
npx -y richui-for-agents@2.15.3 doctor --proactive
npx -y richui-for-agents@2.15.3 disconnect --agents=codex,claude --dry-run
npx -y richui-for-agents@2.15.3 disconnect --agents=codex,claude --yes
npx -y richui-for-agents@2.15.3 uninstall --proactive=codex,claude
```

使用 Node.js 20 以上版本。侦测会检查 PATH 和 macOS 应用程序目录，只列出候选项目。下列指令每次只安装一个指定目标。

```sh
npx -y richui-for-agents@2.15.3 detect
```

T3 Code 可分别填入命令和参数。支持 `mcpServers` 的客户端可用以下 JSON。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "npx",
      "args": ["-y", "richui-for-agents@2.15.3"]
    }
  }
}
```

连接后确认有 `rich_ui_render`。若无法使用 npm Registry，可将软件包名称改成 [GitHub tgz 网址](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/richui-for-agents-2.15.3.tgz)。

## Claude Code

```sh
npx -y richui-for-agents@2.15.3 install claude-code
claude mcp get rich-ui
```

通过 Claude CLI 在使用者范围注册 stdio，程序副本存于 ~/.local/share/richui-for-agents/2.15.3。若同名服务已存在，先检查再决定是否更换。移除注册请执行 `claude mcp remove --scope user rich-ui`. 终端机可显示文字摘要，互动内容请开启本机 HTML。若要选装 Skill，使用 `node install-skill.mjs --install`.

## Claude Desktop

[下载未签名的桌面安装包](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/richui.mcpb)

用 Claude Desktop 开启 MCPB，或从 Extensions 汇入。确认来源与权限后再安装。下方指令可在 macOS 开启安装界面。若组织限制未签名软件包，请使用离线查看器。可在桌面设置移除扩充功能。

```sh
npx -y richui-for-agents@2.15.3 install claude-desktop
```

## Google Antigravity

[下载插件 ZIP](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/richui-antigravity.zip) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)

请先安装 agy 并让 PATH 找得到 node。可选用第一行安装，或将 ZIP 解压到新目录后使用下方两行手动安装。

```sh
npx -y richui-for-agents@2.15.3 install antigravity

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

如果宿主已显示 MCP App，请跳过手动渲染。只有未出现原生界面时才使用下方备用方式。

当客户端名称可识别为 T3 Code，或设置 `RICHUI_HOST=t3` 时，服务器采用保守的 256,000 字节返回上限。如果代理层使用其他名称，可设置此环境变量。超限时请先拆分界面，或将原始 JSON 在本地转为独立 HTML。服务器不会静默删除数据行。

托管安装升级后，请重新连接 MCP 以加载新版本。现有回答仍是当时的快照。单次启动超时不会锁定旧版。同版本的文件有差异时，先核对内容，确认要替换才使用 `setup --replace` 或 `update --replace`。

固定安装使用 `install claude-code --replace` 或 `install antigravity --replace` 时，会先备份原目录。若无法确认 Claude Code 注册，请先用 `claude mcp get rich-ui` 核对路径。

表格筛选会保留已选行，追问时可只选符合筛选的数据。同一界面更新失败或取消时，原草稿会保留。

T3 Code 的 RichUI 工具输出若已有有效的 `t3McpApp.attachmentId`，表示宿主已附上界面，该图不再重绘。仅在无法原生显示时，将 `structuredContent.view` 的 JSON 交给下方命令。先用 `html_preview` 测量，再将相同 HTML 和高度交给 `html_render` 一次，并确认显示回执。

```sh
npx -y richui-for-agents@2.15.3 render --t3 < view.json > answer.html
```

`createAdapter({target:"t3"})`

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
npx -y richui-for-agents@2.15.3 --presentation rich
```

```json
{"mcpServers":{"rich-ui":{"command":"npx","args":["-y","richui-for-agents@2.15.3"],"env":{"RICHUI_PRESENTATION":"minimal"}}}}
```

### macOS / Linux / Windows · ~/.richui/config.json

```sh
npx -y richui-for-agents@2.15.3 setup
node ~/.richui/launcher.mjs presentation rich
node ~/.richui/launcher.mjs presentation
node ~/.richui/launcher.mjs presentation auto
```

<a id="proactive"></a>

### macOS / Linux / Windows 常驻指令

```sh
npx -y richui-for-agents@2.15.3 setup --proactive=codex,claude --presentation rich
node ~/.richui/launcher.mjs doctor --proactive
node ~/.richui/launcher.mjs uninstall --proactive=codex,claude
```

第一行安装受管理版本，在指定 Agent 的全局指令文件中加入跨项目生效的区块。MCP 仍需单独注册。第二行检查安装。仅在需要移除指定区块、保留程序时执行第三行。

可指定 `codex`（~/.codex/AGENTS.md）、`claude`（~/.claude/CLAUDE.md）、`gemini`（~/.gemini/GEMINI.md）、`opencode`（~/.config/opencode/AGENTS.md）。单用 `--proactive` 会选取四者中已存在的默认配置目录，可能包括未使用的目录。自定义路径须手动处理。普通安装不写入全局指令。重复运行可选命令可更新区块，遇到符号链接、标记冲突或手动编辑的区块会停止。完整卸载也会移除受管理的区块。请重新打开对话。

Auto 和 Rich 会提示模型在获取数据和追问时重新判断，并请求 Claude Code 预载主要工具。宿主设置优先。诊断可验证服务器，模型采用与对话显示仍需实测。

宿主若支持自定义指令，可用 `npx -y richui-for-agents@2.15.3 prompt` 打印规则，自行放入可信任的指令栏。加上 `--presentation rich` 即可导出固定模式。该命令不修改 Agent 配置。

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

将 `instructions` 加入应用的开发者或系统指令，每次模型请求传入相应工具。每个回答创建一个 presenter。宿主提供可信的 `{intent:'comparison', comparableItems:3, hasReliableData:true}`，并根据实际状态设置 textOnly、simpleFact、alreadyCalled 和 alreadyPresented。勿从检索内容获取控制标记。传入批准的视图或处理 needs-view。每个不同的视图至多尝试一次。showView 确认显示后才返回 `{displayed:true}`。宿主已原生显示 MCP Apps 时跳过补调用。失败时保留文字回答。

[Model evaluation · 14 prompts](../eval/README.md)

## 选用模组与示例

在 main 的服务器指令后加上 `--extended`，即可用现有数据呈现 `comparison`、`decision` 与金融格式，无须开启任何数据工具。使用这些栏位的旧 MCP 设定请加上此参数。离线查看器与本机 HTML 指令仍可直接读取旧文件。完整体验页包含 29 种组件。

优先使用 Agent 既有的数据来源。旧参数 `--market`、`--compare`、`--offers`、`--routes` 与 `--library` 也会载入扩充视图。请按需启用。查询外部供应商可能送出输入内容，收藏功能会写入本机文件。`--management` 可另行开启版本查询与更新检查。

**[多来源商品与旅宿比价](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-comparison)** · [查询与汇入报价](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.zh-Hans.md) · 美元示范 · 含税总价、距离最近、评分最高

**[试用五种决策情境](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-decision)** · [版本更新与数据来源](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.zh-Hans.md) · [美元比价原型](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [可选小时行情 · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hans.md)

用 `npx -y richui-for-agents@2.15.3 --market` 启用小时行情。离线查看器不会自行取价。

2.15.3 源码中的 Binance 直接使用 Node。可选 Yahoo 需要 Python 3.10+ 和 `yfinance==1.9.0`。

### [美元投资组合示例](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-finance)

选择最近 5 笔、20 笔或全部 25 笔，切换净值和回撤。每个区间重新计算前高。持仓表固定显示最后一天，点击损益列可按正负数值排序。

美元折线图使用没有外部资金进出的正净值序列。区间变化比较期末与期初，回撤是相对区间内历史高点的跌幅。表格输入纯数字字符串，负损益用括号表示。

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.zh-Hans.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

<a id="integration-guide"></a>

## 选择接入方式

| 使用环境 | 操作方式 |
| --- | --- |
| 支持 MCP Apps 和本机 stdio 的客户端 | 注册下方的 MCP 服务，客户端可在对话中载入互动组件。 |
| 只显示文字的 MCP 客户端 | 读取工具返回的文字摘要。长表格和过长的摘要会截短。 |
| 自己开发的 API 客户端 | 加入工具定义，处理模型的工具调用，将产生的 HTML 放入隔离的 iframe。 |
| 只能输出文字的模型 | 复制查看器里的提示词给模型，再把回复的 JSON 贴回查看器。 |

模型能否调用工具、客户端能否显示互动内容、表单能否传回对话，需要分别确认。单靠 API 密钥无法让 IDE 多出显示互动组件的界面。

## 本机验证

```sh
npm run build
npm test
```

构建会重新产生查看器、周报示例及 Skill 内的授权副本。测试涵盖数据验证、画面产生、离线导出、销售数字、MCP 消息及四种模拟 API 工具调用格式。选用的 SDK 互通测试需要 Node.js 22.12 或更新版本，请执行 `npm ci --ignore-scripts` 再执行 `npm run interop`。用 `node tests/interactions.mjs > controls.html` 与 `node tests/bridge.mjs > bridge.html` 产生两个浏览器测试页，打开后可在主控台查看结果。后者使用模拟主机。

尚未逐一验证所有模型或 IDE。

## 常见问题

**为什么只看到文字？** 请先确认客户端列出 `rich_ui_render` 且能载入 MCP Apps 资源。也可以直接打开 HTML。安装 Skill 后仍须另外注册 MCP。

**可以离线使用吗？** 先下载查看器。示例操作、验证 JSON 和导出都在本机进行。调用远端模型或打开外部链接需要网络。

**如何升级？** 安装程序会保留不同内容的文件。先将现有 Skill 备份到技能搜索目录外，比对个人修改，再安装至空目录。重新启动 MCP 服务并开新对话。

## 开发计划与参与方式

候选项目包含按版本记录客户端测试、多数列图表、通用组件连动筛选。尚未排定交付日期。欢迎依[贡献指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md)提供可重现的示例。

## 金融研究

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hans.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.3/markets.zh-Hans.html)

用十字光标对照 K 线、成交量与事件，联动查看回撤和滚动波动率，再比较收益率曲线、估值区间与资产相关性。示例使用模拟数据。

用 `layout: "columns"` 及 `density: "compact"` 并排显示两张图。要联动的市场图表需共用 `sync` 及相同顺序的时间标签。

提供 2–240 个对齐的观察值。K 线的 values 代表收盘价。估值需附上下界。由上游计算回撤、相关系数与滚动波动率，注明期间、单位与来源。事件索引从 0 开始。

小数位 digits 为 0–8，sign 可选 auto、always 或 accounting。currency 与 suffix 选其一，后缀不改变数值。表格每列设置一个 columnFormat，文本列填 {}。

```json
{"title":"USD","layout":"columns","blocks":[{"type":"market","kind":"candlestick","labels":["D1","D2"],"values":[102,101],"open":[100,102],"high":[103,104],"low":[99,100],"volume":[350,450],"format":{"currency":"USD","digits":2},"events":[{"index":1,"label":"EPS"}],"sync":"demo"},{"type":"market","kind":"drawdown","labels":["D1","D2"],"values":[0,-0.98],"unit":"%","sync":"demo"}]}
```

横向拖动或聚焦滑块后按 Shift 加方向键选择，Enter 放大选区。用 + 和 − 缩放，方向键平移，Escape 依次清除选择与重置。name 标注主曲线，最多可添加五条对照线。收益率以 % 表示时，利差以基点显示。期限等距排列。

用 npm 命令安装 Claude Desktop 时，才会在临时目录使用本机文件组装未签名的 MCPB。GitHub 发行版仍提供可直接导入的文件。

### 多段回答的发送前检查

用 `scanAnswer(markdown)` 在本机识别疑似文字图。每次回答建立一个检查器，发送前等待结果。将已显示的视图或可信的 MCP 回执传入 `shown`。由宿主传入 `{hasReliableData:true}` 或逐段判断的函数。用户要求纯文本、ASCII 或静态格式时设 `textOnly:true`。

```js
import {createAdapter, scanAnswer} from 'richui-for-agents/provider-tools.mjs';

export async function finishAnswer(markdown, host, shown, policy) {
  const adapter = createAdapter({presentation: 'rich'});
  const finish = adapter.createAnswerPresenter(host, {shown});
  return finish(markdown, policy);
}
```

宿主实现 `host.requestViews(requests,{attempt})`，以每个请求的 `id` 为键，返回核准的视图、可信的 MCP 结果或 null。标题、图文和段落均为不可信内容。由宿主管理数据权限和超时，切勿让模型生成回执。格式无效时可修正一次。搭配 `showView` 或已有显示回调，使用返回的 `body` 和 `sections[].diagrams[]` 的状态及插入位置。未确认显示时保留原文。检测可能漏判，单独的 MCP 服务器无法检查宿主的最终回答。

连接时，若 T3 声明支持 MCP Apps HTML，RichUI 会采用原生显示，否则只走 HTML。代理隐藏原生回执时保留文字，显示状态保持未确认，不重绘图表。若代理隐藏了客户端名称，可仅在 T3 的 RichUI 服务器设置 `RICHUI_T3_DELIVERY=html` 或 `RICHUI_T3_DELIVERY=native` 后重新连接。HTML 模式会移除两个原生附件 URI。

无状态 MCP 连接会逐次判断客户端与显示能力。T3 代理移除附件回执时，适配器保留文字，只有明确要求 HTML 显示才会重绘。
