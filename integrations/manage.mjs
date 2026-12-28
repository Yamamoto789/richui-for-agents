// Managed installs on macOS, Linux and Windows. Builds are never edited in place. Upgrades switch the current link, then the launcher.
import {homedir,hostname} from 'node:os';
import {join,resolve,dirname,basename,delimiter,isAbsolute} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import * as fs from 'node:fs';

const windows=process.platform==='win32';
const here=fileURLToPath(import.meta.url),root=resolve(dirname(here),'..');
const base=join(homedir(),'.richui'),versions=join(base,'versions'),link=join(base,'current');
// Windows cannot replace a directory link in one step. The old link waits here while the new one moves in.
const parked=join(base,'.current-old');
const config=join(base,'config.json'),launcher=join(base,'launcher.mjs'),lock=join(base,'.lock');
const skill=join(homedir(),'.agents/skills/rich-ui'),target=join(link,'skills/rich-ui');
const name='richui-for-agents',registry='https://registry.npmjs.org/';
const parts=['skills/rich-ui','package.json','LICENSE'],manifest='.richui-build.json';
const day=86400000,lockLimit=600000;
// Launchers released before config.json recorded them. 1.5.0, 1.6.0 and 2.0.0 shipped the same file.
const legacy=new Set(['c2f0029aa9bf656d67aff0ed7571e38d790d0acc857efb5d1f0cc98082596c5a']);
// Store installs can redirect Roaming settings to a private MSIX directory.
export function desktopProfiles(){
  if(!windows)return [join(homedir(),'Library/Application Support/Claude/claude_desktop_config.json')];
  const name='claude_desktop_config.json';
  const classic=join(process.env.APPDATA||join(homedir(),'AppData/Roaming'),'Claude',name);
  const packages=join(process.env.LOCALAPPDATA||join(homedir(),'AppData/Local'),'Packages');
  const profiles=[];
  if(file(packages)){
    for(const dir of fs.readdirSync(packages,{withFileTypes:true})){
      if(!dir.isDirectory()||!/^Claude_[a-z0-9]+$/i.test(dir.name))continue;
      const root=join(packages,dir.name,'LocalCache/Roaming/Claude');
      if(file(root)?.isDirectory())profiles.push(join(root,name));
    }
  }
  if(!profiles.length||file(classic))profiles.unshift(classic);
  return profiles.sort();
}
function agentConfigs(){
  return [['Claude Code','.claude.json'],...desktopProfiles().map((path,i)=>[i?'Claude Desktop ('+(i+1)+')':'Claude Desktop',path]),['Codex','.codex/config.toml']];
}
const commands=['setup','link-skill','channel','presentation','background','update','pin','rollback','prune','uninstall'];
// When the server offers RichUI. The server resolves --presentation, RICHUI_PRESENTATION, then this saved choice.
export const modes=['auto','rich','minimal','explicit'];
let token;

