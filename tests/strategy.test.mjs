import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {validate,summary,resolveTheme,inputSchema,schemaFor,describe} from '../skills/rich-ui/scripts/spec.mjs';
const read=lang=>JSON.parse(readFileSync('examples/strategy.'+lang+'.json'));
const [portfolio,canvas,scenario]=read('en').blocks;
const check=(...blocks)=>validate({title:'Example',blocks},inputSchema);

test('strategy perspectives work in three languages with a complete text fallback',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=validate(read(lang),inputSchema);
    assert.equal(resolveTheme({...doc,theme:'auto'}),'consulting');
    for(const b of doc.blocks.filter(b=>b.nodes)){
      assert(summary(doc,true).includes(b.why));
      for(const n of b.nodes)assert(summary(doc,true).includes(n.label));
    }
    assert(render(doc,{target:'t3'}).length<256000);
  }
  const guide=readFileSync('skills/rich-ui/frameworks.md','utf8');
  check(JSON.parse(guide.split('```json')[1].split('```')[0]).blocks[0]);
  const extra=guide.split('```jsonl')[1].split('```')[0].trim().split('\n').map(s=>JSON.parse(s));
  assert.equal(extra.length,9);
  for(const b of extra)assert(summary(check(b),true).includes(b.framework));
  const limited=schemaFor({components:['table']});
  assert(!describe(limited).includes('BCG'));
  assert(!limited.properties.blocks.items.properties.nodes);
  assert.throws(()=>validate(read('en'),limited));
});
test('reject unsupported strategy assumptions and malformed relationships',()=>{
  const [a]=portfolio.nodes;
  for(const b of [
    {...portfolio,nodes:[{...a,rival:0}]},{...portfolio,nodes:[{...a,rival:70}]},
    {...portfolio,cuts:[0,1]},{...portfolio,nodes:[a,a]},
    {...canvas,nodes:canvas.nodes.slice(0,2)},
    {type:'tree',nodes:[{label:'X'},{label:'Y',parent:'Z'}]},
    {type:'funnel',nodes:[{label:'X',value:1},{label:'Y',value:3}]},
    {type:'scorecard',headings:['A','B'],nodes:[{label:'X',cells:['C']}]},
    {...scenario,formula:'eval'},{...scenario,formula:'profit'},
    {...scenario,nodes:[{label:'Missing'}]},
    {...scenario,nodes:[{label:'Too many',inputs:[1,2,3]}]}
  ])assert.throws(()=>check(b));
  assert.throws(()=>check(canvas,canvas),/distinct perspective/);
  check({...scenario,nodes:[{label:'Unknown',inputs:[]}]});
  const untrusted={type:'canvas',nodes:[{label:'</script><script>bad()</script>',detail:'<img onerror=alert(1)>'}]};
  assert(!render(check(untrusted)).includes('<script>bad()'));
});

test('critical advice survives 2048-byte MCP descriptions in every presentation mode',()=>{
  for(const mode of ['auto','rich','minimal','explicit']){
    const header=Buffer.from(describe(inputSchema,mode)).subarray(0,2048).toString();
    for(const rule of ['Never invent metrics','Select a framework','Never invent scores, shares or costs','Ask for both shares if missing.'])
      assert(header.includes(rule),mode+' missing '+rule);
  }
});
test('localized portfolio names require raw shares and a left-hand high share axis',()=>{
  for(const framework of ['BCG','ＢＣＧ 矩陣','BCG矩阵','波士頓矩陣','波士顿矩阵','Boston Matrix','BCG Growth-Share Matrix']){
    const b={...portfolio,framework};delete b.frameworkId;
    check(b);
    assert.throws(()=>check({...b,nodes:[{label:'A',x:1.8,y:16}]}),/rival/);
    assert.throws(()=>check({...b,reverseX:false}),/BCG/);
  }
  const generic={...portfolio,framework:'Impact',nodes:[{label:'A',x:1.8,y:16}]};delete generic.frameworkId;check(generic);
});

