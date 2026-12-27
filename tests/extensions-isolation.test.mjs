import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadExtensions} from '../skills/rich-ui/scripts/extensions/index.mjs';
import {environment} from '../skills/rich-ui/scripts/extensions/worker.mjs';
import {inputSchema} from '../skills/rich-ui/scripts/spec.mjs';
const tool={inputSchema,annotations:{}};
test('each operation receives only its own provider keys and no Node injection settings',()=>{
  const env={RICHUI_EBAY_TOKEN:'e',RICHUI_SERPAPI_KEY:'s',RICHUI_AMADEUS_TOKEN:'a',
    NODE_OPTIONS:'x',GITHUB_TOKEN:'g',HOME:'h',RICHUI_PYTHON:'p',HTTPS_PROXY:'proxy'};
  assert.deepEqual(environment('search',{providers:['hotels','amadeus']},env),
    {HTTPS_PROXY:'proxy',RICHUI_SERPAPI_KEY:'s',RICHUI_AMADEUS_TOKEN:'a'});
  assert.deepEqual(environment('offers',{source:'ebay'},env),{HTTPS_PROXY:'proxy',RICHUI_EBAY_TOKEN:'e'});
  assert.deepEqual(environment('shortlist',{},env),{HOME:'h'});
  assert.deepEqual(environment('prices',{},env),{HOME:'h',RICHUI_PYTHON:'p',HTTPS_PROXY:'proxy'});
});
test('disabled extensions remain unavailable to internal dispatch',async()=>{
  const ext=await loadExtensions(['--compare'],tool,{},true);
  for(const key of ['prices','shortlist','offers','check_update','status','search'])
    await assert.rejects(ext.call('rich_ui_'+key,{}),/not enabled/);
});
test('worker preserves results, input validation and parent rate limits without network',async()=>{
  const ext=await loadExtensions(['--routes'],tool,{},true);
  const args={origin:{lat:40,lon:10},destination:{lat:40,lon:10},mode:'straight'};
  assert.equal((await ext.call('rich_ui_distance',args)).straightKm,0);
  const bad={...args,origin:null,mode:'walk'};
  const first=assert.rejects(ext.call('rich_ui_distance',bad),/Missing object/);
  await assert.rejects(ext.call('rich_ui_distance',bad),/wait between/);
  await first;
});
