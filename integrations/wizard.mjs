import {execFileSync} from 'node:child_process';
import * as fs from 'node:fs';
import {homedir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {parseArgs} from 'node:util';
import {createHash} from 'node:crypto';
import {agents,base,check,detected,registration,safeParent,server,snapshot,stat,write,location,withoutEntry} from './connections.mjs';

const home=homedir(),win=process.platform==='win32',cli=fileURLToPath(new URL('install.mjs',import.meta.url));
const run=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:90000});
const choices=Object.keys(agents),receiptPath=join(base,'connections.json');
const usage='install --agents=codex,claude [--presentation rich] [--proactive] [--no-skill] [--no-mcp] [--updates=stable|offline] --dry-run | --yes';
const digest=text=>createHash('sha256').update(text).digest('hex');
const ruleKeys=keys=>keys.filter(k=>agents[k].rule);
function validateSelection(value){
  const keys=value?.split(',').map(x=>x.trim())||[];
  check(keys.length&&new Set(keys).size===keys.length&&keys.every(k=>Object.hasOwn(agents,k)),'Select agents by name: '+choices.join(', '));
  return keys;
}
function describe(){
  for(const key of choices)console.log('  '+(detected(key)?'✓':'·')+' '+key+'  '+agents[key].name+(agents[key].manual?' (host confirmation)':''));
}
async function ask(options,stdin,stdout){
  const rl=createInterface({input:stdin,output:stdout});
  const read=async label=>(await rl.question(label+' ')).trim();
  try{
    const keys=validateSelection(options.agents||await read('Agents / 選擇 Agent (e.g. codex,claude):'));
    options.agents=keys.join(',');
    options.presentation||=await read('Presentation / 呈現 (rich, auto, minimal, explicit; Enter = keep):')||undefined;
    if(!options['no-mcp'])options['no-mcp']=/^n(o)?$/i.test(await read('Register MCP / 註冊 MCP? [Y/n]'));
    if(!options['no-skill'])options['no-skill']=/^n(o)?$/i.test(await read('Link shared Skill / 連結共用 Skill? [Y/n]'));
    if(!options.proactive&&ruleKeys(keys).length)options.proactive=/^y(es)?$/i.test(await read('Add cross-project instructions / 加入跨專案指令? [y/N]'));
    options.updates||=await read('Updates / 更新 (stable, offline; Enter = keep, new installs stable):')||undefined;
    return {confirm:async()=>/^y(es)?$/i.test(await read('Apply these changes / 套用以上變更? [y/N]')),close:()=>rl.close()};
  }catch(e){rl.close();throw e}
}
function linkPlan(path,target){
  safeParent(path);
  if(!stat(path))return {path,target};
  check(stat(path).isSymbolicLink(),'Existing Skill kept: '+path);
  const found=resolve(dirname(path),fs.readlinkSync(path));
  check(win?found.toLowerCase()===target.toLowerCase():found===target,'Existing Skill link kept: '+path);
  return {path,target,existing:true};
}
const shared=join(home,'.agents/skills/rich-ui');
function links(keys){
  return [linkPlan(shared,join(base,'current/skills/rich-ui')),...ruleKeys(keys).map(k=>linkPlan(join(home,agents[k].dir,'skills/rich-ui'),shared))];
}
function rules(keys,config){
  for(const key of keys){
    const {dir,rule}=agents[key],path=join(home,dir,rule);
    const text=snapshot(path)||'';
    check(Buffer.byteLength(text)<=1048576,'Oversized instructions kept: '+path);
    if(text.includes('<!-- richui:')){
      const block=text.match(/<!-- richui:begin -->[\s\S]*?<!-- richui:end -->/);
      check(block&&text.split('<!-- richui:').length===3&&digest(block[0])===config.guidance?.[key]?.hash,'Edited or unmanaged instructions kept: '+path);
    }
    console.log('  + Instructions · '+path);
  }
}
function verify(){
  const input=['initialize','tools/list','tools/call'].map((method,id)=>JSON.stringify({jsonrpc:'2.0',id,method,params:id===2?
    {name:'rich_ui_render',arguments:{title:'Test',blocks:[{type:'bar',labels:['A'],values:[1]}]}}:{}})).join('\n')+'\n';
  const result=execFileSync(server.command,[...server.args,'--self-test'],{input,encoding:'utf8',timeout:30000});
  const [init,list,call]=result.trim().split('\n').map(line=>JSON.parse(line).result);
  check(list.tools.some(t=>t.name==='rich_ui_render')&&call.structuredContent.view.title==='Test','MCP self-test failed');
  return init.serverInfo.version;
}
function apply({options,files,aliases,selected}){
  const before=snapshot(receiptPath),records=JSON.parse(before??'{}');
  const undo=[];
  try{
    // Set up and validate a usable shared runtime before changing any client registration.
    run('setup');
    const version=verify();
    for(const {path,existing,target} of aliases){
      if(existing)continue;
      safeParent(path);
      fs.mkdirSync(dirname(path),{recursive:true,mode:0o700});
      fs.symlinkSync(target,path,win?'junction':'dir');
      undo.push(()=>{if(linkPlan(path,target).existing)fs.unlinkSync(path)});
      check(fs.realpathSync(path)===fs.realpathSync(target),'Skill link check failed');
      records.links??=[];
      if(!records.links.includes(path))records.links.push(path);
    }
    for(const item of files){
      const {key,path,existing,after,receipt}=item;
      if(!existing){
        write(path,item.before,after);
        undo.push(()=>write(path,after,item.before));
        records[key]={...receipt,hash:digest(after)};
      }
      check(registration(key).existing,'Registration verification failed: '+key);
    }
    const saved=JSON.stringify(records,null,2);
    if(saved!==before){
      write(receiptPath,before,saved);
      undo.push(()=>write(receiptPath,saved,before));
    }
    for(const key of selected)fs.mkdirSync(join(home,agents[key].dir),{recursive:true,mode:0o700});
    if(selected.length||options.presentation)run('setup',...(options.presentation?['--presentation',options.presentation]:[]),...(selected.length?['--proactive='+selected.join(',')]:[]));
    if(options.updates)run('channel',options.updates);
    console.log('RichUI '+version+' · launcher, tool discovery and MCP render passed.');
    console.log(run('doctor','--proactive').trim());
    console.log('Restart selected clients. Verify a new conversation. Model use and display are still unverified.');
  }catch(e){
    for(const restore of undo.reverse())try{restore()}catch{console.error('Concurrent change. Check the selected files before retrying.')}
    throw e;
  }
}
// Disconnect only registrations and links created here. Shared runtime and guidance have separate lifecycles.
function disconnect(keys,yes){
  const old=snapshot(receiptPath);
  check(old,'No wizard connections recorded.');
  const records=JSON.parse(old),plans=[];
  for(const key of keys){
    const row=records[key];
    if(!row)continue;
    const path=location(key);
    check(!row.path||path===row.path,'Profile moved. Kept existing configuration.');
    const text=snapshot(path);
    const msg='Edited configuration kept: '+path;
    const intact=text&&digest(text)===row.hash&&Number.isSafeInteger(row.at)&&row.at>=0&&text.startsWith(row.insert,row.at);
    const next=intact?text.slice(0,row.at)+text.slice(row.at+row.insert.length):withoutEntry(key,text,row,msg);
    const remove=intact&&row.created;
    check(!remove||next===(key==='codex'?'':'{}\n'),msg);
    plans.push({key,path,text,next:remove?null:next});
  }
  const linked=ruleKeys(keys).map(key=>join(home,agents[key].dir,'skills/rich-ui')).filter(path=>records.links?.includes(path));
  for(const path of linked)linkPlan(path,shared);
  console.log('Disconnect only / 僅解除連接',...plans.map(p=>p.key),...linked);
  if(!yes)return;
  for(const {key,path,text,next} of plans){
    write(path,text,next);
    delete records[key];
  }
  for(const path of linked)if(stat(path))fs.unlinkSync(path);
  records.links=(records.links||[]).filter(p=>!linked.includes(p));
  write(receiptPath,old,JSON.stringify(records,null,2));
}
export async function wizard(action,args,stdin=process.stdin,stdout=process.stdout){
  const flags=['yes','dry-run','help',...(action==='install'?['proactive','no-mcp','no-skill']:[])];
  const strings=['agents',...(action==='install'?['presentation','updates']:[])];
  const {values:o,tokens}=parseArgs({args,tokens:true,options:Object.fromEntries([...flags.map(k=>[k,{type:'boolean'}]),...strings.map(k=>[k,{type:'string'}])])});
  check(new Set(tokens.map(t=>t.name)).size===tokens.length,'Duplicate option');
  if(o.help){describe();console.log(action==='disconnect'?'disconnect --agents=codex,claude [--yes]':usage);return}
  check(!(o.yes&&o['dry-run']),'Choose --yes or --dry-run');
  if(action==='disconnect')return disconnect(validateSelection(o.agents),o.yes);
  console.log('RichUI · Agent setup / 安裝');
  describe();
  const interactive=!o.yes&&!o['dry-run']&&stdin.isTTY&&stdout.isTTY;
  if(!interactive&&!o.agents&&!o.yes&&!o['dry-run']){console.log('No changes. Use '+usage);return}
  const ui=interactive?await ask(o,stdin,stdout):null;
  try{
    const keys=validateSelection(o.agents);
    check(!o.presentation||['rich','auto','minimal','explicit'].includes(o.presentation),'Invalid mode');
    check(!o.updates||['stable','offline'].includes(o.updates),'Invalid updates channel');
    const config=JSON.parse(snapshot(join(base,'config.json'))??'{}');
    if(config.offline)config.channel='offline';
    const selected=o.proactive?ruleKeys(keys):[];
    check(!o.proactive||selected.length,'No selected agent supports managed instructions');
    for(const key of keys){
      const override={claude:'CLAUDE_CONFIG_DIR',codex:'CODEX_HOME',opencode:'OPENCODE_CONFIG_DIR'}[key];
      if(override&&process.env[override])check(key!=='claude'&&resolve(process.env[override])===join(home,agents[key].dir),'Custom agent directory. Use manual registration.');
    }
    console.log('Shared mode · '+(o.presentation||config.presentation||'auto')+' / updates · '+(o.updates||config.channel||'stable'));
    const files=o['no-mcp']?[]:keys.filter(k=>agents[k].file).map(registration);
    const aliases=o['no-skill']?[]:links(keys);
    console.log('  Shared runtime · '+base);
    if(aliases.length)console.log('  Other clients may discover ~/.agents/skills / 其他客戶端可能讀取共用 Skill');
    for(const f of [...files,...aliases])console.log(f.existing?'  = Keep':'  + Add',f.path);
    rules(selected,config);
    for(const k of keys)if(agents[k].manual&&!o['no-mcp'])console.log('  Manual · '+agents[k].manual,JSON.stringify(server));
    if(!o.yes&&!(await ui?.confirm())){console.log('No changes. Rerun with --yes to apply.');return}
    apply({options:o,files,aliases,selected});
  }finally{ui?.close()}
}
