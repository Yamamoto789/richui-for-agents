import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const pkg=read('package.json'),registry=read('server.json');
test('registry metadata matches npm package and installers',()=>{
  assert.equal(pkg.mcpName,registry.name);
  assert.equal(registry.name, "io.github."+new URL(registry.repository.url).pathname.slice(1));
  assert.equal(pkg.name,registry.packages[0].identifier);
  assert.equal(registry.packages[0].transport.type,'stdio');
  for(const entry of [registry,registry.packages[0],read('integrations/claude/manifest.json'),read('integrations/antigravity/plugin.json')]){
    assert.equal(entry.version,pkg.version);
  }
});
test('npm executable starts a clean stdio session by default',()=>{
  const bin=fileURLToPath(new URL('../'+pkg.bin[pkg.name],import.meta.url));
  const input=['initialize','tools/list'].map((method,id)=>JSON.stringify({jsonrpc:'2.0',method,id,params:{}})).join('\n')+'\n';
  const proc=spawnSync(process.execPath,[bin],{input,encoding:'utf8',timeout:5000});
  assert.equal(proc.status,0,proc.stderr);
  const [init,list]=proc.stdout.trim().split('\n').map(line=>JSON.parse(line).result);
  assert.equal(init.serverInfo.version,pkg.version);
  assert.deepEqual(list.tools.map(t=>t.name),['rich_ui_render']);
});
