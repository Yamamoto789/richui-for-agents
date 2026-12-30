function post(payload){
  if(!embedded && !disposed && parent!==window) parent.postMessage({jsonrpc:'2.0',...payload},'*');
}
function notify(method,params={}){post({method,params})}
function call(method,params){
  return new Promise((resolve,reject)=>{
    const id=++uid;
    const timer=setTimeout(()=>{pending.delete(id);reject(new DOMException('No host response','TimeoutError'))},12000);
    pending.set(id,msg=>{
      clearTimeout(timer);
      if(msg.error)reject(Error('Host rejected request'));else resolve(msg.result);
    });
    post({id,method,params});
  });
}
// Read host colours without inspecting parent documents or sampling the screen.
let hostScheme=null;
const prefersDark=matchMedia('(prefers-color-scheme: dark)');
function backgroundScheme(){
  const probe=el('span');
  probe.hidden=true;
  document.body.append(probe);
  try{
    const style=getComputedStyle(document.body),html=getComputedStyle(doc);
    const colors=[style.getPropertyValue('--color-background-primary'),style.getPropertyValue('--background'),
      style.backgroundColor,html.backgroundColor];
    for(const color of colors){
      if(!CSS.supports('color',color))continue;
      probe.style.color=color;
      // Use the browser's sRGB conversion for hex, HSL, OKLCH and display-p3.
      const canvas=el('canvas');
      canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d');
      if(!ctx)break;
      ctx.fillStyle=getComputedStyle(probe).color;
      ctx.fillRect(0,0,1,1);
      const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
      if(a<230)continue;
      const linear=n=>n<=10?n/3294.6:((n/255+.055)/1.055)**2.4;
      const luminance=.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
      return luminance<.179?'dark':'light';
    }
  }catch{}finally{probe.remove()}
  return null;
}
function syncAppearance(){
  if(disposed)return;
  // A cross-document frame can paint its own canvas behind transparent content.
  // Keep it in sync with explicit host themes, without retriggering the observer.
  if(!embedded&&doc.style.colorScheme!==(hostScheme||''))doc.style.colorScheme=hostScheme||'';
  const declared=getComputedStyle(document.body).colorScheme;
  const scheme=hostScheme||backgroundScheme()||(declared==='normal'?'light dark':'');
  if(root.style.colorScheme!==scheme)root.style.colorScheme=scheme;
}
const appearanceObserver=new MutationObserver(syncAppearance);
for(const node of [doc,document.body])appearanceObserver.observe(node,{
  attributes:true,attributeFilter:['style','class','data-theme','data-color-mode','data-appearance']
});
prefersDark.addEventListener('change',syncAppearance);
let maxHeight=Infinity;
function theme(ctx){
  const limit=ctx?.containerDimensions?.maxHeight;
  if(ctx&&Object.hasOwn(ctx,'containerDimensions'))maxHeight=Number.isFinite(limit)&&limit>0?limit:Infinity;
  if(ctx?.displayMode)doc.dataset.mode=ctx.displayMode;
  reportHeight?.();
  if(['light','dark'].includes(ctx?.theme))hostScheme=ctx.theme;
  else if(ctx?.theme==='auto')hostScheme=null;
  for(const [name,value] of Object.entries(ctx?.styles?.variables||{})){
    if(!/^--(primary|accent|chart-1|color-(background-primary|text-(primary|info|link)|border-tertiary))$/.test(name))continue;
    if(value===null||value==='')doc.style.removeProperty(name);
    else if(typeof value==='string'&&CSS.supports('color',value))doc.style.setProperty(name,value);
  }
  syncAppearance();
}
async function connect(){
  root.append(el('p','hint','RichUI …'));
  let ready=false,initial=null;
  function notice(text){
    if(!mounted)reset();
    const parent=mounted?root.querySelector('header'):root;
    parent.querySelector('.updateError')?.remove();
    const message=el('p','hint updateError',text);
    message.setAttribute('role','alert');
    parent.append(message);
  }
  const initId=uid+1;
  window.addEventListener('message',e=>{
    const m=e.data;
    if(disposed||e.source!==parent||m?.jsonrpc!=='2.0')return;
    if(!ready&&!m.method&&m.id===initId&&pending.has(initId))hostOrigin=e.origin;
    if(ready&&m.method==='richui/receipt'){
      if(e.origin===hostOrigin)for(const receive of actionListeners)receive(m.params);
      return;
    }
    if(!m.method && pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);return}
    if(m.method==='ui/resource-teardown'){
      post({id:m.id,result:{}});disposed=true;
      appearanceObserver.disconnect();
      prefersDark.removeEventListener('change',syncAppearance);
      for(const finish of pending.values())finish({error:true});
      pending.clear();reset();return;
    }
    if(!ready)return;
    const p=m.params||{};
    if(m.method==='ui/notifications/host-context-changed')theme(p);
    if(m.method==='ui/notifications/tool-input')initial=p.arguments;
    if(m.method==='ui/notifications/tool-result'){
      if(p.isError){notice(p.content?.[0]?.text||'Invalid data');return}
      const content=p.structuredContent;
      if(mounted&&content?.reviseBlock!==undefined){
        try{if(revise(content.view,content.reviseBlock)){root.querySelector('.updateError')?.remove();return}}catch{}
        notice(tr('更新不符，已保留原回答。','Update did not match. Original retained.','更新不匹配，已保留原回答。'));
        return;
      }
      show(content?.view??initial);
    }
    if(m.method==='ui/notifications/tool-cancelled')notice(tr('已取消','Cancelled'));
  });
  try{
    const result=await call('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'rich-ui',version:'@VERSION@'},appCapabilities:{experimental:{[actionKey]:{version:1}},availableDisplayModes:['inline','fullscreen']}});
    doc.dataset.mode="inline";capabilities=result.hostCapabilities||{};theme(result.hostContext);ready=true;notify('ui/notifications/initialized');
  }catch{
    if(!disposed)root.replaceChildren(el('p','hint','RichUI · 無法連線，請參閱文字摘要。 / See text summary.'));
  }
}
if(embedded){
  if(getComputedStyle(doc).getPropertyValue('--background').trim())doc.setAttribute('data-embedded','');
  syncAppearance();
  show(embedded);
}else connect();
})();
