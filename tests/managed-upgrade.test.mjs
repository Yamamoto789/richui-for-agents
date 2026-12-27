// Every case uses its own HOME, a stubbed npm registry and a stand-in npm command.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {hostname,tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {brotliDecompressSync} from 'node:zlib';
import * as fs from 'node:fs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const sha=data=>createHash('sha256').update(data).digest('hex');
// integrations/manage.mjs as published in 1.5.0, 1.6.0 and 2.0.0.
const legacy=brotliDecompressSync(Buffer.from(`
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
`,'base64'));

function sandbox(t){
  const tmp=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'richui-upgrade-')));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3}));
  const home=join(tmp,'home dir'),base=join(home,'.richui'),launcher=join(base,'launcher.mjs');
  const registry=join(tmp,'registry.json'),log=join(tmp,'network.log'),bin=join(tmp,'bin');
  fs.mkdirSync(home);fs.mkdirSync(bin);fs.writeFileSync(log,'');
  fs.writeFileSync(join(tmp,'fetch.mjs'),`import * as fs from 'node:fs';
globalThis.fetch=async url=>{
  fs.appendFileSync(${JSON.stringify(log)},'fetch '+url+'\\n');
  if(!fs.existsSync(${JSON.stringify(registry)}))throw Object.assign(TypeError('fetch failed'),{cause:{code:'ENOTFOUND'}});
  const data=JSON.parse(fs.readFileSync(${JSON.stringify(registry)})),tag=url.split('/').pop(),v=tag==='latest'?data.latest:tag;
  if(!data.versions[v])return {ok:false,status:404};
  return {ok:true,json:async()=>({name:'richui-for-agents',mcpName:'io.github.Yamamoto789/richui-for-agents',version:v,dist:{integrity:data.versions[v].integrity}})};
};`);
  fs.writeFileSync(join(tmp,'npm.cjs'),`const fs=require('fs'),path=require('path');
fs.appendFileSync(${JSON.stringify(log)},'npm '+process.argv.slice(2).join(' ')+'\\n');
const data=JSON.parse(fs.readFileSync(${JSON.stringify(registry)})),v=process.argv.at(-1).split('@').pop(),item=data.versions[v];
fs.cpSync(item.dir,path.join('node_modules/richui-for-agents'),{recursive:true});
fs.writeFileSync('package-lock.json',JSON.stringify({packages:{'node_modules/richui-for-agents':{version:v,integrity:item.served||item.integrity}}}));`);
  fs.writeFileSync(join(bin,'npm'),`#!/bin/sh\nexec "${process.execPath}" "${join(tmp,'npm.cjs')}" "$@"\n`,{mode:0o755});
  const env={...process.env,HOME:home,PATH:bin+':/usr/bin:/bin',NODE_OPTIONS:'--import='+pathToFileURL(join(tmp,'fetch.mjs'))};
  for(const key of Object.keys(env))if(/^(npm_config_)?(https?|all)_proxy$/i.test(key))delete env[key];
  let count=0;
  const box={
    tmp,home,base,launcher,env,
    // A package folder with a chosen version. ui, launcher and server append to those files.
    pkg(version,{ui='',manage,launcher='',server=''}={}){
      const dir=join(tmp,'pkg-'+version+'-'+count++);
      fs.mkdirSync(join(dir,'integrations'),{recursive:true});
      fs.cpSync(join(repo,'skills/rich-ui'),join(dir,'skills/rich-ui'),{recursive:true});
      fs.copyFileSync(join(repo,'LICENSE'),join(dir,'LICENSE'));
      fs.writeFileSync(join(dir,'package.json'),JSON.stringify({...json(join(repo,'package.json')),version}));
      fs.writeFileSync(join(dir,'integrations/manage.mjs'),(manage||read(join(repo,'integrations/manage.mjs')))+launcher);
      const main=join(dir,'skills/rich-ui/scripts/server.mjs'),code=read(main),next=code.replace(/(title:'RichUI',version:')[^']+/,'$1'+version);
      assert.ok(next.includes("title:'RichUI',version:'"+version+"'"));
      fs.writeFileSync(main,server+next);
      fs.appendFileSync(join(dir,'skills/rich-ui/scripts/ui.css'),ui);
      return dir;
    },
    publish(latest,...dirs){
      const versions={};
      for(const dir of dirs){
        const v=json(join(dir,'package.json')).version;
        versions[v]={dir,integrity:'sha512-'+sha(dir)};
      }
      fs.writeFileSync(registry,JSON.stringify({latest,versions}));
      return versions;
    },
    unpublish:()=>fs.rmSync(registry,{force:true}),
    tamper(version){
      const data=json(registry);
      data.versions[version].served='sha512-other';
      fs.writeFileSync(registry,JSON.stringify(data));
    },
    run(from,...args){
      const script=from===launcher?launcher:join(from,'integrations/manage.mjs');
      const r=spawnSync(process.execPath,[script,...args],{env,cwd:home,encoding:'utf8',timeout:30000});
      return {code:r.status,out:r.stdout,err:r.stderr};
    },
    ok(from,...args){
      const r=box.run(from,...args);
      assert.equal(r.code,0,args.join(' ')+'\n'+r.err);
      return r;
    },
    fails(pattern,from,...args){
      const r=box.run(from,...args);
      assert.notEqual(r.code,0,args.join(' ')+' should fail\n'+r.out);
      assert.match(r.err,pattern);
      return r;
    },
    status:()=>JSON.parse(box.ok(launcher,'status').out),
    serve(...flags){
      const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{}})+'\n'+JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'rich_ui_render',arguments:{title:'Core',blocks:[{type:'table',columns:['A'],rows:[['1']]}]}}})+'\n';
      const r=spawnSync(process.execPath,[launcher,'serve',...flags],{env,cwd:home,encoding:'utf8',input,timeout:30000});
      assert.equal(r.status,0,r.stderr);
      const [init,call]=r.stdout.trim().split('\n').map(JSON.parse);
      assert.equal(call.result.structuredContent.view.title,'Core');
      return init.result.serverInfo.version;
    },
    css:(id='current')=>read(join(base,id==='current'?id:'versions/'+id,'skills/rich-ui/scripts/ui.css')),
    configure:changes=>fs.writeFileSync(join(base,'config.json'),JSON.stringify({...json(join(base,'config.json')),...changes})),
    config:()=>json(join(base,'config.json')),
    network:()=>read(log).trim().split('\n').filter(Boolean),
    clearNetwork:()=>fs.writeFileSync(log,''),
    builds:()=>fs.readdirSync(join(base,'versions')).sort(),
    // Everything under HOME with contents and link targets.
    tree(){
      const files={};
      for(const f of fs.readdirSync(home,{recursive:true})){
        const p=join(home,f),s=fs.lstatSync(p);
        files[f]=s.isSymbolicLink()?'-> '+fs.readlinkSync(p):s.isFile()?sha(fs.readFileSync(p)):'dir';
      }
      return files;
    }
  };
  return box;
}
// A server that stays open. Replies are looked up by id, since slow ones may arrive later.
function session(t,box,...flags){
  const child=spawn(process.execPath,[box.launcher,'serve',...flags],{env:box.env,cwd:box.home});
  t.after(()=>child.kill());
  const replies=new Map(),waiting=new Map(),s={child,err:'',closed:new Promise(r=>child.once('close',r))};
  let text='',next=0;
  child.stderr.on('data',d=>s.err+=d);
  child.stdout.setEncoding('utf8').on('data',d=>{
    const lines=(text+=d).split('\n');
    text=lines.pop();
    for(const reply of lines.map(JSON.parse)){replies.set(reply.id,reply);waiting.get(reply.id)?.(reply)}
  });
  s.ask=(method,params={})=>new Promise(done=>{
    waiting.set(++next,done);
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:next,method,params})+'\n');
  });
  s.view=()=>s.ask('tools/call',{name:'rich_ui_render',arguments:{title:'Core',blocks:[{type:'table',columns:['A'],rows:[['1']]}]}});
  s.end=()=>{child.stdin.end();return s.closed};
  return s;
}
const managed=(title,fn)=>test(title,{skip:process.platform==='win32'},fn);

