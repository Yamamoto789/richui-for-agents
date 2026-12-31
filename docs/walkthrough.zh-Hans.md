# RichUI 操作教程

## 3.0 商业决策

[现金压力测试](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-stress) · [跨文档核对](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-challenge) · [商业计划审查](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-review)

T3 · [手机版画面 (390 px)](../assets/stress.zh-Hant.390.png) · [桌面版画面 (728 px)](../assets/stress.zh-Hant.728.png)

从现金压力测试开始，选第 2 个月，比较营收与收款。在「调整」把收款延迟改为零，再看「敏感度」与「临界值」。重置回到基准。跨文档示例可以核对两笔矛盾的订单量，并切换管理层与投资人视角。

演示使用合成数据和离线渲染器。将[商业 Skill](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/richui-business.zip) 解压到独立目录，宿主以 Node 20 以上版本启动一个 stdio 服务器，参数为解压后 `skills/rich-ui/scripts/server.mjs` 的绝对路径。确认 `rich_ui_render` 支持 `brief`。由 Agent 读取授权文档，渲染器只接收结构化数据。

## 30 秒快速上手

打开 [JSON 体验页](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans)，展开 **推荐试用**，再选 **全部组件**。选「表单」，挑一天并预览，再选「表格」按订单排序。按「复制提示词」就能贴到 Agent 里试用。示范使用本机示例，不会改动原回答。

### 试用销售报表示例

下载 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或从本机项目打开[同名文件](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支持 JavaScript 的浏览器，即可在页首切换繁中、简中或英文，不需要安装软件包、启动服务器或输入 API 密钥。

1. **哪款商品卖得最好？** 示例汇整了 163 笔虚构订单。看销售额，亚麻衬衫以 US$3,927 排第一。
2. 在下方表格点击两次 **订单数**。帆布提袋以 41 笔排到第一。搜索「提袋」就只会留下这一列。切换查看、搜索与排序都在本机完成，不必再问模型。
3. 展开 **查看 JSON 或换成自己的数据**。直接修改示例，或复制提示词给模型，再贴回模型产生的 JSON。按 **应用数据**，就能 **导出互动 HTML**。

![示例先显示销售额最高的衬衫，点击两次订单数后提袋排到第一，接着搜索提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hans.gif)

另可下载[进阶销售报表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收录 42 天共 [307 笔虚构订单](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，默认显示相同的 21 天。这份[客制示例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另写了跨区块筛选、前期比较、点商品看订单及导出 CSV 的程序。离线查看器示范的是通用组件。

## 在 Agent 里操作

展开 **推荐试用**，RichUI 会根据组件类型和表格结构，在本地推荐三种呈现方式。例如，工作流程会推荐流程、表格和信息卡，含日期与数值的表格会优先推荐趋势图。可用示例数据预览，复制提示词请 Agent 应用到原回答，或选 **全部组件** 查看示例提示词。选择组件不会自动发送消息。

[![条形图、折线图、表格、信息卡、图片轮播、来源、位置图、表单与草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hans)

## 为什么需要 RichUI？

同一段对话里，你可能先讨论观点，再核对证据，最后比较方案。底层能力可以共用，交互方式应该随目的改变。文字已经说得清楚时，直接回答。当图解能帮助理解、表格能让人自行验证时，再加入交互。

例如，请 Codex 说明测试为什么失败。它可以读取日志，用图表显示失败分布、用可搜索的表格列出测试名称，再附上一份可编辑的问题回报。同一组组件也能呈现销售报表，两者都不需要另写应用程序或数据连接器。

### 交互请求

[试用八种操作](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-actions) · [宿主接入指南](actions.md)

先选格式，再批准草稿，另看交付进度。操作完成后卡片会收成一行，点「详细内容」可回看。确认、审批、选择、普通输入、登录、私密输入、状态与重试共用 `action` 组件。示例在本机模拟，不会实际发送数据。

实际操作需要宿主接入并授权。登录与机密由宿主处理，打开链接或提交请求都不代表成功。独立 HTML 可复制非敏感回复。安装 MCP 本身不会授予执行权限。

**[商业战略](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-strategy)** · [框架指南](../skills/rich-ui/frameworks.md) · [示例 JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.zh-Hans.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/strategy.zh-Hans.html)

直接问“该投哪条产品线”“怎么扩张”或“卖多少能回本”。Agent 根据问题与证据选择分析框架。可以切换已提供的视角、查看依据与假设、在本机试算。缺失成本会保留空值。离线演示使用虚构美元数据与预设问题，新的定性分析需交给 Agent。

<details><summary>产品组合与战略试算</summary>

![产品组合与战略试算](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.zh-Hans.png)

</details>

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hans.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/markets.zh-Hans.html)

用十字光标对照 K 线、成交量与事件，联动查看回撤和滚动波动率，再比较收益率曲线、估值区间与资产相关性。示例使用模拟数据。

**[RichUI v3.0.1](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v3.0.1)** · [八种交互图表](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

为什么营收增长，毛利却没跟上？点开瀑布图，逐项查看各渠道对毛利的贡献。演示使用预先编写的回答与模拟美元数据。

[![毛利变化瀑布图](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hans.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-research)

数据流可使用 `process`。在接收节点添加 `via` 标明连接，用 `modules` 列出可点选的内部模块。[工程指南](../skills/rich-ui/references/engineering.md)

**[分支流程图](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** 使用 `edges` 表达条件、并行路径和汇合，点击节点可查看上下游。Auto 和 Rich 会提示模型逐段检查图解需求。若要在发送前由程序检查，宿主需接入检查接口。
