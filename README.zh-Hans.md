# RichUI for Agents

**支持的 Agent** · T3 Code（互动 HTML）、Claude Code（MCP 连线）、Codex CLI（MCP）、Antigravity CLI（插件安装）。**桌面整合** · Claude Desktop 与 Antigravity App 已提供安装包，对话内显示待实测。Codex Desktop 仅验证本机预览。

**[依 Agent 安装](docs/agents.zh-Hans.md)** · [Claude Desktop](https://github.com/Yamamoto789/richui-for-agents/releases/download/v1.4.0/richui.mcpb) · [Antigravity](https://github.com/Yamamoto789/richui-for-agents/releases/download/v1.4.0/richui-antigravity.zip) · [USD 线上试用](https://yamamoto789.github.io/richui-for-agents/#zh-Hans)

[English](README.md) · [繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

[![Tests](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml/badge.svg)](https://github.com/Yamamoto789/richui-for-agents/actions/workflows/test.yml) [![Release](https://img.shields.io/github/v/release/Yamamoto789/richui-for-agents)](https://github.com/Yamamoto789/richui-for-agents/releases/latest) ![Node.js](https://img.shields.io/badge/Node.js-20%2B-357551) [![MITNC](https://img.shields.io/badge/source--available-MITNC--1.0-315c9c)](LICENSE)

**让你的 AI Agent 拥有可操作的互动界面。**

问 AI 哪款商品卖得最好，再自己从销售额切换到订单数，无须重新提问。RichUI 验证不同模型提供的 JSON，再用九种内置组件呈现回答。你可以在兼容的 IDE 或 Agent 里操作、嵌入自己的应用程序，或分享单一 HTML 文件。

**[线上试用](https://yamamoto789.github.io/richui-for-agents/#zh-Hans)** · [下载离线查看器](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) · [示例 JSON](examples/products.zh-Hans.json) · [源代码公开 · MITNC-1.0](LICENSE)

## 启动 MCP · Node.js 20+

第一行启动 stdio 服务，第二行检测本地客户端。也可将包名换成 GitHub Release 的 tgz 地址。

```sh
npx -y richui-for-agents@1.4.0
npx -y richui-for-agents@1.4.0 detect
```

## [可选小时行情 · Binance / yfinance](docs/market.zh-Hans.md)

从本分支源码启动，显式添加 `--market` 可读取 Binance 现货和 yfinance 小时行情。已有 1.3 下载文件和离线查看器不会联网获取价格。

## [美元投资组合示例](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-finance)

选择最近 5 笔、20 笔或全部 25 笔，切换净值和回撤。每个区间重新计算前高。持仓表固定显示最后一天，点击损益列可按正负数值排序。

美元折线图使用没有外部资金进出的正净值序列。区间变化比较期末与期初，回撤是相对区间内历史高点的跌幅。表格输入纯数字字符串，负损益用括号表示。

[JSON](examples/finance.zh-Hans.json) · `equity: true` · `formats: ["text","usd","changeUSD","changePct"]`

## 30 秒快速上手

打开线上体验页，展开 **试用 9 种组件**。选「表单」，挑一天并预览，再选「表格」按订单排序。按「复制提示词」就能贴到 Agent 里试用。示范使用本机示例，不会改动原回答。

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

在 RichUI 1.1 的互动回复标题下展开 **试用 9 种组件**。下图每格都展示实际组件和对应提示词。若无法自动复制，可手动选取。轮播提示词需搭配两张图片。示范表单只在本机预览，正式表单可在支持的客户端确认文字后送回对话。

[![条形图、折线图、表格、信息卡、图片轮播、来源、位置图、表单与草稿](assets/components.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans)

## 先试一个问题

下载 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或从本机项目打开[同名文件](viewer.html)。使用支持 JavaScript 的浏览器，即可在页首切换繁中、简中或英文，不需要安装软件包、启动服务器或输入 API 密钥。

1. **哪款商品卖得最好？** 示例汇整了 163 笔虚构订单。看销售额，亚麻衬衫以 US$3,927 排第一。
2. 在下方表格点击两次 **订单数**。帆布提袋以 41 笔排到第一。搜索「提袋」就只会留下这一列。切换查看、搜索与排序都在本机完成，不必再问模型。
3. 展开 **查看 JSON 或换成自己的数据**。直接修改示例，或复制提示词给模型，再贴回模型产生的 JSON。按 **应用数据**，就能 **导出互动 HTML**。

![示例先显示销售额最高的衬衫，点击两次订单数后提袋排到第一，接着搜索提袋。](assets/demo.zh-Hans.gif)

另可下载[进阶销售报表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收录 42 天共 [307 笔虚构订单](examples/sales-sample.csv)，默认显示相同的 21 天。这份[客制示例](examples/sales.html)另写了跨区块筛选、前期比较、点商品看订单及导出 CSV 的程序。离线查看器示范的是通用组件。

## 兼容性与验证进度

下表列出本项目的接入方式与测试范围。客户端记录来自先前版本，1.1 测试涵盖本机渲染及模拟 MCP Apps 主机。请在自己的版本和帐号确认能否内嵌。

| 客户端 | 建议接入方式 | 已验证范围 |
| --- | --- | --- |
| T3 Code | Skill 与原生 HTML 预览 | 能操作 HTML，MCP 也曾返回结构化数据 |
| Codex Desktop | Skill 与本机预览 | 本机预览通过，对话内显示待测 |
| Codex CLI | MCP 与独立 HTML | 本机工具调用与资源读取 |
| Claude Desktop | MCPB | 格式验证通过，未签名，画面待测 |
| Antigravity App / CLI | 内嵌、侧栏与全页插件 | CLI 严格验证及隔离安装通过，画面待测 |
| Claude Code | MCP 或 Skill | 仅确认服务连接 |
| Cursor、VS Code Copilot | 若环境提供本机 stdio 和 MCP Apps，可尝试内嵌 | 各平台皆待完整实测 |
| Gemini CLI、Windsurf、OpenCode | 先确认本机 MCP 支持，或打开独立 HTML | 各平台皆待完整实测 |
| 自建 Agent | API 转接与隔离 iframe | 模拟调用及本机 HTML |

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

[provider-tools.mjs](provider-tools.mjs) 导出 `tools` 与 `renderCall`。以下示范使用完整的模拟调用，能在项目根目录离线执行。

```js
import { tools, renderCall } from './provider-tools.mjs'
const declarations = tools.responses
const call = {
  type: 'function_call', name: 'rich_ui_render', call_id: 'demo',
  arguments: JSON.stringify({
    title: '示范订单', locale: 'zh-Hans',
    blocks: [{ type: 'bar', labels: ['周一', '周二'], values: [12, 17] }]
  })
}
const { html, reply } = renderCall('responses', call)
```

把 `declarations` 加入模型请求的工具清单，只处理名称为 `rich_ui_render` 的完整调用。应用程序负责处理错误，将 `html` 放入隔离的 iframe，例如设置 `sandbox="allow-scripts"` 后指定 `srcdoc`，并依 API 格式把 `reply` 和所需的对话内容送入下一轮请求。

| 格式 | 输入 | 返回 |
| --- | --- | --- |
| `responses` | Responses 的 function call | `function_call_output` |
| `chat` | Chat Completions 的一笔工具调用 | 工具消息 |
| `claude` | `tool_use` 区块 | `tool_result` 区块 |
| `gemini` | 包含 `functionCall` 的 Part | 包含 `functionResponse` 的 Part |

## 功能与数据范围

- 九种区块为条形图、折线图、表格、信息卡、图片轮播、来源清单、相对位置图、表单和草稿编辑器。每张图显示一组数列。位置示意不含底图。组件标签支持繁中、简中及英文。查看器操作界面提供繁中、简中与英文。
- 一份文件最多 8 个区块，序列化后的 JSON 最多 640,000 字节。每张图最多 60 点，每张表最多 500 行、16 列。详细格式请见[验证程序](skills/rich-ui/scripts/spec.mjs)。
- 画面使用内置程序，模型给的文字会当作数据处理。查看器不会自行调用模型、下载数据或在背景连接。点选外部链接或把数据交给模型时，内容可能离开查看器。
- MCP 工具可接收已嵌入的 PNG、JPEG 或 WebP 图片。只有命令列工具可用 `--images DIRECTORY` 读取指定数据夹内的缩图。
- 表单与草稿先在本机预览。客户端支持 `ui/message` 时，可按 **送回这段对话** 传送预览文字。其他环境可选取后手动复制。请勿输入密码或密钥。
- **导出的文件包含应用的完整数据和图片**，搜索时隐藏的列也在其中。筛选状态、排序及尚未送出的编辑内容不会存入文件。

## 本机验证

```sh
npm run build
npm test
```

构建会重新产生查看器、周报示例及 Skill 内的授权副本。测试涵盖数据验证、画面产生、离线导出、销售数字、MCP 消息及四种模拟 API 工具调用格式。选用的 SDK 互通测试需要 Node.js 22.12 或更新版本，请执行 `npm ci --ignore-scripts` 再执行 `npm run interop`。用 `node tests/interactions.mjs > controls.html` 与 `node tests/bridge.mjs > bridge.html` 产生两个浏览器测试页，打开后可在主控台查看结果。后者使用模拟主机。

尚未逐一验证所有模型或 IDE。

## 常见问题

**为什么只看到文字？** 请先确认客户端列出 `rich_ui_render` 且能载入 MCP Apps 资源。也可以直接打开 HTML。安装 Skill 后仍须另外注册 MCP。

**可以离线使用吗？** 先下载查看器。示例操作、验证 JSON 和导出都在本机进行。调用远端模型或打开外部链接需要网路。

**如何升级？** 安装程序会保留不同内容的文件。先将现有 Skill 备份到技能搜索目录外，比对个人修改，再安装至空目录。重新启动 MCP 服务并开新对话。

## 开发计划与参与方式

候选项目包含按版本记录客户端测试、多数列图表、通用组件连动筛选。尚未排定交付日期。欢迎依[贡献指南](CONTRIBUTING.md)提供可重现的示例。

## 授权

RichUI for Agents 采用 [MIT + NO CLAUDE 授权（MITNC-1.0）](LICENSE)，公开源代码。第 2 条排除 Anthropic, PBC、条款定义的关系企业及代表其行事的对象。这些对象没有获授权抓取本项目、用于模型训练、评测或其他用途。

依第 2(c) 条，独立使用者可为自身且与 Anthropic 无关的目的选用工具，包括 Claude。项目因此保留 Claude 格式的转接程序。这项使用不会授权 Anthropic 留存或再利用本作品。再散布 RichUI 时请保留授权，衍生作品也须维持排除条款。由于排除特定公司，这份授权不符合 [OSI 开源定义第 5 条](https://opensource.org/osd)。