managed('setup applies changed files under the same version and rollback returns to the earlier files',t=>{
  const box=sandbox(t),first=box.pkg('3.1.0'),second=box.pkg('3.1.0',{ui:'/* second */'});
  box.ok(first,'setup');
  assert.equal(box.status().build,'3.1.0');
  assert.match(box.ok(second,'doctor').out,/have different files/);
  const before=box.css(),tree=box.tree();
  // Neither build replaces the other without --replace.
  assert.match(box.ok(second,'setup').err,/Kept 3\.1\.0\. .*Run setup --replace/);
  assert.deepEqual(box.tree(),tree);
  const switched=box.ok(second,'setup','--replace').err;
  assert.match(switched,/Switched from 3\.1\.0 to 3\.1\.0\+/);
  assert.match(switched,/Open sessions keep using 3\.1\.0 until they reconnect/);
  const {installed,build,previous,files}=box.status();
  assert.deepEqual({installed,previous,files},{installed:'3.1.0',previous:'3.1.0',files:'intact'});
  assert.match(build,/^3\.1\.0\+[0-9a-f]{12}$/);
  assert.match(box.css(),/second/);
  assert.equal(box.css('3.1.0'),before);
  assert.match(box.ok(box.launcher,'doctor').out,/File check passed/);
  box.ok(second,'setup');
  assert.equal(box.status().build,build);
  assert.equal(box.builds().length,2);
  box.ok(box.launcher,'rollback');
  assert.equal(box.css(),before);
  assert.deepEqual([box.status().previous,box.status().channel],[build,'pinned']);
  // Installing again after uninstall also compares files instead of reusing the folder name.
  box.ok(second,'uninstall');
  box.ok(second,'setup');
  assert.match(box.css(),/second/);
  assert.equal(box.serve(),'3.1.0');
});

