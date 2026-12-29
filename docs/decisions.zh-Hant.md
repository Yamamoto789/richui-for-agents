# 決策比較與版本管理

[查詢與匯入報價](comparison.zh-Hant.md)

**[將既有安裝切換至自動更新](migrate.zh-Hant.md)**

## 如何比較

可開啟[五種互動示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-decision)，或離線匯入[範例 JSON](../examples/decision.zh-Hant.json)。每個決策區塊支援 1 至 6 項數值指標和最多 60 個方案。標籤需含單位，價格與距離用 min，評分與面積用 max。數值順序須與指標一致。篩選包含邊界值。點星號收藏至少兩個方案後可展開比較表，收藏只保留在當前畫面。座標顯示相對位置，來源連結由使用者點選開啟。

每項指標以原始候選的最小與最大值換算為 0 至 100 分，min 反向計分，再按相對權重取平均。權重預設 50，可設為 0 至 100 的整數。篩選不改變計分範圍，無差異或權重為零的欄位不計，全部無效時不顯示分數。平手保留輸入順序。金融範例為模擬資料，權重代表個人偏好，無法預測報酬。

飯店須核對日期、房型與取消條件，商品須核對型號、狀態與送貨地點。標示未含費用、時間及來源範圍。幣別不同或費用不明時分開比較。[獨立商品與旅宿原型](../examples/compare.html) 可合併模擬的美元報價。通用決策元件會保留各筆獨立方案。

## 選用資料來源

啟動時加上 `--offers` 可用 `rich_ui_offers`。短效憑證透過宿主的安全環境變數提供，請勿貼入對話。查詢直接送往選定供應商。目前僅用模擬回應測試，實際使用須有供應商授權和有效憑證並遵守條款。

- [eBay Browse](https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/search) 使用 RICHUI_EBAY_TOKEN 和 {"source":"ebay","query":"headphones"}。一口價不含稅及運費。
- [Amadeus Hotel Search](https://developers.amadeus.com/self-service/category/hotels/api-doc/hotel-search/api-reference) 使用 RICHUI_AMADEUS_TOKEN 和 {"source":"amadeus","hotelIds":"XXXXXXXX","checkIn":"2027-03-12","checkOut":"2027-03-14"}。請換成實際飯店 ID 和日期。兩名成人，美元報價，須核對稅費和條款。

每次只查一個來源，沒有訂房、付款或下單功能。其他來源可直接提供符合規格的決策 JSON。加上 `--management` 可開啟唯讀的 `rich_ui_status` 和 `rich_ui_check_update`，後者會連到 npm。預設 stdio 只提供渲染工具。

## macOS / Linux / Windows 受管理安裝

PATH 需有 Node 20 以上版本和 npm。執行一次 setup，在各個 stdio 客戶端填入命令 `node`，將輸出的 launcher 絕對路徑和 `serve` 分成兩個參數，選用旗標接在後面。重新啟動客戶端。多個宿主可共用同一入口。既有固定路徑、MCPB、外掛及 Skill 副本不會自行遷移。

**Windows** · 受管理更新需要位於本機 NTFS 或 ReFS 磁碟的使用者目錄。目錄接合點不需要開發人員模式。其他磁碟可用固定版本的 npx。請註冊附帶 `serve` 參數的啟動器，以便換版中斷後復原。換版期間避免直接讀取 `current`。若組織停用 PowerShell 或 WMI，部分殘留鎖可能無法自動解除。

請先關閉 Claude Desktop。安裝精靈會檢查一般版的漫遊設定和 `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude` 下的商店版設定。若找到多份設定，請手動確認生效的位置。清理前先執行不帶參數的 `prune` 檢查受保護版本。

```sh
npx -y richui-for-agents@2.15.0 setup
node ~/.richui/launcher.mjs status
node ~/.richui/launcher.mjs doctor
node ~/.richui/launcher.mjs check-update
```

```json
{"mcpServers":{"rich-ui":{"command":"node","args":["/absolute/home/.richui/launcher.mjs","serve"]}}}
```

以下指令接在 `node ~/.richui/launcher.mjs` 後面。

- `channel stable` 為受管理安裝的預設值。啟動 serve 時最多每 24 小時背景查詢一次 npm，同一主版本的更新在下次啟動生效。查詢會傳送套件資訊請求。離線仍使用原版。
- `channel notify` 只檢查並在標準錯誤輸出提示。`channel pinned` 停止自動檢查。`pin 2.0.0` 指定已發布版本。
- `update --all` 或 `update` 只更新共用安裝，不改寫其他宿主設定。npm 校驗完整性，停用安裝腳本，MCP 測試失敗時不切換。`rollback` 切回前一個已安裝版本並固定。舊版備份保留在本機。
- `link-skill` 在 ~/.agents/skills 的目標空缺時建立共用連結，保留既有副本。受管理的 Skill 跟隨啟用版本，已快取的宿主需要重新啟動。
- `status` 顯示受管理版本，並嘗試辨識 Claude Code、macOS 和 Windows 的 Claude Desktop 及 Codex 的本機註冊。`doctor` 測試受管理服務。`uninstall` 解除啟動器與受管理的 Skill 連結，保留備份與設定。客戶端項目需另行移除。
