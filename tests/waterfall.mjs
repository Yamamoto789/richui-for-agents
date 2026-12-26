// Run in an HTML preview. Exercise the actual MCP resource in a simulated host.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const server=process.argv[2]||fileURLToPath(new URL('../skills/rich-ui/scripts/server.mjs',import.meta.url));
function rpc(method,params={}){
  const input=JSON.stringify({jsonrpc:'2.0',id:1,method,params})+'\n';
  return JSON.parse(execFileSync(process.execPath,[server],{input})).result;
}
const view={locale:'zh-Hant',theme:'consulting',title:'毛利變動',blocks:[
  {type:'waterfall',labels:['Q2 毛利','直銷增量','平台增量','毛利率下滑'],values:[564,36,72,-27]}
]};
const uri=rpc('tools/list').tools[0]._meta.ui.resourceUri;
const page=rpc('resources/read',{uri}).contents[0].text;
const result=rpc('tools/call',{name:'rich_ui_render',arguments:view});
const safe=v=>JSON.stringify(v).replaceAll('<','\\u003c');
console.log(`<!doctype html><style>body{margin:0}iframe{border:0;width:100%;height:680px}</style>
<iframe></iframe><script>
const f=document.querySelector('iframe');
const post=x=>f.contentWindow.postMessage({jsonrpc:'2.0',...x},'*');
let done=false;
onmessage=e=>{
  if(e.source!==f.contentWindow)return;
  const {id,method,params}=e.data;
  if(method==='ui/initialize')post({id,result:{protocolVersion:params.protocolVersion,hostCapabilities:{},hostContext:{theme:'dark'}}});
  if(method==='ui/notifications/initialized')post({method:'ui/notifications/tool-result',params:${safe(result)}});
  const doc=f.contentDocument,s=doc.querySelector('input.index');
  if(method!=='ui/notifications/size-changed'||done||!s)return;
  done=true;
  const steps=[3,1];
  function check(){
    const i=steps.shift();
    s.value=i;
    s.dispatchEvent(new Event('input'));
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const bars=[...doc.querySelectorAll('.chart rect')].map(r=>r.getBoundingClientRect()).slice(1);
      const bases=bars.filter(r=>Math.abs(r.bottom-bars[0].bottom)<0.5&&r.height>1);
      if(bases.length!==5||!doc.querySelector('.data').textContent.includes(i===1?'600':'645'))
        throw Error('Missing waterfall base or running total for step '+i);
      if(steps.length)check();
      else console.log('PASS waterfall bases and selections');
    }));
  }
  check();
};
f.srcdoc=${safe(page)};
</script>`);
