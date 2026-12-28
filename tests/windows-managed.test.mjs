// Windows runs the real launcher. Other systems run the same cases against Windows paths, junction rules and process lists.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:net';
import {hostname,tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as fs from 'node:fs';

const native=process.platform==='win32',repo=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const user='王 小明';

// Stubs the registry and fails chosen file operations. RICHUI_FAULT is [{op, name, code, times}]. Code KILL ends the process.
const preload=log=>`import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {basename} from 'node:path';
for(const fault of JSON.parse(process.env.RICHUI_FAULT||'[]')){
  const real=fs[fault.op];
  let left=fault.times??Infinity;
  fs[fault.op]=(...args)=>{
    // The last path is the destination of a rename and the only path of a delete.
    if(basename(args[fault.op==='renameSync'?1:0])!==fault.name||left--<=0)return real(...args);
    if(fault.code==='KILL')process.kill(process.pid,'SIGKILL');
    throw Object.assign(Error(fault.code+': injected, '+fault.op),{code:fault.code});
  };
}
syncBuiltinESMExports();
globalThis.fetch=async url=>{
  fs.appendFileSync(${JSON.stringify(log)},'fetch\\n');
  const data=JSON.parse(fs.readFileSync(process.env.RICHUI_REGISTRY)),tag=url.split('/').pop(),v=tag==='latest'?data.latest:tag;
  if(!data.versions[v])return {ok:false,status:404};
  return {ok:true,json:async()=>({name:'richui-for-agents',mcpName:'io.github.Yamamoto789/richui-for-agents',version:v,dist:{integrity:data.versions[v].integrity}})};
};`;
// C:\ is a folder here. Anything Windows refuses without extra rights, or only does through a shell, fails.
const windows=drive=>`import fs from 'node:fs';
import child from 'node:child_process';
import path from 'node:path';
import url from 'node:url';
export {hostname} from 'node:os';
export const {join,resolve,dirname,basename,delimiter,isAbsolute}=path.win32;
const drive=${JSON.stringify(drive)};
const real=p=>/^c:[\\\\/]/i.test(p)?path.join(drive,...p.slice(3).split(/[\\\\/]+/)):p;
const shown=p=>p===drive||p.startsWith(drive+'/')?'C:\\\\'+p.slice(drive.length+1).replaceAll('/','\\\\'):p;
const refuse=(code,op)=>{throw Object.assign(Error(code+': simulated Windows, '+op),{code})};
export const homedir=()=>'C:\\\\Users\\\\${user}';
export const fileURLToPath=u=>shown(url.fileURLToPath(u)),pathToFileURL=p=>url.pathToFileURL(real(p));
export const files={
  renameSync(from,to){
    const old=fs.lstatSync(real(to),{throwIfNoEntry:false});
    if(old&&!old.isFile())refuse('EPERM','rename over a folder or junction');
    fs.renameSync(real(from),real(to));
  },
  symlinkSync(target,path,type){
    if(type!=='junction')refuse('EPERM','symlink');
    fs.symlinkSync(real(target),real(path));
  },
  readlinkSync:p=>shown(fs.readlinkSync(real(p)))+'\\\\',
  realpathSync:p=>shown(fs.realpathSync(real(p))),
  mkdtempSync:p=>shown(fs.mkdtempSync(real(p))),
  linkSync:(a,b)=>fs.linkSync(real(a),real(b)),
  copyFileSync:(a,b)=>fs.copyFileSync(real(a),real(b))
};
for(const op of ['lstatSync','statSync','existsSync','readFileSync','writeFileSync','unlinkSync','rmdirSync','readdirSync','mkdirSync','chmodSync'])
  files[op]=(p,...rest)=>fs[op](real(p),...rest);
function command(file,args,options){
  if(options.shell||!options.windowsHide)throw Error('Unexpected console or shell');
  if(file!==process.execPath)refuse('ENOENT','spawn '+file);
  return [file,args.map(real),{...options,...options.cwd&&{cwd:real(options.cwd)}}];
}
const ps=(field,locale)=>child.execFileSync('/bin/ps',['-A','-ww','-o','pid=','-o',field],{encoding:'utf8',maxBuffer:1<<26,env:{LC_ALL:locale,TZ:'UTC'}})
  .trim().split('\\n').map(l=>l.trim().match(/^(\\d+)\\s*(.*)$/).slice(1));
export function execFileSync(file,args,options){
  if(!file.endsWith('\\\\powershell.exe'))return child.execFileSync(...command(file,args,options));
  if(!isAbsolute(file)||options.shell||!options.windowsHide||Object.keys(options.env).some(k=>/^psmodulepath$/i.test(k)))throw Error('Unexpected PowerShell call');
  const started=new Map(ps('lstart=','C'));
  const list=ps('command=',process.platform==='darwin'?'en_US.UTF-8':'C.UTF-8').map(([pid,line])=>({pid:+pid,command:line.replaceAll(drive,'C:').replace(/C:\\S* \\S*\\.mjs/g,p=>'"'+p.replaceAll('/','\\\\')+'"'),
    started:started.has(pid)?new Date(started.get(pid)+' UTC').toISOString():null}));
  return Buffer.from(JSON.stringify(list)).toString('base64')+'\\r\\n';
}
export const spawn=(...args)=>child.spawn(...command(...args));
`;

function sandbox(t){
  const tmp=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'richui-windows-')));
  t.after(()=>{try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5})}catch{}});
  // shown is the path that the launcher sees, home is where this test finds it.
  const home=join(tmp,'C/Users',user),base=join(home,'.richui'),shown=(...p)=>native?join(home,...p):['C:','Users',user,...p].join('\\').replaceAll('/','\\');
  const registry=join(tmp,'registry.json'),log=join(tmp,'network.log'),tools=join(tmp,'C/Tools');
  fs.mkdirSync(home,{recursive:true});fs.mkdirSync(tools);fs.writeFileSync(log,'');
  fs.writeFileSync(join(tmp,'preload.mjs'),preload(log));
  let manage=read(join(repo,'integrations/manage.mjs'));
  if(!native){
    fs.writeFileSync(join(tmp,'windows.mjs'),windows(join(tmp,'C')));
    const url=JSON.stringify(pathToFileURL(join(tmp,'windows.mjs')).href);
    for(const [from,to] of [["import * as fs from 'node:fs'",'import {files as fs} from '+url],["process.platform==='win32'",'true'],
      ...['os','path','url','child_process'].map(m=>["from 'node:"+m+"'",'from '+url])]){
      assert.equal(manage.split(from).length,2,from);
      manage=manage.replace(from,to);
    }
  }
  const npm=join(tools,'node_modules/npm/bin/npm-cli.js');
  fs.mkdirSync(dirname(npm),{recursive:true});
  fs.writeFileSync(npm,`const fs=require('fs'),args=process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)},'npm '+args[0]+'\\n');
if(args[0]==='view')console.log(JSON.stringify({name:'richui-for-agents',version:'3.9.0',mcpName:'io.github.Yamamoto789/richui-for-agents',dist:{integrity:'sha512-example'}}));
else{
  const v=args.at(-1).split('@').pop(),item=JSON.parse(fs.readFileSync(process.env.RICHUI_REGISTRY)).versions[v];
  fs.cpSync(item.dir,'node_modules/richui-for-agents',{recursive:true});
  fs.writeFileSync('package-lock.json',JSON.stringify({packages:{'node_modules/richui-for-agents':{version:v,integrity:item.integrity}}}));
}`);
  const env={...process.env,HOME:home,USERPROFILE:home,APPDATA:shown('AppData/Roaming'),LOCALAPPDATA:shown('AppData/Local'),RICHUI_REGISTRY:registry,
    npm_execpath:native?npm:'C:\\Tools\\node_modules\\npm\\bin\\npm-cli.js',NODE_OPTIONS:'--import='+pathToFileURL(join(tmp,'preload.mjs'))};
  for(const key of Object.keys(env))if(/^(npm_config_)?(https?|all)_proxy$/i.test(key))delete env[key];
  let count=0;
  const launcher=join(base,'launcher.mjs');
  const box={
    tmp,home,base,launcher,env,shown,manage,
    pkg(version,{ui='',launcher='',server=''}={}){
      const dir=join(tmp,'C/pkg-'+version+'-'+count++);
      for(const part of ['skills/rich-ui','integrations'])fs.cpSync(join(repo,part),join(dir,part),{recursive:true});
      fs.copyFileSync(join(repo,'LICENSE'),join(dir,'LICENSE'));
      fs.writeFileSync(join(dir,'package.json'),JSON.stringify({...json(join(repo,'package.json')),version}));
      fs.writeFileSync(join(dir,'integrations/manage.mjs'),manage+launcher);
      const main=join(dir,'skills/rich-ui/scripts/server.mjs'),code=read(main).replace(/(title:'RichUI',version:')[^']+/,'$1'+version);
      assert.ok(code.includes("title:'RichUI',version:'"+version+"'"));
      fs.writeFileSync(main,server+code);
      fs.appendFileSync(join(dir,'skills/rich-ui/scripts/ui.css'),ui);
      return dir;
    },
    publish(latest,...dirs){
      fs.writeFileSync(registry,JSON.stringify({latest,versions:Object.fromEntries(dirs.map(dir=>[json(join(dir,'package.json')).version,
        {dir,integrity:'sha512-'+createHash('sha256').update(dir).digest('hex')}]))}));
    },
    // Packages run through the npm entry, like npx and the installer do.
    run(from,args,{faults,...extra}={}){
      const script=from===launcher?launcher:join(from,'integrations/install.mjs');
      const r=spawnSync(process.execPath,[script,...args],{env:{...env,...faults&&{RICHUI_FAULT:JSON.stringify(faults)},...extra},cwd:home,encoding:'utf8',timeout:60000});
      return {code:r.status,signal:r.signal,out:r.stdout,err:r.stderr};
    },
    ok(from,...args){
      const r=box.run(from,args);
      assert.equal(r.code,0,args.join(' ')+'\n'+r.err);
      return r;
    },
    fails(pattern,from,args,extra){
      const r=box.run(from,args,extra);
      assert.notEqual(r.code,0,args.join(' ')+' should fail\n'+r.out);
      assert.match(r.err,pattern);
      return r;
    },
    status:()=>JSON.parse(box.ok(launcher,'status').out),
    serve(...flags){
      const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{}})+'\n';
      const r=spawnSync(process.execPath,[launcher,'serve',...flags],{env,cwd:home,encoding:'utf8',input,timeout:60000});
      assert.equal(r.status,0,r.stderr);
      return JSON.parse(r.stdout).result.serverInfo.version;
    },
    // Follows the public path, so it fails when the junction is missing or points elsewhere.
    current:()=>json(join(base,'current/package.json')).version,
    config:()=>json(join(base,'config.json')),
    configure:changes=>fs.writeFileSync(join(base,'config.json'),JSON.stringify({...box.config(),...changes})),
    builds:()=>fs.readdirSync(join(base,'versions')).sort(),
    // Only temporary entries start with a dot.
    leftovers:()=>[base,join(base,'versions')].flatMap(d=>fs.readdirSync(d)).filter(f=>f.startsWith('.')),
    lock(owner){
      fs.mkdirSync(join(base,'.lock'));
      if(owner)fs.writeFileSync(join(base,'.lock/owner'),JSON.stringify({token:'t',host:hostname(),command:'update',created:Date.now(),...owner}));
    }
  };
  return box;
}
const exited=()=>spawnSync(process.execPath,['-e','']).pid;
const managed=(title,fn,options={})=>test((native?'Windows: ':'simulated Windows: ')+title,options,fn);

