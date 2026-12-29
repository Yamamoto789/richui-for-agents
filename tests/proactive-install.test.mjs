import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import * as fs from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const read=p=>fs.readFileSync(p,'utf8');
function sandbox(t){
  const home=fs.mkdtempSync(join(tmpdir(),'richui-policy-'));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const dir=join(home,'.codex'),file=join(dir,'AGENTS.md'),claude=join(home,'.claude','CLAUDE.md');
  for(const d of [dir,join(home,'.claude')])fs.mkdirSync(d);
  function run(...args){
    const fail=args[0]==='fail';
    if(fail)args.shift();
    const exe=args[0]==='launcher'?(args.shift(),join(home,'.richui','launcher.mjs')):'integrations/install.mjs';
    const r=spawnSync(process.execPath,[exe,...args],{encoding:'utf8',timeout:20000,env:{HOME:home,USERPROFILE:home,PATH:''}});
    assert.equal(r.status===0,!fail,r.stderr);
    return r.stdout;
  }
  return {home,file,claude,run};
}
const windows=process.platform==='win32';
test('opt-in only, scoped update, receipts, idempotence and exact restoration',t=>{
  const {file,claude,run}=sandbox(t);
  const old='我的偏好\r\n# Code';
  fs.writeFileSync(file,old,{mode:0o600});
  run('setup');
  assert.equal(read(file),old);
  run('setup','--proactive=codex','--presentation','rich');
  const installed=read(file);
  assert(!fs.existsSync(claude));
  if(!windows)assert.equal(fs.statSync(file).mode&0o777,0o600);
  assert(installed.startsWith(old)&&installed.includes('rich_ui_render'));
  run('launcher','setup','--proactive');
  assert.equal(read(file),installed);
  assert(fs.existsSync(claude));
  const result=run('launcher','doctor','--proactive');
  assert.match(result,/"codex": "managed"/);
  assert.match(result,/"modelActivation": "unverified"/);
  assert.match(result,/"preloadRequested": true/);
  run('launcher','presentation','explicit');
  assert.match(run('doctor','--proactive'),/"preloadRequested": false/);
  fs.appendFileSync(file,'\nOther work');
  run('uninstall','--proactive=codex');
  assert.equal(read(file),old+'\nOther work');
  assert(fs.existsSync(claude));
  run('launcher','uninstall');
  assert(!fs.existsSync(claude));
});
test('unsafe targets and modified blocks never replace user data',t=>{
  const {file,claude,run}=sandbox(t);
  fs.writeFileSync(file,'');
  // File symlinks need extra rights on Windows. A second hard link is refused in the same way.
  if(windows)fs.linkSync(file,claude);
  else fs.symlinkSync(file,claude);
  run('fail','setup','--proactive');
  assert.equal(read(file),'');
  fs.unlinkSync(claude);
  run('fail','setup','--proactive=../other');
  run('fail','setup','--proactive=codex','--presentation','bad');
  run('setup','--proactive');
  const edited=read(claude).replace('## RichUI','changed');
  fs.writeFileSync(claude,edited);
  run('fail','uninstall');
  assert.equal(read(claude),edited);
  assert(read(file).includes('richui:begin'));
  run('uninstall','--proactive=codex');
  assert.equal(read(file),'');
});
