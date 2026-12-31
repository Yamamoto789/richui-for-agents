import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ventureExample} from '../examples/venture.mjs';
import {validate,summary,inputSchema,schemaFor} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
const [review,forecast]=ventureExample('en').blocks;
const check=b=>validate({title:'Route',locale:'en',blocks:[b]},inputSchema);
const text=b=>summary(check(b),true);
const signed={type:'investment',initial:100,flows:[-20,70,100],rate:0,source:'Trial',period:'Month'};

test('venture and DCF use supplied evidence, method and source in three languages',()=>{
  for(const locale of ['en','zh-Hant','zh-Hans']){
    const doc=ventureExample(locale),[v,f]=doc.blocks;
    const s=summary(validate(doc,inputSchema),true);
    for(const c of v.checks)for(const field of ['method','label','source','detail','action','assumption'])
      if(c[field])assert(s.includes(c[field]),field);
    for(const line of [f.source,f.assumption,f.why,'NPV -856.5','IRR 5.37%','3 / 4470 /'])assert(s.includes(line),line);
    assert(Buffer.byteLength(render(doc,{target:'t3'}))<256000);
    f.operating.margin=40;
    assert(summary(doc,true).includes('NPV 1870.77'));
  }
});

test('unsourced findings, duplicate labels and unknown statuses cannot become evidence',()=>{
  const [q]=review.checks;
  for(const status of ['supported','blocked','passed']){
    const item={...q,status};
    if(status!=='passed')delete item.source;
    assert.throws(()=>check({...review,checks:[item]}));
  }
  assert.throws(()=>check({...review,checks:[q,{...q,label:q.label+' '}]}));
  assert.throws(()=>check({...review,checks:[{...q,method:'other'}]}));
  assert.throws(()=>check({...review,checks:[{...q,action:' '}]}));
  assert.throws(()=>validate(ventureExample(),schemaFor({components:['capacity']})));
  assert(!schemaFor({components:['venture']}).properties.blocks.items.properties.flows);
});

test('cash models reject conflicting projections, overflows, invalid periods and incorrect precision',()=>{
  for(const f of [{initial:0},{flows:[]},{flows:[1.001]},{flows:Array(25).fill(1)},{period:' '},{currency:'usd'},{rate:101},{operating:forecast.operating}])
    assert.throws(()=>check({...signed,...f}));
  const {flows,...neither}=signed;
  assert.throws(()=>check(neither));
  for(const fields of [{margin:101},{growth:-101},{revenue:-1},{overhead:1.001},{periods:25},{growth:100,revenue:1e9,periods:4}])
    assert.throws(()=>check({...forecast,operating:{...forecast.operating,...fields}}));
  assert.match(text(signed),/Peak funding 120/);
  assert.match(text({...signed,flows:[230,-132]}),/IRR May be ambiguous/);
  assert.match(text({...signed,flows:[-10,0]}),/IRR No root/);
  assert.match(text({...forecast,operating:{...forecast.operating,revenue:1.05,growth:-100,margin:10,overhead:0}}),/1 \/ 0.11 .*\n2 \/ 0 /);
});

test('real stdio service advertises both components and preserves a mixed review',()=>{
  const view=ventureExample('zh-Hant');
  const input=[['initialize',{clientInfo:{name:'T3 Code'}}],['tools/list',{}],['tools/call',{name:'rich_ui_render',arguments:view}]]
    .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
  const [init,list,result]=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input,
    env:{...process.env,RICHUI_PRESENTATION:'rich',RICHUI_T3_DELIVERY:'html'}}).trim().split('\n').map(s=>JSON.parse(s).result);
  for(const type of ['venture','investment']){
    assert(init.instructions.includes(type));
    assert(list.tools[0].inputSchema.properties.blocks.items.properties.type.enum.includes(type));
  }
  assert.deepEqual(result.structuredContent.view,view);
});
