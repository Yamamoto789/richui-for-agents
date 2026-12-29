# 多來源商品與旅宿比價

[美元互動示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-comparison) · [JSON](../examples/comparison.zh-Hant.json)

第十一種元件 `comparison` 可用於預設渲染器及離線檢視器。可選幣別、來源、總預算、最低評分，再依價格、距離或評價排序。展開群組可查看各家明細。星號收藏兩組後能對照比較。匯出收藏會包含該組所有報價，包括暫時被篩選隱藏的報價，不含定位原點。請保護配送地區和連結等私人資訊。

## 按需開啟工具

```sh
npx -y richui-for-agents@2.13.0 --compare
npx -y richui-for-agents@2.13.0 --offers --routes --library
node ~/.richui/launcher.mjs serve --offers --routes --library
```

選一行執行。各旗標獨立填入參數後重新連線。預設服務仍只開啟 rich_ui_render。上述旗標都會啟用本機比價。自動更新套件會保留既有參數，額外工具需要明確設定。

- `--compare` 提供 rich_ui_compare、rich_ui_normalize 和 rich_ui_distance。前兩者接受 {kind, quotes, origin?, locale?}。在檢視器的區塊補上 type comparison，locale 放在文件頂層。直線距離可離線計算。
- `--offers` 增加 rich_ui_search 及原有 rich_ui_offers。必須指定來源。查詢詞、日期或飯店 ID 會送至所選供應商。最多 60 筆報價，由請求的各來源平分額度。部分來源失敗時會獨立標明。
- `--routes` 為 rich_ui_distance 開啟 walk 和 drive。這兩種模式會把起終點送至公開的 [OSRM / FOSSGIS 服務](https://routing.openstreetmap.de/)，使用 [OpenStreetMap 資料](https://www.openstreetmap.org/copyright)。僅適合經同意的低頻個人查詢，時間為估算。定位按鈕依賴瀏覽器授權，受限內嵌頁面可能拒絕，可提供 origin 或開啟獨立 HTML。
- `--library` 允許在 ~/.richui/library 讀寫。相同系統使用者啟用的客戶端共用未加密資料。星號僅限當次畫面，不會自動寫入。rich_ui_shortlist 支援 list、get、save（覆蓋同名項目）、remove。rich_ui_price_history 支援 record、get、clear。record 需提供名稱及含單筆已確認總價的 comparison。請使用遞增的 ISO 時間戳、相同商店、幣別與條款。每檔最多 100 個名稱、4 MB，每組保留 500 筆紀錄，圖表顯示最新 60 筆。不會自動輪詢價格。

## 查詢及距離範例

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

[CheapShark](https://apidocs.cheapshark.com/) 支援 PC 遊戲商店，請保留原始轉址連結。[SerpApi Shopping](https://serpapi.com/google-shopping-api) 與 [Hotels](https://serpapi.com/google-hotels-api) 使用 RICHUI_SERPAPI_KEY。[eBay 與 Amadeus](decisions.zh-Hant.md) 使用 RICHUI_EBAY_TOKEN 與 RICHUI_AMADEUS_TOKEN。選用 amadeus 時需補上 hotelIds，以逗號分開八位 ID。住宿以兩位成人計算，查價使用美元。憑證僅透過宿主環境變數提供，供應商可能收費。CheapShark 和步行路線已實測，其餘來源使用測試回應。搜尋無法保證涵蓋全平台，不會結帳、訂房或付款。

## 配對與計算

跨平台應提供已核實且一致的 id。若無 id，商品依標準化後一致的品牌與型號，旅宿依一致的名稱與地址配對。完整商品比價需有 variant、condition、destination、policy。旅宿需有 checkIn、checkOut、guests、room、board、policy。退改條件及幣別也需一致。條款不完整的標價可按相同識別資料暫列一起，僅供核對。費用不明的項目不參與總預算篩選。

金額最多兩位小數，分幣別比較，不做匯率換算。已確認最終總價使用 inclusive:true 且不另加調整。否則以 price 乘晚數（僅限 nightly 的旅宿報價）加 tax、fees、商品 shipping，再減 discount。調整項只算一次，確認免費才填 0。評分換算為 10 分，調整評分加入 20 筆 5/10 的基準。直線距離以球形地球估算。歷史價格僅反映已提交的觀測值。

`rich_ui_shortlist` · `save`

```json
{"action":"save","name":"Trip","comparison":{"kind":"hotel","quotes":[{"title":"Garden","source":"Demo","currency":"USD","price":304,"inclusive":true}]}}
```

`rich_ui_price_history` · `record`

```json
{"action":"record","name":"Wave","comparison":{"kind":"product","quotes":[{"title":"Wave","source":"Demo","id":"X1","variant":"Blue","condition":"New","destination":"US","policy":"30 days","currency":"USD","price":199,"inclusive":true,"asOf":"2026-12-25T10:00:00Z"}]}}
```
