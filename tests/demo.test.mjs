import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const read=file=>readFileSync(new URL('../examples/'+file,import.meta.url),'utf8');
const html=read('sales.html');
const dashboard=validate(JSON.parse(html.split('id="rich-data">')[1].split('</script>')[0]));
const {rows,columns}=dashboard.blocks.find(block=>block.type==='table');
const current=rows.filter(r=>r[1]>='2026-12-01');
const sum=rows=>rows.reduce((n,r)=>n+Math.round(Number(r[8])*100),0);

test('the advanced example and CSV agree on all order IDs, line amounts and dates',()=>{
  assert.equal(rows.length,307);
  assert.equal(new Set(rows.map(r=>r[0])).size,307);
  assert.equal(current.length,163);
  assert.equal(sum(current),1834900);
  assert.equal(sum(rows),3615550);
  for(const row of rows)assert.equal(+row[5]*+row[6]*(100-Number(row[7])),Math.round(100*Number(row[8])));
  const quoted=[columns,...rows].map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\n');
  assert.equal(read('sales-sample.csv').trim().replaceAll('\r\n','\n'),quoted);
  assert.doesNotMatch(html,/<script src=|<link rel=|\bfetch\(/);
});

test('all three public samples match the 21-day orders and use the built-in blocks',()=>{
  const zh=validate(JSON.parse(read('products.zh-Hant.json')));
  const en=validate(JSON.parse(read('products.en.json')));
  const chinese=zh.blocks[1].rows;
  assert.equal(chinese.length,new Set(current.map(row=>row[4])).size);
  for(const [product,count,amount] of chinese){
    const items=current.filter(row=>row[4]===product);
    assert.equal(items.length,Number(count));
    assert.equal(sum(items),Math.round(100*Number(amount)));
  }
  assert.deepEqual(en.blocks[1].rows.map(row=>row.slice(1)),chinese.map(row=>row.slice(1)));
  for(const sample of [en,zh,validate(JSON.parse(read('products.zh-Hans.json')))]){
    assert.deepEqual(sample.blocks.map(block=>block.type),['bar','table','form']);
    assert.deepEqual(sample.blocks[0].values,chinese.slice(0,5).map(row=>Number(row[2])));
    assert.ok(render(sample).includes(sample.title));
    const products=sample.blocks[1].rows;
    assert.equal(Math.max(...products.map(r=>+r[2])),Number(products[0][2]));
    assert.equal(Math.max(...products.map(r=>+r[1])),Number(products[1][1]));
    assert.deepEqual(products[0].slice(1),['21','3927.00']);
    assert.deepEqual(products[1].slice(1),['41','3163.50']);
  }
});

import {researchExample} from '../agent/research.mjs';
test('localized research conversations preserve all eight exhibits and their data',()=>{
  const original=JSON.parse(readFileSync(new URL('../examples/research.json',import.meta.url)));
  const measures=doc=>doc.blocks.map(({type,values,series,breakdown,baseline,xValues,sizes,actualCount,lower,upper})=>
    [type,values,series?.map(s=>s.values),breakdown?.map(d=>d.value),baseline,xValues,sizes,actualCount,lower,upper]);
  for(const locale of ['en','zh-Hant','zh-Hans']){
    const doc=validate(researchExample(structuredClone(original),locale));
    assert.equal(doc.locale,locale);
    assert.equal(doc.blocks.length,8);
    assert.deepEqual(measures(doc),measures(original));
    if(locale==='en')assert.doesNotMatch(JSON.stringify(doc),/\p{Script=Han}/u);
  }
});