managed('local edits are reported and never overwritten',t=>{
  const box=sandbox(t),pkg=box.pkg('3.1.0'),newer=box.pkg('3.2.0');
  box.ok(pkg,'setup');
  const clean=box.css(),edited=join(box.base,'versions/3.1.0/skills/rich-ui/scripts/ui.css');
  fs.appendFileSync(edited,'/* mine */');
  assert.equal(box.status().files,'modified');
  box.fails(/changed since setup: skills\/rich-ui\/scripts\/ui\.css/,box.launcher,'doctor');
  box.publish('3.2.0',pkg,newer);
  box.configure({checked:1});
  box.ok(box.launcher,'background');
  assert.deepEqual([box.status().build,box.status().latest],['3.1.0','3.2.0']);
  assert.match(box.ok(pkg,'setup').err,/Run setup --replace/);
  assert.match(box.css(),/mine/);
  assert.match(box.ok(pkg,'setup','--replace').err,/Kept local edits/);
  assert.equal(box.css(),clean);
  assert.match(read(edited),/mine/);
  box.ok(box.launcher,'rollback');
  assert.match(box.css(),/mine/);
});

managed('setup migrates the launcher and version installed by 2.0.0',t=>{
  const box=sandbox(t),old=box.pkg('2.0.0',{manage:legacy}),next=box.pkg('2.1.1');
  assert.equal(sha(legacy),'c2f0029aa9bf656d67aff0ed7571e38d790d0acc857efb5d1f0cc98082596c5a');
  box.ok(old,'setup');
  const saved=join(box.base,'library/items.json');
  fs.mkdirSync(dirname(saved));fs.writeFileSync(saved,'{"keep":true}');
  // Keep legacy serve from spawning a detached registry check that races setup for .lock.
  box.configure({extra:'kept',checked:Date.now()});
  assert.equal(box.serve(),'2.0.0');
  const {err}=box.ok(next,'setup'),backup=err.match(/Previous file saved to (.+)/)[1];
  assert.deepEqual(fs.readFileSync(backup),legacy);
  assert.equal(read(box.launcher),read(join(repo,'integrations/manage.mjs')));
  const {installed,previous,launcherState}=box.status();
  assert.deepEqual({installed,previous,launcherState},{installed:'2.1.1',previous:'2.0.0',launcherState:'managed'});
  assert.equal(box.config().extra,'kept');
  assert.equal(read(saved),'{"keep":true}');
  assert.equal(box.serve('--extended'),'2.1.1');
  box.ok(box.launcher,'rollback');
  assert.equal(box.serve(),'2.0.0');
  // An older package does not bring back the older launcher or version.
  assert.match(box.ok(box.pkg('1.9.0',{launcher:'\n// older'}),'setup').err,/Kept the newer installed version/);
  assert.equal(read(box.launcher),read(join(repo,'integrations/manage.mjs')));
});

managed('setup keeps pinned versions and major versions while migrating the launcher',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('2.0.0',{manage:legacy}),'setup');
  box.ok(box.launcher,'channel','pinned');
  assert.match(box.ok(box.pkg('2.1.1'),'setup').err,/Kept pinned version 2\.0\.0/);
  assert.deepEqual([box.status().installed,box.status().launcherState,box.status().channel],['2.0.0','managed','pinned']);
  box.ok(box.launcher,'channel','stable');
  assert.match(box.ok(box.pkg('3.0.0'),'setup').err,/explicit pin 3\.0\.0/);
  assert.equal(box.serve(),'2.0.0');
});

managed('an unknown launcher stops setup before any change',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('2.0.0',{manage:legacy}),'setup');
  fs.appendFileSync(box.launcher,'\n// my change');
  const before=box.tree(),next=box.pkg('2.1.1');
  box.fails(/Existing launcher differs/,next,'setup');
  assert.deepEqual(box.tree(),before);
  assert.match(box.ok(next,'uninstall').err,/Kept .*launcher\.mjs/);
  assert.match(read(box.launcher),/my change/);
});