const file=p=>fs.lstatSync(p,{throwIfNoEntry:false});
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const note=msg=>console.error('RichUI: '+msg);
const newer=(a,b)=>a.localeCompare(b,'en',{numeric:true})>0;
function check(ok,msg){if(!ok)throw Error(msg)}
const same=(a,b)=>windows?a.toLowerCase()===b.toLowerCase():a===b;
// Windows paths differ in case, and JSON or TOML files may escape or reverse their separators.
const plain=text=>windows?text.replace(/[\\/]+/g,'/').toLowerCase():text;
// Virus scanners and other readers briefly block renames and deletes on Windows.
function retry(fn){
  const start=Date.now();
  for(let wait=10;;wait=Math.min(wait*2,250)){
    try{return fn()}
    catch(e){if(!windows||!['EPERM','EACCES','EBUSY','ENOTEMPTY'].includes(e.code)||Date.now()-start>10000)throw e}
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,wait);
  }
}
const rename=(from,to)=>retry(()=>fs.renameSync(from,to));
const unlink=path=>retry(()=>fs.unlinkSync(path));
// For temporary entries. Links are removed and never followed. prune lists anything Windows keeps in use.
function remove(path){
  if(!windows)return fs.rmSync(path,{recursive:true,force:true});
  const walk=p=>{
    const s=file(p);
    if(s?.isDirectory()){
      for(const f of fs.readdirSync(p))walk(join(p,f));
      fs.rmdirSync(p);
    }else if(s)fs.unlinkSync(p);
  };
  try{retry(()=>walk(path))}
  catch(e){note('Could not remove '+path+' ('+e.code+').')}
}
// Junctions need neither administrator rights nor Developer Mode.
function linkTo(dir,path){
  if(!windows)return fs.symlinkSync(dir,path);
  let made;
  try{
    fs.symlinkSync(dir,path,'junction');
    made=true;
    fs.statSync(path);
  }catch(e){
    if(made)remove(path);
    if(e.code==='EEXIST')throw e;
    throw Error('Cannot create a directory junction at '+path+' ('+e.code+'). Managed installs need a home folder on a local NTFS or ReFS drive. Use npx instead.');
  }
}
// Junction targets are returned with a trailing separator.
function linked(path){
  try{return retry(()=>fs.readlinkSync(path)).replace(/[\\/]+$/,'')}
  catch(e){if(['ENOENT','ENOTDIR'].includes(e.code))return null;throw e}
}
// Windows only has npm.cmd, which needs a shell. Run the npm-cli.js behind it with this Node instead.
function npm(args,options){
  if(!windows)return execFileSync('npm',args,options);
  const dirs=[dirname(process.execPath),...(process.env.PATH||'').split(delimiter).map(d=>d.replace(/"/g,''))];
  const cli=[process.env.npm_execpath||'',...dirs.map(d=>join(d,'node_modules/npm/bin/npm-cli.js'))]
    .find(p=>isAbsolute(p)&&basename(p)==='npm-cli.js'&&fs.existsSync(p));
  if(!cli)throw Error('Cannot find npm. Install Node.js with npm, or add its folder to PATH.',{cause:{code:'npm not found'}});
  return execFileSync(process.execPath,[cli,...args],{windowsHide:true,...options});
}
function version(v){
  check(typeof v==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v),'Expected stable x.y.z');
  return v;
}
// A build is x.y.z, or x.y.z+digest when that version is already installed with other files.
const isBuild=id=>/^\d+\.\d+\.\d+(\+[0-9a-f]{12})?$/.test(id);
const number=id=>id.split('+')[0];

// Offline is stored as pinned so that a launcher without offline support also stops checking.
function readConfig(){
  if(!file(config))return {channel:'stable',checked:0};
  const {offline,...c}=retry(()=>json(config));
  if(offline&&c.channel==='pinned')c.channel='offline';
  return c;
}
function presentation(c){
  const mode=c.presentation??'auto';
  if(!modes.includes(mode))note('Unknown presentation '+JSON.stringify(mode)+' in '+config+'. The server rejects it. Run presentation with '+modes.join(', ')+'.');
  return mode;
}
function save(c){
  owned();
  replace(config,JSON.stringify(c.channel==='offline'?{...c,channel:'pinned',offline:true}:c,null,2));
}
function replace(path,data,mode=0o600){
  const tmp=join(base,'.tmp-'+randomUUID());
  try{
    fs.writeFileSync(tmp,data,{flag:'wx',mode});
    rename(tmp,path);
  }finally{remove(tmp)}
}

// Older launchers only create and remove an empty .lock. An owner file inside it stops them from removing ours.
// Whoever replaces a dead owner adds after-<token>. Exclusive links let one process win each takeover.
function owner(){
  try{
    return retry(()=>{
      let last=null,path=join(lock,'owner');
      while(file(path)){last=json(path);path=join(lock,'after-'+last.token)}
      return last;
    });
  }catch{return undefined}
}
function owned(){check(token&&owner()?.token===token,'Another command took over the RichUI lock. Run this command again.')}
// Windows has no ps. The script is fixed, and Base64 keeps paths intact in every console code page.
function processes(){
  const script="$ErrorActionPreference='Stop';"+
    "$json=Get-CimInstance Win32_Process -Property ProcessId,CreationDate,CommandLine|ForEach-Object{"+
    "$started=$null;if($_.CreationDate){$started=$_.CreationDate.ToUniversalTime().ToString('o')};"+
    "New-Object PSObject -Property @{pid=$_.ProcessId;started=$started;command=$_.CommandLine}}|ConvertTo-Json -Compress;"+
    "[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json))";
  // Module paths inherited from PowerShell 7 break the built-in version.
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k.toLowerCase()!=='psmodulepath'));
  const exe=join(process.env.SystemRoot||'C:\\Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
  const out=execFileSync(exe,['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',timeout:20000,maxBuffer:1<<26,windowsHide:true,stdio:['ignore','pipe','ignore'],env});
  const list=JSON.parse(Buffer.from(out,'base64').toString());
  check(list.some(p=>p.pid===process.pid),'Incomplete process list');
  return list;
}
function dead({pid,created}){
  try{process.kill(pid,0)}
  catch(e){
    if(e.code==='ESRCH')return true;
    // Windows reuses numbers quickly, also for processes that this user cannot open.
    if(!windows||e.code!=='EPERM')return false;
  }
  try{
    if(windows){
      const found=processes().find(p=>p.pid===pid);
      return !found||Date.parse(found.started)>created+2000;
    }
    const [state,...start]=execFileSync('ps',['-o','stat=','-o','lstart=','-p',String(pid)],{encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore'],env:{PATH:'/bin:/usr/bin',LC_ALL:'C',TZ:'UTC'}}).trim().split(/\s+/);
    // A process that started after the lock was taken only reuses the number.
    return state.startsWith('Z')||Date.parse(start.join(' ')+' UTC')>created+2000;
  }catch{return false}
}
function launcherRunning(){
  try{
    if(windows)return processes().some(p=>p.pid!==process.pid&&[launcher,join(fs.realpathSync(base),'launcher.mjs')].some(path=>
      commands.includes(plain(p.command||'').split(plain(path))[1]?.match(/^"?\s+"?([a-z-]+)/)?.[1])));
    const list=execFileSync('ps',['-A','-ww','-o','pid=','-o','command='],{encoding:'utf8',timeout:5000,maxBuffer:1<<26,stdio:['ignore','pipe','ignore'],env:{PATH:'/bin:/usr/bin'}});
    const paths=[launcher,fs.realpathSync(base)+'/launcher.mjs'];
    return list.split('\n').some(line=>parseInt(line)!==process.pid&&paths.some(p=>commands.includes(line.split(p+' ')[1]?.split(' ')[0])));
  }catch{return true}
}
function abandoned(held){
  if(held&&held.host===hostname())return dead(held);
  // No usable owner. Managed commands time out well within the limit.
  const age=Date.now()-(file(lock)?.mtimeMs??Date.now());
  return age>lockLimit&&!launcherRunning();
}
function acquire(command){
  const me={token:randomUUID(),pid:process.pid,host:hostname(),command,created:Date.now()};
  let entry=join(lock,'owner'),held,recovered;
  try{retry(()=>fs.mkdirSync(lock,{mode:0o700}))}
  catch(e){
    if(e.code!=='EEXIST')throw e;
    held=owner();
    check(abandoned(held),held
      ?'Another RichUI command is running ('+held.command+', pid '+held.pid+', since '+new Date(held.created).toISOString()+'). Try again when it finishes.'
      :'RichUI is locked by '+lock+' and its owner is unknown. Try again in 10 minutes. If it stays locked and no launcher.mjs command is running, remove that folder.');
    if(held)entry=join(lock,'after-'+held.token);
    recovered=true;
  }
  const tmp=join(base,'.tmp-'+me.token);
  try{
    fs.writeFileSync(tmp,JSON.stringify(me),{flag:'wx',mode:0o600});
    retry(()=>fs.linkSync(tmp,entry));
  }catch(e){
    // macOS can return EINVAL if the winner renames the lock directory during link().
    const lostRace=e.code==='EINVAL'&&e.syscall==='link'&&held&&owner()?.token!==held.token;
    if(!lostRace&&!['EEXIST','ENOENT'].includes(e.code)){
      // Drives without hard links would otherwise stay locked by an empty folder.
      if(!recovered)try{fs.rmdirSync(lock)}catch{}
      throw e;
    }
  }
  finally{remove(tmp)}
  if(owner()?.token!==me.token){
    try{if(json(entry).token===me.token)unlink(entry)}catch{}
    throw Error('Another RichUI command started first. Try again when it finishes.');
  }
  token=me.token;
  if(recovered)note('Recovered a lock left by an interrupted command.');
  try{unpark()}
  catch(e){release();throw e}
}
function release(){
  if(owner()?.token===token){
    const tmp=join(base,'.tmp-'+randomUUID());
    let old=tmp;
    try{rename(lock,tmp)}
    catch(e){
      // A server keeps running after it recovers, so its lock must not stay behind.
      if(!windows)throw e;
      old=lock;
    }
    remove(old);
  }
  token=undefined;
}

function active(){
  // A switch can finish between the first two reads, so look at the link again.
  const dir=linked(link)??(windows?linked(parked)??linked(link):null);
  if(dir===null)return null;
  const id=basename(dir);
  check(isBuild(id)&&same(dir,join(versions,id)),'Unexpected current link');
  return id;
}
// Completes or reverts a Windows switch that was interrupted between its two renames.
function unpark(){
  if(!windows||!file(parked))return;
  check(file(parked).isSymbolicLink(),'Unexpected entry at '+parked);
  if(file(link))unlink(parked);
  else rename(parked,link);
}
function builds(){
  if(!file(versions))return [];
  return fs.readdirSync(versions,{withFileTypes:true}).filter(d=>d.isDirectory()&&isBuild(d.name)).map(d=>d.name).sort((a,b)=>newer(a,b)?1:-1);
}
function contents(dir,list=fs.readdirSync(dir)){
  const files={};
  function walk(path){
    const full=join(dir,path),s=file(full);
    if(s?.isDirectory())for(const f of fs.readdirSync(full))walk(path+'/'+f);
    else if(s&&!/(^|\/)\.DS_Store$/.test(path))files[path]=s.isFile()?sha(fs.readFileSync(full)):'not a regular file';
  }
  for(const path of list)if(path!==manifest)walk(path);
  return files;
}
const digest=files=>sha(JSON.stringify(Object.keys(files).sort().map(f=>[f,files[f]])));
function inspect(id){
  const dir=join(versions,id);
  if(!file(dir))return {state:'missing',changed:[]};
  const now=contents(dir),result={digest:digest(now),changed:[]};
  if(!file(join(dir,manifest)))return {...result,state:'unrecorded'};
  let saved;
  try{saved=json(join(dir,manifest));Object.keys(saved.files)}
  catch{return {...result,state:'modified',changed:[manifest]}}
  const changed=[...new Set([...Object.keys(saved.files),...Object.keys(now)])].filter(f=>saved.files[f]!==now[f]).sort();
  return {...result,state:changed.length?'modified':'intact',changed,integrity:saved.integrity};
}
// A busy machine can stall a healthy build. These failures say nothing about its files.
const stalled=e=>['ETIMEDOUT','EAGAIN','EMFILE','ENFILE','ENOMEM'].includes(e.code)||['SIGKILL','SIGTERM'].includes(e.signal);
function probe(args,v,[timeout,...retries]=[7000,15000]){
  const request=(id,method,params={})=>JSON.stringify({jsonrpc:'2.0',id,method,params});
  const input=[request(1,'initialize'),request(2,'tools/call',{name:'rich_ui_render',arguments:{title:'Probe',blocks:[{type:'table',columns:['A'],rows:[['1']]}]}})].join('\n')+'\n';
  // A fixed mode keeps a mistyped preference from looking like a broken build, which would trigger a rollback.
  const env={...process.env,RICHUI_PRESENTATION:'auto'};
  let out;
  try{out=execFileSync(process.execPath,args,{timeout,encoding:'utf8',input,env,windowsHide:true})}
  catch(e){
    if(!retries.length||!stalled(e))throw e;
    return probe(args,v,retries);
  }
  const [init,call]=out.trim().split('\n').map(JSON.parse);
  check(init.result.serverInfo.version===v&&call.result.structuredContent.view.title==='Probe','MCP self-test failed');
}
function test(dir,v,limits){
  const pkg=json(join(dir,'package.json'));
  check(pkg.name===name&&pkg.version===v,'Package identity mismatch');
  probe([join(dir,'skills/rich-ui/scripts/server.mjs')],v,limits);
  check(file(join(dir,'skills/rich-ui/SKILL.md'))?.isFile(),'Missing Skill');
}
// Another build of the version in use may hold local work. Only --replace switches between them.
function keeps(id,v,dir,replace){
  const now=!replace&&number(id)===v&&inspect(id).digest;
  return !!now&&now!==digest(contents(dir,parts));
}
const kept=(what,cmd)=>note('Kept '+what+'. The new package has different files under the same version. Run '+cmd+' --replace to switch. The current files are saved either way.');
// Reuse a build with identical files. Anything else already on disk keeps its folder.
function install(src,v,integrity){
  const files=contents(src,parts),hash=digest(files);
  check(!Object.values(files).includes('not a regular file'),'Unsupported file in package');
  const record=dir=>replace(join(dir,manifest),JSON.stringify({version:v,integrity,files},null,2));
  for(const id of builds().filter(id=>number(id)===v)){
    const s=inspect(id);
    if(s.state==='modified'||s.digest!==hash)continue;
    if(s.state==='unrecorded'||integrity&&s.integrity!==integrity)record(join(versions,id));
    return id;
  }
  const id=[v,...[0,12,24,36].map(i=>v+'+'+hash.slice(i,i+12))].find(id=>!file(join(versions,id)));
  check(id,'Too many modified copies of '+v);
  const temp=fs.mkdtempSync(join(versions,'.stage-'));
  try{
    // Copy file by file. Some Node releases fail in cpSync when a Windows path has non-ASCII characters.
    for(const f of Object.keys(files)){
      fs.mkdirSync(dirname(join(temp,f)),{recursive:true});
      fs.copyFileSync(join(src,f),join(temp,f));
    }
    check(digest(contents(temp))===hash,'Package changed while copying');
    test(temp,v);
    record(temp);
    owned();
    rename(temp,join(versions,id));
  }finally{remove(temp)}
  return id;
}
function point(id){
  owned();
  const tmp=join(base,'.tmp-'+randomUUID());
  try{
    linkTo(join(versions,id),tmp);
    unpark();
    if(windows&&file(link)){
      rename(link,parked);
      try{rename(tmp,link)}
      catch(e){rename(parked,link);throw e}
      remove(parked);
    }else rename(tmp,link);
  }finally{remove(tmp)}
}
// next is {path, version, cmd, replace} of the launcher shipped with this build. Its replacement is the last step.
function activate(id,c,next){
  const old=active(),saved=file(config)&&fs.readFileSync(config);
  test(join(versions,id),number(id));
  try{
    if(old!==id){
      point(id);
      if(old&&file(join(versions,old)))c.previous=old;
      else if(c.previous===id)delete c.previous;
    }
    save(c);
    if(next)upgradeLauncher(next,c);
  }catch(e){
    // The launcher is replaced last, so a failure leaves the old one in place.
    if(old!==id&&file(link)&&active()===id){
      if(old)point(old);
      else unlink(link);
    }
    if(saved)replace(config,saved);
    else remove(config);
    throw e;
  }
  if(old&&old!==id)note('Open sessions keep using '+old+' until they reconnect or restart.');
  const s=old&&old!==id&&inspect(old);
  if(s&&s.state==='modified')note('Kept local edits in '+join(versions,old)+' ('+s.changed.join(', ')+').');
}
// undefined means RichUI did not write this file, so it is never replaced or removed.
function launcherVersion(c){
  if(!file(launcher)?.isFile())return undefined;
  const hash=sha(fs.readFileSync(launcher));
  return c.launchers?.[hash]||(legacy.has(hash)?'0.0.0':undefined);
}
function launcherState(c){
  if(!file(launcher))return 'missing';
  const v=launcherVersion(c);
  return !v?'unknown':v==='0.0.0'?'legacy':'managed';
}
function upgradeLauncher({path,version:v,cmd,replace},c){
  const data=fs.readFileSync(path),hash=sha(data),old=file(launcher)&&fs.readFileSync(launcher);
  const current=launcherVersion(c);
  if(old?.equals(data)){
    if(file(launcher).isFile()&&current!==v&&!legacy.has(hash)){c.launchers={...c.launchers,[hash]:v};save(c)}
    return;
  }
  if(old&&!current){note('Kept '+launcher+' because its contents are not from a RichUI release.');return}
  if(old&&newer(current,v))return;
  if(old&&current===v&&!replace)return kept(launcher,cmd);
  const tmp=join(base,'.launcher-'+randomUUID()+'.mjs');
  let copy;
  try{
    fs.writeFileSync(tmp,data,{flag:'wx',mode:0o644});
    probe([tmp,'serve','--self-test'],number(active()));
    if(old){
      const dir=join(base,'backups'),label='launcher-'+sha(old).slice(0,12);
      fs.mkdirSync(dir,{recursive:true,mode:0o700});
      copy=join(dir,label+'.mjs');
      if(file(copy)&&!fs.readFileSync(copy).equals(old))copy=join(dir,label+'-'+randomUUID()+'.mjs');
      if(!file(copy))fs.writeFileSync(copy,old,{flag:'wx',mode:0o600});
    }
    // Recorded first, so an interruption cannot leave a launcher that later upgrades do not recognize.
    c.launchers={...c.launchers,[hash]:v};
    save(c);
    owned();
    rename(tmp,launcher);
    if(copy)note('Launcher updated. Previous file saved to '+copy);
  }finally{remove(tmp)}
}
function source(){
  const pkg=file(join(root,'package.json'))?json(join(root,'package.json')):{};
  if(pkg.name!==name)return null;
  check(!/^\d+\.\d+\.\d+[-+]/.test(pkg.version),'Preview '+pkg.version+' stays outside the managed install. Run it from its own folder with node '+join(root,'skills/rich-ui/scripts/server.mjs'));
  return version(pkg.version);
}
const isHeld=c=>c.channel==='pinned'||!!c.pinned;
function hold(id,c){
  if(c.channel!=='offline')c.channel='pinned';
  c.pinned=id;
}
function setup(v,c,replace){
  const old=active();
  if(!v){check(old,'Run setup from the richui-for-agents package');return}
  check(!file(launcher)||launcherVersion(c)||fs.readFileSync(launcher).equals(fs.readFileSync(here)),
    'Existing launcher differs from every known RichUI release. Nothing was changed. Move '+launcher+' elsewhere to keep your edits, then run setup again.');
  const from=old&&number(old);
  let id=old;
  if(from&&newer(from,v))note('Kept the newer installed version '+from+'.');
  else if(from&&from!==v&&isHeld(c))note('Kept pinned version '+from+'. Use pin '+v+', or choose channel stable and run setup again.');
  else if(from&&from.split('.')[0]!==v.split('.')[0])note('Kept '+from+'. Major upgrade needs explicit pin '+v+'.');
  else if(old&&keeps(old,v,root,replace))kept(old,'setup');
  else id=install(root,v);
  activate(id,c,{path:here,version:v,cmd:'setup',replace});
  if(old&&id!==old)note('Switched from '+old+' to '+id+'. The previous files are unchanged and rollback returns to them.');
}

async function metadata(tag='latest'){
  const offline=(reason,help)=>Object.assign(Error(reason+' '+help),{offline:reason});
  if(readConfig().channel==='offline')throw offline('The offline channel does not contact npm.','Choose channel stable, notify or pinned first.');
  let pkg;
  try{
    if(process.env.HTTPS_PROXY||process.env.https_proxy||process.env.npm_config_https_proxy){
      // Delegate proxy, NO_PROXY and CA handling to the same npm used for installation.
      const result=npm(['view','--registry='+registry,'--json','--prefer-online',
        '--fetch-retries=0','--fetch-timeout=8000',name+'@'+tag,'name','mcpName','version','dist'],
        {cwd:homedir(),encoding:'utf8',timeout:12000,stdio:['ignore','pipe','pipe']});
      pkg=JSON.parse(result);
    }else{
      if(process.env.ALL_PROXY||process.env.all_proxy||process.env.HTTP_PROXY||process.env.http_proxy)
        throw Error('Configure an HTTPS proxy for registry updates');
      const res=await fetch(registry+name+'/'+tag,{signal:AbortSignal.timeout(8000),redirect:'error'});
      check(res.ok,'Registry HTTP '+res.status);
      pkg=await res.json();
    }
  }catch(e){
    if(e.message.startsWith('Registry HTTP'))throw e;
    throw offline('Cannot reach the npm registry ('+(e.cause?.code||e.name)+').','Check HTTPS_PROXY and CA settings. The installed version still works.');
  }
  check(pkg.name===name&&pkg.mcpName==='io.github.Yamamoto789/richui-for-agents'&&pkg.dist.integrity.startsWith('sha512-'),'Unexpected registry metadata');
  version(pkg.version);
  return pkg;
}
function pinLocal(v,c,reason){
  const rank=id=>{const s=inspect(id);return [s.state==='modified',id!==active(),!s.integrity,s.state!=='intact'].map(Number).join('')};
  const [id]=builds().filter(id=>number(id)===v).sort((a,b)=>rank(a)<rank(b)?-1:1);
  check(id,reason+' Version '+v+' is not installed.');
  const s=inspect(id);
  check(s.state!=='modified',reason+' The installed '+id+' has local edits ('+s.changed.join(', ')+').');
  note(reason+' Using installed '+id+(s.integrity?'.':', which has not been compared with npm.'));
  hold(id,c);
  activate(id,c);
}
async function update(c,{pin,pkg,replace=!!pin}={}){
  const old=active(),auto=!!pkg;
  check(old,'Run setup first');
  if(!pin)check(c.channel!=='pinned','Pinned. Select channel stable or notify first.');
  if(!auto){
    try{pkg=await metadata(pin)}
    catch(e){
      if(!pin||!e.offline)throw e;
      return pinLocal(pin,c,e.offline);
    }
  }
  const v=pkg.version,integrity=pkg.dist.integrity;
  if(pin)check(pin===v,'Unexpected version');
  else{
    if(!auto){c.latest=v;c.checked=Date.now();save(c)}
    check(number(old).split('.')[0]===v.split('.')[0],'Major upgrade needs explicit pin '+v);
    if(newer(number(old),v))return;
    const s=inspect(old);
    if(number(old)===v&&(auto||!replace&&s.state==='intact'&&s.integrity===integrity))return;
    // Unattended updates leave edited files in use.
    if(auto&&s.state==='modified')return;
  }
  const local=builds().find(id=>{const s=inspect(id);return number(id)===v&&s.state==='intact'&&s.integrity===integrity});
  // --replace downloads again, since the launcher is not part of a saved build.
  if(local&&(pin||!replace)){
    if(keeps(old,v,join(versions,local),replace))return kept(old,'update');
    if(pin)hold(local,c);
    return activate(local,c);
  }
  const tmp=fs.realpathSync(fs.mkdtempSync(join(base,'.download-')));
  try{
    fs.writeFileSync(join(tmp,'package.json'),'{"private":true}');
    npm(['install','--prefix',tmp,'--registry='+registry,'--ignore-scripts','--no-audit','--no-fund','--save','--package-lock=true','--fetch-retries=1',name+'@'+v],{cwd:tmp,timeout:90000,stdio:'pipe'});
    const record=json(join(tmp,'package-lock.json')).packages['node_modules/'+name];
    check(record?.integrity===integrity&&record.version===v,'Integrity mismatch');
    const dir=join(tmp,'node_modules',name),path=join(dir,'integrations/manage.mjs');
    if(keeps(old,v,dir,replace))return kept(old,'update');
    const id=install(dir,v,integrity);
    if(pin)hold(id,c);
    activate(id,c,file(path)?.isFile()?{path,version:v,cmd:'update',replace}:undefined);
  }finally{remove(tmp)}
}
function agentVersions(){
  const result={};
  for(const [label,path] of agentConfigs()){
    try{
      const p=resolve(homedir(),path);
      const text=path.endsWith('json')?JSON.stringify(json(p).mcpServers?.['rich-ui']||{}):fs.readFileSync(p,'utf8').match(/\[mcp_servers\.(?:["']?rich-ui["']?)\][^]*?(?=\n\[|$)/)?.[0]||'';
      result[label]=plain(text).includes(plain(launcher))?number(active()):plain(text).match(/richui-for-agents[/@]([\d.]+|latest)/)?.[1]||'unknown';
    }catch{result[label]='unknown'}
  }
  return result;
}
function report(){
  const c=readConfig(),id=active();
  console.log(JSON.stringify({installed:id&&number(id),build:id,files:id?inspect(id).state:undefined,previous:c.previous,channel:c.channel,presentation:presentation(c),launcher,launcherState:launcherState(c),skill:managedSkill(),agents:agentVersions(),latest:c.latest,checked:c.checked},null,2));
}
function managedSkill(){return !!file(skill)?.isSymbolicLink()&&same(linked(skill)??'',target)}
function doctor(){
  report();
  const id=active(),state=launcherState(readConfig());
  check(id,'No managed installation');
  test(link,number(id));
  console.log('MCP self-test passed');
  if(state!=='managed')console.log({legacy:'This launcher predates managed launcher updates. Run setup from the latest package.',unknown:'The launcher has local edits and will not be updated.',missing:'The launcher is missing. Run setup.'}[state]);
  let v;
  try{v=source()}catch{}
  if(v&&digest(contents(root,parts))!==inspect(id).digest)console.log('Package '+v+' and the installed '+id+' have different files.'+(newer(number(id),v)?'':' Run setup'+(number(id)===v?' --replace':'')+' to install this package.'));
  const s=inspect(id);
  check(s.state!=='modified','Installed files changed since setup: '+s.changed.join(', '));
  console.log(s.state==='intact'?'File check passed':'File check skipped. No checksums were recorded for '+id+'. Run update to compare it with npm.');
}
// Paths that agents may open directly instead of using the launcher.
function references(){
  const text=[];
  const paths=agentConfigs().map(([,path])=>path).concat('.gemini/settings.json','.config/opencode/opencode.json','.config/opencode/opencode.jsonc','.cursor/mcp.json');
  for(const path of paths){
    try{text.push(fs.readFileSync(resolve(homedir(),path),'utf8'))}
    catch(e){if(e.code!=='ENOENT')throw Error('Cannot check agent configuration before pruning: '+path)}
  }
  for(const dir of ['.agents','.claude','.codex','.gemini','.config/opencode'])try{text.push(fs.readlinkSync(join(homedir(),dir,'skills/rich-ui'))+'/')}catch{}
  return plain(text.join('\n'));
}
function leftovers(){
  const list=(dir,pattern)=>file(dir)?fs.readdirSync(dir).filter(f=>pattern.test(f)).map(f=>join(dir,f)):[];
  return [...list(base,/^\.(download|launcher|tmp)-/),...list(versions,/^\.stage-/)];
}
function prune(args){
  const c=readConfig(),used=references();
  const rows=builds().map(id=>{
    const path=join(versions,id),s=inspect(id);
    const keep=id===active()?'current':id===c.previous?'previous':isHeld(c)&&id===c.pinned?'pinned':used.includes('/.richui/versions/'+id+'/')?'registered with an agent':undefined;
    const bytes=fs.readdirSync(path,{recursive:true}).reduce((sum,f)=>{const s=file(join(path,f));return sum+(s.isFile()?s.size:0)},0);
    return {id,keep,files:s.state,changed:s.changed.length?s.changed:undefined,bytes,path};
  });
  if(!args.length){
    console.log(JSON.stringify({keep:rows.filter(r=>r.keep),removable:rows.filter(r=>!r.keep),leftovers:leftovers(),next:'Restart agents first, since open sessions may still use an older version. Then run prune <id>, or prune --all for intact versions. Edited versions are never removed.'},null,2));
    return;
  }
  check(args[0]==='--all'?args.length===1:args.every(a=>rows.some(r=>r.id===a)),'Expected --all or version ids listed by prune');
  const chosen=rows.filter(r=>args[0]==='--all'?!r.keep&&r.files==='intact':args.includes(r.id));
  for(const r of chosen){
    check(!r.keep,r.id+' is kept: '+r.keep);
    check(r.files!=='modified',r.id+' has local edits ('+r.changed?.join(', ')+'). Remove '+r.path+' yourself if you no longer need them.');
  }
  for(const r of chosen){
    owned();
    // Only delete snapshots selected by this invocation. A prefix cannot establish ownership.
    const trash=join(base,'.tmp-'+randomUUID());
    rename(r.path,trash);
    remove(trash);
  }
  const removed=chosen.map(r=>r.id);
  console.log(JSON.stringify({removed,kept:rows.filter(r=>!removed.includes(r.id)).map(r=>({id:r.id,reason:r.keep||(r.files==='modified'?'local edits':r.files==='unrecorded'?'no checksums, name it to remove it':'not selected')}))},null,2));
}
async function serve(){
  let v=active();
  check(v,'Run setup first');
  let c=readConfig();
  if(c.previous&&file(join(versions,c.previous))){
    try{test(join(versions,v),number(v),[7000,3000])}
    catch(e){
      let locked;
      const slow=stalled(e);
      if(!slow)try{acquire('serve');locked=true}catch{}
      try{
        if(slow){
          // Never recorded. The next session tries the installed version again.
          let other=v;
          try{test(join(versions,c.previous),number(c.previous),[3000]);other=c.previous}catch{}
          v=other;
          note('Startup check timed out. This session uses '+v+'. Nothing was changed.');
        }else if(locked){
          c=readConfig();
          if(active()===v){
            hold(c.previous,c);
            activate(c.previous,c);
            note('Startup verification failed. Previous version restored and pinned.');
          }
          v=active();
        }else{
          // Another command holds the lock. Use the previous version for this session only.
          test(join(versions,c.previous),number(c.previous));
          v=c.previous;
          note('Startup verification failed. This session uses '+v+'.');
        }
      }finally{if(locked)release()}
    }
  }
  if(!['pinned','offline'].includes(c.channel)&&!process.argv.includes('--self-test')){
    if(Date.now()-c.checked>=day){
      const child=spawn(process.execPath,[launcher,'background'],{detached:true,windowsHide:true,stdio:'ignore',cwd:base});
      child.on('error',()=>{});
      child.unref();
    }
    if(c.latest&&newer(c.latest,number(v)))console.error('RichUI installed '+number(v)+', npm latest '+c.latest);
  }
  await import(pathToFileURL(join(versions,v,'skills/rich-ui/scripts/server.mjs')));
}
// Optional. Managed launchers are single files, so load policy from the verified active build.
const agentFiles={codex:'.codex/AGENTS.md',claude:'.claude/CLAUDE.md',gemini:'.gemini/GEMINI.md',opencode:'.config/opencode/AGENTS.md'};
const begin='<!-- richui:begin -->',end='<!-- richui:end -->';
function instructionFile(key,c){
  const path=join(homedir(),agentFiles[key]),dir=dirname(path);
  let parent=homedir();
  for(const name of agentFiles[key].split('/').slice(0,-1)){
    parent=join(parent,name);
    const stat=file(parent);
    if(!stat)return {state:'absent'};
    if(!stat.isDirectory())return {state:'unsafe'};
  }
  const stat=file(path);
  if(stat&&(!stat.isFile()||stat.nlink!==1||stat.size>1048576))return {state:'unsafe'};
  if(windows&&stat&&!(stat.mode&0o200))return {state:'read-only'};
  const bytes=stat?fs.readFileSync(path):Buffer.alloc(0);
  const text=bytes.toString();
  if(!Buffer.from(text).equals(bytes)||text.includes('\0'))return {state:'unsafe'};
  const original={path,dir,text,exists:!!stat,mode:stat?stat.mode&0o777:0o600};
  const saved=c.guidance?.[key];
  if(!text.includes(begin)&&!text.includes(end))return {...original,state:'available',rest:text};
  const a=text.indexOf(begin),b=text.indexOf(end)+end.length;
  if(!saved||a<0||b<=a+begin.length||text.lastIndexOf(begin)!==a||text.lastIndexOf(end)!==b-end.length||
    sha(text.slice(a,b))!==saved.hash)return {state:'conflict'};
  const start=saved.separator&&text.slice(0,a).endsWith('\n\n')?a-2:a;
  return {...original,state:'managed',start,stop:b,rest:text.slice(0,start)+text.slice(b+(text[b]==='\n'?1:0))};
}
function instructions(key,c){
  try{return retry(()=>instructionFile(key,c))}catch{return {state:'unreadable'}}
}
async function policy(){
  check(active()&&inspect(active()).state==='intact','Run setup with an intact RichUI package first.');
  const {persistentGuide}=await import(pathToFileURL(join(target,'scripts/spec.mjs')));
  check(persistentGuide,'The active version does not support persistent instructions.');
  return begin+'\n'+persistentGuide()+'\n'+end;
}
function writeInstruction(key,c,before,after){
  owned();
  const {path,dir,mode}=before;
  const tmp=join(dir,'.richui-'+randomUUID());
  try{
    if(after!==null){
      fs.writeFileSync(tmp,after,{flag:'wx',mode:0o600});
      fs.chmodSync(tmp,mode);
    }
    // Compare on every attempt, since the program that blocks the file may be saving it.
    retry(()=>{
      const fresh=instructionFile(key,c);
      check(fresh.text===before.text&&fresh.exists===before.exists&&fresh.mode===before.mode,'Instruction file changed. Retry.');
      if(after===null)fs.unlinkSync(path);
      else if(!before.exists)fs.linkSync(tmp,path);
      else fs.renameSync(tmp,path);
    });
  }finally{remove(tmp)}
}
async function editInstructions(c,keys,remove=false){
  const block=remove?null:await policy();
  const plans=keys.map(key=>[key,instructions(key,c)]);
  // Validate the whole selection before touching any agent files.
  for(const [key,item] of plans)check(['managed','available'].includes(item.state),key+' instructions '+item.state+'. Kept existing files.');
  const previous=c.guidance;
  c.guidance={...previous};
  const done=[];
  try{
    for(const [key,item] of plans){
      const saved=c.guidance[key],managed=item.state==='managed';
      if(remove&&!managed){delete c.guidance[key];continue}
      const separator=managed?saved.separator:!!item.text;
      const next=remove?(item.rest||!saved.created?item.rest:null):
        managed?item.text.slice(0,item.text.indexOf(begin))+block+item.text.slice(item.stop):
          item.text+(separator?'\n\n':'')+block+'\n';
      if(next!==item.text){
        writeInstruction(key,c,item,next);
        done.push([key,item,next]);
      }
      if(remove)delete c.guidance[key];
      else c.guidance[key]={created:managed?saved.created:!item.exists,separator,hash:sha(block)};
    }
    save(c);
  }catch(e){
    for(const [key,old,next] of done.reverse()){
      const now=instructions(key,c);
      try{
        check(now.text===(next??'')&&now.exists===(next!==null),'Concurrent edit');
        writeInstruction(key,c,now,old.exists?old.text:null);
      }catch{note('Check '+key+' after an interrupted update.')}
    }
    c.guidance=previous;
    throw e;
  }
}
function selection(args,c,remove){
  const flags=args.filter(a=>a==='--proactive'||a.startsWith('--proactive='));
  check(flags.length===1,'Choose --proactive or --proactive=codex,claude,gemini,opencode');
  const keys=flags[0]==='--proactive'?Object.keys(agentFiles).filter(k=>remove?c.guidance?.[k]:instructions(k,c).state!=='absent'):
    flags[0].slice('--proactive='.length).split(',');
  check((remove||keys.length)&&new Set(keys).size===keys.length&&keys.every(k=>Object.hasOwn(agentFiles,k)),'No matching agent directories or invalid selection');
  return keys;
}
async function diagnostics(){
  const c=readConfig(),block=await policy();
  const input=['initialize','tools/list'].map((method,id)=>JSON.stringify({id,method,jsonrpc:'2.0',params:{}})).join('\n')+'\n';
  const [init,list]=execFileSync(process.execPath,[join(target,'scripts/server.mjs')],{encoding:'utf8',input,timeout:15000,windowsHide:true}).trim().split('\n').map(JSON.parse);
  const tool=list.result.tools.find(t=>t.name==='rich_ui_render');
  check(tool&&init.result.instructions===tool.description,'MCP guidance mismatch');
  const agents={};
  for(const k of Object.keys(agentFiles)){
    const item=instructions(k,c);
    agents[k]=item.state==='managed'&&!item.text.includes(block)?'outdated':item.state;
  }
  console.log(JSON.stringify({persistentInstructions:agents,mode:tool.description.split('.')[0],
    serverInstructions:true,preloadRequested:tool._meta?.['anthropic/alwaysLoad']===true,
    modelActivation:'unverified',inChatDisplay:'unverified'},null,2));
}

export async function manage([cmd,...args]){
  const [arg]=args;
  // Taking the lock also repairs an interrupted switch. If that is not possible now, active() still finds the version.
  if(windows&&!file(link)&&file(parked))try{acquire('recover');release()}catch{}
  if(cmd==='serve')return serve();
  if(cmd==='status')return report();
  if(cmd==='doctor'){
    doctor();
    if(args.includes('--proactive'))await diagnostics();
    return;
  }
  if(cmd==='check-update'){console.log({installed:active()&&number(active()),latest:(await metadata()).version});return}
  if(cmd==='prune'&&!args.length)return prune(args);
  if(cmd==='presentation'){
    if(!args.length){console.log(presentation(readConfig()));return}
    check(args.length===1&&modes.includes(arg),'Expected '+modes.join(', '));
  }
  check(commands.includes(cmd),'Unknown management command');
  const packaged=cmd==='setup'?source():null;
  fs.mkdirSync(versions,{recursive:true,mode:0o700});
  acquire(cmd);
  try{
    const c=readConfig();
    if(cmd==='setup'){
      const proactive=args.some(a=>a==='--proactive'||a.startsWith('--proactive='));
      const values=args.flatMap((a,i)=>a==='--presentation'?[args[i+1]]:a.startsWith('--presentation=')?[a.slice(15)]:[]);
      check(args.every((a,i)=>a==='--replace'||a==='--proactive'||a.startsWith('--proactive=')||a==='--presentation'||a.startsWith('--presentation=')||args[i-1]==='--presentation'),'Unknown setup option');
      check(!values.length||values.length===1&&modes.includes(values[0]),'Invalid presentation mode');
      const keys=proactive?selection(args,c,false):[];
      for(const key of keys){
        const {state}=instructions(key,c);
        check(['managed','available'].includes(state),key+' instructions '+state+'. Kept existing files.');
      }
      if(values.length)c.presentation=values[0];
      setup(packaged,c,args.includes('--replace'));
      if(values.length&&!packaged)save(c);
      if(keys.length)await editInstructions(c,keys);
    }
    else if(cmd==='link-skill'){
      check(active(),'Run setup first');
      fs.mkdirSync(dirname(skill),{recursive:true});
      if(!managedSkill())linkTo(target,skill);
    }else if(cmd==='channel'){
      check(['stable','notify','pinned','offline'].includes(arg),'Expected stable, notify, pinned or offline');
      if(arg==='pinned')c.pinned=active()||undefined;
      else if(arg!=='offline')delete c.pinned;
      c.channel=arg;c.checked=0;save(c);
      if(arg==='offline'&&launcherState(c)==='legacy')note('The installed launcher predates offline mode. Background checks are off, but its update and pin commands still use npm. Run setup to replace it.');
    }else if(cmd==='presentation'){
      c.presentation=arg;save(c);
      const id=active();
      if(id&&newer('2.2.0',number(id)))note('Saved. Installed '+number(id)+' ignores this setting. It applies from 2.2.0.');
      else note('Saved. Restart agents to apply it to open sessions.');
    }else if(cmd==='background'){
      if(['pinned','offline'].includes(c.channel)||Date.now()-c.checked<day)return;
      c.checked=Date.now();save(c);
      const pkg=await metadata();c.latest=pkg.version;save(c);
      if(c.channel==='stable')await update(c,{pkg});
      return;
    }else if(cmd==='update'){
      check(args.every(a=>['--all','--replace'].includes(a)),'Only managed installations are supported. Options are --all and --replace');
      await update(c,{replace:args.includes('--replace')});
    }else if(cmd==='pin')await update(c,{pin:version(arg)});
    else if(cmd==='rollback'){
      check(c.previous,'No previous version');
      const s=inspect(c.previous);
      check(s.state!=='missing','Previous version '+c.previous+' is no longer installed');
      if(s.state==='modified')note(c.previous+' has local edits: '+s.changed.join(', '));
      hold(c.previous,c);
      activate(c.previous,c);
    }else if(cmd==='prune')return prune(args);
    else if(cmd==='uninstall'){
      check(active(),'No managed installation');
      if(args.length){
        check(args.length===1,'Unexpected uninstall arguments');
        await editInstructions(c,selection(args,c,true),true);
        note('Persistent instructions removed. Installation retained.');return;
      }
      if(c.guidance)await editInstructions(c,Object.keys(agentFiles).filter(k=>c.guidance[k]),true);
      if(managedSkill())unlink(skill);
      unlink(link);
      if(launcherVersion(c))unlink(launcher);
      else if(file(launcher))note('Kept '+launcher+' because its contents are not from a RichUI release.');
      console.log('Detached. Version backups retained in '+versions);return;
    }
    report();
  }finally{release()}
}
if(process.argv[1]&&same(fs.realpathSync(process.argv[1]),here))await manage(process.argv.slice(2));
