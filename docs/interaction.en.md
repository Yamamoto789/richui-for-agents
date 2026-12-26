## Why RichUI?

A conversation can move from discussing an idea to checking evidence and comparing options. The same agent can support all three. Keep ordinary conversation in text. Add an interface when it helps someone inspect, understand or change something.

In RichUI, select a passage in a RichUI answer and choose **Ask about selection**. Edit the draft and review it before sending. Only hosts with text messaging can receive it. Otherwise, copy the reviewed text. The offline demo replays scripted replies.

**Read as text** shows the original data, including every table row. Switch back to recover filters, drafts and chart selections within the same view. Click a section heading to collapse it or expand a source domain to inspect its URL. The host controls conversation history and permissions.

Switch steps or annotations and return to resume a figure question. Each annotation keeps its own draft while the answer stays open. Select a passage and press Ctrl+Enter or ⌘+Enter to draft a question. Close it to return to the highlighted passage.

In the offline demo, enter an exact example name, prompt or shortcut such as `sales` to open it. Other keywords only suggest examples. In Weighted choices, draft a question with current filters, weights, the top three and saved options. Switching languages or navigating back preserves decision settings during the session. Downloaded HTML includes these settings and saved options. Reading links omit them.

**History & reading** in the [demo](https://yamamoto789.github.io/richui-for-agents/#en-network) lets you compare session branches, save a style and opt into reading position memory. Use **Edit & branch** on a message to start a new version. You can also quote the assistant’s prose. For another device, copy a reading link. It excludes messages and form entries. Cancel an edit to recover the draft you were writing. Each branch keeps its own unsent message until you reload the demo.

Switching languages keeps the current conversation and draft. Follow-up keywords can suggest another example without opening it. If the host rejects a message, you can retry directly. After a timeout, check the conversation before resending to avoid duplicates.

Figures use thin leaders with names in the margins. Narrow screens can switch to a numbered key. Charts label values directly when space allows. [Host integration, source previews and TikZ export](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md) · [Print sample](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/leader-example.pdf)

## Keep exploring the same answer

1. In [Sales performance](https://yamamoto789.github.io/richui-for-agents/#en-products), drag across a chart or choose **From** and **To**. Check rows in the separate table, then choose **Ask across selections**. Review and edit the combined draft before sending. In [Portfolio review](https://yamamoto789.github.io/richui-for-agents/#en-finance), the selection follows dates across equity and drawdown views. Drawdown uses the peak in the displayed period.
2. **Undo** and **Redo** appear after a change. Each component remembers its baseline and up to 30 recent states, including range, filter, sort, row selection, weights or saved choices where applicable. Changing a restored version clears redo. History stays in this open view and cannot recall sent messages.
3. **Compare versions** shows the baseline, adjacent and latest available snapshots. Select a version to restore it. Try changing distance weight in [Weighted choices](https://yamamoto789.github.io/richui-for-agents/#en-decision).
4. Choose **Compare order counts instead** below the sales answer. Only the chart changes. Compare it with your original chart while keeping the table filter. [Host integration](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md#reviseblock) requires an existing frame for in-place updates.
5. **Key results** folds titled sections after the first. Open one section or expand all without resetting controls.
6. In **History & reading**, save compact spacing, monochrome charts, numbered labels, expanded range controls, initial focus, style and reading position on this device. These preferences belong to the demo host.

Standalone tables retain checked rows across pages and filters. The draft reports omitted rows for long selections. Reduce the selection if combined text exceeds 16,000 characters. The offline demo has scripted replies. A connected host must support messages to receive a reviewed question.

## Illustrated answers · 2.1

Try the [agent demo](https://yamamoto789.github.io/richui-for-agents/#en-aral) or inspect the [example requests](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/illustrations.mjs) and [image credits](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/README.md). Compare two NASA Aral Sea observations with a slider, explore an Earthrise photograph with numbered points, trace a request through a network, or inspect an AI illustration of plant propagation. Select a point to draft a follow-up. Review before sending in supported hosts, or copy the text. Images are never sent with that question.

Gallery `mode` supports `steps`, `layers`, `split` and `wipe`. The last two need exactly two images. Align the pair before using the slider. Each item can have up to 12 `points` with x/y as percentages from the top left. Keep the entire view under 640,000 bytes. The optional JS helper accepts your own tools and approval callback. Missing or rejected images are returned in `missing`. Use a source link or text instead.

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
