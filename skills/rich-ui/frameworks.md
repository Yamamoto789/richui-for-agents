# Business perspectives · 商業分析視角 · 商业分析视角

Read only for a business question. The host model selects one primary method from the question, prior turns and available evidence. No additional server, model or data fetch runs in the viewer. Respect text-only requests. Direct calculations take precedence over templates. Do not infer a causal effect or rank people from activity counts.

## Select by intent

| Question | Lens and block | Inputs to check | Next question |
|---|---|---|---|
| Which product deserves a closer look? | BCG · quadrant | Market definition, market growth, our and largest rival shares for the same period | Unit economics |
| How could we grow? | Ansoff · canvas | Current and proposed products and segments | Test each market hypothesis |
| What internal and external factors matter? | SWOT · canvas | Internal strengths and weaknesses, external opportunities and threats, dated evidence | VRIO |
| Why might a competitor copy us? | VRIO · scorecard | Value, rarity, imitation cost and organization for each resource | Evidence for uncertain cells |
| Can this industry sustain margins? | Five Forces · relationship | Suppliers, buyers, rivalry, substitutes and entrants in a defined market | Scenario |
| How does this business work? | Business Model Canvas · canvas | Segments, value, channels, relationships, revenue, resources, activities, partners and costs | Unit economics |
| Who owns delivery? | RACI · scorecard | Deliverables and verified roles, one accountable owner per task or flag the gap | Process |
| Are goals connected to results? | OKR · tree | Objective, measurable outcomes, owner, baseline, target and date | Bottlenecks |
| Where does work stall? | Value chain / TOC · process | Ordered stages with comparable flow, wait and capacity data | Check evidence before flagging a constraint |
| Where do users drop off? | AARRR · funnel | Same cohort, window and ordered nested counts | Compare segments |
| Can acquisition pay back? | LTV/CAC · scenario | Same cohort, gross contribution definition, lifetime and acquisition cost | Sensitivity |
| What volume covers costs? | Break-even · scenario | Fixed costs, net price and variable unit cost in one currency and period | Scenario |

Use a canvas for PESTEL, Lean Canvas, STP or 4P. Map 7S, JTBD and stakeholder effects to relationship. Use process for customer journeys. Use tree for DuPont, issue trees and 5 Whys. A tentative cause belongs in assumption. Use scorecard for balanced scorecards, RFM, RICE and Kano only with defined scales and measured inputs. Use quadrant with explicit cuts for risk, urgency and impact. Prefer multiline for strategy curves, waterfall for variance and ordered bars for Pareto. When stages overlap, use a table instead of a funnel.

## Contract

Choose theme consulting. Each new block takes nodes with unique label and optional detail, source (evidence reference), assumption and action. Provide framework and why in the user's language. For clickable references add a sources block with matching titles. Mark uncertainty. When an input is missing, ask for it, list the gap or use a partial scenario. Never put a placeholder zero into the data.

Give alternative blocks different perspective strings. The first is selected initially. Keep shared context in untabbed blocks. The text view and exported original include all supplied perspectives. Switching views keeps local edits inside this answer. Users can select an item and review an editable follow-up before sending it. A new interpretation needs the host model. Only include relevant alternatives. Do not output confidential data in a hidden tab.

- quadrant takes axes [x,y], cuts [x,y] and zones in visual order TL, TR, BL, BR. A value at a cut is high. High X is right unless reverseX. Nodes have x, y and optional positive size for area. Keep the framework identifier BCG even with localized labels. BCG Matrix, 波士頓矩陣 and 波士顿矩阵 also require both raw shares. For BCG use x for our share %, rival for the largest other share %, y for market growth % and cuts [1, chosen growth %]. Explain the threshold. High share is left. Do not substitute product sales growth for market growth.
- canvas takes nodes in reading order. For four cells grid is [left column, right column, top row, bottom row].
- relationship uses center and labeled influences. tree has a single root followed by nodes with parent set to the exact earlier label.
- funnel uses non-increasing nonnegative value per node. process uses ordered nodes and optional bottleneck. scorecard uses headings and aligned node cells as strings.
- scenario uses formula and drivers (input names with units). Each node has inputs in driver order. Omit unknown trailing values, including all with []. difference A−B, ratio A/B, product A×B, profit (A−B)×C−D, roi (A−B)/B in percent, breakEven rounds fixed/(price−variable) up to whole units. Use a unit for the output except roi. Inspect assumptions before recommending action. Break-even identifies the lowest required volume. Other formulas show the maximum. Neither implies a recommendation.

