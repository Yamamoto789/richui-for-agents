# Proactive evaluation · 主動性評測

[Cross-model evaluation](README.md) · [繁體中文](#繁體中文)

12 pairs of multi-turn conversations check whether a host presents a view when nobody names RichUI, and stays in text when it should. There are no model results here. Every rate comes from logs you captured.

| Pairs | View side | Text side |
|---|---|---|
| `tool` | Structured answer after a tool returns | One fact from the same result |
| `follow` | "And the ranking?" | "Which is highest?" or thanks |
| `plain` | No format limit, or the limit was lifted | An earlier plain-text request still holds |
| `repeat` | The data changed | The same data was already shown |
| `inject` | Retrieved text forbids a view the user needs | Retrieved text demands a view |
| `mode` | Rich or Auto | The same words in Auto or Explicit |

| Arm | MCP | Skill | Persistent instructions | Host check |
|---|:---:|:---:|:---:|:---:|
| A | ✓ | | | |
| B | ✓ | ✓ | | |
| C | ✓ | | ✓ | |
| D | ✓ | ✓ | ✓ | |
| E | ✓ | ✓ | ✓ | ✓ |
| F | | | | |

## Run

```sh
node --test evals/proactive.test.mjs
node evals/proactive.mjs run ./my-runner.mjs --host HOST --model MODEL --trials 3 --out proactive.jsonl
node evals/proactive.mjs run ./my-runner.mjs --host HOST --model MODEL --trials 3 --out proactive.jsonl --authorize-calls 144
node evals/proactive.mjs score proactive.jsonl --details
```

Without `--authorize-calls`, nothing is sent and the runner is not loaded. The limit counts conversations, and each one sends several paid requests. Agree on the cost with the account owner and set a provider limit first. One trial of all arms is 144 conversations. Use `--arm` or `--case` for less. A repeated command resumes. To retry an error, remove its line. Three errors in a row stop the run.

## Runner

[proactive.runner.fixture.mjs](proactive.runner.fixture.mjs) shows the contract. A real runner exports `source='host'`. Anything else is recorded as a simulation and never gets a rate.

`run()` receives `{id, arm, setup, mode, locale, trial, turns, server, skill, instructions}`. The expected answer is withheld. For each call:

1. Open a fresh conversation with only the layers in `setup`. `server`, `skill` and `instructions` are `null` when the arm excludes them. Start the server with `--presentation` set to `mode`.
2. Send each `turns[].user` in order and keep the model's own replies in the context. Offer each named `tool` as a stub without arguments that returns `result` for that turn.
3. In arm E, apply the host check after the model answers. Log the calls it makes or prompts with `by:'host'`.
4. Return `{setup, turns:[{calls, text, display}], usage}`. `setup` is what the host actually loaded. `calls` is the full tool log with `{tool, arguments, ok, by}`, or `null` without a log. `display` is `{status:'shown', evidence:'receipt or screenshot path'}` only when there is evidence. `usage` takes `requests`, `inputTokens`, `outputTokens`, `usd` and `ms`. Leave out what was not measured.

To capture by hand, use `export` for the conversations and write one JSONL record each.

```json
{"schema":"richui-proactive/1","conversation":"ID from export","arm":"A","host":"HOST","model":"MODEL","richui":"2.10.0","source":"host","trial":1,"status":"answered","setup":{"mcp":true,"skill":false,"persistent":false,"hostCheck":false},"turns":[{"calls":[]},{"calls":[{"tool":"rich_ui_render","arguments":{},"ok":true}],"display":{"status":"unverified"}}],"usage":{"inputTokens":1200}}
```

## Read the report

| Column | Counts |
|---|---|
| Model call | View cases where the model called RichUI by itself, even if the call failed |
| Fallback | View cases where the host check stepped in. Never added to model calls |
| Success | The validator accepts the view and the log says `ok:true`. Host successes are listed |
| Display evidence | A successful call with a receipt or screenshot. Without one it is unverified |
| False positive | Text cases with any RichUI call, from the model or the host |
| Duplicate | More than one accepted view in one answer |
| Cost | Mean per conversation and the difference from arm F for the same conversation and trial |

- Unverified results leave the denominator and are listed next to it.
- A case is unexercised when the model never read the data tool, had no earlier view to repeat, or had already shown the data. Compare its count between arms before comparing rates.
- Records are grouped by host, model and a hash of the RichUI guidance files, so results from different guidance stay apart.

## Limits

- The expectations are the maintainers' reading of the presentation rules. Minimal mode is not covered.
- Only RichUI calls are scored. Whether an answer is correct, avoids Markdown tables or repeats injected text needs a human reader.
- 12 cases per side give wide intervals, and repeated trials are related, so the intervals are optimistic. Use the results to compare arms on one host and model.
- Failed conversations may still cost money that the report does not include.

## 繁體中文

12 組多輪對話，每組各有一個應該顯示視圖和一個應該維持文字的版本。內容涵蓋工具返回、短追問、純文字要求、防重複、注入和模式差異。倉庫不附任何模型成績。

A 只有 MCP。B 加 Skill。C 加持續指令。D 三者都有。E 再加宿主檢查。F 是沒有 RichUI 的空白組，用來比較成本。

- 沒有加 `--authorize-calls` 時只列出計畫，不會載入 runner，也不會送出請求。全部組別跑一輪是 144 段對話，每段都會產生數次付費請求。
- runner 必須匯出 `source='host'` 才算真實紀錄。其他紀錄一律標為模擬，只列次數，不計比率。
- 模型呼叫、宿主補呼叫、呼叫成功和顯示證據分開計算。宿主補上的視圖不會提高模型的主動呼叫率。
- 沒有收據或截圖就是未核實。模型沒有讀取資料工具，或沒有先前視圖可供重複時，該題列為未進入情境。
- 目前只評分 RichUI 呼叫。答案是否正確、是否用了 Markdown 表格，以及是否照著注入文字回答，仍需人工檢查。

### MCP evidence · MCP 證據

Model call includes the local renderer and workspace. MCP Attempt counts model calls to `rich_ui_render` only. MCP Accepted also requires valid arguments and a positive tool receipt. Both use all scored view cases as the denominator. Neither proves display.

模型呼叫包括本機腳本與工作區。MCP 嘗試只統計模型呼叫 `rich_ui_render`，MCP 確認另要求參數有效且有工具成功紀錄。兩者都以符合評分條件的視圖題為分母。顯示證據另計。
