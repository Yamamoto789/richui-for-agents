import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {describe,inputSchema,schemaFor,summary,validate} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const sample=lang=>JSON.parse(readFileSync('examples/capacity.'+lang+'.json'));
// The standalone break-even block keeps its original limits without a cash schedule.
const baseline={type:'capacity',fixedCost:480,price:2,variableCost:0.8,ordersPerStore:100,currentStores:4};
const check=changes=>validate({title:'Example',blocks:[{...baseline,...changes}]},inputSchema);

test('capacity is discoverable through the existing MCP tool and returns the original inputs',()=>{
  const view=sample('zh-Hant');
  const input=[['initialize',{clientInfo:{name:'T3 Code'}}],['tools/list',{}],['tools/call',{name:'rich_ui_render',arguments:view}]]
    .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
  const [init,list,result]=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input,
    env:{...process.env,RICHUI_PRESENTATION:'rich',RICHUI_T3_DELIVERY:'html'}}).trim().split('\n').map(s=>JSON.parse(s).result);
  assert.match(init.instructions,/capacity: break-even/);
  const tool=list.tools.find(t=>t.name==='rich_ui_render');
  assert(tool.inputSchema.properties.blocks.items.properties.type.enum.includes('capacity'));
  assert.deepEqual(result.structuredContent.view,view);
  const limited=schemaFor({components:['table']});
  assert(!describe(limited).includes('capacity:'));
  assert(!limited.properties.blocks.items.properties.fixedCost);
  assert.throws(()=>validate(view,limited));
});

test('three localized summaries preserve assumptions, baseline, unknowns and source',()=>{
  for(const [lang,orders,gap] of [['en','Break-even orders','Additional stores'],['zh-Hant','損平訂單量','需新增'],['zh-Hans','盈亏平衡订单量','需新增']]){
    const view=validate(sample(lang),inputSchema),b=view.blocks[0];
    assert(Buffer.byteLength(render(view,{target:'t3'}))<256000);
    const text=()=>summary(view,true);
    for(const line of [orders+' 400',gap+' 0',b.assumption,b.source])assert(text().includes(line),line);
    b.fixedCost=600;
    assert(text().includes(gap+' 1'));
    delete b.currentStores;
    assert(text().includes(gap+' —'));
    delete b.ordersPerStore;
    delete b.currency;
    validate(view,inputSchema);
    assert(text().includes('USD')&&text().includes(orders+' 500'));
    b.variableCost=b.price;
    assert(text().includes(orders+' —'));
  }
});

test('the protocol accepts bounded numeric fields and rejects unrelated formulas',()=>{
  check({fixedCost:1e9,price:0.0001,currentStores:0});
  for(const invalid of [{fixedCost:-1},{price:1.00001},{price:null},{variableCost:'0'},{variableCost:1e9+1},
    {ordersPerStore:0},{ordersPerStore:1.1},{currentStores:-1},{currency:'usd'},{formula:'profit'},{inputs:[2]}])
    assert.throws(()=>check(invalid),JSON.stringify(invalid));
  for(const field of ['price','fixedCost','variableCost']){
    const view=sample('en');
    delete view.blocks[0][field];
    assert.throws(()=>validate(view,inputSchema));
  }
});