## Example

```json
{"title":"Can this launch cover costs?","theme":"consulting","blocks":[{"type":"scenario","framework":"Break-even","why":"Find the sales volume required before committing the budget.","drivers":["Fixed USD","Price USD","Unit cost USD"],"formula":"breakEven","unit":" units","nodes":[{"label":"Pilot","inputs":[24000,120,70],"assumption":"Illustrative USD, constant variable cost."},{"label":"Alternative","inputs":[24000,95],"action":"Confirm supplier cost."}]}]}
```

## 中文使用原則

按問題與證據選擇主框架。比較產品組合可用 BCG，探索成長方向用安索夫，分析競爭優勢用 VRIO，釐清權責用 RACI。評估獲利時先核對成本。資料不足就標示缺口，保留空值。提供其他視角時沿用同一批資料，分清事實、推論和假設。使用者可調整參數、檢驗分類或選擇項目後追問。

按问题与证据选择主要框架。比较产品组合可用 BCG，探索增长方向用安索夫，分析竞争优势用 VRIO，厘清权责用 RACI。评估盈利时先核对成本。数据不足就标明缺口，保留空值。切换角度时沿用同一批数据，区分事实、推断和假设。用户可调整参数、检验分类或选择项目后追问。

## More examples · 更多範例 · 更多示例

Synthetic examples. Each line is one block. Pick the relevant one, replace the illustrative values and supply evidence in the user’s language. 以下為模擬資料，請按問題選用並替換成實際證據。以下为模拟数据，请按问题选用并替换成实际证据。

```jsonl
{"type":"canvas","framework":"SWOT","why":"Separate internal capabilities from changes in the target market.","nodes":[{"label":"Strength","detail":"Weekly active managers"},{"label":"Weakness","detail":"One implementation lead"},{"label":"Opportunity","detail":"Multi-site requests"},{"label":"Threat","detail":"Bundling by incumbents"}]}
{"type":"scorecard","framework":"VRIO","why":"Test whether one capability can sustain differentiation.","headings":["Valuable","Rare","Hard to imitate","Organized"],"nodes":[{"label":"Roster templates","cells":["Yes","Unknown","Unknown","Yes"],"action":"Compare rival libraries before claiming rarity."}]}
{"type":"relationship","framework":"Five Forces","why":"Explore possible constraints on industry margins.","center":"Scheduling software","nodes":[{"label":"Rivalry","assumption":"Bundled tools may pressure price"},{"label":"Substitutes","assumption":"Spreadsheets can replace basic plans"},{"label":"New entrants","assumption":"Integrations may raise entry costs"},{"label":"Buyers","assumption":"Large chains may negotiate lower fees"},{"label":"Suppliers","assumption":"Messaging providers may raise costs"}]}
{"type":"canvas","framework":"Business Model Canvas","why":"Check whether the operating model supports the customer promise.","nodes":[{"label":"Segments","detail":"Restaurants"},{"label":"Value","detail":"Fast roster changes"},{"label":"Channels","detail":"Referrals"},{"label":"Relationships","detail":"Guided setup"},{"label":"Revenue","detail":"Per-site fee"},{"label":"Resources","detail":"Shift templates"},{"label":"Activities","detail":"Roster support"},{"label":"Partners","detail":"Payroll vendors"},{"label":"Costs","detail":"Support hours"}]}
{"type":"scorecard","framework":"RACI","why":"Clarify who signs off on each deliverable.","headings":["Product","Engineering","Support"],"nodes":[{"label":"Release","cells":["A","R","I"]},{"label":"Training","cells":["A","C","R"]}]}
{"type":"tree","framework":"OKR","why":"Connect activation goals to measurable results.","nodes":[{"label":"Reduce setup friction"},{"label":"First roster within 24 hours","parent":"Reduce setup friction","detail":"Product team · 45% to 60% by Q4 end"}]}
{"type":"process","framework":"TOC","why":"Compare capacity using the same unit and time window.","nodes":[{"label":"Sales","detail":"40 sites/week"},{"label":"Configuration","detail":"12 sites/week","bottleneck":true,"action":"Verify queues and rework."},{"label":"Training","detail":"25 sites/week"}]}
{"type":"funnel","framework":"AARRR","why":"Follow one cohort over 90 days, counting only users completing all earlier stages.","nodes":[{"label":"Acquired","value":400},{"label":"Activated","value":180},{"label":"Retained","value":90},{"label":"Referred","value":30},{"label":"Paid","value":15}]}
{"type":"scenario","framework":"LTV/CAC","why":"Check whether lifetime gross contribution covers acquisition cost.","formula":"ratio","drivers":["Gross LTV USD","CAC USD"],"unit":"×","nodes":[{"label":"Q1 cohort","inputs":[450,180],"assumption":"Lifetime projected at 18 months."}]}
```

