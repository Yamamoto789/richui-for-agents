import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as fs from 'node:fs';

const cli=fileURLToPath(new URL('../integrations/install.mjs',import.meta.url));
function fixture(t){
  const home=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'RichUI 測試 ')));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const at=f=>join(home,f);
  const env={HOME:home,USERPROFILE:home,APPDATA:at('AppData/Roaming'),PATH:'',SystemRoot:process.env.SystemRoot};
  function run(...args){
    const {status,stdout,stderr}=spawnSync(process.execPath,[cli,...args],{cwd:home,env,encoding:'utf8',timeout:60000});
    return {status,out:stdout+stderr};
  }
  function ok(...args){
    const {status,out}=run(...args);
    assert.equal(status,0,out);
    return out;
  }
  const read=f=>fs.readFileSync(at(f),'utf8');
  const save=(f,data)=>{fs.mkdirSync(dirname(at(f)),{recursive:true});fs.writeFileSync(at(f),data)};
  return {home,at,env,ok,run,read,save};
}
const both='--agents=codex,claude';
test('wizard previews and noninteractive help never write, refuse ambiguous consent',t=>{
  const {home,ok,run}=fixture(t);
  assert.match(ok('install'),/No changes/);
  assert.match(ok('install',both,'--dry-run','--proactive'),/AGENTS.md/);
  assert.match(ok('install','--agents=t3,antigravity','--dry-run'),/T3 MCP settings/);
  for(const flags of [['--yes'],['--agents=codex,codex'],[both,'--yes','--dry-run'],[both,'--updates=beta'],['--agents=t3','--proactive'],['--agents=constructor'],[both,'--presentation=bad']]){
    assert.equal(run('install',...flags).status,1);
  }
  assert.deepEqual(fs.readdirSync(home),[]);
});
test('client registrations, shared links, instructions and disconnect round trip',t=>{
  const {at,ok,read,save}=fixture(t);
  const original='{\n  "mcpServers": {"other":{"args":[]}}, "id":9999999999999999999\n}\n';
  save('.claude.json',original);
  save('.codex/config.toml','model = "mine"');
  save('.codex/AGENTS.md','local rules');
  const agents=both+',gemini,opencode,cursor,claude-desktop';
  const install=()=>ok('install',agents,'--updates=offline','--presentation=rich','--proactive','--yes');
  assert.match(install(),/MCP render passed/);
  const first=read('.claude.json');
  assert.match(first,/9999999999999999999/);
  assert.equal(JSON.parse(first).mcpServers['rich-ui'].args[1],'serve');
  assert.equal(JSON.parse(read('.config/opencode/opencode.json')).mcp['rich-ui'].type,'local');
  const desktop=process.platform==='win32'?'AppData/Roaming':'Library/Application Support';
  const files=['.cursor/mcp.json','.gemini/settings.json'];
  if(['darwin','win32'].includes(process.platform))files.push(desktop+'/Claude/claude_desktop_config.json');
  else assert(!fs.existsSync(at('Library')));
  for(const f of files){
    assert.deepEqual(JSON.parse(read(f)).mcpServers['rich-ui'],JSON.parse(first).mcpServers['rich-ui']);
  }
  assert.match(install(),/"channel": "offline"/);
  assert.equal(read('.claude.json'),first);
  assert.equal(read('.codex/AGENTS.md').split('<!-- richui:begin -->').length,2);
  for(const d of ['.claude','.codex','.gemini','.config/opencode']){
    assert(fs.existsSync(at(d+'/skills/rich-ui/SKILL.md')));
  }
  ok('disconnect',agents,'--dry-run');
  assert.equal(read('.claude.json'),first);
  ok('disconnect',agents,'--yes');
  assert.equal(read('.claude.json'),original);
  assert.equal(read('.codex/config.toml'),'model = "mine"');
  assert(!fs.existsSync(at('.claude/skills/rich-ui')));
  ok('uninstall');
  assert.equal(read('.codex/AGENTS.md'),'local rules');
});
test('no implicit persistent guidance, edited clients survive disconnect',t=>{
  const {ok,read,save,run,at}=fixture(t);
  ok('install',both,'--no-skill','--yes');
  assert(!fs.existsSync(at('.codex/AGENTS.md')));
  assert(!fs.existsSync(at('.agents')));
  const edited=read('.claude.json').replace('serve','custom');
  save('.claude.json',edited);
  assert.match(run('disconnect',both,'--yes').out,/Edited configuration/);
  assert.equal(read('.claude.json'),edited);
  assert.match(read('.codex/config.toml'),/rich-ui/);
});
test('all clients preflight before writing and reject alternate locations or ambiguous syntax',t=>{
  const {save,run,at,env}=fixture(t);
  for(const input of ['{"mcpServers":{"rich-ui":{"command":"other"}}}','{"mcpServers":{},"mcpServers":{}}','{ /* private-value */ }']){
    save('.claude.json',input);
    const r=run('install',both,'--yes');
    assert.equal(r.status,1);
    assert.doesNotMatch(r.out,/private-value/);
    assert(!fs.existsSync(at('.codex/config.toml')));
  }
  save('.claude.json','{}');
  env.CODEX_HOME=at('custom');
  assert.equal(run('install',both,'--yes').status,1);
  delete env.CODEX_HOME;
  fs.mkdirSync(at('other'));
  fs.symlinkSync(at('other'),at('.codex'),process.platform==='win32'?'junction':'dir');
  assert.equal(run('install',both,'--yes').status,1);
  assert(!fs.existsSync(at('.richui')));
});
test('disconnect after client reformat preserves unrelated numbers, other servers and nested lookalikes',t=>{
  const {ok,read,save}=fixture(t);
  ok('install','--agents=claude,gemini,cursor','--no-skill','--yes');
  for(const [i,f] of ['.claude.json','.gemini/settings.json','.cursor/mcp.json'].entries()){
    const entry=JSON.parse(read(f)).mcpServers['rich-ui'];
    const servers={first:{args:['{,}']},last:{}};
    const items=Object.entries(servers);
    items.splice(i,0,['rich-ui',entry]);
    const value={nested:{mcpServers:{'rich-ui':'keep'}},mcpServers:Object.fromEntries(items),id:'big'};
    save(f,JSON.stringify(value,null,2).replace('"big"','9999999999999999999'));
  }
  ok('disconnect','--agents=claude,gemini,cursor','--yes');
  for(const f of ['.claude.json','.gemini/settings.json','.cursor/mcp.json']){
    const text=read(f),value=JSON.parse(text);
    assert.match(text,/9999999999999999999/);
    assert.equal(value.nested.mcpServers['rich-ui'],'keep');
    assert.deepEqual(value.mcpServers,{first:{args:['{,}']},last:{}});
  }
});

test('Windows Desktop uses an existing Store profile and refuses ambiguous profiles',{skip:process.platform!=='win32'},t=>{
  const {at,save,read,env,run,ok}=fixture(t);
  env.LOCALAPPDATA=at('AppData/Local');
  const path='AppData/Local/Packages/Claude_example123/LocalCache/Roaming/Claude/claude_desktop_config.json';
  const classic='AppData/Roaming/Claude/claude_desktop_config.json';
  save(path,'{}');
  const flags=['install','--agents=claude-desktop','--no-skill','--yes'];
  ok(...flags);
  const installed=read(path);
  assert.equal(JSON.parse(installed).mcpServers['rich-ui'].args[1],'serve');
  assert(!fs.existsSync(at(classic)));
  save(classic,'{}');
  assert.match(run(...flags).out,/Multiple Claude Desktop profiles/);
  assert.equal(read(path),installed);
  assert.equal(read(classic),'{}');
});