managed('preview versions stay out of the managed install',t=>{
  const box=sandbox(t),preview=box.pkg('3.2.0-beta.1');
  box.fails(/Preview 3\.2\.0-beta\.1 stays outside/,preview,'setup');
  assert.deepEqual(box.tree(),{});
  const pkg=box.pkg('3.1.0');
  box.ok(pkg,'setup');
  const before=box.tree();
  box.publish('3.2.0-beta.1',preview);
  box.fails(/Expected stable/,box.launcher,'pin','3.2.0-beta.1');
  box.fails(/Preview/,preview,'setup');
  assert.deepEqual(box.tree(),before);
  box.fails(/Expected stable/,box.launcher,'update');
  assert.equal(box.status().installed,'3.1.0');
});

managed('locks from finished processes are recovered and active locks are respected',async t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');
  const lock=join(box.base,'.lock');
  const place=owner=>{fs.mkdirSync(lock);if(owner)fs.writeFileSync(join(lock,'owner'),JSON.stringify({token:'t',host:hostname(),command:'update',created:Date.now(),...owner}))};
  const gone=spawnSync(process.execPath,['-e','']).pid;
  place({pid:gone});
  assert.match(box.ok(box.launcher,'channel','notify').err,/Recovered a lock/);
  assert.ok(!fs.existsSync(lock));
  // The number now belongs to a process that started later.
  place({pid:process.pid,created:1});
  box.ok(box.launcher,'channel','stable');
  place({pid:process.pid});
  const held=read(join(lock,'owner'));
  box.fails(/Another RichUI command is running \(update, pid \d+/,box.launcher,'channel','notify');
  // The previous launcher cannot take or remove it either.
  const old=box.pkg('2.0.0',{manage:legacy});
  box.fails(/EEXIST/,old,'channel','notify');
  assert.equal(read(join(lock,'owner')),held);
  assert.equal(box.status().channel,'stable');
  fs.rmSync(lock,{recursive:true});
  // The previous launcher leaves an empty folder with no owner.
  place();
  box.fails(/owner is unknown/,box.launcher,'channel','notify');
  const past=new Date(Date.now()-3600000);
  fs.utimesSync(lock,past,past);
  const busy=spawn(process.execPath,['-e','setInterval(()=>{},1000)',box.launcher,'background'],{stdio:'ignore'});
  t.after(()=>busy.kill());
  await new Promise(r=>busy.once('spawn',r));
  box.fails(/owner is unknown/,box.launcher,'channel','notify');
  busy.kill();
  await new Promise(r=>busy.once('exit',r));
  box.ok(box.launcher,'channel','notify');
  assert.ok(!fs.existsSync(lock));
});

managed('only one process takes over an abandoned lock at a time',async t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');
  const lock=join(box.base,'.lock'),pid=spawnSync(process.execPath,['-e','']).pid;
  for(let round=0;round<3;round++){
    fs.mkdirSync(lock);
    fs.writeFileSync(join(lock,'owner'),JSON.stringify({token:'t'+round,pid,host:hostname(),command:'update',created:Date.now()}));
    const results=await Promise.all(Array.from({length:8},()=>new Promise(done=>{
      const child=spawn(process.execPath,[box.launcher,'channel','notify'],{env:box.env,stdio:['ignore','ignore','pipe']});
      let err='';
      child.stderr.on('data',d=>err+=d);
      child.on('close',code=>done({code,err}));
    })));
    assert.ok(results.some(r=>r.code===0));
    for(const r of results)if(r.code)assert.match(r.err,/Another RichUI command|took over the RichUI lock|owner is unknown/);
    assert.ok(!fs.existsSync(lock));
    assert.deepEqual(fs.readdirSync(box.base).filter(f=>f.startsWith('.')),[]);
  }
  assert.equal(box.status().channel,'notify');
});

managed('without a network the installed version runs and pin uses local files',t=>{
  const box=sandbox(t),old=box.pkg('3.1.0'),next=box.pkg('3.2.0');
  box.ok(old,'setup');box.ok(next,'setup');
  const before=box.tree();
  box.fails(/Cannot reach the npm registry \(ENOTFOUND\)/,box.launcher,'update');
  box.fails(/Cannot reach the npm registry/,box.launcher,'check-update');
  box.fails(/Version 3\.0\.0 is not installed/,box.launcher,'pin','3.0.0');
  assert.deepEqual(box.tree(),before);
  // Keep the unrelated background updater from racing the foreground pin.
  box.configure({checked:Date.now()});
  assert.equal(box.serve(),'3.2.0');
  assert.match(box.ok(box.launcher,'pin','3.1.0').err,/Using installed 3\.1\.0/);
  assert.equal(box.serve(),'3.1.0');
  fs.appendFileSync(join(box.base,'versions/3.2.0/LICENSE'),'edit');
  box.fails(/3\.2\.0 has local edits \(LICENSE\)/,box.launcher,'pin','3.2.0');
  assert.equal(box.status().installed,'3.1.0');
});