## Stable identifiers · 穩定識別碼 · 稳定标识符

Use frameworkId for the rule and framework for the translated display name. 舊資料可省略識別碼。旧数据可省略标识符。

- bcg → quadrant
- ansoff → canvas
- swot → canvas
- vrio → scorecard
- porter-five-forces → relationship
- bmc → canvas
- raci → scorecard
- okr → tree
- toc → process
- aarrr → funnel
- ltv-cac → scenario (ratio)
- break-even → scenario (breakEven)

## Break-even and store capacity · 損平與門市需求 · 盈亏平衡与门店需求

Use `capacity` for "How many stores do we need to cover costs?" Supply fixed cost for one period, selling price per order and variable cost per order. Use the same period for orders per store. Amounts support four decimal places and default to USD. Omit unknown counts. A missing count is different from zero current stores. Show a separately labelled historical cohort in a second perspective when it helps explain the baseline.

固定成本與每店單量須採同一期間。售價扣除每單變動成本後，先以固定成本除以每單貢獻，再按每店單量換算門市數，兩步都向上取整。每單貢獻非正時停止推算。缺少每店單量時保留訂單門檻，缺少現有門市數時只顯示所需總數。用 source 記錄資料來源，assumption 標明假設。

```json
{"type":"capacity","fixedCost":480,"price":2,"variableCost":0.8,"ordersPerStore":100,"currentStores":4,"currency":"USD","source":"Synthetic monthly pilot","assumption":"100 orders per store each month"}
```

## Linked projections · 市場推估與現金預算 · 市场估算与现金预算

Extend the same `capacity` block only when inputs exist. Use the user's language. Explain the method in `why` on strategy blocks or in the document description. Identify the evidence, observation date, unit and population. A textbook supports a method. It cannot substantiate the user's rates, costs or orders.

- `demand` estimates the **total** reachable store population, including current stores. Give `base` and 1–6 `steps` with distinct labels. For each `rate` (0–100 percent, two decimals), supply a `source` or `assumption`. Use the previous group as denominator. Never multiply percentages that all refer to the entire market. Omit unknown rates to stop downstream inference. Each displayed count floors the cumulative product once. Compare the last estimate with stores required, separately from the current store gap. These are estimates, never observed orders.
- `cash` needs opening cash, a reserve floor, whole-month `delay` (0–12) and 1–12 consecutive `months` in order. Enter whole `orders` per month independently. Sales receipts arrive after the delay. Monthly fixed costs and per-order variable costs are paid immediately. Include earlier receivables or other dated cash movements as `extraIn` and `extraOut` once, with a note. They never shift. Each input amount and monthly orders must be at most 1 million. Costs repeat monthly. Ending cash carries forward. The reserve gap is the largest month-end shortfall, not the sum of deficits. Uncollected sales after the horizon stay separate. No automatic borrowing, taxes or intra-month timing.
- 逐層寫明分母、假設與來源。保留現有門市和預估市場兩種缺口。按月末餘額檢查備用金，另列期末未收款。沒有月訂單資料就省略現金預算。

