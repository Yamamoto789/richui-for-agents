// Test the archive outside the source checkout. Emit only pack metadata on stdout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,existsSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const run=(bin,args,opts={})=>execFileSync(bin,args,{encoding:'utf8',timeout:60000,...opts});
const [tar]=JSON.parse(run('npm',['pack','--ignore-scripts','--json','--pack-destination','dist']));
assert.deepEqual(tar.files.map(f=>f.path).sort(),JSON.parse(readFileSync('integrations/npm-files.json')));
assert(tar.size<=200000,'Package exceeds 200 kB: '+tar.size);
const home=mkdtempSync(join(tmpdir(),'richui-check-'));
try{
  run('tar',['-xzf','dist/'+tar.filename,'-C',home]);
  const cwd=join(home,'package');
  const env={...process.env,HOME:home,USERPROFILE:home,npm_config_cache:join(home,'cache')};
  for(const name of ['CODEX_HOME','CLAUDE_CONFIG_DIR','OPENCODE_CONFIG_DIR'])delete env[name];
  const options={cwd,env};
  const clean=join(home,'first install');
  mkdirSync(clean);
  const isolated={cwd,env:{...env,HOME:clean,USERPROFILE:clean,PATH:''}};
  const wizard=(...args)=>run(process.execPath,['integrations/install.mjs',...args],isolated);
  assert.match(wizard('install','--agents=codex,claude','--proactive','--updates=offline','--yes'),/MCP render passed/);
  wizard('disconnect','--agents=codex,claude','--yes');
  assert(!existsSync(join(clean,'.claude.json')));
  wizard('uninstall');
  const pkg=JSON.parse(readFileSync(join(cwd,'package.json')));
  const license=readFileSync('LICENSE');
  assert.equal(pkg.license,'SEE LICENSE IN LICENSE');
  for(const path of ['LICENSE','skills/rich-ui/LICENSE'])assert.deepEqual(readFileSync(join(cwd,path)),license);
  assert.deepEqual(tar.bundled,[]);
  const desktop=execFileSync(process.execPath,['--input-type=module','-e',
    "import {desktopBundle} from './integrations/desktop.mjs'; process.stdout.write(desktopBundle())"],options);
  assert.deepEqual(desktop,readFileSync('dist/richui.mcpb'));
  for(const key of ['dependencies','optionalDependencies','peerDependencies'])assert.equal(Object.keys(pkg[key]||{}).length,0);
  assert.match(run('npm',['run','demo'],options),/<html/);
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const input=readFileSync(join(cwd,'examples/products.'+lang+'.json'));
    assert.match(run(process.execPath,['skills/rich-ui/scripts/render.mjs'],{...options,input}),/<html/);
  }
  for(const command of ['setup','doctor','link-skill','uninstall'])run(process.execPath,['integrations/install.mjs',command],options);
  // Test the released single-file launcher with isolated, disposable instructions.
  const agent=join(home,'.codex');
  mkdirSync(agent,{recursive:true});
  const rules=join(agent,'AGENTS.md');
  writeFileSync(rules,'Preserve me');
  run(process.execPath,['integrations/install.mjs','setup','--proactive=codex','--presentation','rich'],options);
  const launcher=join(home,'.richui','launcher.mjs');
  assert.match(run(process.execPath,[launcher,'doctor','--proactive'],options),/"codex": "managed"/);
  run(process.execPath,[launcher,'uninstall'],options);
  assert.equal(readFileSync(rules,'utf8'),'Preserve me');
  run(process.execPath,['install-skill.mjs','--install'],options);
  const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{
    name:'rich_ui_render',arguments:JSON.parse(readFileSync(join(cwd,'examples/report.json')))}});
  const entries=[join(home,'.agents/skills/rich-ui/scripts/server.mjs')];
  for(const [bundle,entry] of [['richui.mcpb','server'],['richui-antigravity.zip','skills/rich-ui'],['richui-business.zip','skills/rich-ui']]){
    const dir=join(home,bundle);
    run('unzip',['-q','dist/'+bundle,'-d',dir]);
    for(const path of ['LICENSE',join(entry,'LICENSE')])assert.deepEqual(readFileSync(join(dir,path)),license);
    for(const file of ['SKILL.md','agents/openai.yaml']){
      assert.ok(existsSync(join(cwd,'skills/rich-ui',file)));
      assert.equal(existsSync(join(dir,entry,file)),entry!=='server');
    }
    entries.push(join(dir,entry,'scripts/server.mjs'));
  }
  for(const entry of entries){
    const discover=JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list'});
    const probe=JSON.parse(run(process.execPath,[entry,'--presentation','rich'],{cwd:home,env:{...env,PATH:''},input:discover}));
    assert.match(probe.result.tools[0].description,/^RichUI presentation: rich/);
    const types=probe.result.tools[0].inputSchema.properties.blocks.items.properties.type.enum;
    assert.equal(types.includes('brief'),entry.includes('richui-business.zip'));
    const result=JSON.parse(run(process.execPath,[entry],{cwd:home,env:{...env,PATH:''},input})).result;
    assert.deepEqual(result.structuredContent.view,JSON.parse(input).params.arguments);
  }
  run(process.execPath,['tests/interop.mjs',join(cwd,'integrations/install.mjs')],{env,stdio:['ignore',2,2]});
  console.log(JSON.stringify(tar));
}finally{rmSync(home,{recursive:true,force:true})}