managed('the installer commands set up, link, serve, check and detach',t=>{
  const box=sandbox(t),pkg=box.pkg('3.1.0'),rules=join(box.home,'.codex/AGENTS.md'),claude=join(box.home,'.claude/CLAUDE.md');
  for(const f of [rules,claude])fs.mkdirSync(dirname(f));
  fs.writeFileSync(rules,'我的偏好\r\n# Code');
  const setup=JSON.parse(box.ok(pkg,'setup','--proactive=codex,claude','--presentation','rich').out);
  assert.deepEqual([setup.installed,setup.files,setup.launcherState,setup.presentation],['3.1.0','intact','managed','rich']);
  assert.equal(setup.launcher,box.shown('.richui/launcher.mjs'));
  assert.ok(fs.lstatSync(join(box.base,'current')).isSymbolicLink());
  box.ok(pkg,'link-skill');box.ok(pkg,'link-skill');
  const skill=join(box.home,'.agents/skills/rich-ui');
  for(const dir of [skill,join(box.base,'current/skills/rich-ui')])assert.equal(read(join(dir,'SKILL.md')),read(join(repo,'skills/rich-ui/SKILL.md')));
  box.ok(pkg,'channel','stable');
  box.configure({checked:Date.now()});
  assert.equal(box.status().skill,true);
  const {out}=box.ok(pkg,'doctor','--proactive');
  assert.match(out,/MCP self-test passed/);
  assert.match(out,/File check passed/);
  for(const key of ['codex','claude'])assert.match(out,new RegExp('"'+key+'": "managed"'));
  assert.equal(box.serve(),'3.1.0');
  assert.equal(box.serve('--extended'),'3.1.0');
  box.ok(box.launcher,'presentation','minimal');
  assert.equal(box.ok(box.launcher,'presentation').out.trim(),'minimal');
  assert.equal(box.ok(box.launcher,'doctor','--proactive').out.includes('"codex": "outdated"'),false);
  // Repeating setup changes nothing.
  const before=read(rules);
  box.ok(pkg,'setup','--proactive=codex,claude');
  assert.equal(read(rules),before);
  assert.deepEqual([box.builds(),box.leftovers()],[['3.1.0'],[]]);
  box.ok(box.launcher,'uninstall');
  assert.equal(read(rules),'我的偏好\r\n# Code');
  for(const p of [claude,skill,join(box.base,'current'),box.launcher])assert.equal(fs.lstatSync(p,{throwIfNoEntry:false}),undefined);
  assert.ok(fs.existsSync(join(box.base,'versions/3.1.0/skills/rich-ui/SKILL.md')));
  box.ok(pkg,'setup');
  assert.equal(box.current(),'3.1.0');
});

