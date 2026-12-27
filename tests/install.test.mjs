// Installers for one host, with a stand-in CLI and a separate HOME.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as fs from 'node:fs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const {version}=JSON.parse(fs.readFileSync(join(repo,'package.json')));
const skill=f=>fs.readFileSync(join(repo,'skills/rich-ui',f),'utf8');
test('installers keep different files of the same version until --replace, which saves them',{skip:process.platform==='win32'},t=>{
  const home=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'richui install ')));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const base=join(home,'.local/share/richui-for-agents');
  for(const cli of ['claude','agy'])fs.writeFileSync(join(home,cli),'#!/bin/sh\n[ ! -e "'+join(home,'registered')+'" ] || exit 1\nprintf "%s\\n" "$@"\n',{mode:0o700});
  const run=(...args)=>spawnSync(process.execPath,[join(repo,'integrations/install.mjs'),'install',...args],{encoding:'utf8',env:{PATH:home,HOME:home}});
  for(const [target,parent,prefix] of [['claude-code',base,''],['antigravity',join(base,'antigravity'),'skills/rich-ui/']]){
    const dir=join(parent,version),at=f=>join(dir,prefix+f),backups=()=>fs.readdirSync(parent).filter(f=>f.includes('.backup-'));
    assert.equal(run(target).status,0);
    fs.writeFileSync(at('scripts/ui.css'),'mine');
    fs.rmSync(at('scripts/spec.mjs'));
    const refused=run(target);
    assert.notEqual(refused.status,0);
    assert.match(refused.stderr,/Existing file differs: .*Nothing was changed\. Add --replace/);
    assert.equal(fs.readFileSync(at('scripts/ui.css'),'utf8'),'mine');
    assert.ok(!fs.existsSync(at('scripts/spec.mjs')));
    const replaced=run(target,'--replace');
    assert.equal(replaced.status,0,replaced.stderr);
    assert.match(replaced.stdout,/Previous files saved to .*Restart open sessions/);
    for(const f of ['scripts/ui.css','scripts/spec.mjs'])assert.equal(fs.readFileSync(at(f),'utf8'),skill(f));
    assert.equal(backups().length,1);
    assert.equal(fs.readFileSync(join(parent,backups()[0],prefix,'scripts/ui.css'),'utf8'),'mine');
    // Nothing to replace, so no second backup.
    assert.equal(run(target,'--replace').status,0);
    assert.equal(backups().length,1);
    assert.deepEqual(fs.readdirSync(parent).filter(f=>f.startsWith('.stage-')),[]);
  }
  // Claude Code refuses a name that is already registered.
  fs.writeFileSync(join(home,'registered'),'');
  assert.notEqual(run('claude-code').status,0);
  fs.writeFileSync(join(base,version,'scripts/ui.css'),'mine');
  const again=run('claude-code','--replace');
  assert.notEqual(again.status,0);
  assert.match(again.stderr,/Cannot verify registration/);
  for(const match of [false,true]){
    fs.writeFileSync(join(base,version,'scripts/ui.css'),'modified');
    const entry=join(base,match?version:'old','scripts/server.mjs');
    fs.writeFileSync(join(home,'claude'),'#!/bin/sh\n[ "$2" = get ] || exit 1\necho "  Command: '+process.execPath+'"\necho "  Args: '+entry+'"\n');
    const result=run('claude-code','--replace');
    assert.equal(result.status===0,match,result.stderr);
  }
  for(const args of [['claude-code','--force'],['claude-code','--replace','--replace'],['claude-desktop','--replace']])assert.match(run(...args).stderr,/Choose one supported install target/);
});
