import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {spawnSync} from 'node:child_process';
import {decimalSum,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {t3Limits} from '../skills/rich-ui/scripts/targets.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {prepareIllustrations,createAdapter} from '../provider-tools.mjs';

test('decimal totals agree for fractional, large and cancelling inputs',()=>{
  for(const [values,expected] of [[[.1,.2],'0.3'],[[.1,.2,-.3],'0'],[[1e16,1,-1e16],'1'],[[1e-8,0.02],'0.02000001'],[[-1.5,1],'-0.5'],[[9.9,.1],'10']]){
    assert.equal(decimalSum(values),expected);
    const doc={title:'Sales',locale:'en',blocks:[{type:'waterfall',labels:values.map(String),values}]};
    assert.ok(summary(doc,true).includes('Total '+expected));
  }
  for(const extended of [false,true]){
    const script=render(undefined,{extended}).split('<script>')[1].split('</script>')[0];
    new Script(script);
  }
});
test('illustration failures are isolated and cancellation still aborts',async()=>{
  const data='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const requests=['photo','busy','unknown','bad','last'].map(id=>({id,kind:'web',prompt:id}));
  const search=async name=>{
    if(name==='busy')throw Error('429');
    return {data,url:'https://example.org',credit:name==='bad'?'a'.repeat(81):name};
  };
  const r=await prepareIllustrations(requests,{search,review:v=>v.credit!=='unknown'});
  assert.deepEqual(Object.keys(r.images),['photo','last']);
  assert.deepEqual(r.missing,['busy','unknown','bad']);
  await assert.rejects(prepareIllustrations(requests,{search,review(){throw new DOMException('Stopped','AbortError')}}),{name:'AbortError'});
});
test('T3 oversized inline HTML falls back intact without a preview or duplicate display',async()=>{
  const view={title:'Long',blocks:[{type:'table',columns:['Data','ID'],rows:Array.from({length:500},(_,i)=>['x'.repeat(500),String(i)])}]};
  const {deliverToHost}=createAdapter();
  let count=0;
  const calls={html_preview(){count++},html_render(){count++},saveHtml:()=>({path:'saved.html'})};
  assert.equal((await deliverToHost(view,{...calls,displayed:true})).status,'already-displayed');
  // Fill the UTF-8 budget exactly, independent of the runtime's current size.
  const rows=view.blocks[0].rows;
  rows.forEach(row=>row[0]='漢');
  const bytes=()=>Buffer.byteLength(render(view,{target:'t3'}));
  const extra=t3Limits.html-bytes();
  const each=Math.floor(extra/rows.length);
  rows.forEach((row,i)=>{
    const n=each+Number(i<extra%rows.length);
    row[0]+='漢'.repeat(Math.floor(n/3))+'x'.repeat(n%3);
  });
  assert.equal(bytes(),t3Limits.html);
  assert.equal((await deliverToHost(view,{...calls,html_preview(){count++;return {isError:true}}})).status,'saved');
  assert.equal(count,1);
  rows[0][0]+='x';
  assert.equal(bytes(),t3Limits.html+1);
  assert.equal((await deliverToHost(view,calls)).status,'saved');
  assert.equal(count,1);
  rows.forEach(row=>row[0]='<'.repeat(200));
  assert.equal((await deliverToHost(view,calls)).status,'saved');
  assert.equal(count,1);
});

test('only T3 sessions enforce the inline budget, counting UTF-8 bytes',()=>{
  function call(name,rows,host=''){
    const view={title:'Sales',blocks:[{type:'table',columns:['Note'],rows:Array.from({length:rows},()=>['漢'.repeat(200)])}]};
    const input=[['initialize',{clientInfo:{name}}],['tools/call',{name:'rich_ui_render',arguments:view}]]
      .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
    return JSON.parse(spawnSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{input,encoding:'utf8',env:{...process.env,RICHUI_HOST:host}}).stdout.trim().split('\n')[1]).result;
  }
  assert.equal(call('T3 Code',100).structuredContent.view.blocks[0].rows.length,100);
  assert.equal(call('Other',500).structuredContent.view.blocks[0].rows.length,500);
  for(const result of [call('T3 Code',500),call('proxy',500,'t3')]){
    assert.equal(result.isError,true);
    assert.match(result.content[0].text,/Split the view/);
    assert.equal(result.structuredContent,undefined);
  }
});
