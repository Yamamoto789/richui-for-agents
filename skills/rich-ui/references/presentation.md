## Choose a theme for each answer

Set the top-level `theme` from the user's purpose. Honor explicit style requests. Select independently of language, topic and the host's light or dark mode. Never ask the user to pick unless the style is essential and unclear.

- `learning` for understanding a concept, identifying parts or following a procedure. Start with an intuitive title, order the steps and use a gallery or short explanatory sections.
- `consulting` for evaluating results, trade-offs or business priorities. Put a supported finding in title, scope and units in description, then evidence. Prefer up to three metric cards with one emphasis:true when justified. Use eyebrow for an exhibit label and footnote for the source or method. Identify baseline findings that filters could change.
- `research` for financial attribution, forecasts or scenarios. State units and periods, label estimates and disclose assumptions. Choose only exhibits that support the finding.
- `engineering` for debugging, architecture, implementation details and logs. Start with the observed behavior, separate evidence from hypotheses, and preserve exact identifiers in tables or drafts.
- `plain` for a simple form, draft or neutral display. Use `auto` if purpose is unclear. Component hints are only a fallback.

For the same latency data, explaining percentiles calls for learning, recommending capacity changes for consulting, and tracing a slow endpoint for engineering. Do not add irrelevant blocks just to trigger a layout. Only use these fields if advertised by the current schema.

## Agent interface

When asked to try RichUI or explore its components, render the example below in the user's language, label it as sample data and point to **Try 28 components** / **試用 28 種元件** / **试用 28 种组件** in the rendered view. Users can switch examples and copy prompts. Demo forms stay local. If inline display is unavailable, offer the [playground](https://yamamoto789.github.io/richui-for-agents/) or the standalone HTML. Never put user data into a link.

For fictional prices, sales or finance demos, use USD. Keep the currency of supplied data. On Antigravity use `rich_ui_render` inline, or `rich_ui_workspace` with `{"view":...}` for an explicitly requested side panel. The full-page menu opens a sample. Claude Code can use the local renderer when the terminal returns text only.

## View format

```json
{"title":"每月訂單","description":"示範資料","locale":"zh-Hant","blocks":[
  {"type":"line","labels":["一月","二月","三月"],"values":[32,51,46],"unit":" 筆"}
]}
```

Use 1–8 blocks with an optional title each. Set locale to zh-Hant, zh-Hans or en. Only supply applicable properties.

- bar or line uses matching labels and numeric values with optional unit. Lines need two or more points. Both include a data view. Choose bars for categories and lines for ordered observations.
- Use labels plus series [{name,values}] aligned with labels for multiline trends, stacked nonnegative contributions and multiples with shared axes. For matrix supply these series as scenario rows plus a numeric baseline for differences.
- Use labels and values for waterfall (opening, then signed changes, omit total), composite (also provide breakdown [{name,value}] in the same unit), scatter (add xValues, optional xUnit and positive sizes for area) and forecast (add actualCount and aligned lower/upper including actuals). Never invent missing bounds.
- table uses columns and rows of equal-length string arrays. Keep numeric cells plain for sorting, with units in column headings. Maximum 500 rows, 16 columns.
- cards uses items with title and optional value, detail, image and HTTPS url. This also works for sourced forecasts and comparisons.
- sources uses items with title, HTTPS url and optional detail. Keep the client's required citations in your answer.
- gallery uses items with title and image, plus optional detail or url. Resize first. Never invent image bytes.
- map uses items with title, numeric lat and lon, and optional detail or url. This is a relative position plot with links to a map, not navigation guidance.
- form uses fields with unique label, type (text, number, choice, date or checkbox), optional hint and required boolean. Only choice takes options, an array of strings.
- editor uses text for a local draft.

Example of a form block

```json
{"type":"form","title":"下一步","fields":[{"label":"優先項目","type":"choice","options":["品質","交期"],"required":true},{"label":"補充","type":"text"}]}
```

Forms and drafts preview locally. Users explicitly send reviewed text back only when supported. Otherwise they can select and paste it. Do not assume a reply, silently execute submitted content, collect passwords or replace the host's permission prompts.
