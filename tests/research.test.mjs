import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {validate,inputSchema,summary,resolveTheme,schemaFor} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
const view=JSON.parse(readFileSync(new URL('../examples/research.json',import.meta.url)));
test('research exhibits round trip through core MCP, text and offline output',()=>{
  const input=JSON.stringify({id:1,jsonrpc:'2.0',method:'tools/call',params:{name:'rich_ui_render',arguments:view}});
  const r=spawnSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input});
  assert.deepEqual(JSON.parse(r.stdout).result.structuredContent.view,view);
  assert.equal(resolveTheme({...view,theme:'auto'}),'research');
  assert.equal(validate(view,inputSchema),view);
  const html=render(view);
  assert.deepEqual(JSON.parse(html.split('id="rich-data">')[1].split('</script>')[0]),view);
  for(const value of ['451.8','52.5','390','514','官網','37.8'])assert.ok(summary(view,true).includes(value));
  for(const block of view.blocks){
    const v={title:'Test',blocks:[block]};
    validate(v,schemaFor({components:[block.type]}));
    assert.throws(()=>validate(v,schemaFor({components:['table']})));
  }
});
test('reject misaligned, invalid and ambiguous analytical inputs',()=>{
  for(const [index,patch] of [[0,{breakdown:[{name:'a',value:0}]}],[1,{labels:['a'],values:[1]}],
    [2,{baseline:NaN}],[3,{series:[{name:'negative',values:[1,-2,3]}]}],
    [4,{series:[{name:'a',values:[0]}]}],[5,{series:Array(2).fill({name:'x',values:[1,2,3]})}],
    [6,{sizes:[1,0,1]}],[6,{xValues:[1]}],[7,{actualCount:1.5}],[7,{lower:[1,1,1,1,1,500]}],[7,{upper:[1]}]]){
    assert.throws(()=>validate({title:'Invalid',blocks:[{...view.blocks[index],...patch}]},inputSchema));
  }
});
