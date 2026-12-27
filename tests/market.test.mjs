import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
const scripts=fileURLToPath(new URL('../skills/rich-ui/scripts/',import.meta.url));
test('Market tools are opt-in, read-only and reject invalid symbols offline',()=>{
  const input=[{method:'tools/list'},{method:'tools/call',params:{name:'rich_ui_prices',arguments:{source:'binance',symbol:'BTC&url=x'}}},{method:'ping'}]
    .map((q,id)=>JSON.stringify({jsonrpc:'2.0',id,...q})).join('\n');
  for(const flag of [[],['--market']]){
    const run=spawnSync(process.execPath,[scripts+'server.mjs',...flag],{input,encoding:'utf8'});
    // Slow extension calls can answer after a later local request.
    const replies=run.stdout.trim().split('\n').map(line=>JSON.parse(line)).sort((a,b)=>a.id-b.id);
    assert.deepEqual(replies.map(r=>r.id),[0,1,2]);
    const [list,call,ping]=replies;
    const tool=list.result.tools.find(t=>t.name==='rich_ui_prices');
    if(flag.length){
      assert.ok(tool.annotations.readOnlyHint&&tool.annotations.openWorldHint);
      assert.ok(call.result.isError);
    }else{
      assert.equal(tool,undefined);assert.equal(call.error.code,-32602);
    }
    assert.deepEqual(ping.result,{});
  }
});
test('Synthetic hourly snapshots preserve currencies, gaps, UTC and negative changes',{skip:spawnSync('python3',['--version']).error?.code==='ENOENT'},()=>{
  const run=spawnSync('python3',['-B','-c',`
import market,json
for src,sym,unit in [('binance','BTCUSDT','USDT'),('yfinance','AAPL','USD')]:
    args=market.request({'source':src,'symbol':sym.lower()})
    assert args[1]==sym
    print(json.dumps(market.view(*args,unit,[(3600,105),(7200,100)],18000)))
for bars in [[],[(0,1)],[(2,1),(1,2)],[(1,1),(2,float('nan'))]]:
    try: market.view('binance','BTCUSDT','en','USDT',bars,18000)
    except ValueError: continue
    raise AssertionError('bad series')
`],{cwd:scripts+'extensions',encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const docs=run.stdout.trim().split('\n').map(line=>validate(JSON.parse(line)));
  assert.equal(docs.length,2);
  docs.forEach((doc,i)=>{
    assert.equal(doc.blocks[1].unit,i?' USD':' USDT');
    assert.match(doc.description,/UTC.*>2h/);
    assert.equal(doc.blocks[2].rows[0][0],'1970-01-01 02:00');
    assert.match(doc.blocks[0].items[1].value,/^-5 /);
  });
});

import {binance} from '../skills/rich-ui/scripts/extensions/binance.mjs';
test('native Binance adapter validates fixed public endpoints, prices, UTC and limits', async t=>{
  const args={source:'binance',symbol:'btcusdt'};
  let rows=[[3600000,0,0,0,'12345.67'],[7200000,0,0,0,'0.00000812']];
  const mock=t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(options.redirect,'error');
    assert.ok(options.signal);
    assert.ok(['exchangeInfo?symbol=BTCUSDT','klines?symbol=BTCUSDT&interval=1h&limit=48']
      .includes(url.replace('https://data-api.binance.vision/api/v3/','')));
    return Response.json(url.includes('exchangeInfo')?{symbols:[{symbol:'BTCUSDT',status:'TRADING',quoteAsset:'USDT'}]}:rows);
  });
  await assert.rejects(binance(args,{HTTPS_PROXY:'http://example.org'}),/Proxy/);
  await assert.rejects(binance({...args,symbol:'a?url=x'},{}));
  assert.equal(mock.mock.callCount(),0);
  const doc=validate(await binance(args,{}));
  assert.match(doc.description,/Binance Spot.*UTC.*>2h/);
  assert.deepEqual(doc.blocks[2].rows[0],['1970-01-01 02:00','8.12e-06']);
  assert.match(doc.blocks[0].items[1].value,/^-12,345.67 /);
  rows.reverse(); await assert.rejects(binance(args,{}));
  rows.reverse(); rows[1][4]='10000.00';
  for(const locale of ['zh-Hans','zh-Hant']){
    const view=validate(await binance({...args,locale},{}));
    assert.equal(view.blocks[0].items[0].value,'10,000 USDT');
    assert.equal(view.locale,locale);
  }
  for(const bad of ['Infinity','0','-1','',null]){
    rows[1][4]=bad;await assert.rejects(binance(args,{}));
  }
  rows[1][4]='2';rows[1][0]=Date.now()+120000;await assert.rejects(binance(args,{}));
  rows[1][0]=rows[0][0];await assert.rejects(binance(args,{}));
  mock.mock.mockImplementation(async()=>new Response('',{status:429}));
  await assert.rejects(binance(args,{}),/rate limited/);
  mock.mock.mockImplementation(async()=>new Response('x'.repeat(270000)));
  await assert.rejects(binance(args,{}),/Oversized/);
});

test('MCP dispatches Binance with no Python installed',async t=>{
  const {loadExtensions}=await import('../skills/rich-ui/scripts/extensions/index.mjs');
  const {call}=await loadExtensions(['--market'],{annotations:{}},{});
  const saved=process.env;
  process.env={PATH:'',RICHUI_PYTHON:'/missing'};
  t.after(()=>{process.env=saved});
  t.mock.method(globalThis,'fetch',async url=>Response.json(url.includes('exchangeInfo')
    ?{symbols:[{symbol:'BTCUSDT',status:'TRADING',quoteAsset:'USDT'}]}
    :[[0,0,0,0,'12000'],[3600000,0,0,0,'11000']]));
  const {view}=await call('rich_ui_prices',{source:'binance',symbol:'BTCUSDT'});
  assert.equal(view.blocks[0].items[1].value,'-1,000 USDT');
  process.env.RICHUI_BINANCE='python';
  await assert.rejects(call('rich_ui_prices',{source:'binance',symbol:'BTCUSDT'}),/RICHUI_PYTHON/);
});
