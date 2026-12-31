# Linked business plan · 商業聯動試算

## 繁體中文

在原始碼根目錄執行 `npm run build:business`。指令會在 `dist` 內建立獨立目錄，列印路徑。開啟其中的 `linked.zh-Hant.html` 即可離線試算。`linked.zh-Hant.json` 是同一個合成案例的輸入。若需驗證 MCP，可在輸出目錄執行 `node skills/rich-ui/scripts/server.mjs`，以 stdio 連線。工具仍為 `rich_ui_render`，先確認工具規格的元件清單含 `linked`。一般建置與既有安裝不會載入此模組。

先按「改月結」，看第 1 月的收款、付款和餘額，再看準備金缺口與收款條件。接著按「多接兩店」，確認收款延遲回到零、人力與競品替換需複查。每個情境從原始值開始。手動編輯只改動試算。按「全部還原」即可復原。純文字保留原始案及具名情境。

- 這個模型適用於一組門市、同一幣別、每月訂單量固定的試點。先算潛在門市，再按採用率和服務上限推算月單量。步驟比例未知時省略 rate，後續推估會留空。不能用零代替未知數。
- 期初現金在投資之前。T0 扣一次投資並納入最低餘額。每月支付固定及變動成本，延遲只影響收款。淨現值按月末營運現金流折現再扣一次初始投資，計算時不使用期初餘額或準備金。視窗外的應收款單列，未加入終值。
- 只接受已標示來源或假設的需求比例。關鍵項目受阻時停止推進。就算試算轉正，凡是受到改動影響的查核項目仍須複查。資料由提供者負責驗證，通過只代表可以做下一次測試。
- 欄位範例見 [example.mjs](example.mjs)，選模說明見 [guide.md](guide.md)。三個情境按鈕為上限。高密度資料或長篇引文可能超過宿主單框限制，保留離線檔與文字備援。

## English

Run `npm run build:business` from the source checkout. Open `linked.en.html` in the printed directory offline, or start the isolated stdio server there with `node skills/rich-ui/scripts/server.mjs`. Check for `linked` in the `rich_ui_render` input schema. Each build creates a new folder. The default package and installed hosts stay unchanged.

Start with **Net 30**. Compare first-month receipts and payments against the reserve, then inspect the collection terms. **Add two stores** starts from the baseline, restoring the original payment timing. Check switching and staffing before relying on this scenario. Reset restores the supplied case. Text mode preserves the original and named alternatives.

The model uses one currency and constant monthly volume. Apply conditional rates to the starting store count, floor once, apply adoption and floor again. Cap by service capacity. Unknown step rates propagate. Initial investment leaves opening cash at T0. Costs are paid monthly. Delay shifts receipts only. NPV discounts operating flows at a monthly percentage and subtracts the initial cost once. Pending receipts are disclosed separately with no terminal value. Evidence can block a test even with positive NPV. The tool does not independently verify a source or recommend investments.

Use one to six demand steps, one to twelve months, zero to twelve months of delay and up to three independent alternatives. Monetary inputs and rates allow two decimal places. Monthly orders are limited to one million. See [example.mjs](example.mjs) and the [selection guide](guide.md). Long records may exceed a host frame. Use the standalone file or the text fallback in that case.

Run `node --test tests/linked-math.test.mjs tests/business.test.mjs` for the arithmetic, schema and MCP protocol. Run `node tests/business.cjs` with the repository browser test dependencies for the offline layout and interaction checks.

## 第五階段 · Strategy and execution

開啟同一輸出目錄的 `strategy.zh-Hant.html`。在「競爭壁壘」核對次月續訂紀錄。選「多接兩店」，比較訂單和淨現值，再核對實測值及查核來源。選「改月結」檢查買方付款條件。使用「優先查核」逐項檢查負責人及下一步，或直接切換六個分析架構。下方的原始證據能逐筆查看。按「全部還原」回到原始案。

[三語範例](strategy-example.mjs)中的四店試點、觀察值、目標和來源全部為合成資料。次月有兩家續訂，留存率 50% 和流失兩家來自同一份紀錄，代表兩項管理任務，不能當作兩份獨立證據。商業判斷與財務預測分開，未取得新證據前不會因調高採用率解除風險。資料由 Agent 或使用者提供，模組不會自動查證或連線擷取。