managed('stable updates run through npm without a shell, and rollback and pin switch back',async t=>{
  const box=sandbox(t),old=box.pkg('3.1.0'),next=box.pkg('3.2.0',{launcher:'\n// 3.2.0'});
  box.ok(old,'setup');box.ok(old,'link-skill');
  box.publish('3.2.0',old,next);
  box.configure({checked:1});
  // The detached check of a normal session installs the update.
  assert.equal(box.serve(),'3.1.0');
  for(let i=0;i<300&&(!read(box.launcher).endsWith('// 3.2.0')||fs.existsSync(join(box.base,'.lock')));i++)await new Promise(r=>setTimeout(r,100));
  assert.deepEqual([box.current(),box.serve(),box.status().previous,box.status().launcherState],['3.2.0','3.2.0','3.1.0','managed']);
  assert.match(read(join(box.home,'.agents/skills/rich-ui/scripts/server.mjs')),/version:'3\.2\.0'/);
  assert.deepEqual(read(join(box.tmp,'network.log')).trim().split('\n'),['fetch','npm install']);
  box.ok(box.launcher,'rollback');
  assert.deepEqual([box.current(),box.status().channel],['3.1.0','pinned']);
  box.fails(/Pinned/,box.launcher,['update']);
  box.ok(box.launcher,'channel','stable');
  box.ok(box.launcher,'update');
  assert.equal(box.current(),'3.2.0');
  box.ok(box.launcher,'pin','3.1.0');
  assert.deepEqual([box.current(),box.leftovers()],['3.1.0',[]]);
});

