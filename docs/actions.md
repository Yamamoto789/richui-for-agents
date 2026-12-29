# Action cards · 互動請求 · 交互请求

[Try a simulated report handoff](https://yamamoto789.github.io/richui-for-agents/#en-actions) · [繁中](https://yamamoto789.github.io/richui-for-agents/#zh-Hant-actions) · [简中](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-actions)

A card is a request. Approval records a decision. Track delivery independently. The example host runs locally and cancels private prompts. It never signs in, ships a report or collects secrets.

每張卡片只代表一個請求。核准與實際交付分開回報。示範只在本機運作，會取消私密請求，不會登入或傳送報告。獨立 HTML 可複製一般回覆，沒有執行權限。只有接入下方擴充的宿主能回傳結果。無法確認時先查詢實際狀態，避免重複操作。

每张卡片只代表一个请求。批准与实际交付分开报告。示范只在本机运行，会取消私密请求，不会登录或发送报告。独立 HTML 可复制普通回复，没有执行权限。只有接入下方扩展的宿主能回传结果。无法确认时先查询实际状态，避免重复操作。

```json
{
  "title": "Publication review",
  "locale": "en",
  "blocks": [
    {"type":"action","id":"review","title":"Approve the draft?","kind":"approval","detail":"Team preview only"},
    {"type":"action","id":"delivery","title":"Delivery","kind":"status","state":"pending"}
  ]
}
```

| kind | Intent | Fields · 用法 |
|---|---|---|
| confirmation | confirm / decline | Confirm a specific choice · 確認 |
| approval | approve / decline | Review a scoped decision · 審批 |
| selection | select | choices, 2–16 distinct strings · 選擇 |
| input | submit | label, up to 600 non-secret characters per response · 一般輸入 |
| authentication | authenticate | Optional public HTTPS url without credentials, query or fragment · 宿主登入 |
| secureInput | secure | Host private prompt only · 私密輸入 |
| status | read only | state required, pending / running / succeeded / failed / cancelled · 狀態 |
| retry | retry | Host checks retry safety before re-execution · 重試 |

Every block needs a unique id, kind and title. Optional detail explains scope. Model-reported status is marked unverified. Only the host confirms outcomes. HTML and unsupported clients can copy a selection or public reply. Use native controls for privileged decisions.

## Host integration · 宿主整合

This is a private, opt-in browser extension to the RichUI frame. Standard MCP clients do not automatically implement it. Use the bundled trusted frame, validate the view, separately verify the exact wording, destination and authorized operation, and bind each approved action ID to your own handler. Never dispatch a command or choose a handler from model text. Require native confirmation and durable idempotency for external effects.

```js
import {createActionHost} from 'richui-for-agents/skills/rich-ui/scripts/host.mjs'

// For the validated example above. Use the literal 'null' only for a
// sandboxed opaque-origin frame which the host creates and controls.
const actions = createActionHost(frame, view, {
  review: {kind:'approval', async run({signal, running, requestId}) {
    running()
    const receipt = await recordDecisionForKnownDraft({signal, requestId})
    return receipt.confirmed ? 'succeeded' : 'unknown'
  }}
}, {origin:'https://your-trusted-frame.example'})

// Merge into the ui/initialize result before sending the view.
hostCapabilities.experimental = {...hostCapabilities.experimental, ...actions.experimental}
const receive = event => { void actions.accept(event) }
window.addEventListener('message', receive)
// On independent delivery confirmation, use actions.report('delivery','succeeded').
// On navigation, teardown or view replacement, remove the listener and call actions.dispose().
```

A handler receives id, kind, intent, requestId, optional public value, signal and running(). Return exactly succeeded, failed or cancelled. Errors, timeouts and unexpected values yield unknown. Decline invokes no execution handler. Only retry can start again after a definitive failure. Each session rejects duplicate request IDs. Dedupe across reloads in the host. Keep outstanding action cards out of block revisions. See [the example host](https://github.com/Yamamoto789/richui-for-agents/blob/v2.14.0/agent/app.js).

For authentication, check the actual provider session before reporting success. For secureInput, use the native secure prompt and consume any private reference entirely inside the host. Never put credentials, tokens, transient sign-in URLs or references in a block, callback result, log or ordinary form. If the client only exposes an agent tool such as T3 request_secret, the agent must invoke the native tool separately and verify the result. A saved input is not a completed sign-in.

登入必須核對服務端的有效工作階段。私密輸入一律交給宿主的安全介面，勿把憑證、驗證碼、一次性登入網址或機密引用寫入 JSON、回執、日誌或一般表單。外部操作仍需宿主自行授權與防重複執行。

登录必须核对服务端的有效会话。私密输入一律交给宿主的安全界面，不要将凭据、验证码、一次性登录链接或机密引用写入 JSON、回执、日志或普通表单。外部操作仍需宿主自行授权与防止重复执行。
