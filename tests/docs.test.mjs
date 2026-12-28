import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {validate,inputSchema,extendedSchema} from '../skills/rich-ui/scripts/spec.mjs';
for(const [file,lang] of [['README.md','en'],['README.zh-Hant.md','zh-Hant'],['README.zh-Hans.md','zh-Hans']]){
  test(file+' registry links and agent setup',()=>{
    const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
    const {name,version,mcpName}=JSON.parse(read('package.json'));
    const body=read(file);
    const guide=read('docs/agents.'+lang+'.md');
    assert.ok(body.includes('](https://www.npmjs.com/package/'+name+')'));
    assert.ok(body.includes('](https://registry.modelcontextprotocol.io/v0.1/servers/'+encodeURIComponent(mcpName)+'/versions/latest)'));
    assert.ok(body.includes('](#clients)') && body.includes('<a id="clients"></a>'));
    const spec=name+'@'+version;
    assert.ok(body.includes('npx -y '+name+'@latest'));
    assert.ok(body.includes('/releases/tag/v'+version+')'));
    for(const [,label] of body.matchAll(/RichUI v?(\d+\.\d+(?:\.\d+)?)/g)){
      assert.equal(label,version,'Outdated RichUI version in '+file);
    }
    for(const schema of [inputSchema,extendedSchema]){
      const types=schema.properties.blocks.items.properties.type.enum;
      assert.ok(body.includes('**'+types.length+' '),'Missing component count in '+file);
      for(const type of types)assert.ok(body.includes('`'+type+'`'),'Missing '+type+' in '+file);
    }
    for(const action of ['detect','install claude-code','install claude-desktop','install antigravity']){
      const command='npx -y '+spec+' '+action;
      assert.ok(body.includes(command) && guide.includes(command),command);
    }
    const config=JSON.parse(guide.match(/```json\n([\s\S]*?)\n```/)[1]);
    assert.deepEqual(config.mcpServers['rich-ui'],{command:'npx',args:['-y',spec]});
  });
  test(file+' links and JSON examples',()=>{
    const body=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    for(const [,target] of body.matchAll(/\]\(([^)]+)\)/g)){
      if(target.startsWith('https://'))continue;
      assert.ok(existsSync(new URL('../'+target,import.meta.url)),target);
    }
    for(const image of ['components','learning','consulting','engineering','research'])assert.ok(body.includes('assets/'+image+'.'+lang+'.png'));
    const [sample,config]=Array.from(body.matchAll(/```json\n([\s\S]*?)\n```/g),m=>JSON.parse(m[1]));
    assert.equal(validate(sample).locale,lang);
    assert.ok(config.mcpServers['rich-ui'].args[0].endsWith('/server.mjs'));
  });
}

test('lightweight distribution keeps every local README download and command input',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const files=new Set(JSON.parse(read('integrations/npm-files.json')));
  for(const file of ['README.md','README.zh-Hant.md','README.zh-Hans.md']){
    const body=read(file);
    for(const [,path] of body.matchAll(/\]\(([^)#]+)\)/g)){
      if(!path.startsWith('https://'))assert.ok(files.has(path),path);
    }
    for(const [,path] of body.matchAll(/< (examples\/products\.\S+\.json)/g))assert.ok(files.has(path),path);
  }
});