managed('npm is found next to Node or on PATH, and proxies use it',async t=>{
  const box=sandbox(t),proxy={HTTPS_PROXY:'http://127.0.0.1:9'};
  box.ok(box.pkg('3.1.0'),'setup');
  assert.match(box.run(box.launcher,['check-update'],proxy).out,/3\.9\.0/);
  if(native){
    // The npm shipped with Node has to start and contact this proxy, which refuses.
    const asked=[],server=createServer(s=>s.on('error',()=>{}).once('data',d=>{asked.push(String(d));s.end('HTTP/1.1 403 Forbidden\r\n\r\n')}));
    t.after(()=>server.close());
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    const child=spawn(process.execPath,[box.launcher,'check-update'],{env:{...box.env,HTTPS_PROXY:'http://127.0.0.1:'+server.address().port,npm_execpath:'C:\\other\\yarn.js'},stdio:'ignore'});
    assert.notEqual(await new Promise(r=>child.on('close',r)),0);
    assert.match(asked[0]??'',/^CONNECT registry\.npmjs\.org:443/);
  }else{
    const other={...proxy,npm_execpath:'C:\\other\\yarn.js'};
    assert.match(box.run(box.launcher,['check-update'],{...other,PATH:'relative;"C:\\Tools";C:\\missing'}).out,/3\.9\.0/);
    box.fails(/npm not found/,box.launcher,['check-update'],{...other,PATH:'Tools'});
    box.publish('3.2.0',box.pkg('3.2.0'));
    box.fails(/Cannot find npm\. Install Node\.js/,box.launcher,['update'],{npm_execpath:'',PATH:''});
  }
  assert.deepEqual([box.current(),box.builds(),box.leftovers()],['3.1.0',['3.1.0'],[]]);
});

