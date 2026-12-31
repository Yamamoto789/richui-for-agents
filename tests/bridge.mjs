/** Generate a self-contained MCP Apps test host. No access to an account or real chat. */
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const server=process.argv[2]||fileURLToPath(new URL('../skills/rich-ui/scripts/server.mjs',import.meta.url));
const input=JSON.parse(readFileSync(new URL('../examples/report.json',import.meta.url)));
const requests=[
  ['initialize',{protocolVersion:'2025-11-25'}],
  ['tools/list',{}],
  ['resources/read',{uri:'ui://rich-ui/view-v1.html'}],
  ['tools/call',{name:'rich_ui_render',arguments:input}]
].map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n');
const run=spawnSync(process.execPath,[server],{input:requests+'\n',encoding:'utf8'});
if(run.status!==0) throw Error(run.stderr);
const [,catalog,page,call]=run.stdout.trim().split('\n').map(line=>JSON.parse(line).result);
// Shorten only the simulated host timeout in this fixture.
const frame=page.contents[0].text.replace('},12000);','},300);');
const esc=data=>JSON.stringify(data).replaceAll('<','\\u003c');
console.log(`<!doctype html><html><head><meta charset="utf-8"></head><body>
<div id="status">Waiting for handshake</div><iframe style="width:100%;border:0" id="app"></iframe>
<script>
const frame=document.querySelector('iframe'),statusMsg=document.getElementById('status');
const result=${esc(call)};
const types=${esc(catalog.tools.find(t=>t.name==='rich_ui_render').inputSchema.properties.blocks.items.properties.type.enum)};
let state=0;
const say=message=>{statusMsg.textContent=message;console.log(message)};
const post=(payload)=>frame.contentWindow.postMessage({jsonrpc:'2.0',...payload},'*');
addEventListener('message',e=>{
  if(e.source!==frame.contentWindow)return;
  const {id,method,params}=e.data;
  if(method==='ui/initialize'&&state===0){
    state=1;
    post({id,result:{protocolVersion:params.protocolVersion,hostCapabilities:{message:{text:{}}},hostContext:{theme:'light'}}});
  }else if(method==='ui/notifications/initialized'&&state===1){
    state=2;
    post({method:'ui/notifications/tool-input',params:{arguments:result.structuredContent.view}});
    post({method:'ui/notifications/tool-result',params:result});
  }else if(method==='ui/notifications/size-changed'&&state===2){
    if(frame.contentDocument.documentElement.style.colorScheme!==frame.contentDocument.querySelector('#rich-ui').style.colorScheme)return say('FAIL frame canvas theme');
    if(frame.contentDocument.querySelector('#rich-ui').style.colorScheme!=='light')return say('FAIL initial theme');
    state=20;
    post({method:'ui/notifications/host-context-changed',params:{theme:"dark",styles:{variables:{"--color-background-primary":"#fff"}},containerDimensions:{maxHeight:120}}});
  }else if(method==='ui/notifications/size-changed'&&state===20){
    if(params.height!==120)return say('FAIL height limit');
    if(frame.contentDocument.documentElement.style.colorScheme!==frame.contentDocument.querySelector('#rich-ui').style.colorScheme)return say('FAIL frame canvas theme');
    if(frame.contentDocument.querySelector('#rich-ui').style.colorScheme!=='dark')return say('FAIL explicit theme priority');
    state=21;
    post({method:'ui/notifications/host-context-changed',params:{theme:'auto',styles:{variables:{'--color-background-primary':null}},displayMode:'fullscreen',containerDimensions:{}}});
  }else if(method==='ui/notifications/size-changed'&&state===21){
    if(params.height<=120)return say('FAIL fullscreen resize');
    frame.height=String(params.height);
    const dom=frame.contentDocument,form=dom.querySelector('form');
    if(dom.documentElement.style.colorScheme)return say('FAIL restoring auto theme');
    if(dom.documentElement.style.getPropertyValue('--color-background-primary'))return say('FAIL stale background');
    if(!form || !dom.querySelector('svg')||!dom.querySelector('h2').textContent.includes('退貨'))return say('FAIL render');
    const choices=dom.querySelectorAll('.choices button');
    if(choices.length!==types.length||types.some(type=>![...choices].some(b=>b.dataset.component===type)))return say('FAIL component count');
    for(const choice of choices){
      choice.click();
      if(!dom.querySelector('.stage')?.firstChild || !dom.querySelector('.playground textarea.sample-prompt[readonly]').value.includes('RichUI'))return say('FAIL component');
    }
    dom.querySelector('.choices button[data-component=editor]').click();
    const demo=dom.querySelector('.stage form');
    demo.requestSubmit();
    if(!demo.querySelector('button.primary[type=button]').hidden)return say('FAIL demo send');
    if(form.checkValidity())return say('FAIL required');
    form.querySelector('select').selectedIndex=1;
    form.querySelector('input').value='袖長';
    form.requestSubmit();
    const send=form.querySelector('button[type=button].primary');
    if(send.hidden||!form.querySelector('output').textContent.includes('袖長'))return say('FAIL review');
    form.querySelector('input').value='胸圍';
    form.querySelector('input').dispatchEvent(new Event('input',{bubbles:true}));
    if(form.querySelector('output').textContent)return say('FAIL data refresh');
    form.requestSubmit();
    state=3;
    setTimeout(()=>{if(state===3){state=4;send.click();send.click()}},0);
  }else if(method==='ui/message'){
    const answer=params.content[0].text;
    if(![4,41,42,43].includes(state)||params.role!=='user'||!answer.includes('亞麻襯衫')||!answer.includes('胸圍')||answer.includes('袖長')){
      state=-1;return say('FAIL unexpected form event');
    }
    const form=frame.contentDocument.querySelector('section[data-kind=form] form');
    const send=form.querySelector('button[type=button].primary');
    const step=state;
    state=40;
    const changes=new MutationObserver(()=>{
      if(step===43){
        if(!form.textContent.includes('已送回對話'))return;
        changes.disconnect();
        if(!send.disabled)return say('FAIL duplicate submission');
        state=5;
        post({id:'close',method:'ui/resource-teardown',params:{}});
        return;
      }
      if(send.disabled)return;
      changes.disconnect();
      if(step===42?send.textContent!=='仍要重送':!form.textContent.includes('未接受'))return say('FAIL retry status');
      state=step===4?41:step+1;
      send.click();send.click();
    });
    changes.observe(form,{attributes:true,subtree:true,childList:true});
    if(step===4)post({id,result:{isError:true}});
    if(step===41)post({id,error:{code:-32603,message:'Rejected'}});
    // Step 42 drops the reply. Only an explicit retry should produce step 43.
    if(step===43)post({id,result:{}});
  }else if(id==='close' && state===5){
    state=6;
    say(frame.contentDocument.querySelector('form')?'FAIL cleanup':'PASS MCP Apps handshake, rendering, validation, review, rejection, timeout, single confirmed reply, teardown');
  }
});
frame.srcdoc=${esc(frame)};
</script></body></html>`);