managed('channel offline stops every manager request and leaves the server working',async t=>{
  const box=sandbox(t),old=box.pkg('3.1.0'),next=box.pkg('3.2.0');
  box.ok(old,'setup');
  box.publish('3.2.0',old,next);
  box.ok(box.launcher,'channel','offline');
  assert.equal(box.status().channel,'offline');
  box.configure({checked:1});
  for(const args of [['check-update'],['update'],['update','--all'],['pin','3.2.0']])box.fails(/offline channel does not contact npm/,box.launcher,...args);
  box.ok(box.launcher,'background');
  assert.equal(box.serve(),'3.1.0');
  assert.equal(box.serve('--extended'),'3.1.0');
  assert.match(box.ok(box.launcher,'pin','3.1.0').err,/Using installed 3\.1\.0/);
  // Local installs still work, and pin and rollback stay offline.
  assert.match(box.ok(next,'setup').err,/Kept pinned version 3\.1\.0/);
  box.ok(box.launcher,'channel','stable');
  box.ok(box.launcher,'channel','offline');
  box.ok(next,'setup');
  assert.equal(box.serve(),'3.2.0');
  box.ok(box.launcher,'rollback');
  assert.deepEqual([box.status().installed,box.status().channel],['3.1.0','offline']);
  // A launcher from before offline support reads the same setting as pinned.
  box.configure({checked:1});
  const before=join(box.tmp,'legacy.mjs');
  fs.writeFileSync(before,legacy);
  spawnSync(process.execPath,[before,'background'],{env:box.env});
  assert.notEqual(spawnSync(process.execPath,[before,'update'],{env:box.env}).status,0);
  await new Promise(r=>setTimeout(r,500));
  assert.deepEqual(box.network(),[]);
  box.ok(box.launcher,'channel','stable');
  assert.match(box.ok(box.launcher,'check-update').out,/3\.2\.0/);
  assert.equal(box.network().length,1);
});

managed('startup checks run only when due on channels that allow them',async t=>{
  const box=sandbox(t),old=box.pkg('3.1.0'),next=box.pkg('3.2.0');
  box.ok(old,'setup');
  box.publish('3.2.0',old,next);
  box.configure({checked:Date.now()});
  assert.equal(box.serve(),'3.1.0');
  box.configure({checked:1,channel:'pinned'});
  assert.equal(box.serve(),'3.1.0');
  await new Promise(r=>setTimeout(r,500));
  assert.deepEqual(box.network(),[]);
  box.configure({checked:1,channel:'stable'});
  assert.equal(box.serve(),'3.1.0');
  for(let i=0;i<100&&(box.status().installed!=='3.2.0'||fs.existsSync(join(box.base,'.lock')));i++)await new Promise(r=>setTimeout(r,100));
  assert.equal(box.serve(),'3.2.0');
});

managed('update verifies integrity, compares the same version and updates the launcher',t=>{
  const box=sandbox(t),local=box.pkg('3.1.0',{ui:'/* local build */'}),published=box.pkg('3.1.0'),next=box.pkg('3.2.0',{launcher:'\n// 3.2.0'});
  box.ok(local,'setup');
  box.publish('3.1.0',published,next);
  // Unattended checks do not swap files under one version.
  box.configure({checked:1});
  box.ok(box.launcher,'background');
  assert.match(box.css(),/local build/);
  box.tamper('3.1.0');
  let before=box.tree();
  box.fails(/Only managed installations/,box.launcher,'update','--replcae');
  box.fails(/Integrity mismatch/,box.launcher,'update','--replace');
  assert.equal(box.tree()['.richui/current'],before['.richui/current']);
  assert.deepEqual(box.builds(),['3.1.0']);
  const versions=box.publish('3.1.0',published,next);
  assert.match(box.ok(box.launcher,'update').err,/Kept 3\.1\.0\. .*Run update --replace/);
  assert.match(box.css(),/local build/);
  assert.deepEqual(box.builds(),['3.1.0']);
  box.ok(box.launcher,'update','--all','--replace');
  assert.doesNotMatch(box.css(),/local build/);
  assert.equal(json(join(box.base,'current/.richui-build.json')).integrity,versions['3.1.0'].integrity);
  assert.match(box.css('3.1.0'),/local build/);
  box.clearNetwork();
  box.ok(box.launcher,'update');
  assert.deepEqual(box.network().map(l=>l.split(' ')[0]),['fetch']);
  // Edited files are not reused for an exact version.
  const {build}=box.status();
  fs.appendFileSync(join(box.base,'versions',build,'LICENSE'),'edit');
  box.ok(box.launcher,'pin','3.1.0');
  assert.equal(box.status().files,'intact');
  assert.notEqual(box.status().build,build);
  assert.match(read(join(box.base,'versions',build,'LICENSE')),/edit$/);
  box.ok(box.launcher,'pin','3.2.0');
  assert.match(read(box.launcher),/\/\/ 3\.2\.0$/);
  assert.deepEqual([box.status().installed,box.status().launcherState],['3.2.0','managed']);
  // Going back to an earlier version keeps the newer launcher.
  box.ok(box.launcher,'pin','3.1.0');
  assert.match(read(box.launcher),/\/\/ 3\.2\.0$/);
  assert.equal(box.serve(),'3.1.0');
});

