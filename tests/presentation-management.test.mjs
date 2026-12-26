// Presentation preference across management commands, upgrades and the npm entry. Every case uses its own HOME.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {hostname,tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {brotliDecompressSync} from 'node:zlib';
import * as fs from 'node:fs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const sha=data=>createHash('sha256').update(data).digest('hex');
const unpack=text=>brotliDecompressSync(Buffer.from(text,'base64'));
const modes=['auto','rich','minimal','explicit'];
// integrations/manage.mjs as published in 2.0.0 (kept in managed-upgrade.test.mjs) and in 2.1.1.
const launcher200=unpack(read(join(repo,'tests/managed-upgrade.test.mjs')).match(/Buffer\.from\(`([^`]+)/)[1]);
const launcher211=unpack(`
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
`);

function sandbox(t){
  const tmp=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'richui-presentation-')));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const home=join(tmp,'home'),bin=join(tmp,'bin'),base=join(home,'.richui'),launcher=join(base,'launcher.mjs');
  const config=join(base,'config.json'),registry=join(tmp,'registry.json');
  fs.mkdirSync(home);fs.mkdirSync(bin);
  // Registry requests and npm itself are replaced, so nothing here reaches the network.
  fs.writeFileSync(join(tmp,'fetch.mjs'),`import fs from 'node:fs';
globalThis.fetch=async()=>{
  const {version,integrity}=JSON.parse(fs.readFileSync(${JSON.stringify(registry)}));
  return {ok:true,json:async()=>({name:'richui-for-agents',mcpName:'io.github.Yamamoto789/richui-for-agents',version,dist:{integrity}})};
};`);
  fs.writeFileSync(join(tmp,'npm.cjs'),`const fs=require('fs'),{version,integrity,dir}=JSON.parse(fs.readFileSync(${JSON.stringify(registry)}));
fs.cpSync(dir,'node_modules/richui-for-agents',{recursive:true});
fs.writeFileSync('package-lock.json',JSON.stringify({packages:{'node_modules/richui-for-agents':{version,integrity}}}));`);
  fs.writeFileSync(join(bin,'npm'),`#!/bin/sh\nexec "${process.execPath}" "${join(tmp,'npm.cjs')}" "$@"\n`,{mode:0o755});
  const env={...process.env,HOME:home,USERPROFILE:home,PATH:bin+':/usr/bin:/bin',NODE_OPTIONS:'--import='+pathToFileURL(join(tmp,'fetch.mjs'))};
  delete env.RICHUI_PRESENTATION;
  for(const key of Object.keys(env))if(/^(npm_config_)?(https?|all)_proxy$/i.test(key))delete env[key];
  const box={
    home,base,launcher,
    pkg(version,manage=read(join(repo,'integrations/manage.mjs'))){
      const dir=join(tmp,'pkg-'+version);
      fs.mkdirSync(join(dir,'integrations'),{recursive:true});
      fs.cpSync(join(repo,'skills/rich-ui'),join(dir,'skills/rich-ui'),{recursive:true});
      for(const f of ['LICENSE','integrations/install.mjs','integrations/runtime-files.mjs'])fs.copyFileSync(join(repo,f),join(dir,f));
      fs.writeFileSync(join(dir,'package.json'),JSON.stringify({...json(join(repo,'package.json')),version}));
      fs.writeFileSync(join(dir,'integrations/manage.mjs'),manage);
      const main=join(dir,'skills/rich-ui/scripts/server.mjs'),code=read(main).replace(/(title:'RichUI',version:')[^']+/,'$1'+version);
      assert.ok(code.includes("title:'RichUI',version:'"+version+"'"));
      fs.writeFileSync(main,code);
      return dir;
    },
    publish:(version,dir)=>fs.writeFileSync(registry,JSON.stringify({version,dir,integrity:'sha512-'+sha(dir)})),
    node(script,args,{input='',vars={}}={}){
      const r=spawnSync(process.execPath,[script,...args],{env:{...env,...vars},cwd:home,encoding:'utf8',input,timeout:30000});
      return {code:r.status,out:r.stdout,err:r.stderr};
    },
    run:(from,...args)=>box.node(from===launcher?launcher:join(from,'integrations/install.mjs'),args),
    ok(from,...args){
      const r=box.run(from,...args);
      assert.equal(r.code,0,args.join(' ')+'\n'+r.err);
      return r;
    },
    fails(pattern,from,...args){
      const r=box.run(from,...args);
      assert.notEqual(r.code,0,args.join(' ')+' should fail');
      assert.equal(r.out,'');
      assert.match(r.err,pattern);
    },
    status:()=>JSON.parse(box.ok(launcher,'status').out),
    config:()=>json(config),
    configure:changes=>fs.writeFileSync(config,JSON.stringify({...json(config),...changes})),
    // The mode a client sees when it connects.
    offered(script,args=[],vars={}){
      const r=box.node(script,args,{vars,input:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{}})+'\n'});
      assert.equal(r.code,0,r.err);
      return JSON.parse(r.out).result.instructions.match(/^RichUI presentation: (\w+)/)[1];
    }
  };
  return box;
}
const managed=(title,fn)=>test(title,{skip:process.platform==='win32'},fn);
const extra={extra:{nested:['kept']},library:'/tmp/items'};

