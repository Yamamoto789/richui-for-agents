# RichUI for Agents

**让 AI Agent 的每一次回答，都可以拥有丰富的互动界面。**

**支持的 Agent** · T3 Code（互动 HTML）、Claude Code（MCP 连线）、Codex CLI（MCP）、Antigravity CLI（插件安装）。**桌面整合** · Claude Desktop 与 Antigravity App 已提供安装包，对话内显示待实测。Codex Desktop 仅验证本机预览。

**[自动呈现](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md#presentation)** · 直接提问即可。Auto 会优先用交互界面展示趋势、排名和团队进度，简单问答保持文字。

用 research 展示情景矩阵、预测区间与财务分析。用 consulting 并列趋势与构成、比较同刻度分面图或拆解堆叠贡献。 [八种互动图表](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/research.html) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

使用 Node.js 20+ 即可离线渲染已有数据。核心零 npm 运行时依赖，免 Python、免 API 密钥。首次 npx 下载需要网络。收件人用浏览器即可打开自包含 HTML。

每份软件包都附有[自定义许可](LICENSE)，`SEE LICENSE IN LICENSE` 指向完整条款。MCPB 是另一种安装方式，Node 可直接执行随附源码。[安全边界与软件包验证](https://github.com/Yamamoto789/richui-for-agents/blob/main/SECURITY.md)

[![npm](https://img.shields.io/npm/v/richui-for-agents?logo=npm)](https://www.npmjs.com/package/richui-for-agents) [![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-087f5b)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest)
[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**[打开 Agent 对话演示](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-aral)** · [English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [各平台安装指南](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/agents.zh-Hans.md) · [完整相容性表](#clients)

> RichUI 2.3.0 · 演示使用预先编写的回复。以下 npm 命令指定 2.3.0。GitHub 直接下载与 MCP Registry 安装包分别发布。

**让模型把回答呈现成互动界面。** 模型决定要说什么、用哪种组件。Agent 的执行环境（harness）提供工具与权限，让模型取得并核对数据。RichUI 验证模型输出的 JSON，将它呈现为互动界面。宿主决定在哪里显示。

例如，请 Codex 说明测试为什么失败。它可以读取日志，用图表显示失败分布、用可搜索的表格列出测试名称，再附上一份可编辑的问题回报。同一组组件也能呈现销售报表，两者都不需要另写应用程序或数据连接器。

**RichUI 2.3** · 在专案根目录用 Node.js 20+ 执行 `node skills/rich-ui/scripts/server.mjs`，默认只有一个 MCP 工具 `rich_ui_render` 和17 种通用组件。渲染不需要 API 密钥或网络。

v1 受管理安装请依次执行 `node ~/.richui/launcher.mjs pin 2.0.0` 和 `node ~/.richui/launcher.mjs channel stable` 开启 2.x 自动更新。旧版比价、决策与金融视图请加上 `--extended`，然后重启 MCP 宿主。

## 为什么需要 RichUI？

同一段对话里，你可能先讨论观点，再核对证据，最后比较方案。底层能力可以共用，交互方式应该随目的改变。文字已经说得清楚时，直接回答。当图解能帮助理解、表格能让人自行验证时，再加入交互。

[选取追问、版本比较、阅读设置及图解](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.zh-Hans.md)

## 让模型根据回答目的选择风格

同一份延迟数据，解释百分位数时用教学图解，评估扩容时用顾问简报，追查慢请求时用工程工作台。点击图片进入离线演示，可用「回答风格」切换和比较。演示采用预先选定的风格。

![毛利变化瀑布图](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hans.png)

[![顾问简报](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/consulting.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-products)

| 教学图解 | 工程工作台 |
| --- | --- |
| [![教学图解](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/learning.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-roots) | [![工程工作台](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/engineering.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-network) |

根据用户目的选择顶层 `theme`。教学讲解用 `learning`，商业分析与取舍用 `consulting`，架构与调试用 `engineering`，中性排版用 `plain`。优先采用用户指定的风格。省略或填 `auto` 时根据组件组合判断。可加 `eyebrow` 标题前缀与 `footnote` 脚注，重点卡片可加 `emphasis: true`。

## 一行指令安装 · Node.js 20+

依用途选一行即可。检测只会列出本机候选程序。直接启动的 stdio 服务会等待客户端传入讯息，终端没有欢迎文字是正常的。

| 用途 | 指令 |
| --- | --- |
| 检测客户端 | `npx -y richui-for-agents@2.3.0 detect` |
| Claude Code | `npx -y richui-for-agents@2.3.0 install claude-code` |
| [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui.mcpb) | `npx -y richui-for-agents@2.3.0 install claude-desktop` |
| [Google Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v2.3.0/richui-antigravity.zip) | `npx -y richui-for-agents@2.3.0 install antigravity` |
| 启动 MCP 服务 | `npx -y richui-for-agents@2.3.0` |

Claude Code 需要 claude CLI，注册范围为目前使用者。Claude Desktop 指令在 macOS 开启未签名的 MCPB，需手动确认。其他系统可点表格中的下载链接。Antigravity 需要 agy CLI。

**T3 Code 与其他 stdio 客户端** · 命令填 `npx`，将 `-y` 和 `richui-for-agents@2.3.0` 分别填入两个参数栏。重新连接后确认工具清单有 `rich_ui_render`。

[npm 软件包](https://www.npmjs.com/package/richui-for-agents) 可启动服务。[MCP 官方 Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest) 收录 MCPB 安装包，识别名称为 `io.github.Yamamoto789/richui-for-agents`.

[下载离线查看器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [示例 JSON](examples/products.zh-Hans.json) · [源代码公开 · MITNC-1.0](LICENSE)

## 30 秒快速上手

打开 [JSON 体验页](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans)，展开 **试用 19 种组件**。选「表单」，挑一天并预览，再选「表格」按订单排序。按「复制提示词」就能贴到 Agent 里试用。示范使用本机示例，不会改动原回答。

如要安装本机 Skill，请先准备 Git、Node.js 20+ 和支持符号链接的环境。最后一行会安装，执行前先核对列出的路径。渲染时无须额外安装 npm 软件包。

```sh
git clone https://github.com/Yamamoto789/richui-for-agents.git
cd richui-for-agents
node install-skill.mjs
node install-skill.mjs --install
```

在能载入 Skill 的客户端开新对话。要使用 MCP，请另外依下方示例注册服务。

> 用 $rich-ui 把周一到周三的 12、17、14 笔示范订单做成图表和可排序表格，并告诉我怎么试用其他组件。

## 在 Agent 里操作

在核心版回答中展开 **试用 17 种组件**。点击组件即可操作并复制提示词。轮播提示词需搭配两张图片。演示表单只在本地预览。

[![条形图、折线图、表格、信息卡、图片轮播、来源、位置图、表单与草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-roots)

## 先试一个问题

下载 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或从本机项目打开[同名文件](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支持 JavaScript 的浏览器，即可在页首切换繁中、简中或英文，不需要安装软件包、启动服务器或输入 API 密钥。

1. **哪款商品卖得最好？** 示例汇整了 163 笔虚构订单。看销售额，亚麻衬衫以 US$3,927 排第一。
2. 在下方表格点击两次 **订单数**。帆布提袋以 41 笔排到第一。搜索「提袋」就只会留下这一列。切换查看、搜索与排序都在本机完成，不必再问模型。
3. 展开 **查看 JSON 或换成自己的数据**。直接修改示例，或复制提示词给模型，再贴回模型产生的 JSON。按 **应用数据**，就能 **导出互动 HTML**。

![示例先显示销售额最高的衬衫，点击两次订单数后提袋排到第一，接着搜索提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hans.gif)

另可下载[进阶销售报表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收录 42 天共 [307 笔虚构订单](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，默认显示相同的 21 天。这份[客制示例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另写了跨区块筛选、前期比较、点商品看订单及导出 CSV 的程序。离线查看器示范的是通用组件。

<a id="clients"></a>

## Agent 与客户端相容性

[完整兼容清单、测试记录与显示方式](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/clients.zh-Hans.md)

平台链接指向各家文件。最后一栏记录 RichUI 实测结果，包含先前版本。工具可用、对话内显示、表单回传需分别验证。纯文字客户端可改用独立 HTML。

## 选择接入方式

| 使用环境 | 操作方式 |
| --- | --- |
| 支持 MCP Apps 和本机 stdio 的客户端 | 注册下方的 MCP 服务，客户端可在对话中载入互动组件。 |
| 只显示文字的 MCP 客户端 | 读取工具返回的文字摘要。长表格和过长的摘要会截短。 |
| 自己开发的 API 客户端 | 加入工具定义，处理模型的工具调用，将产生的 HTML 放入隔离的 iframe。 |
| 只能输出文字的模型 | 复制查看器里的提示词给模型，再把回复的 JSON 贴回查看器。 |

模型能否调用工具、客户端能否显示互动内容、表单能否传回对话，需要分别确认。单靠 API 密钥无法让 IDE 多出显示互动组件的界面。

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

工具名为 `rich_ui_render`，界面资源是 `ui://rich-ui/view-v1.html`。确认客户端已列出工具后，试着问一句。

> 用 RichUI 比较这三天的示范订单。周一 12 笔、周二 17 笔、周三 14 笔，让我切换图表和明细。

支持 Agent Skill 的客户端可读取 [SKILL.md](skills/rich-ui/SKILL.md)。执行 `node install-skill.mjs` 预览路径。在支持目录符号链接的系统上，`node install-skill.mjs --install` 会把技能复制到 `~/.agents/skills/rich-ui`，并在已存在的 `~/.codex` 与 `~/.claude` 目录建立链接。遇到内容不同的文件会停止并保留原档。技能可选装，MCP 服务需要另外注册。

### 由应用程序处理 API 工具调用

[OpenAI · Claude · Gemini SDK](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/api.zh-Hans.md)

## 功能与数据范围

- 原有九种组件为条形图、折线图、表格、信息卡、图片轮播、来源清单、相对位置图、表单和草稿编辑器。位置示意不含底图。组件标签支持繁中、简中及英文。查看器操作界面提供繁中、简中与英文。
- 一份文件最多 8 个区块，序列化后的 JSON 最多 640,000 字节。每张图最多 60 点，每张表最多 500 行、16 列。详细格式请见[验证程序](skills/rich-ui/scripts/spec.mjs)。
- 画面使用内置程序，模型给的文字会当作数据处理。查看器不会自行调用模型、下载数据或在背景连接。点选外部链接或把数据交给模型时，内容可能离开查看器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 图片。只有命令列工具可用 `--images DIRECTORY` 读取指定数据夹内的缩图。
- 表单与草稿先在本机预览。客户端支持 `ui/message` 时，可按 **送回这段对话** 传送预览文字。其他环境可选取后手动复制。请勿输入密码或密钥。
- **导出的文件包含应用的完整数据和图片**，搜索时隐藏的列也在其中。筛选状态、排序及尚未送出的编辑内容不会存入文件。

## 选用模组与示例

在 main 的服务器指令后加上 `--extended`，即可用现有数据呈现 `comparison`、`decision` 与金融格式，无须开启任何数据工具。使用这些栏位的旧 MCP 设定请加上此参数。离线查看器与本机 HTML 指令仍可直接读取旧文件。完整体验页包含 19 种组件。

优先使用 Agent 既有的数据来源。旧参数 `--market`、`--compare`、`--offers`、`--routes` 与 `--library` 也会载入扩充视图。请按需启用。查询外部供应商可能送出输入内容，收藏功能会写入本机文件。`--management` 可另行开启版本查询与更新检查。

**[多来源商品与旅宿比价](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-comparison)** · [查询与汇入报价](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/comparison.zh-Hans.md) · 美元示范 · 含税总价、距离最近、评分最高

**[试用五种决策情境](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-decision)** · [版本更新与数据来源](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/decisions.zh-Hans.md) · [美元比价原型](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/compare.html)

### [可选小时行情 · Binance / yfinance](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/market.zh-Hans.md)

用 `npx -y richui-for-agents@2.3.0 --market` 启用小时行情。离线查看器不会自行取价。

2.3.0 源码中的 Binance 直接使用 Node。可选 Yahoo 需要 Python 3.10+ 和 `yfinance==1.9.0`。

### [美元投资组合示例](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-finance)

选择最近 5 笔、20 笔或全部 25 笔，切换净值和回撤。每个区间重新计算前高。持仓表固定显示最后一天，点击损益列可按正负数值排序。

美元折线图使用没有外部资金进出的正净值序列。区间变化比较期末与期初，回撤是相对区间内历史高点的跌幅。表格输入纯数字字符串，负损益用括号表示。

[JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/finance.zh-Hans.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

macOS / Linux 可选择受管理安装，执行 `npx -y richui-for-agents@2.3.0 setup`，共用启动器可接收同主版本更新。原有固定安装维持不变。

**[将既有安装切换至自动更新](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/migrate.zh-Hans.md)**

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

## 授权

RichUI for Agents 采用 [MIT + NO CLAUDE 授权（MITNC-1.0）](LICENSE)，公开源代码。第 2 条排除 Anthropic, PBC、条款定义的关系企业及代表其行事的对象。这些对象没有获授权抓取本项目、用于模型训练、评测或其他用途。

依第 2(c) 条，独立使用者可为自身且与 Anthropic 无关的目的选用工具，包括 Claude。项目因此保留 Claude 格式的转接程序。这项使用不会授权 Anthropic 留存或再利用本作品。再散布 RichUI 时请保留授权，衍生作品也须维持排除条款。由于排除特定公司，这份授权不符合 [OSI 开源定义第 5 条](https://opensource.org/osd)。