```json
{"type":"capacity","fixedCost":480,"price":2,"variableCost":0.8,"ordersPerStore":100,"currentStores":4,"source":"Synthetic monthly plan","demand":{"base":100,"steps":[{"label":"In range","rate":40,"assumption":"Delivery radius"},{"label":"Likely to join","rate":10,"assumption":"Of reachable stores"}]},"cash":{"opening":1000,"reserve":300,"delay":1,"months":[{"label":"Jan","orders":400},{"label":"Feb","orders":400}]}}
```

## Choosing an evidence lens · 模型選擇與依據

These are structural contracts. Localize the labels and state unknowns. Use each node's source, assumption and action for evidence and the next test. Keep unsupported qualitative judgments with the agent. Do not average away a missing prerequisite.

- `seven-domains` → scorecard with seven rows. Examine the buyer market, industry, segment benefit, durable edge, team ambition and risk, execution capability and relationships. Use evidence and missing tests as columns.
- `five-anchors` → scorecard with five rows. Check value to the buyer, concrete pain, urgency and willingness to pay, verifiable economics, and team experience.
- `timmons` → canvas with three nodes for opportunity, resources and team. Identify a mismatch and a test.
- `value-net` → relationship around one organization with four role groups for customers, suppliers, competitors and complementors. A partner can have several roles.
- `vrin` → scorecard with one row per resource and four columns for value, rarity, resistance to imitation and non-substitutability. VRIO instead tests organization in the fourth column.
- `pestel` → canvas with six nodes covering political, economic, social, technological, environmental and legal factors. Name jurisdiction, date and mechanism.

Method references by edition and printed page

- Walker & Mullins, Marketing Strategy, 8th ed., Exhibit 4.1 (p. 90) and Exhibit 5.3 (p. 122) for seven domains and chain ratios.
- Spinelli & Adams, New Venture Creation, 9th ed., Exhibit 3.5 (p. 96), p. 131 and ch. 8, section XII D–E (p. 265) for venture fit, anchors, projected cash and break-even sensitivity.
- Thompson et al., Crafting & Executing Strategy, 22nd ed., Figures 3.2 and 3.9 (pp. 51, 70) and pp. 99–100 for PESTEL, the value net and VRIN.

Whole-store rounding, the reserve floor, fixed monthly lag and form limits are RichUI conventions. Disclose these assumptions when they affect a decision.

## Review or invest? · 機會與投資 · 机会与投资

Use `venture` for selected questions across methods. For each check supply a unique label, method (seven-domains, five-anchors, timmons or quick-screen), detail, status and next test in action. Mark critical constraints explicitly. A supported or blocked status requires a source. Mark gaps unknown. Separate assumptions from observations. QuickScreen comes from Spinelli & Adams, 9th ed., pp. 166–167. The pause rule is a local screening convention. Readiness applies to the next test only.

Use `investment` for equally spaced flows. Supply positive initial cost at time zero, period label, discount rate in percent per period, source and either 1–24 signed net flows or operating inputs. Currency defaults to USD. Amounts use up to two decimals. Operating inputs are first-period revenue, growth (−100 to 100%), cash margin (0 to 100%), fixed overhead and periods. State assumptions explicitly. First-period revenue grows from period two. Apply margin and deduct overhead. Include any tax, reinvestment and exit proceeds explicitly via net flows. DCF follows New Venture Creation, 9th ed., p. 438. No terminal value is assumed. Peak funding is the largest cumulative deficit starting at zero cash. Simple payback interpolates the first crossing. IRR is withheld for repeated sign changes, no crossing or rates outside −99.99% to 1,000,000%.

Use separate perspective labels for evidence and valuation. A positive NPV never clears an evidence gap.