managed('update records npm integrity for identical files without a second copy',t=>{
  const box=sandbox(t),pkg=box.pkg('2.1.1');
  box.ok(box.pkg('2.1.1',{manage:legacy}),'setup');
  assert.equal(box.run(pkg,'status').out.includes('"files": "unrecorded"'),true);
  assert.match(box.ok(pkg,'doctor').out,/File check skipped/);
  box.ok(pkg,'setup');
  assert.deepEqual([box.status().build,box.status().files],['2.1.1','intact']);
  const versions=box.publish('2.1.1',pkg);
  box.ok(box.launcher,'update');
  assert.deepEqual(box.builds(),['2.1.1']);
  assert.equal(json(join(box.base,'current/.richui-build.json')).integrity,versions['2.1.1'].integrity);
});

managed('a failed build or launcher leaves the previous state unchanged',t=>{
  const box=sandbox(t),good=box.pkg('3.1.0'),server=box.pkg('3.2.0',{server:'throw Error("broken server");\n'}),launcher=box.pkg('3.3.0',{manage:'throw Error("broken launcher")\n'});
  box.ok(good,'setup');
  const before=box.tree();
  box.fails(/broken server/,server,'setup');
  assert.deepEqual(box.tree(),before);
  box.publish('3.3.0',good,server,launcher);
  box.fails(/broken launcher/,box.launcher,'update');
  assert.equal(box.serve(),'3.1.0');
  const {installed,previous,launcherState}=box.status();
  assert.deepEqual({installed,previous,launcherState},{installed:'3.1.0',previous:undefined,launcherState:'managed'});
  assert.equal(box.tree()['.richui/launcher.mjs'],before['.richui/launcher.mjs']);
  // The same failure while replacing the previous launcher.
  const old=sandbox(t);
  old.ok(old.pkg('2.0.0',{manage:legacy}),'setup');
  const kept=old.tree(),broken=old.pkg('2.1.1',{launcher:'\nif(process.argv.includes("--self-test"))throw Error("broken launcher");'});
  old.fails(/broken launcher/,broken,'setup');
  for(const f of ['.richui/current','.richui/launcher.mjs','.richui/config.json'])assert.equal(old.tree()[f],kept[f]);
  assert.equal(old.serve(),'2.0.0');
  // First install.
  const empty=sandbox(t);
  empty.fails(/broken server/,empty.pkg('3.2.0',{server:'throw Error("broken server");\n'}),'setup');
  assert.deepEqual(Object.keys(empty.tree()).sort(),['.richui','.richui/versions']);
});

managed('startup recovery works while another command holds the lock',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');box.ok(box.pkg('3.2.0'),'setup');
  fs.writeFileSync(join(box.base,'versions/3.2.0/skills/rich-ui/scripts/server.mjs'),'throw Error("damaged")');
  const lock=join(box.base,'.lock');
  fs.mkdirSync(lock);
  fs.writeFileSync(join(lock,'owner'),JSON.stringify({token:'t',pid:process.pid,host:hostname(),command:'update',created:Date.now()}));
  assert.equal(box.serve(),'3.1.0');
  assert.equal(box.status().installed,'3.2.0');
  fs.rmSync(lock,{recursive:true});
  assert.equal(box.serve(),'3.1.0');
  assert.deepEqual([box.status().installed,box.status().channel],['3.1.0','pinned']);
});