managed('an interrupted switch keeps a working version and is repaired',t=>{
  const box=sandbox(t),next=box.pkg('3.2.0'),link=join(box.base,'current'),parked=join(box.base,'.current-old');
  box.ok(box.pkg('3.1.0'),'setup');
  box.configure({checked:Date.now()});
  // Ends between the two renames.
  const crash=faults=>assert.notEqual(box.run(next,['setup'],{faults}).code,0);
  crash([{op:'renameSync',name:'current',code:'KILL'}]);
  assert.ok(!fs.existsSync(link)&&fs.existsSync(parked)&&fs.existsSync(join(box.base,'.lock')));
  assert.equal(box.serve(),'3.1.0');
  assert.equal(box.current(),'3.1.0');
  assert.ok(!fs.existsSync(parked)&&!fs.existsSync(join(box.base,'.lock')));
  // A command that is still running keeps its lock. The old version stays available without a repair.
  crash([{op:'renameSync',name:'current',code:'KILL'}]);
  fs.rmSync(join(box.base,'.lock'),{recursive:true});
  box.lock({pid:process.pid});
  assert.equal(box.serve(),'3.1.0');
  assert.equal(box.status().installed,'3.1.0');
  assert.ok(!fs.existsSync(link));
  fs.rmSync(join(box.base,'.lock'),{recursive:true});
  assert.match(box.ok(box.launcher,'doctor').out,/File check passed/);
  assert.equal(box.current(),'3.1.0');
  // Ends after the second rename, before the old link is removed.
  crash([{op:'unlinkSync',name:'.current-old',code:'KILL'}]);
  assert.equal(box.current(),'3.2.0');
  assert.ok(fs.existsSync(parked));
  box.ok(next,'setup');
  assert.deepEqual([box.current(),box.serve(),fs.existsSync(parked)],['3.2.0','3.2.0',false]);
});

managed('short blocks are retried and lasting failures leave the installed version',t=>{
  const box=sandbox(t),old=box.pkg('3.1.0'),next=box.pkg('3.2.0',{launcher:'\n// 3.2.0'});
  box.ok(old,'setup');
  const config=read(join(box.base,'config.json')),unchanged=()=>{
    assert.deepEqual([box.current(),box.status().installed,box.status().launcherState],['3.1.0','3.1.0','managed']);
    assert.equal(read(box.launcher),box.manage);
    assert.equal(read(join(box.base,'config.json')),config);
    assert.deepEqual(box.leftovers(),[]);
  };
  for(const name of ['current','.current-old','launcher.mjs','3.2.0']){
    box.fails(/EIO: injected/,next,['setup'],{faults:[{op:'renameSync',name,code:'EIO',times:1}]});
    unchanged();
    fs.rmSync(join(box.base,'versions/3.2.0'),{recursive:true,force:true});
  }
  box.fails(/broken server/,box.pkg('3.3.0',{server:'throw Error("broken server");\n'}),['setup']);
  unchanged();
  const r=box.run(next,['setup'],{faults:['current','.current-old','launcher.mjs','3.2.0','config.json'].map((name,i)=>({op:'renameSync',name,code:['EPERM','EACCES','EBUSY'][i%3],times:3}))
    .concat({op:'unlinkSync',name:'.current-old',code:'EBUSY',times:2},{op:'rmdirSync',name:'scripts',code:'ENOTEMPTY',times:2})});
  assert.equal(r.code,0,r.err);
  assert.deepEqual([box.current(),box.status().previous,box.leftovers()],['3.2.0','3.1.0',[]]);
  assert.match(read(box.launcher),/\/\/ 3\.2\.0$/);
});

