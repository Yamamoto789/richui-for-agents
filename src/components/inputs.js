function response(b,demo=false){
  const form=el('form','stack'),out=el('output'),report=status();
  form.autocomplete='off';
  const fields=box('fields');
  const values=[];
  if(b.type==='editor'){
    const input=el('textarea');
    input.rows=8;input.required=true;input.maxLength=16000;input.value=b.text;
    input.setAttribute('aria-label',b.title||tr('草稿','Draft'));
    fields.append(input);values.push(()=>input.value.trim());
  }else for(const f of b.fields){
    const check=f.type==='checkbox';
    const label=el('label',check?'check':'');
    const input=el(f.type==='choice'?'select':'input');
    const name=el('span','',f.label+(f.required?' *':''));
    input.required=!!f.required;
    if(f.options){
      const empty=el('option','',tr('請選擇','Choose…','请选择'));
      empty.value='';input.append(empty);
      f.options.forEach(value=>{const item=el('option','',value);item.value=value;input.append(item)});
    }else{
      input.type=f.type;
      if(f.type==='number')input.step='any';
      if(f.type==='text')input.maxLength=600;
    }
    if(check)label.append(input,name);else label.append(name,input);
    if(f.hint)label.append(el('small','hint',f.hint));
    fields.append(label);
    values.push(()=>f.label+' · '+(check?(input.checked?tr('是','Yes'):tr('否','No')):(input.value.trim()||'—')));
  }
  const review=el('button','primary',tr('預覽內容','Review','预览内容'));
  review.type='submit';
  const select=button(tr('選取文字','Select text','选取文字'),()=>{
    const r=document.createRange();r.selectNodeContents(out);
    const s=getSelection();s.removeAllRanges();s.addRange(r);
  });
  const canSend=()=>!demo && !embedded && !!capabilities.message?.text;
  const label=tr('送回這段對話','Send to chat','发送到当前对话');
  let pendingSend=false,sentText=null,uncertain=null;
  const send=button(label,async()=>{
    if(!canSend()||pendingSend||send.disabled||preview.hidden||!out.textContent)return;
    const text=out.textContent;
    pendingSend=send.disabled=true;
    try{
      const delivered=await call('ui/message',{role:'user',content:[{type:'text',text}]});
      if(delivered?.isError)throw Error();
      sentText=text;
      if(uncertain===text)uncertain=null;
    }catch(error){
      if(error.name==='TimeoutError')uncertain=text;
      else if(out.textContent===text)report.textContent=tr('宿主未接受訊息，可再試一次。','Host rejected the message. Try again.','宿主未接受消息，可重试。');
    }finally{
      pendingSend=false;
      if(!preview.hidden)update(out.textContent!==text);
    }
  },'primary');
  const preview=box('stack',out,box('row',select,send),report);
  function update(fresh){
    const text=out.textContent;
    send.hidden=!canSend();
    send.disabled=pendingSend||sentText===text;
    send.textContent=uncertain===text?tr('仍要重送','Resend anyway','仍要重发'):label;
    if(sentText===text)report.textContent=tr('已送回對話','Sent to chat','已发送到对话');
    else if(uncertain===text)report.textContent=tr('未確認送達，重送前請先查看對話。','Delivery unknown. Check the conversation before resending.','未确认送达，重发前请先查看对话。');
    else if(fresh)report.textContent=canSend()?tr('只有按下送出才會分享上方內容。','Only the text above will be sent.','仅在点击发送后分享以上内容。'):
      tr('內容只在本機顯示，可選取後貼回對話。','Local preview only. Copy the text into the conversation.','内容仅在本机显示，可选取后粘贴到对话。');
  }
  preview.hidden=true;
  form.addEventListener('input',()=>{preview.hidden=true;out.textContent='';report.textContent=''});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    out.textContent=values.map(f=>f()).join('\n');
    preview.hidden=false;update(true);
  });
  return append(form,fields,box('row',review,el('small','hint',tr('請勿填入密碼或金鑰','Keep passwords and keys out','请勿填写密码或密钥'))),preview);
}
// Six business exhibits share one readout, one slider and one redraw path.
