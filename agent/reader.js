// Session-only branches. No prompt, reply or form content goes into a bookmark.
const sessions=[];
let active,editing=null,restore=null;
const stream=$('stream');
const prefsKey='richui.reading.v1';
const styles=['learning','consulting','engineering','plain','auto','research'];
function preference(){
  try{return JSON.parse(localStorage.getItem(prefsKey))||{}}catch{return {}}
}
function position(){
  return Math.max(0,Math.min(1000,Math.round(1000*stream.scrollTop/Math.max(1,stream.scrollHeight-stream.clientHeight))));
}
function savePosition(){
  if(!active||restore!==null||!preference().resume)return;
  try{localStorage.setItem(prefsKey+lang+current,String(position()))}catch{}
}
stream.addEventListener('scroll',savePosition);
function bookmark(){
  const loc=new URL(location.href);
  loc.hash=lang+'-'+current+'~'+position()+'~'+active.style;
  const link=el('input');link.readOnly=true;link.value=loc.href;
  const note=el('p','',t('Copy this link to resume the example on another device. No chat text included.','複製連結，跨裝置接續閱讀範例。連結不含對話文字。','复制链接，跨设备接续阅读示例。链接不含对话文字。'));
  $('readerBody').append(note,link);link.select();
}
function openReader(){
  const body=$('readerBody');body.replaceChildren();
  const options=el('select');
  const labels=[t('Learning','教學','教学'),t('Consulting','顧問','顾问'),t('Engineering','工程'),t('Plain','中性'),t('Automatic','自動','自动'),t('Research','研究報告','研究报告')];
  options.add(new Option(t('Use agent choice','依模型選擇','依模型选择'),''));
  styles.forEach((s,i)=>options.add(new Option(labels[i],s)));
  const pref=preference();options.value=pref.style||'';
  const label=el('label','',t('Default style ','預設風格 ','默认风格 '));label.append(options);
  const check=el('input');check.type='checkbox';check.checked=!!pref.resume;
  const remember=el('label');remember.append(check,t(' Resume scrolling on this device',' 在本機記住閱讀位置',' 在本机记住阅读位置'));
  body.append(label,remember);
  const flags={};
  for(const [key,name] of [
    ['compact',t('Compact spacing','緊湊間距','紧凑间距')],
    ['numbered',t('Numbered figure labels','圖解使用數字標註','图解使用数字标注')],
    ['monochrome',t('Monochrome charts','單色圖表','单色图表')],
    ['ranges',t('Keep range controls open','預先展開區間追問','预先展开区间追问')],
    ['focus',t('Start with key results','先顯示重點','先显示重点')]
  ]){
    const field=flags[key]=el('input');field.type='checkbox';field.name=key;field.checked=!!pref[key];
    const row=el('label');row.append(field,' '+name);body.append(row);
  }
  body.append(action(t('Save preferences','儲存偏好','保存偏好'),()=>{
    try{
      localStorage.setItem(prefsKey,JSON.stringify({resume:check.checked,style:options.value,...Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,v.checked]))}));
      if(!check.checked)for(const key of Object.keys(localStorage))if(key.startsWith(prefsKey)&&key!==prefsKey)localStorage.removeItem(key);
    }catch{body.append(el('p','',t('Storage unavailable','無法寫入儲存空間','无法写入存储空间')));return}
    if(active){
      const picker=document.querySelector('.styles select');
      picker.value=options.value||active.defaultStyle;picker.onchange();savePosition();
      for(const app of frames.keys())app.contentWindow.postMessage({type:'reading-options',prefs:preference()},'*');
    }
    $('reader').close();
  }));
  if(active)body.append(action(t('Create reading link','建立閱讀連結','创建阅读链接'),bookmark));
  body.append(el('h3','',t('Branches · this session','對話分支 · 本次工作階段','对话分支 · 本次会话')));
  const compare=el('div','versions');
  for(const [i,session] of sessions.entries()){
    const row=el('section');
    const name=el('strong','','V'+(i+1)+' · '+session.query);
    row.append(name,el('p','',session.intro),el('p','',session.summary));
    for(const turn of session.turns)row.append(el('strong','',turn.text),el('p','',turn.reply));
    const load=action(t('Open','開啟','打开'),()=>{
      $('reader').close();lang=session.locale;stories=storybook();start(session.key,session.query,session);
    });
    load.disabled=active===session;
    row.append(load);compare.append(row);
  }
  body.append(compare);
  $('reader').showModal();
}
function editTurn(text,index){
  const bubble=el('div','mine',text);
  const edit=action(t('Edit & branch','編輯並分支','编辑并分支'),()=>{
    editing={session:active,index,draft:editing?.draft??prompt.value};
    prompt.value=text;prompt.oninput();prompt.focus();
    $('cancelEdit').hidden=false;
  });
  edit.className='editTurn';bubble.append(edit);thread.append(bubble);
}
function cancelEdit(){
  if(editing){
    prompt.value=editing.draft;
    prompt.oninput();
    editing=null;
  }
  $('cancelEdit').hidden=true;
}
function submitTurn(text){
  if(!editing)return answer(text);
  const {session,index}=editing;cancelEdit();
  if(index<0){
    const key=exactStory(text);
    if(key)return start(key,text);
    start(null);
    return answer(text);
  }
  const branch={...session,decisions:structuredClone(session.decisions),draft:'',turns:session.turns.slice(0,index)};
  sessions.push(branch);start(branch.key,branch.query,branch);answer(text,true);
}
function bindQuotes(container,composer){
  const quote=action('',()=>{
    const next=composer.value+(composer.value?'\n':'')+quote.dataset.quote;
    if(next.length>composer.maxLength)return;
    composer.value=next;
    composer.oninput();composer.focus();quote.remove();
  });
  quote.className='quoteNative';
  container.addEventListener('pointerdown',e=>{if(!quote.contains(e.target))quote.remove()});
  bindAnswerSelection(container,'.reply>p',({message:p,text:value,event})=>{
    if(quote.contains(event.target))return;
    const excerpt='> '+value.replaceAll('\n','\n> ')+'\n';
    if(excerpt.length+composer.value.length+Number(!!composer.value)>composer.maxLength)return;
    quote.textContent=t('Quote & ask','引用追問','引用追问');
    quote.dataset.quote=excerpt;p.after(quote);
  });
}
bindQuotes(thread,prompt);
$('readerOpen').onclick=openReader;
$('cancelEdit').onclick=()=>{cancelEdit();prompt.focus()};
$('readerClose').onclick=()=>$('reader').close();
