// Inlined after spec.mjs and the local assets by build.mjs.
const byId=id=>document.getElementById(id);
const input=byId('input'),panel=byId('panel'),issue=byId('issue'),state=byId('state');
const frame=byId('view'),save=byId('save'),instructionsBox=byId('instructions');
const license=byId('license').content.textContent;
let snapshot='', active=null;
let lang=window.navigator?.language?.toLowerCase().startsWith('zh')?'zh-Hant':'en';
const route=window.location?.hash?.slice(1)||'';
let strategy=route.endsWith('-strategy');
let comparing=route.endsWith('-comparison');
let deciding=route.endsWith('-decision');
let financeSelected=route.endsWith('-finance');
const locale=route.replace(/-(finance|decision|comparison|strategy)$/,'');
if(['en','zh-Hant','zh-Hans'].includes(locale))lang=locale;
const examples=()=>strategy?assets.strategy:comparing?assets.comparison:deciding?assets.decision:financeSelected?assets.finance:assets.samples;
const local=(zh,en,cn=zh)=>lang==='en'?en:lang==='zh-Hans'?cn:zh;
function translate(){
  document.documentElement.lang=lang;
  const labels={
    lang:local('English','繁體中文'),
    hans:lang==='zh-Hans'?'繁體中文':'简体中文',
    subtitle:local('離線檢視器 · 資料在瀏覽器內處理','Offline viewer · Runs in your browser','离线查看器 · 数据在浏览器内处理'),
    strategy:strategy?local('銷售範例','Sales demo','销售示例'):local('產品策略','Product strategy','产品战略'),
    comparison:comparing?local('銷售範例','Sales demo','销售示例'):local('跨平台比價','Compare offers','跨平台比价'),
    decision:deciding?local('銷售範例','Sales demo','销售示例'):local('比較方案','Compare options','比较方案'),
    finance:financeSelected?local('銷售範例','Sales demo','销售示例'):local('美元投資組合','USD portfolio','美元投资组合'),
    save:local('匯出互動 HTML','Export HTML','导出互动 HTML'),
    editorTitle:local('查看 JSON 或換成自己的資料','View JSON or use your own data','查看 JSON 或换成自己的数据'),
    copy:local('複製給模型的提示詞','Copy prompt for AI','复制给模型的提示词'),
    sample:local('載入範例','Load example','载入示例'),
    tip:local('複製提示詞，連同可分享的資料交給模型，再貼上它回覆的 JSON。請勿提供密碼或金鑰。','Copy the prompt and give it to a model with data you can share. Paste the JSON reply here. Leave out passwords and keys.','复制提示词，连同可分享的数据交给模型，再粘贴它回复的 JSON。请勿提供密码或密钥。'),
    show:local('套用資料','Apply JSON','应用数据'),
    footer:local('匯出時會包含套用的完整資料。搜尋、排序與表單輸入不會存入檔案。','Exports contain the full applied dataset. Searches, sorting and form entries stay out of the file.','导出时会包含应用的完整数据。搜索、排序与表单输入不会存入文件。')
  };
  for (const [id,text] of Object.entries(labels)) byId(id).textContent=text;
  input.placeholder=local('在此貼上 JSON','Paste JSON here','在此粘贴 JSON');
  instructionsBox.hidden=true;
  byId('notice').textContent='';
}
const resizeCode=`
new ResizeObserver(()=>{
  parent.postMessage({richUIHeight:Math.ceil(document.body.getBoundingClientRect().height)+4},'*');
}).observe(document.body);`;
window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow)return;
  const height=event.data?.richUIHeight;
  if(Number.isFinite(height) && height>0)frame.style.height=Math.min(height,20000)+'px';
});

function parseAnswer(text){
  if(text.length>2000000)throw Error(local('輸入過長，請將資料分批處理。','Input too long. Split it into smaller views.','输入过长，请将数据分批处理。'));
  const raw=text.trim();
  if(!raw)throw Error(local('請先貼上 JSON，或選擇「載入範例」。','Paste JSON or load an example first.','请先粘贴 JSON，或选择「载入示例」。'));
  const fenced=/^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(raw);
  try{return JSON.parse(fenced?fenced[1]:raw)}
  catch{throw Error(local('無法解析 JSON。請檢查引號、逗號和多餘的文字。','Invalid JSON. Check quotes and commas, and remove surrounding text.','无法解析 JSON。请检查引号、逗号和多余的文字。'))}
}
function showPreview(data){
  // Export exactly the validated offline document, excluding the editing tools and resize bridge.
  snapshot=viewHtml(data,assets.css,assets.script,license);
  frame.srcdoc=viewHtml(data,assets.css,assets.script+resizeCode,license);
  frame.hidden=false;
  issue.textContent='';
  active=data;
  state.textContent=local('目前顯示「'+data.title+'」','Showing “'+data.title+'”','目前显示「'+data.title+'」');
  save.disabled=false;
}
function changed(){
  snapshot='';save.disabled=true;issue.textContent='';
  state.textContent=local('資料已變更，套用後可匯出。','Apply changes before exporting.','数据已变更，应用后可导出。');
}
input.addEventListener('input',changed);
byId('sample').addEventListener('click',()=>{
  input.value=JSON.stringify(examples()[lang],null,2);changed();
});
byId('show').addEventListener('click',()=>{
  try{showPreview(parseAnswer(input.value));panel.open=false}
  catch(error){
    snapshot='';frame.hidden=true;save.disabled=true;
    state.textContent='';issue.textContent=error.message;
  }
});
byId('copy').addEventListener('click',async()=>{
  const message=byId('notice');
  try{
    await navigator.clipboard.writeText(assets.prompts[lang]);
    instructionsBox.hidden=true;message.textContent=local('已複製提示詞。','Prompt copied.','已复制提示词。');
  }catch{
    instructionsBox.value=assets.prompts[lang];
    instructionsBox.hidden=false;instructionsBox.focus();instructionsBox.select();
    message.textContent=local('已選取提示詞，請手動複製。','Prompt selected. Copy it manually.','已选取提示词，请手动复制。');
  }
});
save.addEventListener('click',()=>{
  if(!snapshot)return;
  const link=document.createElement('a');
  link.download='rich-ui.html';
  link.href=URL.createObjectURL(new Blob([snapshot],{type:'text/html;charset=utf-8'}));
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
});
function showExample(){
  input.value=JSON.stringify(examples()[lang],null,2);
  showPreview(examples()[lang]);
}
function switchLanguage(next){
  const example=active===examples()[lang] && !!snapshot;
  lang=next;
  translate();
  // Do not discard an edited prompt or replace a user-provided document.
  if(example)showExample();
  else if(snapshot)state.textContent=local('目前顯示「'+active.title+'」','Showing “'+active.title+'”','目前显示「'+active.title+'」');
  else if(!issue.textContent)changed();
}
for(const id of ['strategy','decision','finance','comparison'])byId(id).addEventListener('click',()=>{
  if((!snapshot || active!==examples()[lang]) && !window.confirm(local('取代目前資料？','Replace current data?','替换当前数据？')))return;
  strategy=id==='strategy'&&!strategy;
  comparing=id==='comparison'&&!comparing;
  financeSelected=id==='finance'&&!financeSelected;
  deciding=id==='decision'&&!deciding;translate();showExample();
});
byId('lang').addEventListener('click',()=>switchLanguage(lang==='en'?'zh-Hant':'en'));
byId('hans').addEventListener('click',()=>switchLanguage(lang==='zh-Hans'?'zh-Hant':'zh-Hans'));
translate();
showExample();