managed('prune lists first and removes only chosen builds',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.0.0',{manage:legacy}),'setup');
  fs.unlinkSync(box.launcher);
  for(const v of ['3.1.0','3.2.0','3.3.0','3.4.0','3.5.0','3.6.0'])box.ok(box.pkg(v),'setup');
  const versions=join(box.base,'versions'),keep={custom:join(box.base,'.tmp-my-notes/keep.txt'),library:join(box.base,'library/items.json'),backup:join(box.base,'backups/mine/notes.txt'),other:join(versions,'notes/a.txt'),outside:join(box.tmp,'outside/a.txt')};
  for(const p of Object.values(keep)){fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,'keep')}
  fs.symlinkSync(dirname(keep.outside),join(versions,'9.9.9'));
  fs.appendFileSync(join(versions,'3.1.0/skills/rich-ui/SKILL.md'),'edit');
  fs.writeFileSync(join(box.home,'.claude.json'),JSON.stringify({mcpServers:{'rich-ui':{command:'node',args:[join(versions,'3.2.0/skills/rich-ui/scripts/server.mjs')]}}}));
  fs.mkdirSync(join(versions,'.stage-abc123'));fs.mkdirSync(join(box.base,'.download-abc123'));
  const before=box.tree(),list=JSON.parse(box.ok(box.launcher,'prune').out);
  assert.deepEqual(box.tree(),before);
  assert.deepEqual(list.keep.map(r=>[r.id,r.keep]),[['3.2.0','registered with an agent'],['3.5.0','previous'],['3.6.0','current']]);
  assert.deepEqual(list.removable.map(r=>[r.id,r.files]),[['3.0.0','unrecorded'],['3.1.0','modified'],['3.3.0','intact'],['3.4.0','intact']]);
  assert.equal(list.leftovers.length,3);
  for(const [pattern,...args] of [[/3\.6\.0 is kept: current/,'3.3.0','3.6.0'],[/3\.5\.0 is kept: previous/,'3.5.0'],[/3\.1\.0 has local edits/,'3.1.0'],[/listed by prune/,'../library'],[/listed by prune/,'9.9.9'],[/listed by prune/,'--all','3.3.0'],[/listed by prune/,'--force']])box.fails(pattern,box.launcher,'prune',...args);
  assert.deepEqual(box.tree(),before);
  assert.deepEqual(JSON.parse(box.ok(box.launcher,'prune','3.3.0').out).removed,['3.3.0']);
  assert.deepEqual(JSON.parse(box.ok(box.launcher,'prune','--all').out).removed,['3.4.0']);
  assert.deepEqual(box.builds(),['3.0.0','3.1.0','3.2.0','3.5.0','3.6.0','9.9.9','notes','.stage-abc123'].sort());
  box.ok(box.launcher,'prune','3.0.0');
  for(const p of Object.values(keep))assert.equal(read(p),'keep');
  // A pinned build stays even after a rebuild of the same version.
  box.ok(box.launcher,'channel','pinned');
  box.ok(box.pkg('3.6.0',{ui:'/* a */'}),'setup','--replace');box.ok(box.pkg('3.6.0',{ui:'/* b */'}),'setup','--replace');
  assert.equal(JSON.parse(box.ok(box.launcher,'prune').out).keep.find(r=>r.id==='3.6.0').keep,'pinned');
  box.ok(box.launcher,'rollback');
  assert.match(box.css(),/\/\* a \*\//);
  box.ok(box.launcher,'uninstall');
  assert.equal(read(keep.library),'keep');
});

managed('HTTPS proxy routes metadata through npm and offline blocks even this route',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.0.0'),'setup');
  box.env.HTTPS_PROXY='http://proxy.invalid:3128';
  fs.writeFileSync(join(box.tmp,'npm.cjs'),`
    require('node:assert/strict').equal(process.argv[2],'view');
    require('node:assert/strict').equal(process.env.HTTPS_PROXY,'http://proxy.invalid:3128');
    console.log(JSON.stringify({name:'richui-for-agents',version:'3.0.1',mcpName:'io.github.Yamamoto789/richui-for-agents',dist:{integrity:'sha512-example'}}));`);
  assert.match(box.ok(box.launcher,'check-update').out,/3\.0\.1/);
  box.ok(box.launcher,'channel','offline');
  box.fails(/offline channel/,box.launcher,'check-update');
  assert.deepEqual(box.network(),[]);
});

managed('upgrades leave a local build of the earlier version without extra options',t=>{
  const box=sandbox(t),local=box.pkg('3.1.0',{ui:'/* local build */',launcher:'\n// local'}),same=box.pkg('3.1.0',{ui:'/* local build */'}),next=box.pkg('3.2.0');
  box.ok(local,'setup');
  // The launcher is protected in the same way, even if the build itself is identical.
  assert.match(box.ok(same,'setup').err,/Kept .*launcher\.mjs\. .*Run setup --replace/);
  assert.match(read(box.launcher),/\/\/ local$/);
  box.ok(same,'setup','--replace');
  assert.equal(read(box.launcher),read(join(same,'integrations/manage.mjs')));
  box.publish('3.2.0',next);
  box.configure({checked:1});
  box.ok(box.launcher,'background');
  assert.equal(box.status().build,'3.2.0');
  assert.match(box.css('3.1.0'),/local build/);
});

