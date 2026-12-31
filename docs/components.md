# Components · 元件清單

Generated from `src/components.mjs` · 由元件定義自動生成

| Type · 類型 | Required · 必填 | Optional · 選填 | Mode · 模式 |
|---|---|---|---|
| bar | labels, values | format, unit | core |
| line | labels, values | format, unit, equity | core |
| table | columns, rows | formats, columnFormat | core |
| cards | items | — | core |
| gallery | items | mode | core |
| sources | items | — | core |
| map | items | — | core |
| form | fields | — | core |
| action | id, kind, title | detail, choices, label, url, state | core |
| editor | text | — | core |
| waterfall | labels, values | format, unit | core |
| stacked | labels, series | format, unit | core |
| multiline | labels, series | format, unit | core |
| multiples | labels, series | format, unit | core |
| forecast | labels, values, lower, upper, actualCount | format, unit | core |
| scatter | labels, values, xValues | format, sizes, xUnit, unit | core |
| matrix | labels, series, baseline | format, unit | core |
| composite | labels, values, breakdown | format, unit | core |
| market | kind, labels, values | name, unit, format, open, high, low, volume, lower, upper, series, events, sync | core |
| correlation | labels, series | — | core |
| quadrant | nodes, axes, cuts, zones | frameworkId, framework, why, perspective, reverseX, unit | core |
| canvas | nodes | frameworkId, framework, why, perspective, grid | core |
| relationship | nodes, center | frameworkId, framework, why, perspective | core |
| tree | nodes | frameworkId, framework, why, perspective | core |
| funnel | nodes | frameworkId, framework, why, perspective, unit | core |
| scorecard | nodes, headings | frameworkId, framework, why, perspective | core |
| process | nodes | frameworkId, framework, why, perspective, edges | core |
| venture | checks | why, perspective | core |
| investment | initial, rate, period, source | flows, operating, currency, assumption, why, perspective | core |
| capacity | fixedCost, price, variableCost | ordersPerStore, currentStores, demand, cash, currency, source, assumption, perspective | core |
| scenario | nodes, formula, drivers | frameworkId, framework, why, perspective, unit | core |
| comparison | kind, quotes | origin | opt-in |
| decision | criteria, options | — | opt-in |

Equity and formats require extended mode. · equity 與 formats 需要啟用擴充模式。
