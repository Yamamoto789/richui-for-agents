// Browser hosts opt in on the message container they own. Never select across messages.
export function bindAnswerSelection(container,selector,onSelection){
  function pick(event){
    const s=container.ownerDocument.getSelection();
    const anchor=s?.anchorNode;
    const message=(anchor?.nodeType===1?anchor:anchor?.parentElement)?.closest(selector);
    if(!message||!container.contains(message)||!message.contains(s.focusNode)||s.isCollapsed)return;
    const range=s.getRangeAt(0);
    if([...message.querySelectorAll('input,textarea,form,[contenteditable]')].some(node=>range.intersectsNode(node)))return;
    const text=s.toString().trim();
    if(text&&text.length<=4000)onSelection({message,text,event});
  }
  container.addEventListener('pointerup',pick);
  container.addEventListener('keyup',pick);
  return ()=>{
    container.removeEventListener('pointerup',pick);
    container.removeEventListener('keyup',pick);
  };
}

// Receive a reviewed plain-text reply from one trusted RichUI frame.
export async function acceptReply(event,frame,onReply){
  const data=event.data;
  if(!frame.contentWindow||event.source!==frame.contentWindow||data?.jsonrpc!=='2.0'||data.method!=='ui/message')return false;
  const {id,params}=data;
  const part=params?.content?.[0];
  const post=payload=>event.source.postMessage({jsonrpc:'2.0',id,...payload},'*');
  if(params?.role!=='user'||params.content?.length!==1||part?.type!=='text'||typeof part.text!=='string'||!part.text.trim()||part.text.length>64000){
    post({error:{code:-32602,message:'Expected one text message'}});return true;
  }
  try{
    const ok=await onReply(part.text);
    post({result:{isError:ok===false}});
  }catch{post({error:{code:-32603,message:'Reply unavailable'}})}
  return true;
}
