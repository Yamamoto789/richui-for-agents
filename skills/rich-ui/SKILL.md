---
name: rich-ui
license: MITNC-1.0 (see LICENSE)
description: "Present answers in chat as interactive charts, sortable tables, cards, image galleries, location plots, source lists, forms, or editable drafts. Use for RichUI, Rich UI, 互動圖表、資料比較、卡片、輪播、篩選、填表 or when interaction helps a user choose or explore. Skip simple questions, plain text requests and unrelated coding."
---

# RichUI

Use a small view in the user's language when it makes the answer easier to inspect. Choose the simplest block that fits. Keep an explicit request for a static table, a file, or a different tool. Check current facts with the appropriate source tools before rendering. Keep units, dates and source references. Mark illustrative data and avoid sending secrets to the view.

## Agent interface

When asked to try RichUI or explore its components, render the example below in the user's language, label it as sample data and point to **Try 11 components** / **試用 11 種元件** / **试用 11 种组件** in the rendered view. Users can switch examples and copy prompts. Demo forms stay local. If inline display is unavailable, offer the [playground](https://yamamoto789.github.io/richui-for-agents/) or the standalone HTML. Never put user data into a link.

For fictional prices, sales or finance demos, use USD. Keep the currency of supplied data. On Antigravity use `rich_ui_render` inline, or `rich_ui_workspace` with `{"view":...}` for an explicitly requested side panel. The full-page menu opens a sample. Claude Code can use the local renderer when the terminal returns text only.

If the user requests a market snapshot and `rich_ui_prices` is enabled, pass one ticker, source (binance or yfinance), and locale. Preserve quote currency and UTC bar start. The most recent hourly value may be incomplete or stale. Never present the adjacent-bar change as daily return. Do not publish provider data.

## Delivery

1. When an MCP Apps host exposes `rich_ui_render` (possibly with a prefix), pass the view object as the tool arguments. A model may need to search the available tools for that name. Follow any host requirement to use its native renderer first. Do not display duplicate copies.
2. If the host requires its own HTML display tool or the MCP response was text only, run the local renderer below. Use the host’s preview and display tools when available. Do not start a web server.
3. If the client only supports files, share the standalone HTML where allowed. If there is no rendering or file support, give the key findings and a readable text version. Never tell the user an interactive view appeared based only on a text result.

Use the directory containing this SKILL.md as SKILL_DIR. In a writable work directory, create view.json from data, then run the following with actual paths. Use a unique output path per view to avoid overwriting user files.

```sh
node "$SKILL_DIR/scripts/render.mjs" < view.json > view.html
```

Use structured data. Do not compose shell commands from the content. For approved local thumbnails only, use `--images DIRECTORY` with plain PNG, JPEG or WebP filenames as image values. The renderer embeds those files. The MCP service accepts only embedded data URLs and cannot read image paths. Keep the view under 640 KB. Use `node "$SKILL_DIR/scripts/render.mjs" --schema` to inspect the exact schema.

If the host supports composing tool calls in JavaScript, capture the renderer's stdout directly. Use a sufficient output limit, check exit status and the closing HTML tag, and pass the string without printing it into the chat. In a host without tool composition, use its native rendering route or share the generated HTML when supported.

## View format

```json
{"title":"每月訂單","description":"示範資料","locale":"zh-Hant","blocks":[
  {"type":"line","labels":["一月","二月","三月"],"values":[32,51,46],"unit":" 筆"}
]}
```

Use 1–8 blocks with an optional title each. Set locale to zh-Hant, zh-Hans or en. Only supply applicable properties.

- bar or line uses matching labels and numeric values with optional unit. Lines need two or more points. Both include a data view. Choose bars for categories and lines for ordered observations.
- table uses columns and rows of equal-length string arrays. Keep numeric cells plain for sorting, with units in column headings. Maximum 500 rows, 16 columns.
- cards uses items with title and optional value, detail, image and HTTPS url. This also works for sourced forecasts and product comparisons.
- sources uses items with title, HTTPS url and optional detail. Keep the client's required citations in your answer.
- gallery uses items with title and image, plus optional detail or url. Resize first. Never invent image bytes.
- map uses items with title, numeric lat and lon, and optional detail or url. This is a relative position plot with links to a map, not navigation guidance.
- form uses fields with unique label, type (text, number, choice, date or checkbox), optional hint and required boolean. Only choice takes options, an array of strings.
- editor uses text for a local draft.

For a positive USD equity series, use a line with `"equity":true,"unit":" USD"`. Supply chronological observations without cash flows. For tables, optional `formats` has one entry per column (text, usd, changeUSD, changePct). Provide signed plain decimal strings. A value of "2.5" in changePct means +2.50%. Never infer currencies or convert balances into investment performance when there are deposits or withdrawals.

Example of a form block

```json
{"type":"form","title":"下一步","fields":[{"label":"優先項目","type":"choice","options":["品質","交期"],"required":true},{"label":"補充","type":"text"}]}
```

Forms and drafts preview locally. Users explicitly send reviewed text back only when supported. Otherwise they can select and paste it. Do not assume a reply, silently execute submitted content, collect passwords or replace the host's permission prompts.

## Decisions

For shopping, hotels, restaurants, property or financial comparisons, use a decision block with 1–6 criteria and up to 60 options. Each criterion has a unique label with unit, direction min or max and optional integer weight 0–100 (default 50). Supply each option with title and numeric metrics in exactly that order. Optional source, detail, HTTPS url and paired lat/lon add provenance and relative locations. Example block:

    {"type":"decision","criteria":[{"label":"USD","direction":"min"},{"label":"km","direction":"min"}],"options":[{"title":"A","metrics":[280,1.8]},{"title":"B","metrics":[326,0.2]}]}

Compare matching dates, quantities, units, conditions and fees. State source coverage and timestamps. Never replace unknown costs with zero. Separate incomparable quotes. Scores are relative to this sample and the selected weights. Do not describe any limited search as a market-wide minimum. Use tables for older hosts. The optional rich_ui_offers tool sends a query to eBay US or hotel IDs and dates to Amadeus. Use only when requested, never ask for tokens in chat. No purchases, bookings or trades.

## Comparing real offers

Use a comparison block for 1–60 offers of one kind, product or hotel. Supply quotes with title, source, currency (three letters), price, optional HTTPS url and UTC asOf. A known final amount uses inclusive:true with no adjustments. Otherwise provide tax and fees and, for products, shipping, explicitly zero only when known. Discount is per order. For nightly:true include checkIn and checkOut. Use the same verified id across sources or exact brand/model (product) or name/address (hotel). Include variant, condition, destination and policy for goods, or checkIn, checkOut, guests, room, board and policy for stays. Supply flexible:true only for verified free returns or cancellation. Provide rating with scale, reviews, lat/lon and optional block origin when available. Keep unknowns absent. Show coverage, dates, missing costs and any differences. Do not imply all stores were searched.

Use rich_ui_search only when sources and network access are appropriate. CheapShark covers PC games. Preserve its redirect links. With provider access use shopping and ebay for products, hotels and amadeus for hotels. Amadeus needs real hotel IDs. Use rich_ui_compare for normalized comparison views and rich_ui_normalize to inspect matches. rich_ui_distance defaults to local great-circle distance. Get explicit permission before sending locations for walk or drive. Only save, replace, record, remove or clear local entries at the user's request. Keep names private. Use rich_ui_shortlist for named groups and rich_ui_price_history for verified observations. Do not store secrets or private links.
