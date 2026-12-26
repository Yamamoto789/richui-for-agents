# Interactive answers / 互動回答 / 交互回答

## Host hooks

Import `bindAnswerSelection` and `acceptReply` from [host.mjs](../skills/rich-ui/scripts/host.mjs). These helpers are for browser hosts that own their message DOM. See [the demo](../agent/reader.js). They do not patch another application. Mount only a trusted renderer, sandbox the frame, check the sender and require review before taking action. The host still handles MCP initialization, permissions, navigation and state.

```js
// quoteButton is a visible host control outside the message list.
function appendDraft(text) {
  const next = composer.value + (composer.value ? '\n' : '') + text;
  if (composer.maxLength >= 0 && next.length > composer.maxLength) return false;
  composer.value = next;
  composer.dispatchEvent(new Event('input', { bubbles: true }));
  composer.focus();
  return true;
}
const unbind = bindAnswerSelection(thread, '.assistant-message', ({text}) => {
  quoteButton.hidden = false;
  quoteButton.onclick = () => {
    const excerpt = text.split('\n').map(line => '> ' + line).join('\n');
    if (appendDraft(excerpt + '\n')) quoteButton.hidden = true;
  };
});
const receive = event => acceptReply(event, trustedFrame, appendDraft);
window.addEventListener('message', receive);
// On teardown
unbind();
quoteButton.onclick = null;
window.removeEventListener('message', receive);
```

A card, gallery image or source with a public HTTPS URL can include `preview` (up to 24,000 characters of permitted plain text). The host supplies it. No background download, remote script or third-party frame runs. A preview can be shorter than the original. Each demo branch retains its unsent composer draft in memory until reload. Canceling an edit restores the previous draft. Reading links contain only the sample, language, style and relative scroll position. Do not treat a link as a saved conversation.

宿主可接入選取引用與訊息回傳。來源預覽由宿主提供純文字，沒有提供時只顯示網址。取消編輯會復原草稿。分支和未送出的草稿只留在記憶體，重新整理後清除。閱讀連結只含示範識別、語言、風格和相對閱讀位置。
宿主可接入选取引用与消息回传。来源预览由宿主提供纯文本，没有提供时只显示网址。取消编辑会恢复草稿。分支和未发送的草稿仅保留在内存中，刷新后清除。阅读链接只含示例标识、语言、风格和相对阅读位置。

## Figure labels / 圖解標註 / 图解标注

Each gallery point uses x and y percentages measured from the top left of the image. Optional labelY places its text at a different vertical percentage. The browser separates overlapping labels, and shows plain numbers with a full legend when space is tight. For print, use [tikzFigure](../skills/rich-ui/scripts/tikz.mjs) with a local PNG or JPEG named figure.png or figure.jpg. Load tikz in your preamble and include labels.tex in the document. Configure a CJK font for Chinese. The print formatter uses the supplied positions, so check long or crowded labels manually. [Chinese sample](../assets/figures/leader-example.pdf).

```js
import {tikzFigure} from './skills/rich-ui/scripts/tikz.mjs';
import {writeFileSync} from 'node:fs';
writeFileSync('labels.tex',tikzFigure([{x:23,y:57,labelY:52,label:'Graft union'}]));
```

座標從原圖左上角按百分比計算，labelY 控制引線末端的高度。印刷版可匯出 TikZ，中文請設定支援中文字形的字型。
坐标从原图左上角按百分比计算，labelY 控制引线末端的高度。印刷版可导出 TikZ，中文请设置支持中文字形的字体。
