// POSIX managed installs. Only the current link changes during an upgrade.
import {homedir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import * as fs from 'node:fs';

const here=fileURLToPath(import.meta.url),root=resolve(dirname(here),'..');
const base=join(homedir(),'.richui'),versions=join(base,'versions'),link=join(base,'current');
const config=join(base,'config.json'),launcher=join(base,'launcher.mjs');
const skill=join(homedir(),'.agents/skills/rich-ui'),target=join(link,'skills/rich-ui');
const name='richui-for-agents',registry='https://registry.npmjs.org/';
const file=p=>fs.lstatSync(p,{throwIfNoEntry:false});
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const readConfig=()=>file(config)?json(config):{channel:'stable',checked:0};
function check(ok,msg){if(!ok)throw Error(msg)}
function version(v){
  check(typeof v==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v),'Expected stable x.y.z');
  return v;
}
function active(){
  if(!file(link))return null;
  const dir=fs.readlinkSync(link),v=version(dir.split('/').pop());
  check(dir===join(versions,v),'Unexpected current link');
  return v;
}
function save(c){
  const tmp=join(base,randomUUID());
  fs.writeFileSync(tmp,JSON.stringify(c,null,2),{flag:'wx',mode:0o600});
  fs.renameSync(tmp,config);
}
function test(dir,v){
  const pkg=json(join(dir,'package.json'));
  check(pkg.name===name&&pkg.version===v,'Package identity mismatch');
  const request=(id,method,params={})=>JSON.stringify({jsonrpc:'2.0',id,method,params});
  const input=[request(1,'initialize'),request(2,'tools/call',{name:'rich_ui_render',arguments:{title:'Probe',blocks:[{type:'table',columns:['A'],rows:[['1']]}]}})].join('\n')+'\n';
  const [init,call]=execFileSync(process.execPath,[join(dir,'skills/rich-ui/scripts/server.mjs')],{timeout:7000,encoding:'utf8',input}).trim().split('\n').map(JSON.parse);
  check(init.result.serverInfo.version===v&&call.result.structuredContent.view.title==='Probe','MCP self-test failed');
  check(file(join(dir,'skills/rich-ui/SKILL.md'))?.isFile(),'Missing Skill');
}
function activate(v,c,src){
  const old=active(),dest=join(versions,version(v));
  if(!file(dest)){
    check(src,'Version not installed');
    const temp=fs.mkdtempSync(join(versions,'.stage-'));
    try{
      for(const entry of ['skills/rich-ui','package.json','LICENSE'])fs.cpSync(join(src,entry),join(temp,entry),{recursive:true});
      test(temp,v);
      fs.renameSync(temp,dest);
    }finally{fs.rmSync(temp,{recursive:true,force:true})}
  }
  test(dest,v);
  if(old!==v){
    const tmp=join(base,randomUUID());
    fs.symlinkSync(dest,tmp);
    fs.renameSync(tmp,link);
    c.previous=old;
  }
  save(c);
}
async function metadata(tag='latest'){
  const res=await fetch(registry+name+'/'+tag,{signal:AbortSignal.timeout(8000),redirect:'error'});
  check(res.ok,'Registry HTTP '+res.status);
  const pkg=await res.json();
  check(pkg.name===name&&pkg.mcpName==='io.github.Yamamoto789/richui-for-agents'&&pkg.dist.integrity.startsWith('sha512-'),'Unexpected registry metadata');
  version(pkg.version);
  return pkg;
}
async function update(c,pin){
  const old=active();
  check(old,'Run setup first');
  if(!pin)check(c.channel!=='pinned','Pinned. Select channel stable or notify first.');
  const pkg=await metadata(pin||'latest'),v=pkg.version;
  if(!pin){c.latest=v;c.checked=Date.now();save(c)}
  if(pin){check(pin===v,'Unexpected version');c.channel='pinned'}
  else{
    check(old.split('.')[0]===v.split('.')[0],'Major upgrade needs explicit pin '+v);
    if(old.localeCompare(v,'en',{numeric:true})>=0)return;
  }
  if(file(join(versions,v)))return activate(v,c);
  const tmp=fs.realpathSync(fs.mkdtempSync(join(base,'.download-')));
  try{
    fs.writeFileSync(join(tmp,'package.json'),'{"private":true}');
    execFileSync('npm',['install','--prefix',tmp,'--registry='+registry,'--ignore-scripts','--no-audit','--no-fund','--save','--package-lock=true','--fetch-retries=1',name+'@'+v],{cwd:tmp,timeout:90000,stdio:'pipe'});
    const record=json(join(tmp,'package-lock.json')).packages['node_modules/'+name];
    check(record?.integrity===pkg.dist.integrity&&record.version===v,'Integrity mismatch');
    activate(v,c,join(tmp,'node_modules',name));
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
function agentVersions(){
  const result={};
  for(const [label,path] of [['Claude Code','.claude.json'],['Claude Desktop','Library/Application Support/Claude/claude_desktop_config.json'],['Codex','.codex/config.toml']]){
    try{
      const p=join(homedir(),path);
      const text=path.endsWith('json')?JSON.stringify(json(p).mcpServers?.['rich-ui']||{}):fs.readFileSync(p,'utf8').match(/\[mcp_servers\.(?:["']?rich-ui["']?)\][^]*?(?=\n\[|$)/)?.[0]||'';
      result[label]=text.includes(launcher)?active():text.match(/richui-for-agents[/@]([\d.]+|latest)/)?.[1]||'unknown';
    }catch{result[label]='unknown'}
  }
  return result;
}
function report(){
  const c=readConfig();
  console.log(JSON.stringify({installed:active(),previous:c.previous,channel:c.channel,launcher,skill:managedSkill(),agents:agentVersions(),latest:c.latest,checked:c.checked},null,2));
}
function managedSkill(){return !!file(skill)?.isSymbolicLink()&&fs.readlinkSync(skill)===target}
async function serve(){
  let v=active();
  check(v,'Run setup first');
  let c=readConfig();
  if(c.previous){
    try{test(join(versions,v),v)}
    catch{
      const lock=join(base,'.lock');
      fs.mkdirSync(lock);
      try{
        c=readConfig();
        if(active()===v){
          c.channel='pinned';
          activate(c.previous,c);
          console.error('RichUI failed startup verification. Previous version restored and pinned.');
        }
        v=active();
      }finally{fs.rmdirSync(lock)}
    }
  }
  if(c.channel!=='pinned'&&Date.now()-c.checked>=86400000){
    const child=spawn(process.execPath,[launcher,'background'],{detached:true,stdio:'ignore',cwd:base});
    child.unref();
  }
  if(c.latest&&c.latest!==v&&c.channel!=='pinned')console.error('RichUI installed '+v+', npm latest '+c.latest);
  await import(pathToFileURL(join(versions,v,'skills/rich-ui/scripts/server.mjs')));
}
export async function manage([cmd,arg]){
  if(cmd==='serve')return serve();
  if(cmd==='status')return report();
  if(cmd==='doctor'){
    report();check(active(),'No managed installation');test(link,active());console.log('MCP self-test passed');return;
  }
  if(cmd==='check-update'){console.log({installed:active(),latest:(await metadata()).version});return}
  check(process.platform!=='win32','Managed links require macOS or Linux. Use npx on Windows.');
  fs.mkdirSync(versions,{recursive:true,mode:0o700});
  const lock=join(base,'.lock');
  fs.mkdirSync(lock);
  try{
    const c=readConfig();
    if(cmd==='setup'){
      check(!file(launcher)||fs.readFileSync(launcher).equals(fs.readFileSync(here)),'Existing launcher differs');
      if(!file(launcher))fs.copyFileSync(here,launcher,fs.constants.COPYFILE_EXCL);
      if(!active())activate(json(join(root,'package.json')).version,c,root);
    }else if(cmd==='link-skill'){
      check(active(),'Run setup first');
      fs.mkdirSync(dirname(skill),{recursive:true});
      if(!managedSkill())fs.symlinkSync(target,skill);
    }else if(cmd==='channel'){
      check(['stable','notify','pinned'].includes(arg),'Expected stable, notify or pinned');
      c.channel=arg;c.checked=0;save(c);
    }else if(cmd==='background'){
      if(c.channel==='pinned'||Date.now()-c.checked<86400000)return;
      c.checked=Date.now();save(c);
      const pkg=await metadata();c.latest=pkg.version;save(c);
      if(c.channel==='stable')await update(c);
      return;
    }else if(cmd==='update'){
      check(!arg||arg==='--all','Only managed installations are supported');
      await update(c);
    }else if(cmd==='pin')await update(c,version(arg));
    else if(cmd==='rollback'){
      check(c.previous,'No previous version');
      c.channel='pinned';activate(c.previous,c);
    }else if(cmd==='uninstall'){
      check(active(),'No managed installation');
      if(managedSkill())fs.unlinkSync(skill);
      fs.unlinkSync(link);
      if(file(launcher)&&fs.readFileSync(launcher).equals(fs.readFileSync(here)))fs.unlinkSync(launcher);
      console.log('Detached. Version backups retained in '+versions);return;
    }else throw Error('Unknown management command');
    report();
  }finally{fs.rmdirSync(lock)}
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===here)await manage(process.argv.slice(2));
