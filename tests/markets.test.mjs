import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate,summary,inputSchema,schemaFor,resolveTheme} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const load=lang=>JSON.parse(readFileSync(new URL('../examples/markets.'+lang+'.json',import.meta.url)));
const [ohlc,band,dd,vol,curve,grid,table]=load('en').blocks;
const run=(...blocks)=>validate({title:'Portfolio',blocks},inputSchema);
test('market research works in core, offline, text and T3',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=validate(load(lang),inputSchema);
    assert.equal(resolveTheme({...doc,theme:'auto'}),'research');
    const fallback=summary(doc,true);
    for(const value of ['close','volume',doc.blocks[0].events[1].detail,'-10.09','3.72','-0.48','112'])assert.ok(fallback.includes(value),value);
    const html=render(doc,{target:'t3'});
    assert.doesNotMatch(html,/<script src|\d(?:[lsd]?vh|vb|vmin|vmax)\b/i);
    assert.equal(doc.blocks[0].values.at(-1)/doc.blocks[0].values[0],1.12);
  }
});
test('market and comparison use separate kinds, even under extended rendering',()=>{
  const kinds=(components,extended)=>schemaFor({components,extended}).properties.blocks.items.properties.kind.enum;
  assert.ok(!kinds(['market']).includes('hotel'));
  assert.deepEqual(kinds(['comparison'],true),['product','hotel']);
  for(const block of [{...ohlc,kind:'hotel'},{type:'comparison',kind:'price',quotes:[{title:'x',source:'y',currency:'USD',price:1,inclusive:true}]}]){
    assert.throws(()=>validate({title:'x',blocks:[block]}));
  }
});
test('validate aligned data, event indices, OHLC, risk, bands and formatted columns',()=>{
  const wrong=[{...ohlc,open:undefined},{...ohlc,high:ohlc.low},{...ohlc,low:[1]}, {...ohlc,volume:dd.values},
    {...ohlc,events:[{index:20,label:'A'}]},{...ohlc,events:[{index:.5,label:'A'}]},
    {...band,lower:band.upper.map(v=>v+1)},{...dd,values:vol.values},{...vol,values:dd.values},
    {...curve,open:curve.values},{...curve,format:{digits:9}},{...curve,format:{currency:'$$$'}},
    {...grid,series:grid.series.slice(1)},{...table,columnFormat:[{}]},{...table,columnFormat:table.columns.map(()=>({digits:1}))}];
  for(const block of wrong)assert.throws(()=>run(block));
  assert.throws(()=>run(ohlc,{...dd,labels:[...dd.labels].reverse()}),/identical/);
  run({...band,values:band.upper.map(v=>v+1)});
  for(const x of [0,1.01,-1.4]){
    const m=structuredClone(grid);m.series[0].values[1]=x;
    assert.throws(()=>run(m));
  }
  const long={type:'market',kind:'price',labels:Array.from({length:240},(_,i)=>String(i)),values:Array(240).fill(3)};
  run(long);
  assert.throws(()=>run({type:'line',labels:long.labels,values:long.values}),/60 labels/);
  assert.throws(()=>run({...long,labels:long.labels.concat('240'),values:long.values.concat(3)}));
});
