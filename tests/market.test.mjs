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
    const [list,call,ping]=run.stdout.trim().split('\n').map(line=>JSON.parse(line));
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
test('Synthetic hourly snapshots preserve currencies, gaps, UTC and negative changes',()=>{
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
