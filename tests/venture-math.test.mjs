import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const math=read('protocol/venture'),view=read('components/venture');
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+math,context);
const plan=(...checks)=>({...context.venturePlan({checks})});
const yes={status:'supported',source:'Test log'};
const no={status:'blocked',source:'Failed trial'};
const unknown={status:'unknown',assumption:'Trial pending'};

test('venture components embed without imports or template literals',()=>{
  assert.deepEqual(Object.keys(context),['venturePlan']);
  assert.doesNotMatch(math+view,/`|^\s*(?:import|export)\b/m);
});

test('only selected checks count, from one check to sixteen',()=>{
  for(const n of [1,16]){
    const checks=Array.from({length:n},()=>Object.freeze({...yes,critical:true}));
    const block=Object.freeze({checks:Object.freeze(checks)});
    assert.deepEqual({...context.venturePlan(block)},{decision:'ready',gaps:0,blocked:0});
  }
  assert.equal(plan().decision,'verify');
});

test('support without a source remains a gap, including in a what-if',()=>{
  for(const source of [undefined,null,'',' \t\n',false,1,{}]){
    assert.deepEqual(plan(yes,{...unknown,status:'supported',source}),{decision:'verify',gaps:1,blocked:0});
  }
  assert.deepEqual(plan({...unknown,source:'Interview',critical:true},no),{decision:'verify',gaps:2,blocked:1});
});

test('a critical blocker overrides other gaps without short-circuiting counts',()=>{
  const checks=[yes,no,unknown,{...no,critical:true},{...yes,source:''}];
  for(const order of [checks,checks.slice().reverse()]){
    assert.deepEqual(plan(...order),{decision:'stop',gaps:4,blocked:2});
  }
  assert.deepEqual(plan(...Array(16).fill(no)),{decision:'verify',gaps:16,blocked:16});
});

// Exercise the real DOM helpers without a browser or build.
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent=''}
  append(...nodes){this.children.push(...nodes)}
  addEventListener(event,handler){this[event]=handler}
  setAttribute(key,value){this[key]=String(value)}
  all(){return [this,...this.children.flatMap(c=>c instanceof Node?c.all():[])]}
}
const document={createElement:tag=>new Node(tag),getElementById:()=>({textContent:'null'})};
const render=vm.runInNewContext(read('runtime/dom')+math+view+'\nreturn (b,l)=>{lang=l;return ventureView(b)};})()',{document});

test('a sourced scenario can reach the next test while the original stays blocked',()=>{
  const check={...no,critical:true,method:'timmons',label:'Team',detail:'No cover',action:'Rehearse handover'};
  const block={why:'Cover the shift',checks:[check]};
  const nodes=render(block,'en').all(),select=nodes.find(n=>n.tag==='select');
  const summary=nodes.find(n=>n.role==='status');
  assert.ok(summary.children.some(n=>n.textContent===block.why));
  select.value='supported';
  select.onchange();
  assert.equal(summary.dataset.decision,'ready');
  assert.match(summary.children[0].textContent,/Hypothetical/);
  assert.match(summary.children[1].textContent,/next test/);
  assert.equal(plan(check).decision,'stop');
  select.value='blocked';
  select.onchange();
  assert.equal(summary.dataset.decision,'stop');
  assert.doesNotMatch(summary.children[0].textContent,/Hypothetical/);
});

test('local scenarios preserve evidence, switch questions and reset every change',()=>{
  const checks=[{...no,method:'quick-screen',critical:true},{...unknown,method:'seven-domains'}]
    .map((c,i)=>Object.freeze({...c,label:'Q'+i,detail:'Detail '+i,action:'Trial '+i}));
  const block=Object.freeze({type:'venture',checks:Object.freeze(checks)});
  for(const [lang,missing] of [['en','No source'],['zh-Hant','缺來源'],['zh-Hans','缺来源']]){
    const nodes=render(block,lang).all();
    const [first,second,reset]=nodes.filter(n=>n.tag==='button');
    const select=nodes.find(n=>n.tag==='select'),summary=nodes.find(n=>n.role==='status');
    const visible=()=>nodes.find(n=>n['aria-hidden']==='false').all().map(n=>n.textContent).join(' ');
    const change=value=>{select.value=value;select.onchange()};
    assert.equal(summary.dataset.decision,'stop');
    assert.match(visible(),/QuickScreen.*Failed trial.*Trial 0/);
    change('supported');
    assert.equal(summary.dataset.decision,'verify');
    second.click();
    assert.equal(select.value,'unknown');
    assert.match(visible(),/Detail 1.*Trial pending.*Trial 1/);
    change('supported');
    assert.equal(summary.dataset.decision,'verify');
    assert.equal(second.children[0].textContent,'* '+missing);
    assert.match(summary.children[0].textContent,/^\*/);
    first.click();
    assert.equal(select.value,'supported');
    assert.match(visible(),/Failed trial/);
    reset.click();
    assert.equal(summary.dataset.decision,'stop');
    assert.equal(select.value,'blocked');
    assert.doesNotMatch(summary.children[0].textContent,/^\*/);
    second.click();
    assert.equal(select.value,'unknown');
    assert.equal(second['aria-pressed'],'true');
  }
});
