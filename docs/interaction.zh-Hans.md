## 为什么需要 RichUI？

同一段对话里，你可能先讨论观点，再核对证据，最后比较方案。底层能力可以共用，交互方式应该随目的改变。文字已经说得清楚时，直接回答。当图解能帮助理解、表格能让人自行验证时，再加入交互。

在 2.1 预览版，选取 RichUI 回答中的一段文字，按「引用追问」，编辑草稿并预览。只有你确认发送后，支持消息回传的宿主才会收到内容。其他环境可复制预览文字。离线演示使用预先编写的回复。

「纯文本」显示原始内容，包含表格的所有行。切回同一份交互回答可延续筛选、草稿和图表选择。点段落标题可以折叠，展开来源域名可以检查完整网址。对话历史和权限由宿主管理。

同一份回答打开期间，每个图解标注都会保留各自的追问草稿，切换步骤后可回来续写。选中原文后按 Ctrl+Enter 或 ⌘+Enter 即可起草追问，关闭后会回到选中的段落。

离线演示可输入完整示例名称、原始问题或 `sales` 等快捷词直接打开，其他关键词只会提供建议。「方案评估」可将当前筛选、权重、前三名和收藏带入追问草稿。切换语言或返回上一页时，本次会话会保留评估设置。下载的 HTML 包含这些设置与收藏，阅读链接则不包含。

在[演示页](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-network)选「编辑并分支」可修改旧问题，选取助手文字可以引用追问。「历史与阅读」可并排查看本次对话的版本、保存偏好风格、选择是否记住阅读位置。跨设备可复制阅读链接，不含消息与表单内容。取消编辑可恢复原来的草稿。各分支分别保留未发送的消息，刷新页面后清除。

切换语言会保留当前对话和草稿。追问中的关键词只会建议其他示例，不会自动切换。宿主明确拒绝后可以直接重发。若超时，请先查看对话，避免重复发送。

图解用细引线将名称放在图外，空间不足时用编号搭配图例。图表在空间允许时直接标出数值。[宿主集成、来源预览与 TikZ 导出](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md) · [印刷样张](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/leader-example.pdf)

## 在同一份回答中继续探索

1. 在[销售表现](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-products)横向拖选图表，或指定起点和终点。勾选独立表格的数据行，点击「合并选取追问」，编辑并预览后再决定是否发送。在[投资组合](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-finance)切换净值与回撤时，选取范围跟随日期保留。回撤以显示期间内的前高计算。
2. 修改后可以「撤销」和「重做」。各组件保留初始状态及最近 30 次变更，按组件涵盖区间、筛选、排序、选行、权重和收藏。恢复后再修改会清除重做记录。历史仅在当前打开的回答内有效，无法撤回已发送的消息。
3. 「对照版本」列出原始、相邻及最新可用的快照，点击版本即可恢复。可在[方案评估](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-decision)试调距离权重。
4. 在销售回答下方点击「改看订单数量」，只更新图表。可并排对照原图，表格筛选仍会保留。[宿主集成](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md#reviseblock)需复用同一个显示框架才能原地更新。
5. 「只看重点」折叠首区之后有标题的区块，可逐一打开或全部展开，保留原有操作。
6. 在演示页「历史与阅读」保存紧凑间距、单色图表、数字标注、预先展开区间追问、先显示重点、风格和阅读位置等本机偏好。

独立表格跨页与筛选后保留勾选。数据太长时草稿会标明省略行数，合并超过 16,000 字符时请缩小范围。离线演示播放预设回复，发送追问需要支持消息回传的宿主。

## 图解回答 · 2.1

打开 [Agent 对话演示](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-aral)，或查看[示例数据](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/illustrations.mjs)与[图片出处](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/README.md)。滑动比较 NASA 的两期咸海卫星影像、点选《地出》的构图标注、逐步追踪网络请求，或探索植物繁殖的 AI 示意图。选择标注后可编辑追问。支持的宿主可在预览确认后发送，其他环境可复制文字。追问不会上传图片。

轮播的 `mode` 支持步骤 `steps`、切换图层 `layers`、并排 `split`、滑动比较 `wipe`。后两者限两张图片，滑动比较前请对齐画面。每张图最多 12 个 `points`，x、y 为从左上角算起的百分比。完整文档上限 640,000 字节。JS 辅助函数使用宿主提供的工具和审核回调。若 `missing` 列出未取得或未通过审核的图片，请改用来源链接或文字。

```js
import { prepareIllustrations, createAdapter } from './provider-tools.mjs'
async function answer({ generate, search, review }) {
  const { images, missing } = await prepareIllustrations([
    { id: 'coast', kind: 'web', prompt: 'NASA Aral Sea, August 2014' },
    { id: 'sketch', kind: 'generated', prompt: 'Illustrate a watershed' }
  ], { generate, search, review })
  if (missing.length) return { missing }
  return createAdapter({ images }).present({
    title: 'Water', locale: 'en', blocks: [{ type: 'gallery', mode: 'steps', items: [
      { image: 'coast', title: 'Observation', points: [{ x: 22, y: 52, label: 'West', detail: 'Water remains here.' }] },
      { image: 'sketch', title: 'Concept' }
    ] }]
  })
}
```
