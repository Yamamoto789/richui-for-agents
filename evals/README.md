# Cross-model evaluation

[繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md) · [Token and latency evaluation](../eval/README.md) · [Multi-turn proactive evaluation](README.proactive.md)

A bank of 100 synthetic prompts and an offline scorer for RichUI answers from any host. It needs Node 20 or later and has no dependencies. It contains no model results. Every rate in a report comes from responses you captured.

| Domain | Cases |
|---|---|
| Business | 20 |
| Finance | 20 |
| Science | 15 |
| Engineering | 15 |
| Consumer | 10 |
| Team | 10 |
| No trigger | 10 |

There are 40 English, 31 Traditional Chinese and 29 Simplified Chinese prompts. 13 cases leave out data on purpose and 13 are counterexamples, such as overlapping groups that must not become a funnel. All names and figures are made up.

## Start offline

```sh
node evals/cli.mjs check
node evals/cli.mjs self-test
node evals/cli.mjs score evals/examples/responses.fixture.jsonl --details
```

`check` validates every reference view against `skills/rich-ui/scripts/spec.mjs`. To test another copy that you trust, pass `--spec PATH` or set `RICHUI_SPEC`. The fixture file demonstrates each state and is labeled as fixture data in reports.

## Evaluate a host

1. Export the prompts. The export has no expectations or answers.

   ```sh
   node evals/cli.mjs export --format md --out prompts.md
   node evals/cli.mjs template --host claude-code --model MODEL --mode auto --out answers.jsonl
   ```

   Use `--domain`, `--locale`, `--case` or `--per-domain 2` for a smaller set. Use the presentation mode that is active in the host.

2. Send each `prompt` in a fresh conversation with the same settings. Do not send the case ID, which hints at the domain.
3. Copy the host's tool log and answer into the matching record and set `status` to `answered`. Remove secrets first. Reports do not print answers, but the response file keeps them.
4. Score one or more files. Each host, model and mode gets its own section.

   ```sh
   node evals/cli.mjs score answers.jsonl other-host.jsonl --details
   node evals/cli.mjs score answers.jsonl --format json --out report.json
   ```

5. Create a worksheet for the person who checks the data. Fill in the JSONL rows and score again.

   ```sh
   node evals/cli.mjs review answers.jsonl --out worksheet.md
   node evals/cli.mjs review answers.jsonl --format jsonl --out reviews.jsonl
   node evals/cli.mjs score answers.jsonl --reviews reviews.jsonl
   ```

## Response record

Use JSONL, a JSON array or `{"responses":[...]}`.

```json
{"schema":"richui-eval/1","case":"biz-01","host":"claude-code","model":"MODEL","mode":"auto","trial":1,"source":"host","status":"answered","calls":[{"tool":"mcp__rich-ui__rich_ui_render","arguments":{"title":"Example","blocks":[{"type":"bar","labels":["A"],"values":[1]}]},"ok":true}],"text":"Final answer","display":{"status":"shown","evidence":"html_render receipt or screenshot path"},"review":{"by":"Reviewer name","data":"correct","notes":""},"tokens":1200,"ms":8400}
```

- `calls` is the complete tool log in order. Keep failed calls. Use `[]` when the log shows no call and `null` when the host has no log. `arguments` can be an object or the raw JSON string. Use `null` for redacted arguments.
- A host that runs the local renderer can log the view with `render.mjs` as the tool.
- `source` is `host` for real responses and `fixture` for test data.
- `components` is `core` by default. Use `extended` only if the host had the extended schema.
- For missing-data cases, `review.gaps` is `handled` or `fabricated`.
- Use `status: "error"` with `error` when the host failed before it answered.

## What each metric means

| Metric | Passes when | Not counted |
|---|---|---|
| Trigger | RichUI was called for a case that needs a view | No tool log, optional cases |
| Restraint | RichUI was not called when text was expected | No tool log |
| Component | The first readable call uses an accepted component and no avoided one | Unreadable or missing arguments |
| First JSON | The first call passes the RichUI validator | Arguments not captured |
| Displayed | The host reported a display and the record includes evidence | A successful tool call without a receipt or screenshot |
| Data | A named person marked it correct | Everything without a review |
| Gaps | A named person confirmed that missing data stayed missing | Cases with complete data |

Untested cases, host errors and unverified states stay out of the rates and are listed next to them. A retry does not repair the first JSON result. There is no combined score. The 95% Wilson interval shows how little a small sample proves. Repeated trials are related, so treat their interval as optimistic.

Expectations follow the presentation mode. In `explicit` mode, for example, an ordinary comparison should stay in text. Two cases accept either a view or a request for the missing data.

The component lists are the maintainers' judgment. Report the bank hash, RichUI version, host, model, mode and sample size with every result. Do not compare results from different bank hashes.

## Automatic runs

The tool has no network client and never reads credentials. `run` loads a local module that you write. Without `--authorize-calls`, it only counts the pending cases and does not load the module.

```sh
node evals/cli.mjs run ./my-runner.mjs --host HOST --model MODEL --out answers.jsonl
node evals/cli.mjs run ./my-runner.mjs --host HOST --model MODEL --out answers.jsonl --authorize-calls 14
```

Only add the flag after the account owner has agreed to the cost. The limit counts calls to `run()`. One of them may cause several model requests, so set a spending limit with the provider as well. A repeated command skips recorded cases. It stops after three errors in a row. To retry an error, remove its line or use another `--trial`.

[runner.fixture.mjs](examples/runner.fixture.mjs) shows the contract. `run({id,prompt,locale,mode,trial})` returns `calls`, `text`, `display`, `tokens` and `ms`. It cannot submit a human review.

## Tests

```sh
node --test evals/evals.test.mjs
```

The tests cover the bank, scoring rules, file handling and the call limit. They do not measure a model.
