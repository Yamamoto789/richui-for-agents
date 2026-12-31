# RichUI walkthroughs

## Business decisions in 3.0

[Cash stress test](https://yamamoto789.github.io/richui-for-agents/#en-stress) · [Cross-check evidence](https://yamamoto789.github.io/richui-for-agents/#en-challenge) · [Plan review](https://yamamoto789.github.io/richui-for-agents/#en-review)

T3 · [Phone layout (390 px)](../assets/stress.zh-Hant.390.png) · [Desktop layout (728 px)](../assets/stress.zh-Hant.728.png)

Start with the cash stress test. Select month 2 and compare revenue with receipts. In Inputs, set collection lag to zero. Use Drivers to isolate each change and Limits to inspect the first cash shortfall. Reset restores the baseline. In the evidence example, inspect the conflicting order counts and switch between management and investor perspectives.

The live demo uses synthetic records and an offline renderer. To use the advanced examples in a host, extract the [business Skill](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.2/richui-business.zip) into its own directory. Configure one stdio server with Node 20+ and the absolute path to the extracted `skills/rich-ui/scripts/server.mjs`. Check that `rich_ui_render` advertises `brief`. The agent reads authorized documents. The renderer receives structured data only.

## 30-second quick start

Open the [JSON playground](https://yamamoto789.github.io/richui-for-agents/viewer.html#en) and expand **Suggested examples**, then choose **All components**. Pick **Form**, choose a day and preview your answer. Switch to **Table** and sort by orders. Copy a prompt to reuse it in your agent. The tour uses local samples and keeps your original reply intact.

### Explore the sales example

Download [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html) or open the [copy in this repository](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html) locally in a browser with JavaScript enabled. It opens with 163 simulated orders already summarized. No server, API key or Node.js installation is needed.

1. Which product sold best? The revenue chart puts the linen shirt first at US$3,927.
2. Click **Orders** twice in the table. The canvas tote moves to first place with 41 orders. Search for **tote** to isolate the row.
3. Expand **View JSON or use your own data**. Edit the example or copy the prompt for your model. Paste a valid response, press **Apply JSON**, then **Export HTML**. Sorting and searching work locally without another model call.

![The sample reply first shows the highest revenue, then sorts by order count and searches for canvas totes.](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.en.gif)

The [advanced dashboard](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html) is a separate [custom example](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html) in Traditional Chinese. It contains [307 simulated orders](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv) over 42 days and starts with the same 21-day period. Linked filters, product drill-down, comparisons with the previous period and CSV export come from that example’s own code. The offline viewer uses the standard blocks.

## Inside an agent

Open **Suggested examples** to see three options selected locally from the component types and table structure. A workflow suggests Process, Table and Cards. A table of dated values suggests a trend chart. Preview sample data and copy a prompt for the current answer, or browse **All components** for example prompts. The selection sends nothing to the agent.

[![Bar, line, table, cards, gallery, sources, locations, form and draft](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.en.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#en)

## Why RichUI?

A conversation can move from discussing an idea to checking evidence and comparing options. The same agent can support all three. Keep ordinary conversation in text. Add an interface when it helps someone inspect, understand or change something.

For example, ask Codex to explain a failed test run. It can read the logs and compose a chart of failures, a searchable table of test names and an editable bug report. The same components work for a sales report. Neither task needs a new app or data connector.

### Action cards

[Try all eight actions](https://yamamoto789.github.io/richui-for-agents/#en-actions) · [Host integration](actions.md)

Choose a format, approve a draft, and watch delivery update separately. A completed request collapses into a receipt. You can reopen its details. Confirmation, approval, selection, input, authentication, secure input, status and retry share one `action` block. The demo simulates the host and never sends anything.

Live actions require an opted-in host. Only the host handles passwords and authorization. Opening a link or submitting a request never proves success. Plain HTML offers copyable non-sensitive replies. Standard MCP installation alone does not grant permission to run actions.

**[Business strategy](https://yamamoto789.github.io/richui-for-agents/#en-strategy)** · [Framework guide](../skills/rich-ui/frameworks.md) · [Example JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.en.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.2/strategy.en.html)

Ask which product to invest in, how to expand or what volume covers costs. The agent selects a lens from your question and evidence. Switch supplied perspectives, inspect assumptions and edit inputs locally. Missing costs stay blank. The offline demo uses fictional USD data and preset questions. New qualitative analysis requires your agent.

<details><summary>Business strategy</summary>

![Business strategy](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.en.png)

</details>

**[Financial research](https://yamamoto789.github.io/richui-for-agents/#en-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.en.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.2/markets.en.html)

Drag across candles to inspect price, volume, events and rolling risk together. Compare yields, valuation bands and correlations. All data is simulated.

**[RichUI v3.0.2](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v3.0.2)** · [Eight interactive charts](https://yamamoto789.github.io/richui-for-agents/#en-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

Why did gross profit grow more slowly than sales? Open the waterfall to inspect each channel’s contribution. The demo uses scripted replies and simulated USD figures.

[![Gross profit waterfall](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.en.png)](https://yamamoto789.github.io/richui-for-agents/#en-research)

For a data flow, use a `process` block. Put `via` on a receiving stage and `modules` inside a stage to make its parts selectable. [Engineering guide](../skills/rich-ui/references/engineering.md)

**[Branching flows](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** use `edges` between node labels for conditions, parallel paths and joins. Select a node to inspect incoming and outgoing links. Auto and Rich ask the agent to check each section for diagrams. Enforced preflight requires integration by the host.