managed('presentation defaults to auto, saves each mode and keeps every other key',t=>{
  const box=sandbox(t),pkg=box.pkg('2.2.0');
  assert.equal(box.ok(pkg,'presentation').out,'auto\n');
  assert.deepEqual(fs.readdirSync(box.home),[]);
  // The server also reads this file without a managed install.
  box.ok(pkg,'presentation','minimal');
  assert.equal(box.ok(pkg,'presentation').out,'minimal\n');
  box.ok(pkg,'setup');
  assert.equal(box.status().presentation,'minimal');
  box.configure(extra);
  const before=box.config();
  for(const mode of modes){
    const r=box.ok(box.launcher,'presentation',mode);
    assert.equal(JSON.parse(r.out).presentation,mode);
    assert.match(r.err,/Restart agents/);
    assert.equal(box.ok(box.launcher,'presentation').out,mode+'\n');
    assert.deepEqual(box.config(),{...before,presentation:mode});
  }
  assert.equal(fs.existsSync(join(box.base,'.lock')),false);
});

managed('invalid modes and a busy lock change nothing',t=>{
  const box=sandbox(t),pkg=box.pkg('2.2.0'),config=join(box.base,'config.json');
  box.ok(pkg,'setup');
  box.ok(box.launcher,'presentation','rich');
  const before=read(config);
  for(const args of [['loud'],['Rich'],[''],['constructor'],['--presentation=rich'],['rich','minimal']])
    box.fails(/Expected auto, rich, minimal, explicit/,box.launcher,'presentation',...args);
  const lock=join(box.base,'.lock');
  fs.mkdirSync(lock);
  fs.writeFileSync(join(lock,'owner'),JSON.stringify({token:'other',pid:process.pid,host:hostname(),command:'update',created:Date.now()}));
  box.fails(/Another RichUI command is running/,box.launcher,'presentation','minimal');
  assert.equal(box.ok(box.launcher,'presentation').out,'rich\n');
  assert.equal(read(config),before);
});

managed('a mistyped preference is reported and never causes a rollback',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('2.2.0'),'setup');
  box.ok(box.pkg('2.2.1'),'setup');
  // A recent check keeps serve from starting a background update during this test.
  box.configure({presentation:'loud',checked:Date.now()});
  const before=box.config();
  assert.equal(before.previous,'2.2.0');
  const status=box.ok(box.launcher,'status');
  assert.equal(JSON.parse(status.out).presentation,'loud');
  assert.match(status.err,/Unknown presentation "loud"/);
  box.ok(box.launcher,'doctor');
  for(const vars of [{},{RICHUI_PRESENTATION:'shout'}]){
    const r=box.node(box.launcher,['serve'],{vars});
    assert.notEqual(r.code,0);
    assert.match(r.err,/Expected presentation/);
    assert.doesNotMatch(r.err,/Previous version/);
  }
  assert.equal(box.status().installed,'2.2.1');
  assert.deepEqual(box.config(),before);
  box.ok(box.launcher,'presentation','auto');
  assert.equal(box.offered(box.launcher,['serve']),'auto');
});

