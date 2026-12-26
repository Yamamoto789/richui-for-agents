## 為什麼需要 RichUI？

同一段對話裡，你可能先討論觀點，再核對證據，最後比較方案。底層能力可以共用，互動方式應該隨目的改變。文字已經說得清楚時，直接回答。當圖解能幫助理解、表格能讓人自行驗證時，再加入互動。

在 2.1 預覽版，選取 RichUI 回答中的一段文字，按「引用追問」，編輯草稿並預覽。只有你確認送出後，支援訊息回傳的宿主才會收到內容。其他環境可複製預覽文字。離線示範使用預先編寫的回覆。

「純文字」顯示原始內容，包含表格的所有列。切回同一份互動回答可延續篩選、草稿和圖表選取。點段落標題可以收合，展開來源網域可以檢查完整網址。對話歷史和權限由宿主管理。

同一份回答開啟期間，每個圖解標註都會保留各自的追問草稿，切換步驟後可回來續寫。選取原文後按 Ctrl+Enter 或 ⌘+Enter 即可起草追問，關閉後會回到選取的段落。

離線示範可輸入完整範例名稱、原始問題或 `sales` 等捷徑直接開啟，其他關鍵字只會提供建議。「方案評估」可將目前篩選、權重、前三名及收藏帶入追問草稿。切換語言或返回上一頁時，本次工作階段會保留評估設定。下載的 HTML 包含這些設定與收藏，閱讀連結則不包含。

在[示範頁](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-network)選「編輯並分支」可修改舊問題，選取助理文字可以引用追問。「歷史與閱讀」可並排查看本次對話的版本、儲存偏好風格、選擇是否記住閱讀位置。跨裝置可複製閱讀連結，不含訊息與表單內容。取消編輯可復原原本的草稿。各分支分別保留未送出的訊息，重新整理頁面後清除。

切換語言會保留目前的對話與草稿。追問中的關鍵字只會建議其他範例，不會自動切換。宿主明確拒絕後可以直接重送。若逾時，請先查看對話，避免重複送出。

圖解用細引線將名稱放在圖外，空間不足時用編號搭配圖例。圖表在空間允許時直接標出數值。[宿主整合、來源預覽與 TikZ 匯出](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md) · [印刷樣張](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/leader-example.pdf)

## 在同一份回答中繼續探索

1. 在[銷售表現](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-products)橫向拖選圖表，或指定起點和終點。勾選獨立表格的資料列，按「合併選取追問」，編輯並預覽後再決定是否送出。在[投資組合](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-finance)切換淨值與回撤時，選取範圍跟著日期保留。回撤以顯示期間內的前高計算。
2. 修改後可「撤銷」與「重做」。各元件保留初始狀態及最近 30 次變更，依元件涵蓋區間、篩選、排序、選列、權重與收藏。還原後再修改會清除重做紀錄。歷史僅在目前開啟的回答內有效，無法撤回已送出的訊息。
3. 「對照版本」列出原始、相鄰及最新可用的快照，點版本即可還原。可在[方案評估](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-decision)試調距離權重。
4. 在銷售回答下方按「改看訂單數量」，只更新圖表。可並排對照原圖，表格篩選仍會保留。[宿主整合](https://github.com/Yamamoto789/richui-for-agents/blob/main/docs/interaction.md#reviseblock)需重用同一個顯示框架才能原地更新。
5. 「只看重點」收合首區之後有標題的區塊，可逐一打開或全部展開，保留原有操作。
6. 在示範頁「歷史與閱讀」儲存緊湊間距、單色圖表、數字標註、預先展開區間追問、先顯示重點、風格與閱讀位置等本機偏好。

獨立表格跨頁與篩選後保留勾選。資料太長時草稿會標明省略列數，合併超過 16,000 字元時請縮小範圍。離線示範播放預設回覆，送出追問需要支援訊息回傳的宿主。

## 圖解回答 · 2.1

開啟 [Agent 對話示範](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-aral)，或查看[範例資料](https://github.com/Yamamoto789/richui-for-agents/blob/main/examples/illustrations.mjs)與[圖片出處](https://github.com/Yamamoto789/richui-for-agents/blob/main/assets/figures/README.md)。滑動比較 NASA 的兩期鹹海衛星影像、點選《地出》的構圖標註、逐步追蹤網路請求，或探索植物繁殖的 AI 示意圖。選擇標註後可編輯追問。支援的宿主可在預覽確認後傳送，其他環境可複製文字。追問不會上傳圖片。

輪播的 `mode` 支援步驟 `steps`、切換圖層 `layers`、並排 `split`、滑動比較 `wipe`。後兩者限兩張圖片，滑動比較前請對齊畫面。每張圖最多 12 個 `points`，x、y 為從左上角算起的百分比。完整文件上限 640,000 位元組。JS 輔助函式使用宿主提供的工具和審核回呼。若 `missing` 列出未取得或未通過審核的圖片，請改用來源連結或文字。

```js
import { prepareIllustrations, createAdapter } from './provider-tools.mjs'
async function answer({ generate, search, review }) {
  const { images, missing } = await prepareIllustrations([
    { id: 'coast', kind: 'web', prompt: 'NASA Aral Sea, August 2014' },
    { id: 'sketch', kind: 'generated', prompt: 'Illustrate a watershed' }
  ], { generate, search, review })
  if (missing.length) return { missing }
  return createAdapter({ images }).present({
    title: 'Water', locale: 'en', blocks: [{ type: 'gallery', mode: 'steps', items: [
      { image: 'coast', title: 'Observation', points: [{ x: 22, y: 52, label: 'West', detail: 'Water remains here.' }] },
      { image: 'sketch', title: 'Concept' }
    ] }]
  })
}
```
