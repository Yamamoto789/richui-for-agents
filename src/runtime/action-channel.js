// Private extension for opted-in frames. Tool results cannot issue receipts.
const actionKey='io.github.Yamamoto789/richui-actions';
const actionListeners=new Set();
let hostOrigin=null;
function actionChannel(b,demo,index,paint){
  const cap=capabilities.experimental?.[actionKey];
  const available=!demo&&!embedded&&hostOrigin!==null&&cap?.version===1&&
    typeof cap.session==='string'&&Array.isArray(cap.ids)&&cap.ids.includes(b.id);
  if(!available)return {available:false,send(){}};
  let request=null,timer,closed=false;
  function display(state){
    clearTimeout(timer);
    if(request)request.state=state;
    if(['succeeded','declined','cancelled','failed'].includes(state))closed=true;
    else if(state!=='unknown')timer=setTimeout(()=>display('unknown'),60000);
    paint({...request,state});
  }
  function receive(p){
    if(closed||p?.session!==cap.session||p.id!==b.id||p.index!==index||p.kind!==b.kind)return;
    if(b.kind==='status'){
      if(p.requestId!==null)return;
    }else if(!request||p.requestId!==request.requestId||p.intent!==request.intent)return;
    if(!['submitted','running','failed','succeeded','cancelled','declined','unknown'].includes(p.state))return;
    if(p.state==='submitted'&&request?.state==='running')return;
    if(p.state==='declined'&&request?.intent!=='decline'||p.state==='succeeded'&&request?.intent==='decline')return;
    display(p.state);
  }
  actionListeners.add(receive);
  cleanups.add(()=>{closed=true;clearTimeout(timer);actionListeners.delete(receive)});
  return {available:true,send(intent,value){
    if(disposed||b.kind==='status'||(request&&!(closed&&b.kind==='retry'&&request.state==='failed')))return;
    closed=false;
    request={intent,value,requestId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
    display('sending');
    parent.postMessage({jsonrpc:'2.0',method:'richui/action',params:{
      session:cap.session,index,block:b,intent,value,requestId:request.requestId
    }},hostOrigin==='null'?'*':hostOrigin);
  }};
}
