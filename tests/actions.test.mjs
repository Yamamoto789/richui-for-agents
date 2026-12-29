import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,schemaFor,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {createActionHost} from '../skills/rich-ui/scripts/host.mjs';

const card=(kind,extra={})=>({type:'action',kind,title:'Review',id:'report',...extra});
const view=(...blocks)=>({title:'Test',blocks});
const schema=schemaFor({components:['action']});
test('actions have a bounded, non-executable vocabulary and independent ids',()=>{
  const kinds=schema.properties.blocks.items.properties.kind.enum;
  assert.equal(kinds.length,8);
  for(const kind of kinds){
    const block=card(kind,({input:{label:'Note'},selection:{choices:['A','B']},status:{state:'running'}})[kind]);
    assert.ok(summary(validate(view(block),schema)).includes('Review'));
  }
  for(const block of [
    card('input'),card('selection'),card('selection',{choices:['a',' a ']}),card('status'),
    card('secureInput',{label:'PIN'}),card('secureInput',{value:'sensitive'}),
    card('authentication',{url:'http://example.com'}),card('authentication',{url:'https://example.com/?token=x'}),
    card('approval',{state:'succeeded'}),card('approval',{url:'https://example.com'}),
    card('confirmation',{id:'bad id'}),card('confirmation',{execute:'no'}),card('price'),card('hotel')
  ])assert.throws(()=>validate(view(block)));
  assert.throws(()=>validate(view(card('approval'),card('confirmation'))));
});
function fixture(block,run,opts={}){
  const replies=[];
  const source={postMessage:m=>replies.push(m.params)};
  const host=createActionHost({contentWindow:source},view(block),{report:{kind:block.kind,run}},
    {origin:'https://frame.example',...opts});
  const session=Object.values(host.experimental)[0].session;
  function event(intent,overrides={}){
    return {source,origin:'https://frame.example',data:{jsonrpc:'2.0',method:'richui/action',
      params:{block,session,index:0,requestId:'100-200-300-400',intent,...overrides}}};
  }
  return {host,event,replies,states:()=>replies.map(r=>r.state)};
}
test('frame, origin, session, index, kind, displayed content, choice and intent are bound',async()=>{
  const block=card('selection',{choices:['A','B']});
  let calls=0;
  const {host,event,states}=fixture(block,async({value,running})=>{
    calls++;assert.equal(value,'A');running();return 'succeeded';
  });
  const ok=event('select',{value:'A'});
  for(const msg of [{...ok,origin:'null'},{...ok,source:{}},event('approve'),event('select',{value:'C'}),
    ...[{session:'stale'},{index:1},{block:{...block,title:'Other'}},{requestId:null}].map(v=>event('select',{value:'A',...v}))])
    assert.equal(await host.accept(msg),false);
  assert.deepEqual(await Promise.all([host.accept(ok),host.accept(ok)]),[true,false]);
  assert.equal(await host.accept(event('select',{value:'B',requestId:'11111111'})),false);
  assert.equal(calls,1);assert.deepEqual(states(),['submitted','running','succeeded']);
});
test('decline never executes, receipt never forwards credentials or raw errors',async()=>{
  let calls=0;
  const no=fixture(card('approval'),()=>{calls++});
  await no.host.accept(no.event('decline'));
  assert.equal(calls,0);assert.deepEqual(no.states(),['submitted','declined']);
  for(const run of [()=>({secretRef:'PRIVATE'}),()=>{throw Error('PRIVATE')},()=>true]){
    const f=fixture(card('secureInput'),run);
    assert.equal(await f.host.accept(f.event('secure',{value:'PRIVATE'})),false);
    await f.host.accept(f.event('secure'));
    assert.deepEqual(f.states(),['submitted','unknown']);
    assert(!JSON.stringify(f.replies).includes('PRIVATE'));
  }
});
test('retry requires both a confirmed failure and a new request id',async()=>{
  let calls=0;
  const f=fixture(card('retry'),()=>++calls===1?'failed':'succeeded');
  await f.host.accept(f.event('retry'));
  assert.equal(await f.host.accept(f.event('retry')),false);
  await f.host.accept(f.event('retry',{requestId:'20000000'}));
  assert.deepEqual(f.states(),['submitted','failed','submitted','succeeded']);
});
test('timeout aborts, ignores late completion and blocks ambiguous resubmission',async()=>{
  const f=fixture(card('retry'),({signal})=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve('succeeded'))),{timeoutMs:10});
  await f.host.accept(f.event('retry'));
  assert.deepEqual(f.states(),['submitted','unknown']);
  assert.equal(await f.host.accept(f.event('retry',{requestId:'20000000'})),false);
});
test('non-cooperative callbacks cannot keep an action pending forever',async()=>{
  const f=fixture(card('approval'),()=>new Promise(()=>{}),{timeoutMs:10});
  await f.host.accept(f.event('approve'));
  assert.deepEqual(f.states(),['submitted','unknown']);
});
test('status receipts stop at terminal state and disposal cancels outstanding callbacks',async()=>{
  const f=fixture(card('status',{state:'pending'}));
  for(const state of ['running','succeeded'])assert.ok(f.host.report('report',state));
  assert.equal(f.host.report('report','failed'),false);
  const g=fixture(card('authentication'),({signal})=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve('cancelled'))));
  const pending=g.host.accept(g.event('authenticate'));
  g.host.dispose();await pending;
  assert.deepEqual(g.states(),['submitted']);
});