managed('a startup check that times out never pins or switches the installed version',async t=>{
  const run=async once=>{
    const box=sandbox(t),stall=join(box.tmp,'stall');
    const server=`import * as disk from 'node:fs';
if(disk.existsSync(${JSON.stringify(stall)})){
  ${once?`disk.rmSync(${JSON.stringify(stall)});`:''}
  await new Promise(r=>setTimeout(r,60000));
}
`;
    box.ok(box.pkg('3.1.0'),'setup');box.ok(box.pkg('3.2.0',{server}),'setup');
    box.configure({checked:Date.now()});
    fs.writeFileSync(stall,'');
    const before=box.tree(),s=session(t,box);
    const {result}=await s.ask('initialize');
    await s.end();
    assert.deepEqual(box.tree(),before);
    assert.deepEqual([box.status().installed,box.status().channel],['3.2.0','stable']);
    fs.rmSync(stall,{force:true});
    assert.equal(box.serve(),'3.2.0');
    return [result.serverInfo.version,s.err];
  };
  const [brief,lasting]=await Promise.all([run(true),run(false)]);
  assert.deepEqual(brief,['3.2.0','']);
  assert.equal(lasting[0],'3.1.0');
  assert.match(lasting[1],/Startup check timed out\. This session uses 3\.1\.0\. Nothing was changed/);
});

managed('an open session keeps its own view after an update and asks to reconnect',async t=>{
  const box=sandbox(t),key='io.github.yamamoto789/reconnect';
  box.ok(box.pkg('3.1.0',{ui:'/* old view */'}),'setup');
  box.configure({checked:Date.now()});
  const old=session(t,box),listed=await old.ask('tools/list'),uri=listed.result.tools[0]._meta.ui.resourceUri;
  const page=await old.ask('resources/read',{uri});
  assert.match(page.result.contents[0].text,/old view/);
  assert.equal(page.result._meta,undefined);
  assert.equal((await old.view()).result.content.length,1);

  box.ok(box.pkg('3.2.0'),'setup');
  const expected={running:'3.1.0',installed:'3.2.0'};
  const call=await old.view();
  assert.equal(call.result.structuredContent.view.title,'Core');
  assert.deepEqual(call.result._meta,{[key]:expected});
  assert.match(call.result.content.at(-1).text,/runs RichUI 3\.1\.0 but 3\.2\.0 is installed.*reconnect/);
  const failed=await old.ask('tools/call',{name:'rich_ui_render',arguments:{}});
  assert.ok(failed.result.isError);
  assert.match(failed.result.content.at(-1).text,/reconnect/);
  // Schema and view still belong to one build.
  assert.deepEqual((await old.ask('tools/list')).result,listed.result);
  for(const known of [uri,'ui://rich-ui/view-v1.html']){
    const {result}=await old.ask('resources/read',{uri:known});
    assert.deepEqual([result.contents[0].uri,result.contents[0].text,result._meta[key]],[known,page.result.contents[0].text,expected]);
  }
  const modern={'io.modelcontextprotocol/protocolVersion':'2026-07-28','io.modelcontextprotocol/clientCapabilities':{}};
  const both=(await old.ask('resources/read',{uri,_meta:modern})).result._meta;
  assert.deepEqual(both[key],expected);
  assert.equal(both['io.modelcontextprotocol/serverInfo'].version,'3.1.0');

  const fresh=session(t,box),latest=(await fresh.ask('tools/list')).result.tools[0]._meta.ui.resourceUri;
  assert.notEqual(latest,uri);
  const reopened=(await fresh.ask('resources/read',{uri})).result;
  assert.equal(reopened.contents[0].uri,uri);
  assert.doesNotMatch(reopened.contents[0].text,/old view/);
  assert.equal(reopened._meta,undefined);
  assert.equal((await fresh.view()).result.content.length,1);
  // The old process never supplies its page under the URI of the new build.
  const {error}=await old.ask('resources/read',{uri:latest});
  assert.equal(error.code,-32002);
  assert.match(error.message,/reconnect/);
  assert.deepEqual(error.data,expected);
  assert.equal(old.child.exitCode,null);
  // Returning to the build that this process runs ends the notice.
  box.ok(box.launcher,'rollback');
  assert.equal((await old.view()).result.content.length,1);
  assert.deepEqual(await Promise.all([old.end(),fresh.end()]),[0,0]);
});
