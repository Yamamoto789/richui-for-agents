import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {kmBetween,validate,normalizeQuotes,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {games,serp,search} from '../skills/rich-ui/scripts/extensions/search.mjs';
import {comparisonTools,dispatch} from '../skills/rich-ui/scripts/extensions/compare.mjs';
const example=(lang='en')=>JSON.parse(readFileSync(new URL('../examples/comparison.'+lang+'.json',import.meta.url)));
const bin=fileURLToPath(new URL('../integrations/install.mjs',import.meta.url));
test('quotes in all three locales distinguish final totals from unknown charges',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=validate(example(lang));
    const [stay,shop]=doc.blocks.map(normalizeQuotes);
    assert.deepEqual(stay.slice(0,3).map(x=>x.total),[288,268,292]);
    assert.equal(new Set(stay.map(q=>q.key)).size,3);
    assert.equal(stay[0].rating10,stay[1].rating10);
    assert.equal(shop[0].total,197.5);
    assert.equal(shop.at(-1).total,null);
    assert.match(summary(doc),/fees unknown/);
  }
});
test('never conflate currency, terms, conditions, IDs, source-local missing identities or dates',()=>{
  for(const b of example().blocks){
    const q=b.quotes[0];
    const fields=b.kind==='product'?['currency','policy','variant','destination','condition','model']:['currency','policy','board','room','checkIn','id','guests'];
    for(const k of fields){
      const [x,y]=normalizeQuotes({...b,quotes:[q,{...q,[k]:'different'}]});
      assert.notEqual(x.key,y.key,k);
    }
    const a={...q,id:undefined,brand:undefined,address:undefined};
    const [x,y]=normalizeQuotes({...b,quotes:[a,a]});
    assert.notEqual(x.key,y.key);
  }
});
test('reject dangerous links, impossible dates, ambiguous prices and invalid reviews',()=>{
  for(const invalid of [{url:'file:///etc/passwd'},{checkOut:'2027-02-31'},{inclusive:true},{price:-1},{discount:9000},{scale:0},{lat:100},{reviews:-1},{tax:0.001},{asOf:'today'}]){
    const doc=example();Object.assign(doc.blocks[0].quotes[0],invalid);assert.throws(()=>validate(doc));
  }
});
test('local distance handles antimeridian, remote routes disabled unless requested',async()=>{
  assert(Math.abs(kmBetween({lat:0,lon:179},{lat:0,lon:-179})-222.39)<0.01);
  const tool=comparisonTools([]).find(t=>t.name==='rich_ui_distance');
  await assert.rejects(dispatch(tool,{origin:{lat:1,lon:2},destination:{lat:1,lon:3},mode:'walk'}));
  assert.equal((await dispatch(tool,{origin:{lat:1,lon:2},destination:{lat:1,lon:2}})).straightKm,0);
});
test('multiple sellers, provisional matches, source coverage and missing credentials',async()=>{
  const game={title:'X',salePrice:'3.25',gameID:'1',dealID:'a%3D',storeID:'2'};
  const g=games([game,{...game,storeID:'3'}],[{storeID:'2',storeName:'Store A'}]);
  const [x,y]=normalizeQuotes({kind:'product',quotes:g});
  assert.equal(x.key,y.key);assert.equal(x.total,null);assert.ok(x.provisional);
  const hotels=serp({properties:[{property_token:'a',name:'Hotel A',prices:[{source:'A',total_rate:{extracted_display_price:500}},{source:'B',rate_per_night:{extracted_lowest:240}}]}]},{kind:'hotel',checkIn:'2027-03-01',checkOut:'2027-03-03'});
  const qs=normalizeQuotes({kind:'hotel',quotes:hotels});
  assert.deepEqual(qs.map(q=>q.listed),[500,480]);assert.equal(qs[0].key,qs[1].key);
  assert.equal(serp({shopping_results:[{title:'A',source:'B',extracted_price:9,product_link:'javascript:alert(0)'}]},{kind:'product'})[0].url,undefined);
  await assert.rejects(search({kind:'hotel',query:'test',providers:['shopping']}));
});
test('separate process sessions restore named lists and historical observations under isolated HOME',t=>{
  const home=mkdtempSync(join(tmpdir(),'richui-history-'));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  function invoke(name,args,flags=['--library']){
    const input=JSON.stringify({id:1,jsonrpc:'2.0',method:'tools/call',params:{name:'rich_ui_'+name,arguments:args}});
    return JSON.parse(execFileSync(process.execPath,[bin,...flags],{input,encoding:'utf8',env:{...process.env,HOME:home},timeout:5000}));
  }
  const q=example().blocks[1].quotes[0],comparison={kind:'product',quotes:[q]};
  const list=(action,c)=>invoke('shortlist',{action,comparison:c,name:'A'}).result;
  assert.equal(invoke('shortlist',{action:'list'},[]).error.code,-32602);
  assert.equal(invoke('compare',comparison,['--compare']).result.structuredContent.view.blocks[0].quotes.length,1);
  assert.equal(invoke('normalize',comparison).result.structuredContent.quotes[0].total,197.5);
  list('save',comparison);
  assert.deepEqual(list('get').structuredContent.view.blocks[0].quotes,[q]);
  list('remove');assert.ok(list('get').isError);
  const history=(action,c)=>invoke('price_history',{action,comparison:c,name:'X'}).result;
  history('record',comparison);
  assert.ok(history('record',comparison).isError);
  q.asOf='2026-12-27T00:00:00Z';q.price=141;
  history('record',comparison);
  assert.deepEqual(history('get').structuredContent.view.blocks[0].values,[197.5,149.5]);
  q.currency='AUD';assert.ok(history('record',comparison).isError);
  history('clear');assert.ok(history('get').isError);
});