Open `strategy.en.html` or use its JSON with the optional server. Check the retention record, choose **Add two stores**, then compare NPV and the unchanged renewal observation. **Net 30** tests buyer terms and the reserve. Navigate priorities or pick any of the six frameworks. Each action has an owner and links back to original evidence. Two priority items can share one record. They are tasks, not independent observations.

The [guide](guide.md) defines all 26 axes, the distinction between coverage and corroboration, and the priority order. Source labels are supplied by the caller. A new observation requires a new baseline. No weighting, investment recommendation or automatic source verification is provided. Use `node --test tests/strategy-plan.test.mjs tests/business.test.mjs` and `node tests/business.cjs` for regression tests.

## 第六階段 · Trace and challenge evidence

開啟 `audit.zh-Hant.html`。這個[三語合成案例](audit-example.mjs)以 2026-07-01 為查核日。門檻是範例設定，正式資料應由使用者或資料提供者決定。

1. 在「證據追溯」切換續訂帳本、月報與訪談。月報是帳本副本，兩者合計只有一個支持來源。訪談中的第三筆續訂需要訂單編號佐證。
2. 選「續訂里程碑」再按「前往」。同一份訪談也影響執行目標。選擇「人力」的排班表可反查配送相關任務。
3. 切到報價比較，樣本只有兩份，低於四份門檻。進貨紀錄的觀察日距查核日 122 天，超過設定的 90 天。
4. 按「多接兩店」調整試算。財務結果會更新，原始紀錄與來源問題仍保留。純文字模式包含來源位置和反向引用。

Open `audit.en.html`. The ledger and presentation share an origin. The interview challenges the recorded renewal count. Select a record and use the reverse lookup to see affected actions. Changing adoption does not resolve a disputed order. The synthetic quote sample and supplier date demonstrate separate policy failures.

The optional audit on a strategy block accepts up to 64 records and 16 reviews, with up to 12 citations per check. See the [guide](guide.md) for inputs and limits. The renderer uses declared metadata only. A locator never opens a file. Offline exports include the supplied record text, so remove sensitive details before sharing. T3 may need the standalone file for long reports.

Run `node --test tests/audit-plan.test.mjs tests/strategy-plan.test.mjs tests/business.test.mjs` and `node tests/business.cjs` to check the audit, decisions, stdio transport and browser navigation.

## 第七階段 · Automatic BP review

建置後先開啟 `brief.zh-Hant.html`。同一組結構化資料可以產生基準總覽、選模理由、情境影響、追問及模型明細。按「多接兩店」會直接套用情境，從上方選單回總覽仍可核對基準。再開啟 `mixed.zh-Hant.html` 及 `partial.zh-Hant.html`，比較資料缺漏如何影響選模。請見[三語範例](brief-example.mjs)及 [Agent 指南](brief-guide.md)。

在提供 brief 的商業模組使用「幫我審查這份 BP」時，Agent 先透過已授權的方式讀取文件，辨識問題和來源，再把已知欄位放進一個 brief 區塊。工具不接收 PDF 路徑，也不自行讀檔或連線。預設 review 依完整程度選用策略、聯動或個別模型。使用者若只要求損平、投資、營運、策略或證據，可以指定 intent。保留來源與假設，缺資料不補零，設定不一致的現金流請分案處理。總覽判斷只涵蓋已選模型和輸入範圍，不代表外部查證或投資建議。

The optional Skill recognizes `type: "brief"` through the existing `rich_ui_render` tool. An agent reads the authorized material and maps the supplied facts into one flat block. Routing is deterministic and uses intent and completeness. It cannot infer facts from a file, date or filename. A full case uses the strategy view once. Independent supplied projections remain separate from unit economics. Unknowns prompt questions. The baseline is immutable. Each in-page model keeps its own edits while switching views. Named scenarios deliberately replace manual edits in that model.

- Open `brief.en.html` for an integrated review with source records and preset scenarios.
- Open `mixed.en.html` to inspect break-even, separately supplied discounted flows and renewal evidence.
- Open `partial.en.html` to see why the missing fixed cost precludes a break-even estimate.

Use `node --test tests/brief-plan.test.mjs tests/business.test.mjs` for routing and protocol coverage and `node tests/business.cjs` for interaction tests. For a host with a strict height cap, prefer the standalone file when the supplied report exceeds it. Fixed frames reserve space for the tallest selectable view.