test('framework ID carries the rule across custom names without weakening validation',()=>{
  const custom={...portfolio,frameworkId:'bcg',framework:'產品組合'};
  check(custom);
  assert.throws(()=>check({...custom,nodes:[{label:'A',x:36,y:16}]}),/rival/);
  assert.throws(()=>check({...custom,frameworkId:'ansoff'}),/incompatible/);
  assert.throws(()=>check({...scenario,frameworkId:'break-even'}),/breakEven/);
  assert.throws(()=>check({...scenario,frameworkId:'ltv-cac'}),/ratio/);
  const ids=inputSchema.properties.blocks.items.properties.frameworkId.enum;
  assert.equal(ids.length,12);
  assert.deepEqual(schemaFor({components:['quadrant']}).properties.blocks.items.properties.frameworkId.enum,['bcg']);
  assert(!schemaFor({components:['line']}).properties.blocks.items.properties.frameworkId);
  for(const mode of ['auto','rich','minimal','explicit']){
    const s=describe(inputSchema,mode);
    assert(Buffer.byteLength(s)<=2048);
    assert(s.includes('richui://guide/components'));
    assert(describe(inputSchema,mode,true).includes('Quadrant: axes'));
  }
});

test('data flows preserve incoming connections, containment and text fallback',()=>{
  const doc=JSON.parse(readFileSync('examples/pipeline.json'));
  const [b]=doc.blocks;
  const pipeline=validate(doc,inputSchema);
  assert.equal(resolveTheme(pipeline),'engineering');
  for(const full of [true,false]){
    const text=summary(pipeline,full);
    assert.doesNotMatch(text,/\[object Object\]/);
    for(const n of b.nodes){
      if(n.via)assert(text.includes(n.via));
      for(const m of n.modules||[])assert(text.includes(m.label)&&text.includes(m.detail));
    }
  }
  assert.ok(schemaFor({components:['process']}).properties.blocks.items.properties.nodes.items.properties.via);
  assert.ok(!schemaFor({components:['tree']}).properties.blocks.items.properties.nodes.items.properties.modules);
  const first=extra=>check({type:'process',nodes:[{label:'Input',...extra}]});
  assert.throws(()=>first({via:'JSON'}),/first step/);
  assert.throws(()=>first({modules:[{label:'A'},{label:' A'}]}),/duplicate module/);
  assert.throws(()=>first({modules:[]}),/items/);
  assert.throws(()=>check({type:'canvas',nodes:[b.nodes[2]]}),/does not apply/);
  const hostile=first({modules:[{label:'</script><b>unsafe</b>'}]});
  assert(!render(hostile).includes('</script><b>unsafe</b>'));
});

test('explicit process links preserve branches, loops, conditions and nested groups',()=>{
  const doc=JSON.parse(readFileSync('examples/network.json'));
  const [b]=doc.blocks;
  assert.equal(resolveTheme(check(b)),'engineering');
  for(const full of [true,false]){
    const text=summary(doc,full);
    for(const {from,to,label} of b.edges){
      assert(text.includes(from+' → '+to));
      if(label)assert(text.includes(label));
    }
    assert(text.includes('Validate time'));
  }
  assert(!schemaFor({components:['tree']}).properties.blocks.items.properties.edges);
  assert.throws(()=>check({...b,type:'relationship',center:'X'}),/does not apply/);
  for(const e of [{from:'Unknown',to:'Gateway'},{from:'Devices',to:'Devices'},b.edges[0]])
    assert.throws(()=>check({...b,edges:[...b.edges,e]}),/edge|link/);
  check({...b,edges:[...b.edges,{from:'Display',to:'Gateway',label:'Retry'}]});
  assert.throws(()=>check({...b,nodes:b.nodes.map((n,i)=>i===1?{...n,via:'wrong'}:n)}),/via/);
  assert.throws(()=>check({...b,edges:Array(73).fill(b.edges[0])}),/items/);
  for(const mode of ['auto','rich']){
    const desc=describe(inputSchema,mode);
    assert.match(desc,/each section.*ASCII/);
    assert.match(desc,/edges.*from,to/);
  }
});
