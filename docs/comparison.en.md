# Multi-source price comparison

[Interactive USD examples](https://yamamoto789.github.io/richui-for-agents/#en-comparison) · [JSON](../examples/comparison.en.json)

The eleventh component is `comparison`. It works in the default renderer and the offline viewer. Select a currency, filter sellers, set a total budget or minimum rating, then sort by price, distance or rating. Expand a group to inspect individual quotes. Save two groups with the star to compare. Export saved copies every quote in each starred group, including quotes currently hidden by filters. Your origin is omitted. Handle destinations and links as private.

## Enable only the tools you need

```sh
npx -y richui-for-agents@2.15.0 --compare
npx -y richui-for-agents@2.15.0 --offers --routes --library
node ~/.richui/launcher.mjs serve --offers --routes --library
```

Use one command. Add flags as separate arguments and reconnect. The default server still exposes only rich_ui_render. Each flag above also enables local comparison. Automatic package updates preserve existing flags. Extra tools require explicit configuration.

- `--compare` adds rich_ui_compare, rich_ui_normalize and rich_ui_distance. The first two accept {kind, quotes, origin?, locale?}. For a viewer block include type comparison and put locale on the document. Use straight-line distance offline.
- `--offers` adds rich_ui_search and the previous rich_ui_offers. Select providers explicitly. Searches send the query, dates or IDs to those providers. Results are capped at 60 quotes split across requested providers. A source failure is reported separately when others succeed.
- `--routes` enables walk and drive in rich_ui_distance. These modes send both points to the public [OSRM / FOSSGIS service](https://routing.openstreetmap.de/) using [OpenStreetMap data](https://www.openstreetmap.org/copyright). Use only occasional personal queries, with permission. Durations are estimates. The location button uses the browser permission prompt when allowed. Restricted iframes may deny access. Supply origin or open a standalone export instead.
- `--library` allows local reads and writes under ~/.richui/library. All enabled clients running as this OS user share the same unencrypted library. No automatic saving. A star alone is session-local. Save a named comparison with rich_ui_shortlist and restore it with get. Actions are list, get, save (replaces that name) and remove. Use rich_ui_price_history with record, get or clear. Record takes a name and one matching final quote in comparison. Use increasing ISO timestamps, the same store, currency and terms. Up to 100 names per file, 500 observations per history, 60 chart points, 4 MB per file. No automatic price polling.

## Search and distance examples

`rich_ui_search`

```json
{"kind":"product","query":"Hades","providers":["cheapshark"]}
```

```json
{"kind":"product","query":"headphones","providers":["shopping","ebay"]}
```

```json
{"kind":"hotel","query":"Sydney Central","providers":["hotels"],"checkIn":"2027-03-12","checkOut":"2027-03-14","origin":{"lat":-33.883,"lon":151.2069}}
```

`rich_ui_distance`

```json
{"origin":{"lat":-33.883,"lon":151.2069},"destination":{"lat":-33.881,"lon":151.208},"mode":"walk"}
```

[CheapShark](https://apidocs.cheapshark.com/) covers PC game stores. Keep deal redirects intact. [SerpApi Shopping](https://serpapi.com/google-shopping-api) and [Hotels](https://serpapi.com/google-hotels-api) use RICHUI_SERPAPI_KEY. [eBay and Amadeus](decisions.en.md) use RICHUI_EBAY_TOKEN and RICHUI_AMADEUS_TOKEN. For amadeus add hotelIds with comma-separated eight-character IDs. Two adults, USD. Provide credentials through the host environment only. Provider fees may apply. CheapShark and walking directions were tested live. Other integrations used test responses. No search guarantees all platforms. No checkout, booking or payment.

## Matching and calculations

Use the same verified id across sellers. Otherwise goods require exact normalized brand and model, hotels require the same normalized name and address. A complete product comparison requires variant, condition, destination and policy. Hotels require checkIn, checkOut, guests, room, board and policy. Free return or cancellation status and currency must agree. Without matching terms, unverified listings may be shown together by a shared identity for review only. Unknown charges stay out of total-budget filters.

Use up to two decimal places and one currency per comparison group. No FX conversion. Final totals use inclusive:true with no adjustments, or price × nights (only for nightly hotel quotes) plus tax, fees and product shipping, less discount. Adjustments apply once. Specify explicit zero only when verified. Ratings are scaled to 10. Adjusted ratings use 20 baseline reviews at 5/10. Distances use a spherical Earth. Price history reflects submitted observations only.

`rich_ui_shortlist` · `save`

```json
{"action":"save","name":"Trip","comparison":{"kind":"hotel","quotes":[{"title":"Garden","source":"Demo","currency":"USD","price":304,"inclusive":true}]}}
```

`rich_ui_price_history` · `record`

```json
{"action":"record","name":"Wave","comparison":{"kind":"product","quotes":[{"title":"Wave","source":"Demo","id":"X1","variant":"Blue","condition":"New","destination":"US","policy":"30 days","currency":"USD","price":199,"inclusive":true,"asOf":"2026-12-25T10:00:00Z"}]}}
```
