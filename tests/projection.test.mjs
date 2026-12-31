import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {summary,validate,inputSchema,schemaFor} from '../skills/rich-ui/scripts/spec.mjs';
const read=(lang='en')=>JSON.parse(readFileSync('examples/capacity.'+lang+'.json'));
const check=block=>validate({title:'Test',blocks:[block]},inputSchema);

test('projections validate supplied rates even after a missing step, precision and time labels',()=>{
  const [b]=read().blocks;
  const {cash,demand}=b;
  for(const rate of [-1,100.01,1.001,null,'10']){
    assert.throws(()=>check({...b,demand:{base:20,steps:[{label:'Missing'},{label:'Invalid',rate}]}}));
  }
  for(const fields of [{delay:1.5},{delay:13},{opening:0.00001},{reserve:-1},{months:[]},
    {months:[{label:'Jan',orders:0,extraIn:-1}]},{months:[{label:'Jan',orders:0,extraOut:null}]},
    {months:[cash.months[0],cash.months[0]]},{months:[{label:'Feb'}]}])
    assert.throws(()=>check({...b,cash:{...cash,...fields}}));
  assert.throws(()=>check({...b,price:1e6+1}));
  assert.throws(()=>check({...b,demand:{...demand,steps:[demand.steps[0],demand.steps[0]]}}));
  assert.throws(()=>check({type:'bar',labels:['A'],values:[1],cash}));
  assert(!schemaFor({components:['table']}).properties.blocks.items.properties.demand);
  delete b.cash;
  check({...b,price:1e9});
  delete b.demand.steps[0].rate;
  assert.match(summary(check(b),true),/10% · —/);
});

test('localized fallback preserves forecasts, unknowns and original evidence',()=>{
  for(const lang of ['zh-Hant','zh-Hans','en']){
    const doc=read(lang),b=doc.blocks[0];
    b.fixedCost=600;
    b.cash.delay=1;
    b.demand.steps[0].source='Synthetic survey';
    const text=summary(validate(doc,inputSchema),true);
    for(const part of ['Synthetic survey',b.demand.steps[1].assumption,'-160','460','800',b.cash.months[0].label,b.source])assert(text.includes(part),part);
    assert(text.includes('400 / 0 / 920 / 80'));
  }
});

test('six business frameworks require the intended dimensions without changing legacy views',()=>{
  for(const [frameworkId,type,count] of [['seven-domains','scorecard',7],['five-anchors','scorecard',5],['timmons','canvas',3],
    ['value-net','relationship',4],['pestel','canvas',6],['vrin','scorecard',1]]){
    const b={type,frameworkId,nodes:Array.from({length:count},(_,i)=>({label:'Dimension '+i,detail:'Unknown'}))};
    if(type==='relationship')b.center='Store';
    if(type==='scorecard'){
      b.headings=frameworkId==='vrin'?['V','R','I','N']:['Evidence'];
      for(const node of b.nodes)node.cells=b.headings.map(()=>'Unknown');
    }
    check(b);
    if(frameworkId==='vrin'){b.headings.pop();b.nodes[0].cells.pop()}
    else b.nodes.pop();
    assert.throws(()=>check(b));
    delete b.frameworkId;
    check(b);
  }
});

test('MCP business guide teaches accepted fields and distinguishes estimates from receipts',()=>{
  const req=[['initialize',{}],['resources/read',{uri:'richui://guide/business'}],
    ['tools/call',{name:'rich_ui_render',arguments:read()}]];
  const input=req.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
  const [,guide,result]=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input})
    .trim().split('\n').map(s=>JSON.parse(s).result);
  assert.deepEqual(result.structuredContent.view,read());
  const text=guide.contents[0].text;
  for(const id of inputSchema.properties.blocks.items.properties.frameworkId.enum)assert(text.includes(id),id);
  for(const key of ['extraIn','extraOut','demand','delay','reserve','Exhibit 5.3'])assert(text.includes(key));
});
