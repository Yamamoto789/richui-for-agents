import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {convert,offers} from '../skills/rich-ui/scripts/extensions/offers.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
const example=lang=>JSON.parse(readFileSync(new URL('../examples/decision.'+lang+'.json',import.meta.url)));
test('all five decision domains render and preserve numeric data in text',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=example(lang);
    assert.equal(doc.blocks.length,5);
    assert.match(render(doc),/function decision/);
    assert.match(summary(doc),/Harbour.*280/);
    for(const b of doc.blocks)assert.deepEqual(b.options.map(o=>o.metrics.length),[3,3,3]);
  }
});
test('decision rejects gaps, unsafe links, invalid weights and partial coordinates',()=>{
  for(const change of [b=>b.options[0].metrics.pop(),b=>b.options[0].url='javascript:alert(1)',b=>b.criteria.forEach(c=>c.weight=0),b=>b.options[0].lat=2,b=>b.criteria[1].label='USD']){
    const doc=example('en');change(doc.blocks[0]);assert.throws(()=>validate(doc));
  }
});
test('offer adapters exclude auctions and foreign currencies, preserve price scope',async()=>{
  const item={title:'Headphones',price:{value:'99',currency:'USD'},buyingOptions:['FIXED_PRICE']};
  const shop=validate(convert('ebay',{itemSummaries:[item,{...item,buyingOptions:['AUCTION']},{...item,price:{value:'10',currency:'EUR'}}]}));
  assert.equal(shop.blocks[0].options.length,1);
  assert.match(shop.description,/exclude shipping/);
  const stay=validate(convert('amadeus',{data:[{hotel:{name:'H'},offers:[{price:{currency:'USD',total:'129.55'}}]}]}));
  assert.equal(stay.blocks[0].options[0].metrics[0],129.55);
  await assert.rejects(offers({source:'ebay',query:'x',url:'https://example.org'}));
  await assert.rejects(offers({source:'amadeus',hotelIds:'XXXXXXXX',checkIn:'2027-02-31',checkOut:'2027-03-01'}));
});
