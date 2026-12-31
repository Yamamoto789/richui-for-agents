# RichUI 操作教學

## 3.0 商業決策

[現金壓力測試](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-stress) · [跨文件核對](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-challenge) · [商業計畫審查](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-review)

T3 · [手機版畫面 (390 px)](../assets/stress.zh-Hant.390.png) · [桌面版畫面 (728 px)](../assets/stress.zh-Hant.728.png)

從現金壓力測試開始，選第 2 月，比較營收與收款。在「調整」把收款延遲改為零，再看「敏感度」與「臨界值」。重設回到基準。跨文件案例可以核對兩筆矛盾的單量，並切換管理層與投資人視角。

展示使用合成資料與離線渲染器。將[商業 Skill](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/richui-business.zip) 解壓到獨立目錄，宿主以 Node 20 以上版本啟動一個 stdio 伺服器，參數為解壓後 `skills/rich-ui/scripts/server.mjs` 的絕對路徑。確認 `rich_ui_render` 支援 `brief`。由 Agent 讀取授權文件，渲染器只接收結構化資料。

## 30 秒快速上手

開啟 [JSON 體驗頁](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant)，展開 **推薦試用**，再選 **全部元件**。選「表單」，挑一天並預覽，再選「表格」按訂單排序。按「複製提示詞」就能貼到 Agent 裡試用。示範使用本機範例，不會改動原回答。

### 試用銷售報表示範

下載 [viewer.html](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/viewer.html)，或從本機專案開啟[同名檔案](https://github.com/Yamamoto789/richui-for-agents/blob/main/viewer.html)。使用支援 JavaScript 的瀏覽器，即可在頁首切換繁中、簡中或英文，不需要安裝套件、啟動伺服器或輸入 API 金鑰。

1. **哪款商品賣得最好？** 範例彙整了 163 筆虛構訂單。看銷售額，亞麻襯衫以 US$3,927 排第一。
2. 在下方表格按兩次 **訂單數**。帆布提袋以 41 筆排到第一。搜尋「提袋」就只會留下這一列。切換檢視、搜尋與排序都在本機完成，不必再問模型。
3. 展開 **查看 JSON 或換成自己的資料**。直接修改範例，或複製提示詞給模型，再貼回模型產生的 JSON。按 **套用資料**，就能 **匯出互動 HTML**。

![範例先顯示銷售額最高的襯衫，按兩次訂單數後提袋排到第一，接著搜尋提袋。](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/demo.zh-Hant.gif)

另可下載[進階銷售報表](https://github.com/Yamamoto789/richui-for-agents/releases/latest/download/sales.html)，收錄 42 天共 [307 筆虛構訂單](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales-sample.csv)，預設顯示相同的 21 天。這份[客製範例](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/sales.html)另寫了跨區塊篩選、前期比較、點商品看訂單及匯出 CSV 的程式。離線檢視器示範的是通用元件。

## 在 Agent 裡操作

展開 **推薦試用**，RichUI 會依元件類型與表格結構，在本機推薦三種呈現方式。例如，工作流程會推薦流程、表格和資訊卡，含日期與數值的表格會優先推薦趨勢圖。可用示範資料預覽，複製提示詞請 Agent 套用到原回答，或選 **全部元件** 查看範例提示詞。選取元件不會自動傳送訊息。

[![長條圖、折線圖、表格、資訊卡、圖片輪播、來源、位置圖、表單與草稿](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/components.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/viewer.html#zh-Hant)

## 為什麼需要 RichUI？

同一段對話裡，你可能先討論觀點，再核對證據，最後比較方案。底層能力可以共用，互動方式應該隨目的改變。文字已經說得清楚時，直接回答。當圖解能幫助理解、表格能讓人自行驗證時，再加入互動。

例如，請 Codex 說明測試為什麼失敗。它可以讀取日誌，用圖表顯示失敗分布、用可搜尋的表格列出測試名稱，再附上一份可編輯的問題回報。同一組元件也能呈現銷售報表，兩者都不需要另寫應用程式或資料連接器。

### 互動請求

[試用八種操作](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-actions) · [宿主接入指南](actions.md)

先選格式，再核准草稿，另看交付進度。操作完成後卡片會收成一行，點「詳細內容」可回看。確認、審批、選擇、一般輸入、登入、私密輸入、狀態與重試共用 `action` 元件。範例由本機模擬，不會實際傳送資料。

實際操作需要宿主接入並授權。登入與機密由宿主處理，開啟連結或送出請求都不代表成功。獨立 HTML 可複製非敏感回覆。安裝 MCP 本身不會授予執行權限。

**[商業策略](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-strategy)** · [框架指南](../skills/rich-ui/frameworks.md) · [範例 JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/strategy.zh-Hant.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/strategy.zh-Hant.html)

直接問「該投哪條產品線」「怎麼擴張」或「賣多少能回本」。Agent 根據問題與證據選擇分析框架。可以切換已提供的視角、查看依據與假設、在本機試算。缺失成本會保留空值。離線示範採用虛構美元資料與預設問題，新的定性分析需交給 Agent。

<details><summary>產品組合與策略試算</summary>

![產品組合與策略試算](https://raw.githubusercontent.com/Yamamoto789/richui-for-agents/main/assets/strategy.zh-Hant.png)

</details>

**[金融研究](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-markets)** · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/markets.zh-Hant.json) · [HTML](https://github.com/Yamamoto789/richui-for-agents/releases/download/v3.0.1/markets.zh-Hant.html)

用十字游標對照 K 線、成交量與事件，聯動檢視回撤和滾動波動率，再比較殖利率曲線、估值區間與資產相關性。範例使用模擬資料。

**[RichUI v3.0.1](https://github.com/Yamamoto789/richui-for-agents/releases/tag/v3.0.1)** · [八種互動圖表](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-research) · [JSON](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/research.json)

為什麼營收成長，毛利卻沒跟上？點開瀑布圖，逐項查看各通路對毛利的貢獻。示範使用預先編寫的回答與模擬美元資料。

[![毛利變化瀑布圖](https://github.com/Yamamoto789/richui-for-agents/raw/main/assets/research.zh-Hant.png)](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-research)

資料流可使用 `process`。在接收節點加上 `via` 標示連線，用 `modules` 列出可點選的內部模組。[工程指南](../skills/rich-ui/references/engineering.md)

**[分支流程圖](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/network.json)** 使用 `edges` 表達條件、並行路徑和匯合，點選節點可查看上下游。Auto 和 Rich 會提示模型逐段檢查圖解需求。若要在送出前由程式檢查，宿主需接入檢查介面。