### PDF evidence checks · 文件引文核對

Open `sources.en.html` or `sources.zh-Hant.html` in the build directory. The sample uses six excerpts from four underlying sources. The pilot had 180 paid orders. At USD 12 per order, with assumed variable cost USD 7 and monthly fixed cost USD 1,500, break-even is 300 orders. The 350-order target is not observed demand.

開啟建置目錄中的 `sources.zh-Hant.html`，從總覽選「原文與頁碼」即可按性質篩選，並對照基準欄位。試點實收 180 單，按單價 USD 12、假設每單成本 USD 7 和每月固定成本 USD 1,500 試算，損益平衡為 300 單。350 單只是目標。六段引文來自四個底層來源，重複轉述不增加來源數。

The renderer checks the supplied data only. To compare with the original pages, run the optional offline evaluator from the repository root with Poppler's `pdftotext` available. Use a PDF with a text layer. Supply each document label and its path as a separate argument pair. The repository includes a synthetic PDF. To recreate it at a **new** path use `python3 evals/bakery-pdf.py NEW.pdf` with ReportLab installed.

```sh
dir="$(npm run --silent build:business)"
node evals/documents.mjs "$dir/sources.en.json" "Harbor Bakery" output/pdf/harbor-bakery.pdf
```

The command returns counts, one-based citation indices, issue codes, excluded field names, eligible model types and the decision. It omits paths, quotes and page text. Exit 0 means all citations passed consistency checks, 1 means review is needed, and 2 means a file, extraction or input error. Matching normalizes whitespace runs only. A Han–digit spacing hint stays unverified. Repeated origin IDs count once. A bound field with a failed citation, an incompatible unit, a target or an unknown basis is excluded before routing. An assumption can support a conditional calculation and triggers review. This does not establish truth, identify mislabelled assumptions or convert scales such as millions. Use the original units and keep scaled amounts unbound.

原檔只交給本機評測程式，MCP 和網頁不會自行讀取。文件需有文字層。頁碼使用 PDF 從 1 開始的實際頁序。回傳碼 0 表示引文一致，1 表示待核對，2 表示輸入或讀取錯誤。比對只摺疊連續空白。中文字與數字之間的空格差異會提示，仍須複查。未核對的引文、聲稱的來源或分類都不能證明內容真實。目標、未知值、錯誤單位與未通過比對的綁定欄位不參與原檔評測試算。假設可以用來試算，會提示驗證。萬元、百萬等縮放單位須保留原文，不要直接綁定金額欄位。

Run `node --test tests/source-plan.test.mjs tests/business.test.mjs` without PDFs or external packages. For mobile layout and interaction use `node tests/business.cjs`.

### Cross-document review · 跨文件核對與營收目標

Open `challenge.en.html`, select **Cross-check and targets**, then switch perspectives or change the price scenario. Two records disagree about paid orders (180 vs 210). The two unit price records agree at USD 12. The report preserves both observations. A conflict invalidates any field bound to that group before model selection. A field mismatch still permits comparing its quoted value when the quote itself is usable. The evaluator does not infer accounting scope, classify source authenticity or reconcile currency conversions.

開啟 `challenge.zh-Hant.html`，進入「交叉核對與目標逆推」。管理層可檢查交付能力與轉換率，投資人可查看原始證據和墊款缺口。帳本與簡報的已付款訂單數不同，不能擅自採用其中一筆。若衝突組綁定單價，試算會先排除單價，再重新選模。單價變動情境不會修改基準或原始引文。

The optional business build accepts `goal` and citation metadata on `brief` only. See [the input guide](brief-guide.md) and [the synthetic example](challenge-example.mjs). Counts round up to whole units. Price and conversion thresholds round up to four decimal places. Required orders equal target revenue divided by unit price. Divide orders by orders per customer for buyers, then divide buyers by the conversion fraction for leads. Minimum conversion uses available leads. The price floor is target revenue divided by capacity. The cash gap is the positive excess of fixed costs plus per-order costs over available cash, assuming payment before receipts. These are conditional thresholds. No demand response or credit terms are inferred.

在固定需求的假設下，單量、客戶和潛在客戶數逐步向上取整。最低轉換率與滿載最低單價向上取至小數第四位。零產能或零轉換率不會被當成缺值，不能除以零時不顯示該比率。資金缺口按所有成本先於收入支付估算。缺少必要資料時，相關結果會省略。

