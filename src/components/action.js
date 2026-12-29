// A click is only a request. Every outcome shown here comes from the host channel.
function actionView(b,demo=false,index){
  const verbs={
    confirm:[tr('確認','Confirm','确认')],
    approve:[tr('核准','Approve','批准')],
    decline:[tr('拒絕','Decline','拒绝')],
    select:[tr('送出選擇','Send choice','发送选择'),tr('選擇','Choice','选择')],
    submit:[tr('送出回覆','Send reply','发送回复'),tr('回覆','Reply','回复')],
    authenticate:[tr('由宿主登入','Sign in via host','由宿主登录'),tr('登入','Sign-in','登录')],
    secure:[tr('開啟安全輸入','Open secure input','打开安全输入'),tr('安全輸入','Secure input','安全输入')],
    retry:[tr('重試','Retry','重试')]
  };
  const states={
    pending:tr('等待中','Pending'),sending:tr('傳送中','Sending','发送中'),submitted:tr('已送出','Submitted','已发送'),
    running:tr('執行中','In progress','进行中'),succeeded:tr('已完成','Completed'),failed:tr('未完成','Failed'),
    cancelled:tr('已取消','Cancelled'),declined:tr('已拒絕','Declined','已拒绝'),unknown:tr('結果不明','Outcome unknown','结果不明'),
    simulated:tr('示範，未送出','Demo, nothing sent','示例，未发送')
  };
  const [prompt,...offers]={
    confirmation:[tr('等待確認','Needs confirmation','等待确认'),'confirm','decline'],
    approval:[tr('等待核准','Needs approval','等待批准'),'approve','decline'],
    selection:[tr('請選擇一項','Choose one','请选择一项'),'select'],
    input:[tr('等待回覆','Needs a reply','等待回复'),'submit'],
    authentication:[tr('需要登入','Sign-in required','需要登录'),'authenticate'],
    secureInput:[tr('需要安全輸入','Secure input required','需要安全输入'),'secure'],
    retry:[tr('可以重試','Ready to retry','可以重试'),'retry'],
    status:[]
  }[b.kind];
  const hostOnly=['authentication','secureInput'].includes(b.kind),answers=!!(b.choices||b.kind==='input');
  const card=box('actionCard'),mark=el('span','actionMark'),line=status(),info=box('actionInfo');
  const form=el('form'),fields=el('fieldset'),full=el('p','actionValue'),note=el('p','hint'),copied=el('output');
  const toggle=button(tr('詳細內容','Details','详细内容'),()=>open(info.hidden));
  const say=text=>{if(line.textContent!==text)line.textContent=text};
  function open(on){info.hidden=!on;toggle.setAttribute('aria-expanded',String(on))}
  card.dataset.action=b.kind;card.tabIndex=-1;
  card.setAttribute('role','group');card.setAttribute('aria-label',b.title);
  mark.setAttribute('aria-hidden','true');
  copied.hidden=toggle.hidden=true;form.autocomplete='off';
  let held=false,settled=false;
  // The channel calls this with receipts. Only a definitive failure of a retry card offers the button again.
  function paint(next){
    const state=Object.hasOwn(states,next.state)?next.state:'unknown',{intent}=next;
    const again=state==='failed'&&b.kind==='retry',waiting=state==='sending';
    const value=['select','submit'].includes(intent)&&typeof next.value==='string'?next.value:'';
    const letters=[...value],long=letters.length>40;
    let name=state==='declined'?'':verbs[intent]?.at(-1)||'';
    if(state==='succeeded'&&intent==='approve')name=tr('已核准','Approved','已批准');
    if(value)name+=tr('：',': ')+(long?letters.slice(0,40).join('')+'…':value);
    card.dataset.state=state;
    delete card.dataset.reported;
    say([name,state==='succeeded'&&intent==='approve'?'':states[state],b.kind==='status'?tr('宿主回報','Reported by host','宿主报告'):''].filter(Boolean).join(' · '));
    full.textContent=long?value:'';
    note.textContent={
      submitted:tr('結果尚未確認。','The result is not confirmed yet.','结果尚未确认。'),
      failed:again?tr('可以再試一次。','You can try again.','可以再试一次。'):
        tr('不會自動重試，請在對話中繼續。','Nothing is retried automatically. Continue in the conversation.','不会自动重试，请在对话中继续。'),
      unknown:tr('請先查看對話，避免重複操作。','Check the conversation first to avoid repeating the action.','请先查看对话，避免重复操作。')
    }[state]||'';
    fields.disabled=!again;
    form.hidden=!waiting&&!again;
    if(waiting)return;
    toggle.hidden=!info.textContent;
    if(['failed','unknown'].includes(state))open(true);
    else if(!settled)open(false);
    settled=true;
    // Keep keyboard users in the card when their button goes away.
    const active=document.activeElement;
    if(held&&(active===document.body||card.contains(active)))
      (again?fields.querySelector('button'):toggle.hidden?card:toggle).focus({preventScroll:true});
    held=false;
  }
  const channel=actionChannel(b,demo,index,paint);
  const live=channel.available||demo&&!hostOnly;
  const read=()=>b.choices?form.querySelector(':checked')?.value||'':form.querySelector('[type=text]').value.trim();
  async function copy(text){
    try{
      await navigator.clipboard.writeText(text);
      copied.hidden=true;
      say(tr('已複製，請貼回對話','Copied. Paste it into the conversation.','已复制，请粘贴到对话'));
    }catch{
      copied.textContent=text;copied.hidden=false;
      getSelection().selectAllChildren(copied);
      say(tr('請手動複製以下文字','Copy the text below','请手动复制以下文字'));
    }
  }
  function act(intent){
    if(fields.disabled||!offers.length||!live&&!answers)return;
    const value=answers?read():undefined;
    if(value===''){
      say(b.choices?tr('請先選擇一項','Choose an option first','请先选择一项'):tr('請先填寫回覆','Enter a reply first','请先填写回复'));
      form.querySelector('input').focus();
    }else if(!live)copy(b.title+' · '+value);
    else{
      held=card.contains(document.activeElement);
      if(demo)paint({state:'simulated',intent,value});
      else channel.send(intent,value);
    }
  }
  if(b.choices){
    const list=box('actionChoices',...b.choices.map(choice=>{
      const input=el('input');
      input.type='radio';input.name='choice';input.value=choice;
      return append(el('label'),input,el('span','',choice));
    }));
    list.setAttribute('role','radiogroup');list.setAttribute('aria-label',b.title);
    fields.append(list);
  }else if(b.kind==='input'){
    const input=el('input');
    input.type='text';input.maxLength=600;
    fields.append(append(el('label'),el('span','',b.label),input));
  }
  if(live&&offers.length)fields.append(box('row',...offers.map((intent,i)=>button(verbs[intent][0],()=>act(intent),i?'':'primary'))));
  else if(answers)fields.append(box('row',button(tr('複製回覆','Copy reply','复制回复'),()=>act())));
  if(fields.childElementCount)form.append(fields,copied);
  if(b.url){
    const link=external(b.url,b.url),anchor=link.querySelector('a');
    if(anchor)anchor.textContent=tr('開啟 ','Open ','打开 ')+new URL(b.url).hostname;
    form.append(link,el('small','hint',tr('開啟連結不代表已登入。','Opening the link does not confirm sign-in.','打开链接不代表已登录。')));
  }
  form.hidden=!form.childElementCount;
  // One text field submits on Enter, after any IME composition ends.
  form.addEventListener('submit',e=>{e.preventDefault();act(offers[0])});
  const idle=b.kind==='status'?states[b.state]+' · '+tr('Agent 回報，未經驗證','Reported by the agent, not verified','Agent 报告，未经验证'):
    demo?tr('示範 · ','Demo · ','示例 · ')+prompt:live||answers?prompt:tr('此處無法操作','Not available here','此处无法操作');
  form.addEventListener('input',()=>{copied.hidden=true;say(idle)});
  say(idle);
  if(b.kind==='status')card.dataset.reported='';
  card.dataset.state=b.kind==='status'?b.state:live?'ready':'unavailable';
  if(b.kind!=='status')note.textContent=
    hostOnly?live?tr('由宿主處理，內容不會出現在這裡。','Handled by the host. Nothing you enter appears here.','由宿主处理，内容不会出现在这里。'):
      tr('僅限受信任的宿主處理。請勿在此或對話中貼上密碼或金鑰。','Only a trusted host can handle this. Keep passwords and keys out of this card and the chat.','仅限受信任的宿主处理。请勿在此或对话中粘贴密码或密钥。'):
    !live?tr('沒有可用的宿主連線，','No trusted host connection. ','没有可用的宿主连接，')+
      (answers?tr('請複製回覆並貼到對話。','Copy your reply into the conversation.','请复制回复并粘贴到对话。'):tr('請直接在對話中回覆。','Reply in the conversation instead.','请直接在对话中回复。')):'';
  if(b.kind==='input')note.textContent+=tr('',note.textContent?' ':'')+tr('請勿填入密碼或金鑰。','Keep passwords and keys out.','请勿填写密码或密钥。');
  if(demo)info.append(el('strong','',b.title));
  if(b.detail)info.append(el('p','',b.detail));
  info.append(full,note);
  return append(card,box('actionLine',mark,line,toggle),info,form);
}
