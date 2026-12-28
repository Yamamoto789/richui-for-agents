// Only write user-selected default paths. Never run commands found in client configuration.
import * as fs from 'node:fs';
import {homedir} from 'node:os';
import {join,dirname,relative,isAbsolute,resolve,sep,delimiter} from 'node:path';
import {randomUUID} from 'node:crypto';
import {desktopProfiles} from './manage.mjs';

const home=homedir(), win=process.platform==='win32';
export const base=join(home,'.richui'),launcher=join(base,'launcher.mjs');
const roaming=win?process.env.APPDATA||join(home,'AppData/Roaming'):join(home,'Library/Application Support');
export const agents={
  codex:{name:'Codex',bin:'codex',dir:'.codex',file:'.codex/config.toml',rule:'AGENTS.md'},
  claude:{name:'Claude Code',bin:'claude',dir:'.claude',file:'.claude.json',rule:'CLAUDE.md'},
  'claude-desktop':{name:'Claude Desktop',app:'Claude',...(win||process.platform==='darwin'?{file:join(roaming,'Claude/claude_desktop_config.json')}:{manual:'Import the MCPB or add the server in your desktop client.'})},
  gemini:{name:'Gemini CLI',bin:'gemini',dir:'.gemini',file:'.gemini/settings.json',rule:'GEMINI.md'},
  opencode:{name:'OpenCode',bin:'opencode',dir:'.config/opencode',file:'.config/opencode/opencode.json',rule:'AGENTS.md'},
  cursor:{name:'Cursor',bin:'cursor',dir:'.cursor',file:'.cursor/mcp.json'},
  antigravity:{name:'Antigravity',bin:'agy',manual:'Run richui-for-agents install antigravity, or import the plugin ZIP.'},
  t3:{name:'T3 Code',manual:'Add rich-ui in T3 MCP settings using the command and arguments below.'}
};
export const stat=path=>fs.lstatSync(path,{throwIfNoEntry:false});
export function check(ok,msg){if(!ok)throw Error(msg)}
export function location(key){
  if(key==='claude-desktop'&&win){
    const paths=desktopProfiles();
    check(paths.length===1,'Multiple Claude Desktop profiles. Review the active profile and register manually.');
    return paths[0];
  }
  return resolve(home,agents[key].file);
}
export function detected(key){
  const {dir,bin,name,app,file}=agents[key];
  if(key==='claude-desktop'&&win){
    try{if(desktopProfiles().some(p=>fs.existsSync(dirname(p))))return true}catch{return false}
  }
  if((dir&&fs.existsSync(join(home,dir)))||(file&&fs.existsSync(location(key))))return true;
  if(bin&&(process.env.PATH||'').split(delimiter).filter(isAbsolute).some(p=>
    (win?['.exe','.cmd','.bat']:['']).some(s=>fs.existsSync(join(p,bin+s)))))return true;
  if(process.platform==='darwin')return ['/Applications',join(home,'Applications')].some(p=>
    [app||name,name+' (Beta)'].some(n=>fs.existsSync(join(p,n+'.app'))));
  return win&&[process.env.LOCALAPPDATA,process.env.ProgramFiles].filter(Boolean).some(p=>
    fs.existsSync(join(p,'Programs',app||name))||fs.existsSync(join(p,app||name)));
}
export function safeParent(path){
  const rel=relative(home,dirname(path));
  check(!isAbsolute(rel)&&rel.split(sep)[0]!=='..','Expected a path inside the user home');
  let dir=home;
  for(const part of rel.split(sep)){
    dir=join(dir,part);
    const s=stat(dir);
    check(!s||s.isDirectory(),'Refusing a linked or invalid directory: '+dir);
  }
}
export function snapshot(path){
  safeParent(path);
  const s=stat(path);
  if(!s)return null;
  check(s.isFile()&&s.nlink===1&&s.size<=16*1024*1024,'Refusing linked or oversized configuration: '+path);
  const bytes=fs.readFileSync(path),text=bytes.toString();
  check(Buffer.from(text).equals(bytes)&&!text.includes('\0'),'Expected UTF-8: '+path);
  return text;
}
export function write(path,before,after){
  safeParent(path);
  fs.mkdirSync(dirname(path),{recursive:true,mode:0o700});
  const temp=path+'.richui-'+randomUUID();
  try{
    if(after!==null)fs.writeFileSync(temp,after,{flag:'wx',mode:0o600});
    check(snapshot(path)===before,'Configuration changed during install: '+path);
    if(after===null)fs.unlinkSync(path);
    else if(before===null)fs.linkSync(temp,path);
    else{
      fs.chmodSync(temp,stat(path).mode&0o777);
      fs.renameSync(temp,path);
    }
  }finally{fs.rmSync(temp,{force:true})}
}
const brew=process.execPath.match(/^(.*)\/Cellar\/(node(?:@[^/]+)?)\/[^/]+\/bin\/node$/);
const stable=brew&&join(brew[1],'opt',brew[2],'bin/node');
const node=stable&&fs.existsSync(stable)&&fs.realpathSync(stable)===process.execPath?stable:process.execPath;
export const server={command:node,args:[launcher,'serve']};
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const same=(a,b)=>{try{return fs.realpathSync(a)===fs.realpathSync(b)}catch{return false}};
const matches=(command,args)=>Array.isArray(args)&&args[0]===launcher&&args[1]==='serve'&&
  (command===node||command==='node'||(typeof command==='string'&&isAbsolute(command)&&same(command,node)));