managed('setup from 2.0.0 and 2.1.1 adds the command, and rollback, offline and reinstall keep the choice',t=>{
  for(const [version,manage,hash] of [
    ['2.0.0',launcher200,'c2f0029aa9bf656d67aff0ed7571e38d790d0acc857efb5d1f0cc98082596c5a'],
    ['2.1.1',launcher211,'50624b539588ba7caa02a945b8e30725a4423959428febdf3d970396ca82d1ec']
  ]){
    assert.equal(sha(manage),hash);
    const box=sandbox(t),old=box.pkg(version,manage),next=box.pkg('2.2.0');
    // The 2.2.0 npm entry forwards presentation, so the old one is called through its launcher.
    assert.equal(box.node(join(old,'integrations/manage.mjs'),['setup']).code,0);
    box.fails(/Unknown management command/,box.launcher,'presentation');
    box.configure(extra);
    box.ok(next,'setup');
    assert.deepEqual([box.status().installed,box.status().presentation,box.status().launcherState],['2.2.0','auto','managed']);
    assert.equal('presentation' in box.config(),false);
    box.ok(box.launcher,'presentation','explicit');
    box.ok(box.launcher,'channel','offline');
    assert.deepEqual([box.status().channel,box.status().presentation],['offline','explicit']);
    box.ok(box.launcher,'rollback');
    assert.deepEqual([box.status().installed,box.status().channel,box.status().presentation],[version,'offline','explicit']);
    assert.match(box.ok(box.launcher,'presentation','rich').err,new RegExp('Installed '+version.replaceAll('.','\\.')+' ignores this setting'));
    // Offline stays in the form that older launchers read as pinned.
    assert.deepEqual([box.config().channel,box.config().offline],['pinned',true]);
    box.ok(box.launcher,'pin','2.2.0');
    // Going back to an older launcher keeps the key too.
    assert.equal(box.node(join(old,'integrations/manage.mjs'),['channel','pinned']).code,0);
    assert.equal(box.config().presentation,'rich');
    box.ok(box.launcher,'uninstall');
    box.ok(next,'setup');
    assert.equal(box.status().presentation,'rich');
    assert.deepEqual({extra:box.config().extra,library:box.config().library},extra);
  }
});

managed('update through the 2.1.1 launcher delivers the command and keeps a saved choice',t=>{
  const box=sandbox(t),old=box.pkg('2.1.1',launcher211),next=box.pkg('2.2.0');
  assert.equal(box.node(join(old,'integrations/manage.mjs'),['setup']).code,0);
  box.ok(next,'presentation','minimal');
  assert.equal(sha(fs.readFileSync(box.launcher)),sha(launcher211));
  box.publish('2.2.0',next);
  box.ok(box.launcher,'update');
  assert.equal(read(box.launcher),read(join(next,'integrations/manage.mjs')));
  assert.deepEqual([box.status().installed,box.status().presentation],['2.2.0','minimal']);
  assert.equal(box.offered(box.launcher,['serve']),'minimal');
});

managed('the server applies command line, environment, saved choice, then auto',t=>{
  const box=sandbox(t),pkg=box.pkg('2.2.0'),entry=join(pkg,'integrations/install.mjs'),server=join(pkg,'skills/rich-ui/scripts/server.mjs');
  assert.equal(box.offered(entry),'auto');
  box.ok(pkg,'setup');
  box.ok(box.launcher,'channel','pinned');
  box.ok(box.launcher,'presentation','minimal');
  const env={RICHUI_PRESENTATION:'explicit'};
  for(const [script,args] of [[entry,[]],[server,[]],[box.launcher,['serve']],[entry,['serve']]]){
    assert.equal(box.offered(script,args),'minimal');
    assert.equal(box.offered(script,args,env),'explicit');
    assert.equal(box.offered(script,[...args,'--presentation','rich'],env),'rich');
    assert.equal(box.offered(script,[...args,'--management','--presentation=rich'],env),'rich');
  }
});

test('the npm entry validates --presentation and passes process.argv through unchanged',t=>{
  const box=sandbox(t),pkg=box.pkg('2.2.0'),entry=join(pkg,'integrations/install.mjs');
  fs.writeFileSync(join(pkg,'skills/rich-ui/scripts/server.mjs'),'console.log(JSON.stringify(process.argv))');
  const flags=['--extended','--compare','--library','--routes','--market','--offers','--antigravity','--management'];
  for(const args of [[],...flags.map(f=>[f]),flags,...modes.flatMap(m=>[['--presentation',m],['--presentation='+m]]),
    ['--market','--presentation','rich','--library'],['--presentation=rich',...flags],[...flags,'--presentation','explicit']]){
    const r=box.node(entry,args);
    assert.equal(r.code,0,r.err);
    assert.deepEqual(JSON.parse(r.out),[process.execPath,entry,...args]);
  }
  for(const args of [['--presentation'],['--presentation='],['--presentation','loud'],['--presentation=Rich'],['--presentation','--market'],
    ['--market','--presentation'],['--presentation','rich','--presentation','minimal'],['--presentation=rich','--presentation=rich']])
    box.fails(/Expected one --presentation with auto, rich, minimal, explicit/,pkg,...args);
  box.fails(/Unknown argument --bogus/,pkg,'--presentation','rich','--bogus');
  box.fails(/Unknown argument minimal/,pkg,'--presentation=rich','minimal');
  // Entries that existed before keep their behavior.
  assert.equal(box.ok(pkg,'--version').out,'2.2.0\n');
  assert.match(box.ok(pkg,'detect').out,/Install one target/);
  const unknown=box.run(pkg,'--bogus');
  assert.notEqual(unknown.code,0);
  assert.match(unknown.err,/Choose one supported install target/);
  assert.deepEqual(fs.readdirSync(box.home),[]);
});
