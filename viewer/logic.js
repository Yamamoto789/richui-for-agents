// Inlined after spec.mjs and the local assets by build.mjs.
const byId=id=>document.getElementById(id);
const input=byId('input'),panel=byId('panel'),issue=byId('issue'),state=byId('state');
const frame=byId('view'),save=byId('save'),instructionsBox=byId('instructions');
const license=byId('license').content.textContent;
let snapshot='', active=null;
let lang=window.navigator?.language?.toLowerCase().startsWith('zh')?'zh-Hant':'en';
const local=(zh,en)=>lang==='en'?en:zh;
function translate(){
  document.documentElement.lang=lang;
  const labels={
    lang:local('English','繁體中文'),
    subtitle:local('離線檢視器 · 資料在瀏覽器內處理','Offline viewer · Runs in your browser'),
    save:local('匯出互動 HTML','Export HTML'),
    editorTitle:local('查看 JSON 或換成自己的資料','View JSON or use your own data'),
    copy:local('複製給模型的提示詞','Copy prompt for AI'),
    sample:local('載入範例','Load example'),
    tip:local('複製提示詞，連同可分享的資料交給模型，再貼上它回覆的 JSON。請勿提供密碼或金鑰。','Copy the prompt and give it to a model with data you can share. Paste the JSON reply here. Leave out passwords and keys.'),
    show:local('套用資料','Apply JSON'),
    footer:local('匯出時會包含套用的完整資料。搜尋、排序與表單輸入不會存入檔案。','Exports contain the full applied dataset. Searches, sorting and form entries stay out of the file.')
  };
  for (const [id,text] of Object.entries(labels)) byId(id).textContent=text;
  input.placeholder=local('在此貼上 JSON','Paste JSON here');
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
  if(text.length>2000000)throw Error(local('輸入過長，請將資料分批處理。','Input too long. Split it into smaller views.'));
  const raw=text.trim();
  if(!raw)throw Error(local('請先貼上 JSON，或選擇「載入範例」。','Paste JSON or load an example first.'));
  const fenced=/^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(raw);
  try{return JSON.parse(fenced?fenced[1]:raw)}
  catch{throw Error(local('無法解析 JSON。請檢查引號、逗號和多餘的文字。','Invalid JSON. Check quotes and commas, and remove surrounding text.'))}
}
function showPreview(data){
  // Export exactly the validated offline document, excluding the editing tools and resize bridge.
  snapshot=viewHtml(data,assets.css,assets.script,license);
  frame.srcdoc=viewHtml(data,assets.css,assets.script+resizeCode,license);
  frame.hidden=false;
  issue.textContent='';
  active=data;
  state.textContent=local('目前顯示「'+data.title+'」','Showing “'+data.title+'”');
  save.disabled=false;
}
function changed(){
  snapshot='';save.disabled=true;issue.textContent='';
  state.textContent=local('資料已變更，套用後可匯出。','Apply changes before exporting.');
}
input.addEventListener('input',changed);
byId('sample').addEventListener('click',()=>{
  input.value=JSON.stringify(assets.samples[lang],null,2);changed();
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
    instructionsBox.hidden=true;message.textContent=local('已複製提示詞。','Prompt copied.');
  }catch{
    instructionsBox.value=assets.prompts[lang];
    instructionsBox.hidden=false;instructionsBox.focus();instructionsBox.select();
    message.textContent=local('已選取提示詞，請手動複製。','Prompt selected. Copy it manually.');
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
  input.value=JSON.stringify(assets.samples[lang],null,2);
  showPreview(assets.samples[lang]);
}
byId('lang').addEventListener('click',()=>{
  const example=active===assets.samples[lang] && !!snapshot;
  lang=lang==='en'?'zh-Hant':'en';
  translate();
  // Do not discard an edited prompt or replace a user-provided document.
  if(example)showExample();
  else if(snapshot)state.textContent=local('目前顯示「'+active.title+'」','Showing “'+active.title+'”');
  else if(!issue.textContent)changed();
});
translate();
showExample();
