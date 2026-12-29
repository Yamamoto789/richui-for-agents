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

// Private v1 extension. Install once per trusted frame and immutable, validated
// view. Bind callbacks by an independently authorized ID, never by model text.
export function createActionHost(frame,view,handlers,{origin,timeoutMs=60000}={}){
  if(!origin||origin==='*'||(origin!=='null'&&new URL(origin).origin!==origin))throw Error('Pin a frame origin');
  const key='io.github.Yamamoto789/richui-actions';
  const session=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const intents={
    confirmation:['confirm','decline'],approval:['approve','decline'],input:['submit'],
    selection:['select'],authentication:['authenticate'],secureInput:['secure'],retry:['retry']
  };
  const slots=new Map();
  view.blocks.forEach((block,index)=>{
    if(block.type!=='action'||(block.kind!=='status'&&!Object.hasOwn(handlers,block.id)))return;
    if(slots.has(block.id))throw Error('Duplicate action');
    const handler=block.kind==='status'?null:handlers[block.id];
    if(handler&&(handler.kind!==block.kind||typeof handler.run!=='function'))throw Error('Action kind mismatch');
    if(!handler&&block.kind!=='status')throw Error('Missing action handler');
    slots.set(block.id,{block:structuredClone(block),index,run:handler?.run,seen:new Set()});
  });
  let disposed=false;
  function emit(slot,state){
    if(disposed||!frame.contentWindow)return;
    const {block:{id,kind},index,requestId=null,intent}=slot;
    frame.contentWindow.postMessage({jsonrpc:'2.0',method:'richui/receipt',
      params:{session,id,index,kind,requestId,intent,state}},origin==='null'?'*':origin);
  }
  async function accept(event){
    const m=event.data,p=m?.params;
    if(disposed||!frame.contentWindow||event.source!==frame.contentWindow||event.origin!==origin||
       m?.jsonrpc!=='2.0'||m.method!=='richui/action'||p?.session!==session)return false;
    const slot=slots.get(p.block?.id);
    if(!slot?.run||p.index!==slot.index)return false;
    try{if(JSON.stringify(p.block)!==JSON.stringify(slot.block))return false}
    catch{return false}
    const {intent,requestId,value}=p,{id,kind,choices}=slot.block;
    if(!Object.hasOwn(intents,kind)||!intents[kind].includes(intent)||typeof requestId!=='string'||!/^[0-9-]{7,64}$/.test(requestId))return false;
    if(kind==='selection'?!choices.includes(value):kind==='input'?
      typeof value!=='string'||!value.trim()||value.length>600:value!==undefined)return false;
    if(slot.seen.has(requestId)||slot.requestId&&!(kind==='retry'&&slot.state==='failed'))return false;
    if(slot.seen.size>=32){
      Object.assign(slot,{intent,requestId,state:'unknown'});
      emit(slot,'unknown');return false;
    }
    slot.seen.add(requestId);
    Object.assign(slot,{requestId,intent,state:'submitted'});
    emit(slot,'submitted');
    if(intent==='decline'){
      slot.state='declined';emit(slot,slot.state);return true;
    }
    const controller=new AbortController();
    slot.controller=controller;
    const update=state=>{
      if(disposed||slot.requestId!==requestId||!['submitted','running'].includes(slot.state))return;
      slot.state=state;
      emit(slot,state);
    };
    slot.timer=setTimeout(()=>{update('unknown');controller.abort()},timeoutMs);
    try{
      const signal=controller.signal;
      const stopped=new Promise(resolve=>signal.addEventListener('abort',()=>resolve('unknown'),{once:true}));
      const result=await Promise.race([stopped,slot.run({id,kind,intent,requestId,value,signal,running:()=>update('running')})]);
      // Never forward callback data, error messages, credentials or secret references.
      update(['succeeded','cancelled','failed'].includes(result)?result:'unknown');
    }catch{update('unknown')}
    finally{clearTimeout(slot.timer)}
    return true;
  }
  function report(id,state){
    const slot=slots.get(id);
    if(disposed||slot?.block.kind!=='status'||!['running','succeeded','failed','cancelled'].includes(state)||
       ['succeeded','failed','cancelled'].includes(slot.state))return false;
    slot.state=state;emit(slot,state);return true;
  }
  function dispose(){
    disposed=true;
    for(const slot of slots.values()){clearTimeout(slot.timer);slot.controller?.abort()}
    slots.clear();
  }
  return {experimental:{[key]:{version:1,session,ids:[...slots.keys()]}},accept,report,dispose};
}
