# 跨模型評估

[English](README.md) · [简体中文](README.zh-Hans.md) · [用量與延遲測試](../eval/README.md) · [多輪主動性評測](README.proactive.md)

這裡有 100 道合成題，以及一套離線評分工具，可評估任何宿主的 RichUI 回應。需要 Node 20 以上，沒有其他依賴。工具本身不附任何模型成績，報告中的比率都來自你擷取的真實回應。

| 領域 | 題數 |
|---|---|
| 商業 | 20 |
| 金融 | 20 |
| 科學 | 15 |
| 工程 | 15 |
| 消費 | 10 |
| 團隊 | 10 |
| 不應觸發 | 10 |

題目包含英文 40 道、繁體中文 31 道、簡體中文 29 道。其中 13 道刻意缺少資料，13 道是反例，例如使用者群組重疊時不能畫成漏斗。所有名稱和數字都是虛構的。

## 先離線檢查

```sh
node evals/cli.mjs check
node evals/cli.mjs self-test
node evals/cli.mjs score evals/examples/responses.fixture.jsonl --details
```

`check` 會用 `skills/rich-ui/scripts/spec.mjs` 驗證每題的參考視圖。若要測試另一份你信任的 RichUI，請加上 `--spec PATH` 或設定 `RICHUI_SPEC`。範例回應用來示範各種狀態，報告會標明它是測試樣本。

## 評估一個宿主

1. 匯出題目。匯出檔不含期望或答案。

   ```sh
   node evals/cli.mjs export --format md --out prompts.md
   node evals/cli.mjs template --host claude-code --model MODEL --mode auto --out answers.jsonl
   ```

   想先跑少量題目，可用 `--domain`、`--locale`、`--case` 或 `--per-domain 2`。`--mode` 要和宿主目前的呈現模式相同。

2. 每題都開新對話，並使用相同設定。只送出 `prompt`，不要送題號，因為題號會透露領域。
3. 把宿主的工具記錄和回答填入對應紀錄，並將 `status` 改為 `answered`。請先移除機密。報告不會印出回答，但回應檔會保留內容。
4. 評分一個或多個檔案。每組宿主、模型和模式會分開列出。

   ```sh
   node evals/cli.mjs score answers.jsonl other-host.jsonl --details
   node evals/cli.mjs score answers.jsonl --format json --out report.json
   ```

5. 產生人工核實表，填好 JSONL 後再評分一次。

   ```sh
   node evals/cli.mjs review answers.jsonl --out worksheet.md
   node evals/cli.mjs review answers.jsonl --format jsonl --out reviews.jsonl
   node evals/cli.mjs score answers.jsonl --reviews reviews.jsonl
   ```

## 回應紀錄

可使用 JSONL、JSON 陣列或 `{"responses":[...]}`。

```json
{"schema":"richui-eval/1","case":"biz-01","host":"claude-code","model":"MODEL","mode":"auto","trial":1,"source":"host","status":"answered","calls":[{"tool":"mcp__rich-ui__rich_ui_render","arguments":{"title":"範例","blocks":[{"type":"bar","labels":["A"],"values":[1]}]},"ok":true}],"text":"最終回答","display":{"status":"shown","evidence":"html_render 回條或截圖路徑"},"review":{"by":"核實者姓名","data":"correct","notes":""},"tokens":1200,"ms":8400}
```

- `calls` 是完整且依序的工具記錄，失敗的呼叫也要保留。記錄顯示沒有呼叫時填 `[]`，宿主不提供記錄時填 `null`。`arguments` 可以是物件或原始 JSON 字串，內容被遮蔽時填 `null`。
- 若宿主執行本機 renderer，可把 `render.mjs` 填為工具名稱，並附上視圖。
- `source` 為 `host` 代表真實回應，`fixture` 代表測試資料。
- `components` 預設為 `core`。只有宿主使用擴充 schema 時才填 `extended`。
- 缺資料題的 `review.gaps` 填 `handled`（已妥善處理）或 `fabricated`（捏造資料）。
- 宿主在回答前就出錯時，`status` 填 `error`，並在 `error` 說明原因。

## 指標怎麼算

| 指標 | 通過條件 | 不計入的情況 |
|---|---|---|
| 觸發 | 需要視圖時呼叫了 RichUI | 沒有工具記錄、可選題 |
| 保持文字 | 應以文字回答時沒有呼叫 RichUI | 沒有工具記錄 |
| 元件選擇 | 第一個可讀的呼叫用了可接受的元件，且沒有用到應避免的元件 | 參數缺少或無法讀取 |
| 首次 JSON | 第一次呼叫就通過 RichUI validator | 沒有擷取參數 |
| 顯示成功 | 宿主回報已顯示，並附上證據 | 只有工具呼叫成功，沒有回條或截圖 |
| 數據 | 具名人員核實為正確 | 尚未核實 |
| 缺資料處理 | 具名人員確認缺少的資料仍標為缺少 | 資料完整的題目 |

未測、宿主錯誤和未核實的狀態不會算進比率，只會列在旁邊。重試成功不會改變首次 JSON 的結果。工具不提供綜合分數。95% Wilson 區間用來提醒小樣本的不確定性。同一題重複測試並非獨立樣本，實際的不確定性會比區間顯示的更大。

期望會隨呈現模式改變。例如在 `explicit` 模式，一般比較應保持文字。有兩題可以呈現視圖，也可以直接詢問缺少的資料。

可接受的元件清單是維護者的判斷。公布結果時，請附上題庫雜湊、RichUI 版本、宿主、模型、模式和樣本數。題庫雜湊不同的結果不要直接比較。

## 自動執行

工具沒有網路用戶端，也不讀取憑證。`run` 會載入你自己寫的本機模組。沒有 `--authorize-calls` 時，它只計算待測題數，不會載入模組。

```sh
node evals/cli.mjs run ./my-runner.mjs --host HOST --model MODEL --out answers.jsonl
node evals/cli.mjs run ./my-runner.mjs --host HOST --model MODEL --out answers.jsonl --authorize-calls 14
```

帳戶持有人同意費用後才能加上這個旗標。上限計算的是 `run()` 的呼叫次數，一次呼叫可能產生多個模型請求，所以也請在供應商端設定花費上限。重複執行會略過已記錄的題目，連續三次錯誤就會停止。若要重試錯誤題，請刪除該行或換一個 `--trial`。

[runner.fixture.mjs](examples/runner.fixture.mjs) 示範了介面。`run({id,prompt,locale,mode,trial})` 可回傳 `calls`、`text`、`display`、`tokens` 和 `ms`，不能提交人工核實結果。

## 測試

```sh
node --test evals/evals.test.mjs
```

測試涵蓋題庫、評分規則、檔案處理和呼叫上限，不會測量任何模型。