const conflict='Another rich-ui registration exists. Review it before migrating.';
const json=(text,msg)=>{try{return JSON.parse(text)}catch{throw Error(msg)}};
function tomlPlan(text){
  // Append only a new table. Other TOML representations must be reviewed, never replaced.
  const header=/^\s*\[\s*mcp_servers\s*\.\s*["']?rich-ui["']?\s*\]\s*(?:#.*)?$/m.exec(text);
  if(header){
    const block=text.slice(header.index+header[0].length).split(/^\s*\[/m)[0];
    const field=key=>json(block.match(new RegExp('^\\s*'+key+'\\s*=\\s*(.+)$','m'))?.[1],conflict);
    check(matches(field('command'),field('args'))&&!/^\s*enabled\s*=\s*false/m.test(block),conflict);
    return;
  }
  check(!/rich-ui|^\s*mcp_servers\s*=|"""|'''/m.test(text),conflict);
  return {at:text.length,insert:(text?'\n\n':'')+'[mcp_servers.rich-ui]\ncommand = '+JSON.stringify(node)+'\nargs = '+JSON.stringify(server.args)+'\n'};
}
function jsonPlan(key,text){
  const group=key==='opencode'?'mcp':'mcpServers';
  const msg='Expected plain JSON. Keep comments or custom syntax and register manually.';
  const data=json(text,msg);
  check(object(data)&&(!Object.hasOwn(data,group)||object(data[group])),msg);
  const map=data[group];
  if(map&&Object.hasOwn(map,'rich-ui')){
    const item=map['rich-ui'];
    check(object(item)&&item.enabled!==false&&item.disabled!==true&&!item.url&&
      (key==='opencode'?item.type==='local'&&Array.isArray(item.command)&&matches(item.command[0],item.command.slice(1)):matches(item.command,item.args)),conflict);
    return;
  }
  const entry=key==='opencode'?{type:'local',command:[node,...server.args],enabled:true}:server;
  // Insert into the existing object without reserializing unrelated numbers, secrets or whitespace.
  let pos=text.indexOf('{')+1;
  if(map){
    let depth=0;
    const offsets=[];
    for(const m of text.matchAll(/"(?:\\.|[^"\\])*"|[{}\[\]]/g)){
      if(m[0][0]==='"'){
        if(depth===1&&JSON.parse(m[0])===group){
          const start=/^\s*:\s*\{/.exec(text.slice(m.index+m[0].length));
          if(start)offsets.push(m.index+m[0].length+start[0].length);
        }
      }else depth+='[{'.includes(m[0])?1:-1;
    }
    check(offsets.length===1,msg);
    pos=offsets[0];
  }
  const value={'rich-ui':entry};
  const insert=JSON.stringify(map?value:{[group]:value}).slice(1,-1)+(Object.keys(map||data).length?',':'');
  check(json(text.slice(0,pos)+insert+text.slice(pos),msg)[group]['rich-ui'],msg);
  return {at:pos,insert};
}
export function registration(key){
  const path=location(key),before=snapshot(path);
  if(key==='opencode')check(!stat(path+'c'),'Existing opencode.jsonc. Register manually.');
  const text=before??(key==='codex'?'':'{}\n');
  const change=key==='codex'?tomlPlan(text):jsonPlan(key,text);
  if(!change)return {key,path,before,existing:true};
  const {at,insert}=change;
  return {key,path,before,after:text.slice(0,at)+insert+text.slice(at),receipt:{path,insert,at,created:before===null}};
}

// A client may rewrite unrelated settings on first launch. Locate just one property
// in a validated object. Keep all unrelated text, including large integer literals.
function member(text,start,name,msg){
  const tokens=/"(?:\\.|[^"\\])*"|[{}\[\],:]/g;
  tokens.lastIndex=start+1;
  let depth=0,from=start+1,hit=null,found=null,m;
  while((m=tokens.exec(text))){
    const ch=m[0];
    if(!depth&&(ch===','||ch==='}')){
      if(hit){
        check(!found,msg);
        found={...hit,end:m.index,from:ch==='}'&&from>start+1?from-1:from,to:m.index+(ch===','?1:0)};
      }
      if(ch==='}')break;
      from=m.index+1;
      hit=null;
    }else if(!depth&&ch[0]==='"'&&JSON.parse(ch)===name){
      const tail=/^\s*:\s*\{/.exec(text.slice(tokens.lastIndex));
      if(tail)hit={value:tokens.lastIndex+tail[0].length-1};
    }else if(ch==='{'||ch==='[')depth++;
    else if(ch==='}'||ch===']')depth--;
  }
  check(found,msg);
  return found;
}
export function withoutEntry(key,text,receipt,msg){
  check(key!=='codex'&&text,msg);
  const group=key==='opencode'?'mcp':'mcpServers';
  const original=json('{'+receipt.insert.replace(/,$/,'')+'}',msg);
  const expected=(original[group]||original)['rich-ui'];
  const parsed=json(text,msg);
  const entry=parsed?.[group]?.['rich-ui'];
  check(object(entry)&&object(expected)&&Object.keys(entry).length===Object.keys(expected).length&&
    Object.keys(expected).every(k=>Object.hasOwn(entry,k)&&JSON.stringify(entry[k])===JSON.stringify(expected[k])),msg);
  const parent=member(text,text.indexOf('{'),group,msg);
  const item=member(text,parent.value,'rich-ui',msg);
  const next=text.slice(0,item.from)+text.slice(item.to);
  const rest=json(next,msg)[group];
  check(object(rest)&&!Object.hasOwn(rest,'rich-ui'),msg);
  return next;
}