Run the synthetic three-file check with Poppler installed. It deliberately exits 1 for the two conflicting observations. All 12 excerpts should match their pages (`pageMatches`), and 10 should clear every check (`matched`). The JSON output contains no cited figures or paths.

```sh
dir="$(npm run --silent build:business)"
node evals/documents.mjs "$dir/challenge.en.json" \
  "Harbor Bakery" output/pdf/harbor-bakery.pdf \
  "Pilot slides" output/pdf/pilot-slides.pdf \
  "Settlement" output/pdf/settlement.pdf
```

使用上面的命令核對三份合成文件。預期回傳碼 1，代表有兩筆矛盾紀錄待複查。十二段引文均可定位到原頁，十段通過全部一致性檢查。用 `python3 evals/challenge-pdfs.py NEW_DIRECTORY` 可在新目錄重建兩份配套文件。單元測試不需要安裝 PDF 工具。

### Monthly cash stress test · 訂閱與現金壓力測試

Run `npm run build:business` and open `stress.en.html` or `stress.zh-Hant.html` in the printed directory. The [synthetic subscription example](stress-example.mjs) starts on the first stress case. Move the pointer across the line to inspect the nearest month. Tap the plot or use the month picker, then switch between inputs, monthly detail, drivers and limits. Reset restores the baseline. The overview and text fallback always retain the original inputs. See [the input guide](brief-guide.md) for field names, units and citation bindings.

建置後打開 `stress.zh-Hant.html`，預設比較基準和「收款放慢與成本上升」。左右移動游標查看最近月份的數值。也可點選走勢圖或使用月份選單查看實收、利潤與期末現金。用「調整」同時修改九項條件，用「敏感度」查看各項影響，用「臨界值」檢查資金缺口。重設回到基準。純文字與總覽保留原始試算。

- Monthly churn removes the whole number of customers implied by the rate, rounded down. Returning customers fill capacity first. Additional demand beyond capacity is lost. Only newly accepted customers incur CAC. Conversion is the case conversion rate multiplied by one minus elasticity times the relative price change, bounded to 0–100%. Fractional losses and new buyers carry forward each month. Linked cases deduct initial investment before month one. Direct DCF flows are independent.
- Each active customer places one monthly order. Revenue accrues at delivery. Costs are paid immediately. Collections arrive after the specified whole-month lag, with no opening receivables. Cash can fall below zero to quantify unmet funding needs. No financing is assumed. Burn is the positive part of average monthly net outflow. The first negative closing balance is the runway warning, with no forecast beyond the selected months.
- LTV approximates monthly unit margin divided by the churn fraction, before CAC and fixed costs. Zero churn leaves LTV undefined. Zero CAC leaves the ratio undefined. This steady-rate approximation differs from the rounded monthly simulation.
- Drivers isolate one changed input at a time against baseline ending cash. Combined effects can interact. Reverse tests hold other scenario inputs fixed and find the first cent of monthly fixed costs causing any monthly loss or any negative month-end cash. The lag test scans 0–6 months for a reserve breach. The required cash injection covers the lowest balance including opening cash. A balance equal to the reserve passes.

每月先扣流失人數，再優先服務舊客，兩種人數的小數餘額逐月累積，聯動情境期初先扣投資額，獨立折現試算另計，超出產能的需求不遞延。價格彈性以相對漲跌幅調整轉換率。只有實際接納的新客計入 CAC。出貨認列營收，成本當月支付，收款按帳期延遲，期初無應收。負現金表示缺口，未假設有融資。月均耗現為期間平均淨流出與零的較大值。首次負現金按月末餘額判斷，不外推到模擬期以外。

LTV 用每單毛利除以月流失比例，未扣固定成本和 CAC。零流失不估算 LTV，零 CAC 不計算比值。敏感度只改一項變量，結果不可直接相加。逆向測試固定其他條件，分別求出觸發虧損及負現金的最低月固定成本，精度到分。另逐一測試 0 至 6 個月帳期。準備金缺口包含期初，剛好等於準備金不算跌破。

Run `node --test tests/stress-plan.test.mjs tests/business.test.mjs tests/brief-plan.test.mjs` and `node tests/business.cjs` to verify calculations, transport and interactions.
