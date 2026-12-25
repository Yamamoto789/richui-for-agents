import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
for(const [file,lang] of [['README.md','en'],['README.zh-Hant.md','zh-Hant'],['README.zh-Hans.md','zh-Hans']]){
  test(file+' links and JSON examples',()=>{
    const body=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    for(const [,target] of body.matchAll(/\]\(([^)]+)\)/g)){
      if(target.startsWith('https://'))continue;
      assert.ok(existsSync(new URL('../'+target,import.meta.url)),target);
    }
    assert.ok(body.includes('assets/components.'+lang+'.png'));
    const [sample,config]=Array.from(body.matchAll(/```json\n([\s\S]*?)\n```/g),m=>JSON.parse(m[1]));
    assert.equal(validate(sample).locale,lang);
    assert.ok(config.mcpServers['rich-ui'].args[0].endsWith('/server.mjs'));
  });
}
