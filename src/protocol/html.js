// The server, local CLI and offline viewer share the same HTML serialization.
export function viewHtml(view,css,script,license){
  script=script.replace('/* READING_SUMMARY */',()=>[isBCG,capacityPlan,projectionPlan,investmentPlan,appraise,investmentLabels,venturePlan,/* MODULE_HELPERS */decimalSum,summary].join('\n'));
  const lang=view?.locale||'zh-Hant';
  const json=view!==undefined?JSON.stringify(validate(view)).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'):'null';
  return `<!doctype html>
<html lang="${lang==='en'?'en':lang==='zh-Hans'?'zh-Hans':'zh-Hant'}"><head><meta charset="utf-8">
<!-- RichUI for Agents renderer
${license}-->
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
${view===undefined?'':`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`}
<title>RichUI</title><style>${css}</style></head>
<body><main id="rich-ui"></main>
<script type="application/json" id="rich-data">${json}</script>
<script>${resolveTheme.toString()}\n${script}</script></body></html>`;
}
