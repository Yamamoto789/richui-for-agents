# RichUI for Agents

**让 AI Agent 的每一次回答，都可以拥有丰富的互动界面。**

**支持的 Agent** · T3 Code 可显示交互式 HTML，Codex CLI 和 Claude Code 可通过 MCP 连接，Antigravity CLI 可安装插件。Gemini CLI、OpenCode CLI、Cline CLI、Continue CLI 和 Goose 已通过工具发现测试。[桌面版、IDE 与对话内显示实测](#clients)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[打开 Agent 对话演示](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-research)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [各平台安装指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md) · [完整相容性表](#clients)

[订单分支流程](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-flow) · [发货时间三段分析](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-timing) · [编辑流程图 JSON](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans-flow) · [传感系统架构](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans-network)

**让模型把回答呈现为交互界面。** Agent 获取并核对数据，模型选择组件。RichUI 验证一份 JSON，将它转换为图表、可排序的表格和表单。兼容的客户端可在对话中显示，收件人也能用浏览器打开独立 HTML。

**引导安装 · Node.js 20+ 与 npm**

```sh
npx -y richui-for-agents@2.15.2 install
```

选择 Agent，预览文件再确认。跨项目常驻指令默认关闭，选用后也不用手改配置文件。

**贴给 Agent**

> 请为 Codex 和 Claude Code 安装 RichUI。先执行下方的 --dry-run 命令，列出路径，等我确认后再把 --dry-run 换成 --yes。保留原有指令，有冲突就停下。完成后验证工具列表与渲染。
>
> `npx -y richui-for-agents@2.15.2 install --agents=codex,claude --presentation rich --proactive --updates=stable --dry-run`

使用 Node.js 20+ 和 npm 启动 MCP 服务。首次下载需要网络，启动后会等待客户端通过 stdio 连接。

```sh
npx -y richui-for-agents@latest
```

**[可选常驻指令](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md#proactive)** · macOS / Linux / Windows · `setup --proactive=codex,claude` · `doctor --proactive`

默认只提供 `rich_ui_render` 一个工具，内含 **28 种核心组件**。已有数据可离线渲染，无需额外的 npm 运行时依赖、Python 或 API 密钥。

### 交互请求

[试用八种操作](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-actions) · [宿主接入指南](docs/actions.md)

先选格式，再批准草稿，另看交付进度。操作完成后卡片会收成一行，点「详细内容」可回看。确认、审批、选择、普通输入、登录、私密输入、状态与重试共用 `action` 组件。示例在本机模拟，不会实际发送数据。

实际操作需要宿主接入并授权。登录与机密由宿主处理，打开链接或提交请求都不代表成功。独立 HTML 可复制非敏感回复。安装 MCP 本身不会授予执行权限。

**模型指南** · `frameworkId` 决定分析规则，`framework` 显示翻译名称。MCP 提供 `richui://guide/components` 和商业、金融、呈现、工程、科学与交互六份指南，Skill 可按需读取。旧版数据仍可使用。

[跨模型评估](https://github.com/Yamamoto789/richui-for-agents/tree/main/evals/README.zh-Hans.md)提供 100 道多语言题目，可离线评估已保存的回复。示例数据仅用于验证工具。

**[商业战略](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-strategy)** · [框架指南](skills/rich-ui/frameworks.md) · [示例 JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.zh-Hans.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/strategy.zh-Hans.html)

直接问“该投哪条产品线”“怎么扩张”或“卖多少能回本”。Agent 根据问题与证据选择分析框架。可以切换已提供的视角、查看依据与假设、在本机试算。缺失成本会保留空值。离线演示使用虚构美元数据与预设问题，新的定性分析需交给 Agent。

`quadrant` · `canvas` · `relationship` · `tree` · `funnel` · `scorecard` · `process` · `scenario`

数据流可使用 `process`。在接收节点添加 `via` 标明连接，用 `modules` 列出可点选的内部模块。[工程指南](skills/rich-ui/references/engineering.md)

**[分支流程图](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** 使用 `edges` 表达条件、并行路径和汇合，点击节点可查看上下游。Auto 和 Rich 会提示模型逐段检查图解需求。若要在发送前由程序检查，宿主需接入检查接口。

<details><summary>产品组合与战略试算</summary>

![产品组合与战略试算](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.zh-Hans.png)

</details>

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hans.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/markets.zh-Hans.html)

用十字光标对照 K 线、成交量与事件，联动查看回撤和滚动波动率，再比较收益率曲线、估值区间与资产相关性。示例使用模拟数据。

**[RichUI v2.15.2](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v2.15.2)** · [八种交互图表](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

为什么营收增长，毛利却没跟上？点开瀑布图，逐项查看各渠道对毛利的贡献。演示使用预先编写的回答与模拟美元数据。

[![毛利变化瀑布图](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-research)

## 一行指令安装 · Node.js 20+

用 `@latest` 获取 npm 最新版。下列命令固定版本，便于在不同环境安装相同版本。`detect` 只列出本机客户端。

| 用途 | 指令 |
| --- | --- |
| 检测客户端 | `npx -y richui-for-agents@2.15.2 detect` |
| Claude Code | `npx -y richui-for-agents@2.15.2 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui.mcpb) | `npx -y richui-for-agents@2.15.2 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.15.2/richui-antigravity.zip) | `npx -y richui-for-agents@2.15.2 install antigravity` |
| 启动 MCP 服务 | `npx -y richui-for-agents@2.15.2` |

Claude Code 需要 claude CLI，注册范围为目前使用者。Claude Desktop 指令在 macOS 开启未签名的 MCPB，需手动确认。其他系统可点表格中的下载链接。Antigravity 需要 agy CLI。

**T3 Code 与其他 stdio 客户端** · 命令填 `npx`，将 `-y` 和 `richui-for-agents@2.15.2` 分别填入两个参数栏。重新连接后确认工具清单有 `rich_ui_render`。

[npm 软件包](https://www.npmjs.com/package/richui-for-agents) 可启动服务。[MCP 官方 Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) 收录 MCPB 安装包，识别名称为 `io.github.Yamamoto789/richui-for-agents`.

[下载离线查看器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [示例 JSON](examples/products.zh-Hans.json) · [源代码公开 · MITNC-1.0](LICENSE)

## 30 秒快速上手

打开 [JSON 体验页](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans)，展开 **推荐试用**，再选 **全部 30 种组件**。选「表单」，挑一天并预览，再选「表格」按订单排序。按「复制提示词」就能贴到 Agent 里试用。示范使用本机示例，不会改动原回答。

### 试用销售报表示例

下载 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或从本机项目打开[同名文件](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支持 JavaScript 的浏览器，即可在页首切换繁中、简中或英文，不需要安装软件包、启动服务器或输入 API 密钥。

1. **哪款商品卖得最好？** 示例汇整了 163 笔虚构订单。看销售额，亚麻衬衫以 US$3,927 排第一。
2. 在下方表格点击两次 **订单数**。帆布提袋以 41 笔排到第一。搜索「提袋」就只会留下这一列。切换查看、搜索与排序都在本机完成，不必再问模型。
3. 展开 **查看 JSON 或换成自己的数据**。直接修改示例，或复制提示词给模型，再贴回模型产生的 JSON。按 **应用数据**，就能 **导出互动 HTML**。

![示例先显示销售额最高的衬衫，点击两次订单数后提袋排到第一，接着搜索提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hans.gif)

另可下载[进阶销售报表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收录 42 天共 [307 笔虚构订单](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，默认显示相同的 21 天。这份[客制示例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另写了跨区块筛选、前期比较、点商品看订单及导出 CSV 的程序。离线查看器示范的是通用组件。

## 安装可选 Skill

如要安装本机 Skill，请先准备 Git、Node.js 20+ 和支持符号链接的环境。最后一行会安装，执行前先核对列出的路径。渲染时无须额外安装 npm 软件包。

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

在能载入 Skill 的客户端开新对话。要使用 MCP，请另外依下方示例注册服务。

> 用 $rich-ui 把周一到周三的 12、17、14 笔示范订单做成图表和可排序表格，并告诉我怎么试用其他组件。

[Skill](skills/rich-ui/SKILL.md) 会安装在 `~/.agents/skills/rich-ui`，并链接到已有的 Codex 和 Claude 配置目录。遇到文件冲突时，安装程序会停止。

## 在 Agent 里操作

展开 **推荐试用**，RichUI 会根据组件类型和表格结构，在本地推荐三种呈现方式。例如，工作流程会推荐流程、表格和信息卡，含日期与数值的表格会优先推荐趋势图。可用示例数据预览，复制提示词请 Agent 应用到原回答，或选 **全部 28 种组件** 查看示例提示词。选择组件不会自动发送消息。

[![条形图、折线图、表格、信息卡、图片轮播、来源、位置图、表单与草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans)

## 为什么需要 RichUI？

同一段对话里，你可能先讨论观点，再核对证据，最后比较方案。底层能力可以共用，交互方式应该随目的改变。文字已经说得清楚时，直接回答。当图解能帮助理解、表格能让人自行验证时，再加入交互。

例如，请 Codex 说明测试为什么失败。它可以读取日志，用图表显示失败分布、用可搜索的表格列出测试名称，再附上一份可编辑的问题回报。同一组组件也能呈现销售报表，两者都不需要另写应用程序或数据连接器。

## 模型如何选择呈现方式

**[自动呈现](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md#presentation)** · 直接提问即可。Auto 会优先用交互界面展示趋势、排名和团队进度，简单问答保持文字。

模型决定是否调用工具。要让小型比较也优先使用图表，可添加 `--presentation rich`。希望减少交互时选 `--presentation minimal`。只想在明确要求时使用，请添加 `--presentation explicit`。更改服务参数后请重新连接。

顶层 `theme` 可设为 `research`（预测与财务分析）、`consulting`（商业决策）、`learning`（教学）、`engineering`（系统诊断）或 `plain`（中性排版）。省略或选择 `auto` 时，RichUI 根据组件组合判断。

所有版面默认跟随宿主主色。宿主未提供主色时，沿用各版面的深浅配色。高对比模式、多组数据的区分色和状态色仍独立设置。

可在回答顶层设置 `density`（compact、normal、comfortable）、`contrast`（auto、normal、high）与 `interaction`（minimal、standard、rich）。三者独立于主题，minimal 隐藏追问工具并保留图表操作。

[![顾问简报](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-products)

| 教学图解 | 工程工作台 |
| --- | --- |
| [![教学图解](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-roots) | [![工程工作台](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-network) |

[选取追问、版本比较、阅读设置及图解](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.zh-Hans.md)

<a id="clients"></a>

## Agent 与客户端兼容性

[完整兼容清单、测试记录与显示方式](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.zh-Hans.md)

Claude Desktop 和 Antigravity App 已提供安装包，Codex Desktop 仅测试过本地预览。这三者的对话内显示仍待验证。兼容性表包含先前版本的实测记录。

[宿主能力设置](https://github.com/Yamamoto789/richui-for-agents/blob/main/CONTRIBUTING.md#delivery--宿主交付) 可限制内嵌 HTML、JavaScript 和追问工具，并指定明暗配色。

在 T3 Code 中，即使两段文字用不同方式描述同一张图，适配器在同一条回答中也只尝试发送该图一次。若未收到原生显示回执，会保留原文，避免再用 HTML 重发。只有选用 HTML 显示时才会先预览。

若要让表格和流程图直接展开，只在 T3 的 RichUI 服务器设置 `RICHUI_T3_DELIVERY=html` 并重新连接。此模式需要两个 HTML 工具。原生附件的高度仍由宿主决定。

## 选择接入方式

[接入方式、本机验证、常见问题与开发计划](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md#integration-guide)

### 产生独立文件

命令列工具和 MCP 服务需要 Node.js 20 或更新版本，运行时无须额外安装 npm 软件包。在项目根目录执行以下命令。

```sh
node skills/rich-ui/scripts/render.mjs < examples/products.zh-Hans.json > products.html
node skills/rich-ui/scripts/render.mjs --schema
```

把下列 JSON 贴入查看器，就能在条形图、折线图与明细之间切换。

```json
{"title":"每日订单","locale":"zh-Hans","description":"示范数据","blocks":[
  {"type":"line","labels":["周一","周二","周三"],"values":[12,17,14],"unit":" 笔"}
]}
```

### 注册 MCP 服务

若客户端使用 `mcpServers` 设置，可参考以下格式。请把两个示例路径换成本机绝对路径。若客户端分开设置命令和参数，直接填入对应字段。传输方式为 stdio。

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

工具名为 `rich_ui_render`，请从工具描述读取当前界面资源地址 `_meta.ui.resourceUri`。确认客户端已列出工具后，试着问一句。

> 用 RichUI 比较这三天的示范订单。周一 12 笔、周二 17 笔、周三 14 笔，让我切换图表和明细。

### 由应用程序处理 API 工具调用

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.zh-Hans.md)

## 功能与数据范围

| 用途 | 核心组件 |
| --- | --- |
| 比较数值与趋势 | `bar`, `line`, `multiline`, `stacked`, `multiples`, `scatter` |
| 拆解变化与分析情景 | `waterfall`, `composite`, `forecast`, `matrix` |
| 金融研究 | `market`, `correlation` |
| 查阅明细与证据 | `table`, `cards`, `gallery`, `sources`, `map` |
| 审阅与编辑 | `form`, `editor` |

[组件字段表](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/components.md) · 模型提示、输入验证、互动示例和文字摘要共用同一份组件定义。既有 JSON 与工具名称保持兼容。

- `map` 显示相对位置，不含底图。界面支持英文、繁体中文和简体中文。
- 一份文件最多 8 个区块，序列化后的 JSON 最多 640,000 字节。每张图最多 60 点，每张表最多 500 行、16 列。详细格式请见[验证程序](skills/rich-ui/scripts/spec.mjs)。
- 画面使用内置程序，模型给的文字会当作数据处理。查看器不会自行调用模型、下载数据或在背景连接。点选外部链接或把数据交给模型时，内容可能离开查看器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 图片。只有命令列工具可用 `--images DIRECTORY` 读取指定文件夹内的缩略图。
- 表单与草稿先在本机预览。客户端支持 `ui/message` 时，可按 **送回这段对话** 传送预览文字。其他环境可选取后手动复制。请勿输入密码或密钥。
- **导出的文件包含应用的完整数据和图片**，搜索时隐藏的行也在其中。筛选状态、排序及尚未送出的编辑内容不会存入文件。

## 选用模组与示例

加上 `--extended` 可使用 **30 种组件**，新增 `comparison`、`decision` 和金融格式，沿用 Agent 提供的数据。查看器和 HTML 命令行也能读取这些文档。数据工具仍保持关闭。

[行情数据](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hans.md) · 需要查价时另加 `--market`。Binance 默认使用 Node.js，Yahoo Finance 需要 Python 和 `yfinance`。

核心渲染不会启动子进程。可选的网络查询与本地数据访问在短时子进程中执行，只传入指定的环境变量，并限制运行时间和输出大小。子进程仍保留父进程的操作系统权限。 [安全边界](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

## 版本更新

在 macOS / Linux / Windows 执行 `npx -y richui-for-agents@latest setup`，再将客户端指向共享启动器。稳定渠道会在启动时检查同一主版本的更新，每天最多一次。重新连接后加载新版。固定版本命令与独立安装包须分别更新。

### 检查共享安装

```sh
node "$HOME/.richui/launcher.mjs" doctor
```

**[将既有安装切换至自动更新](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.zh-Hans.md)**

## 授权

RichUI for Agents 采用 [MIT + NO CLAUDE 授权（MITNC-1.0）](LICENSE)，公开源代码。第 2 条排除 Anthropic, PBC、条款定义的关系企业及代表其行事的对象。这些对象没有获授权抓取本项目、用于模型训练、评测或其他用途。

依第 2(c) 条，独立使用者可为自身且与 Anthropic 无关的目的选用工具，包括 Claude。项目因此保留 Claude 格式的转接程序。这项使用不会授权 Anthropic 留存或再利用本作品。再散布 RichUI 时请保留授权，衍生作品也须维持排除条款。由于排除特定公司，这份授权不符合 [OSI 开源定义第 5 条](https://opensource.org/osd)。