managed('a damaged version falls back at startup and releases its lock',t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');box.ok(box.pkg('3.2.0'),'setup');
  fs.writeFileSync(join(box.base,'versions/3.2.0/skills/rich-ui/scripts/server.mjs'),'throw Error("damaged")');
  assert.equal(box.serve(),'3.1.0');
  assert.deepEqual([box.current(),box.status().channel,box.leftovers()],['3.1.0','pinned',[]]);
});

managed('locks follow process start times and running launchers',async t=>{
  const box=sandbox(t),lock=join(box.base,'.lock');
  box.ok(box.pkg('3.1.0'),'setup');
  box.lock({pid:exited(),created:1});
  assert.match(box.ok(box.launcher,'channel','notify').err,/Recovered a lock/);
  // The number now belongs to a process that started later.
  box.lock({pid:process.pid,created:1});
  box.ok(box.launcher,'channel','stable');
  box.lock({pid:process.pid});
  box.fails(/Another RichUI command is running \(update, pid \d+/,box.launcher,['channel','notify']);
  assert.equal(box.status().channel,'stable');
  fs.rmSync(lock,{recursive:true});
  // An old lock without an owner stays while a launcher command runs.
  box.lock();
  const past=new Date(Date.now()-3600000);
  fs.utimesSync(lock,past,past);
  const busy=spawn(process.execPath,['-e','setInterval(()=>{},1000)',box.launcher,'background'],{stdio:'ignore'});
  t.after(()=>busy.kill());
  await new Promise(r=>busy.once('spawn',r));
  box.fails(/owner is unknown/,box.launcher,['channel','notify']);
  busy.kill();
  await new Promise(r=>busy.once('exit',r));
  box.ok(box.launcher,'channel','notify');
  assert.deepEqual(box.leftovers(),[]);
});

managed('one of several processes takes over an abandoned lock',async t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');
  for(let round=0;round<2;round++){
    box.lock({token:'t'+round,pid:exited(),created:1});
    const results=await Promise.all(Array.from({length:6},()=>new Promise(done=>{
      const child=spawn(process.execPath,[box.launcher,'channel','notify'],{env:box.env,stdio:['ignore','ignore','pipe']});
      let err='';
      child.stderr.on('data',d=>err+=d);
      child.on('close',code=>done({code,err}));
    })));
    assert.ok(results.some(r=>r.code===0),results.map(r=>r.err).join('\n'));
    for(const r of results)if(r.code)assert.match(r.err,/Another RichUI command|took over the RichUI lock|owner is unknown/);
    assert.deepEqual(box.leftovers(),[]);
  }
});

managed('sessions that start during switches always find a version',async t=>{
  const box=sandbox(t);
  box.ok(box.pkg('3.1.0'),'setup');box.ok(box.pkg('3.2.0'),'setup');
  let switching=true;
  const watch=async()=>{
    const seen=[];
    while(switching)seen.push(await new Promise(done=>{
      const child=spawn(process.execPath,[box.launcher,'status'],{env:box.env,stdio:['ignore','pipe','pipe']});
      let out='',err='';
      child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>err+=d);
      child.on('close',code=>done(code?err:JSON.parse(out).installed));
    }));
    return seen;
  };
  const readers=[watch(),watch(),watch()];
  for(let i=0;i<6;i++){
    const code=await new Promise(done=>spawn(process.execPath,[box.launcher,'rollback'],{env:box.env,stdio:'ignore'}).on('close',done));
    assert.equal(code,0);
  }
  switching=false;
  const seen=(await Promise.all(readers)).flat();
  assert.ok(seen.length>3);
  for(const version of seen)assert.match(version,/^3\.[12]\.0$/);
});

