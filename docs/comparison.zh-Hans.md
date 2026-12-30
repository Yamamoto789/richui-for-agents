# 多来源商品与旅宿比价

[美元互动示范](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-comparison) · [JSON](../examples/comparison.zh-Hans.json)

第十一种元件 `comparison` 可用于预设渲染器及离线检视器。可选币别、来源、总预算、最低评分，再依价格、距离或评价排序。展开群组可查看各家明细。星号收藏两组后能对照比较。汇出收藏会包含该组所有报价，包括暂时被筛选隐藏的报价，不含定位原点。请保护配送地区和连结等私人信息。

## 按需开启工具

```sh
npx -y richui-for-agents@2.15.2 --compare
npx -y richui-for-agents@2.15.2 --offers --routes --library
node ~/.richui/launcher.mjs serve --offers --routes --library
```

选一行执行。各旗标独立填入参数后重新连线。预设服务仍只开启 rich_ui_render。上述旗标都会启用本机比价。自动更新套件会保留既有参数，额外工具需要明确设定。

- `--compare` 提供 rich_ui_compare、rich_ui_normalize 和 rich_ui_distance。前两者接受 {kind, quotes, origin?, locale?}。在检视器的区块补上 type comparison，locale 放在文件顶层。直线距离可离线计算。
- `--offers` 增加 rich_ui_search 及原有 rich_ui_offers。必须指定来源。查询词、日期或饭店 ID 会送至所选供应商。最多 60 笔报价，由请求的各来源平分额度。部分来源失败时会独立标明。
- `--routes` 为 rich_ui_distance 开启 walk 和 drive。这两种模式会把起终点送至公开的 [OSRM / FOSSGIS 服务](https://routing.openstreetmap.de/)，使用 [OpenStreetMap 数据](https://www.openstreetmap.org/copyright)。仅适合经同意的低频个人查询，时间为估算。定位按钮依赖浏览器授权，受限内嵌页面可能拒绝，可提供 origin 或开启独立 HTML。
- `--library` 允许在 ~/.richui/library 读写。相同系统使用者启用的客户端共用未加密数据。星号仅限当次画面，不会自动写入。rich_ui_shortlist 支援 list、get、save（覆盖同名项目）、remove。rich_ui_price_history 支援 record、get、clear。record 需提供名称及含单笔已确认总价的 comparison。请使用递增的 ISO 时间戳、相同商店、币别与条款。每档最多 100 个名称、4 MB，每组保留 500 笔纪录，图表显示最新 60 笔。不会自动轮询价格。

## 查询及距离范例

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

[CheapShark](https://apidocs.cheapshark.com/) 支援 PC 游戏商店，请保留原始转址连结。[SerpApi Shopping](https://serpapi.com/google-shopping-api) 与 [Hotels](https://serpapi.com/google-hotels-api) 使用 RICHUI_SERPAPI_KEY。[eBay 与 Amadeus](decisions.zh-Hans.md) 使用 RICHUI_EBAY_TOKEN 与 RICHUI_AMADEUS_TOKEN。选用 amadeus 时需补上 hotelIds，以逗号分开八位 ID。住宿以两位成人计算，查价使用美元。凭证仅透过宿主环境变数提供，供应商可能收费。CheapShark 和步行路线已实测，其余来源使用测试回应。搜寻无法保证涵盖全平台，不会结帐、订房或付款。

## 配对与计算

跨平台应提供已核实且一致的 id。若无 id，商品依标准化后一致的品牌与型号，旅宿依一致的名称与地址配对。完整商品比价需有 variant、condition、destination、policy。旅宿需有 checkIn、checkOut、guests、room、board、policy。退改条件及币别也需一致。条款不完整的标价可按相同识别数据暂列一起，仅供核对。费用不明的项目不参与总预算筛选。

金额最多两位小数，分币别比较，不做汇率换算。已确认最终总价使用 inclusive:true 且不另加调整。否则以 price 乘晚数（仅限 nightly 的旅宿报价）加 tax、fees、商品 shipping，再减 discount。调整项只算一次，确认免费才填 0。评分换算为 10 分，调整评分加入 20 笔 5/10 的基准。直线距离以球形地球估算。历史价格仅反映已提交的观测值。

`rich_ui_shortlist` · `save`

```json
{"action":"save","name":"Trip","comparison":{"kind":"hotel","quotes":[{"title":"Garden","source":"Demo","currency":"USD","price":304,"inclusive":true}]}}
```

`rich_ui_price_history` · `record`

```json
{"action":"record","name":"Wave","comparison":{"kind":"product","quotes":[{"title":"Wave","source":"Demo","id":"X1","variant":"Blue","condition":"New","destination":"US","policy":"30 days","currency":"USD","price":199,"inclusive":true,"asOf":"2026-12-25T10:00:00Z"}]}}
```
