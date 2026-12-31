## Linked business plan · 聯動試算

Use `linked` only when listed by the host. One operating case per block. Read the supplied business plan first. Record the segment, period, currency and evidence for each input. Keep competitors, buyer switching, team capacity and collection terms as separate checks. Use venture alone for qualitative evidence, capacity for break-even, investment for independent flows. Never invent missing terms. Omit an unknown demand step rate. Each known step needs source or assumption.

同一區域、幣別及月份才可聯動。門市母數依序套用條件比例，取整後再套用採用率，受產能上限約束。別把市場占有率當採用率。單價與變動成本按單計，固定成本按月計。期初現金為投資前金額。折現率為月百分比。成本當期支付，收款延後整月，期末應收另列。使用七領域檢查競爭替代、Timmons 檢查團隊資源。來源與假設分開，缺實證用 unknown，關鍵阻礙用 blocked 搭配 critical。用 dependsOn 明列哪些輸入變動需要複查證據。通過僅代表可做下一次測試。

Use alternatives for up to three named changes to the original case. Give each a label, a reason and numeric changes. Map checks to dependent fields with dependsOn (use demand for any funnel change). A changed assumption cannot validate evidence. A critical blocker always stops progression. Recheck before testing. No investment recommendation.

## Strategy review · 策略與執行

Use `strategy` only when advertised. Start from one complete linked case. Keep every linked field except type, use type strategy, add factors. A factor has an axis, unique label, claim, refs (exact check labels), action and owner. Add due, critical and metric when supplied. A metric has label, unit, target, direction (at-least or at-most) and optional observed current with source. Leave unobserved current absent. Do not infer observations from the financial forecast. Do not manufacture evidence to fill the framework.

- Porter’s Five Forces · 五力 — rivalry, entrants, substitutes, buyers, suppliers. Record the actual negotiation constraint or alternative.
- Value chain · 價值鏈 — inbound, operations, outbound, marketing, service, infrastructure, people, technology, procurement. Record where work, cost or delay occurs.
- Business Model Canvas · 商業模式畫布 — segments, value, channels, relationships, revenue, resources, activities, partners, costs. Tie each claim to a customer, transaction or operating record.
- Competitive advantage · 競爭壁壘 — moat. Test durability and substitutes. Retention alone does not establish switching costs.
- Organizational capability · 組織能力 — organization. Check resources and accountability against a tested limit.
- Execution · 策略執行 — execution. Specify an owner, a next test, and a target with the same unit and observation window as the measured result.

涵蓋數只說明已填寫的面向。調整假設會觸發查核，不能更改實測值或把原始案升級。取得新紀錄後應另建基準。缺項、證據不足及指標未達標均先查證，關鍵阻礙則暫停。待辦依受阻、待確認、需複查、未達標排序，同狀態時關鍵項目優先，期限只供顯示。若只需單一模型，沿用 relationship、canvas、scorecard 或 process。

## Source audit · 來源查核

When the strategy schema exposes `audit`, use it to trace checks to user-supplied records. Keep `checks[].source` as a readable source description and `factors[].refs` as check labels. For a partial audit, include only known records and reviews. Any check lacking citations remains unverified. Leave audit out for a legacy strategy case. Never guess a source, a position, a stance, sample size or policy.

- Set `asOf` to the review date. Use YYYY-MM-DD for all dates. Use the date of the underlying observation, including for copies. An undated record needs follow-up. Do not substitute today.
- Each record needs a unique id, a stable origin, title, kind (document, interview, order, finance or other), date and locator such as a row range or page. A slide copied from the ledger keeps the ledger origin. Use consistent case and spelling. Optional n is the count of observations relevant to the claim. Omit unknown n. Notes and locators are plain text. Use de-identified labels and omit private paths and credentials.
- Each review names a check exactly once. Cite each record at most once per check with a stance of supports or challenges. Reuse its ID across checks. Conflicting stances trigger review even if a record is old. The tool does not read files, infer whether claims contradict each other, or verify document authenticity.
- minOrigins defaults to 1. minSample and maxAgeDays are optional, inclusive and evaluated per record. No pooling. A repeated origin is informative. Future observations, failed thresholds, missing or contrary evidence and too few qualifying sources require further review. Existing blockers remain in force. Scenarios never rewrite evidence.

要追溯證據，先給原始觀察一個穩定的 origin。報表、簡報及匯出副本各用不同 id，沿用相同 origin 和觀察日期。引用須指明支持或反駁，來源的名稱、頁碼或列號由資料提供者核對。未知日期或立場應先留待查證。樣本門檻逐筆判定，跨檔案不加總。同源副本最多提供一次支持，不能用改檔名或重發簡報延長資料效期。有效來源數只說明通過輸入條件的不同來源，無法證明統計獨立性或文件真偽。