managed('prune keeps versions that agents register with any separator',t=>{
  const box=sandbox(t);
  for(const v of ['3.1.0','3.2.0','3.3.0','3.4.0','3.5.0','3.6.0'])box.ok(box.pkg(v),'setup');
  const entry=v=>box.shown('.richui/versions',v,'skills/rich-ui/scripts/server.mjs');
  const desktop=join(box.home,'AppData/Roaming/Claude/claude_desktop_config.json');
  fs.mkdirSync(dirname(desktop),{recursive:true});fs.mkdirSync(join(box.home,'.codex'));
  fs.writeFileSync(desktop,JSON.stringify({mcpServers:{'rich-ui':{command:'node',args:[entry('3.1.0').toUpperCase()]}}}));
  fs.writeFileSync(join(box.home,'.codex/config.toml'),"[mcp_servers.rich-ui]\r\ncommand = 'node'\r\nargs = ['"+entry('3.2.0').replaceAll('\\','/')+"']\r\n");
  fs.writeFileSync(join(box.home,'.claude.json'),JSON.stringify({mcpServers:{'rich-ui':{command:'node',args:[box.shown('.richui/launcher.mjs'),'serve']}}}));
  assert.equal(box.status().agents['Claude Code'],'3.6.0');
  const list=JSON.parse(box.ok(box.launcher,'prune').out);
  assert.deepEqual(list.keep.map(r=>[r.id,r.keep]),[['3.1.0','registered with an agent'],['3.2.0','registered with an agent'],['3.5.0','previous'],['3.6.0','current']]);
  assert.deepEqual(JSON.parse(box.ok(box.launcher,'prune','--all').out).removed,['3.3.0','3.4.0']);
  assert.deepEqual([box.builds(),box.leftovers()],[['3.1.0','3.2.0','3.5.0','3.6.0'],[]]);
});

managed('existing folders and read-only instructions are never replaced',t=>{
  const box=sandbox(t),pkg=box.pkg('3.1.0'),skill=join(box.home,'.agents/skills/rich-ui'),rules=join(box.home,'.codex/AGENTS.md');
  fs.mkdirSync(dirname(rules));
  fs.writeFileSync(rules,'Mine');fs.chmodSync(rules,0o444);
  box.fails(/codex instructions read-only\. Kept existing files/,pkg,['setup','--proactive=codex']);
  assert.equal(read(rules),'Mine');
  fs.chmodSync(rules,0o666);
  box.ok(pkg,'setup');
  fs.mkdirSync(skill,{recursive:true});
  fs.writeFileSync(join(skill,'mine.txt'),'keep');
  box.fails(/EEXIST/,pkg,['link-skill']);
  box.ok(pkg,'uninstall');
  assert.equal(read(join(skill,'mine.txt')),'keep');
  // A real folder in place of the link, or of the parked link, is reported and kept.
  for(const name of ['current','.current-old']){
    fs.mkdirSync(join(box.base,name));
    fs.writeFileSync(join(box.base,name,'mine.txt'),'keep');
    assert.notEqual(box.run(pkg,['setup']).code,0);
    assert.equal(read(join(box.base,name,'mine.txt')),'keep');
    fs.rmSync(join(box.base,name),{recursive:true});
  }
  box.ok(pkg,'setup');
  assert.equal(box.current(),'3.1.0');
});

managed('Store and classic Claude Desktop profiles both protect directly registered builds',t=>{
  const box=sandbox(t);
  for(const v of ['3.1.0','3.2.0','3.3.0','3.4.0'])box.ok(box.pkg(v),'setup');
  const store='AppData/Local/Packages/Claude_example123/LocalCache/Roaming/Claude';
  for(const [dir,version] of [[store,'3.1.0'],['AppData/Roaming/Claude','3.2.0']]){
    const folder=join(box.home,dir);
    fs.mkdirSync(folder,{recursive:true});
    const args=[box.shown('.richui/versions',version,'skills/rich-ui/scripts/server.mjs')];
    fs.writeFileSync(join(folder,'claude_desktop_config.json'),JSON.stringify({mcpServers:{'rich-ui':{command:'node',args}}}));
  }
  const statuses=box.status().agents;
  assert.equal(Object.keys(statuses).filter(k=>k.startsWith('Claude Desktop')).length,2);
  assert.deepEqual(JSON.parse(box.ok(box.launcher,'prune','--all').out).removed,[]);
  assert.equal(box.builds().length,4);
});
