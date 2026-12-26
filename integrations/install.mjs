#!/usr/bin/env node
import {mkdtempSync,accessSync,constants,existsSync,cpSync,mkdirSync,readFileSync,realpathSync} from 'node:fs';
import {delimiter,join} from 'node:path';
import {tmpdir,homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
// npx with no arguments must start MCP without printing installer output on stdout.
const args=process.argv.slice(2);
if(!args.length || (args.every(a=>['--extended','--compare','--library','--routes','--market','--offers','--antigravity','--management'].includes(a)))){
  await import('../skills/rich-ui/scripts/server.mjs');
}else if(args[0]==='--version'){
  console.log(JSON.parse(readFileSync(join(root,'package.json'))).version);
}else if(['setup','serve','link-skill','channel','status','doctor','check-update','update','pin','rollback','prune','uninstall'].includes(args[0])){
  const {manage}=await import('./manage.mjs');
  await manage(args);
}else{
  install(args);
}

function install(args){
  const home=homedir();
  function find(name){
    for(const dir of (process.env.PATH||'').split(delimiter).filter(Boolean)){
      const path=join(dir,process.platform==='win32'?name+'.exe':name);
      try{accessSync(path,constants.X_OK);return realpathSync(path)}catch{}
    }
  }
  const cli=find('claude'),agy=find('agy');
  function app(name){
    return ['/Applications',join(home,'Applications')].some(dir=>existsSync(join(dir,name+'.app')));
  }
  const clients={'Claude Code':cli,'Claude Desktop':app('Claude'),'Antigravity CLI':agy,
    'Antigravity App':app('Antigravity')||app('Antigravity 2.0'),Codex:find('codex')||app('Codex'),
    'T3 Code':app('T3 Code')||app('T3 Code (Beta)'),Cursor:find('cursor')||app('Cursor'),'VS Code':find('code')||app('Visual Studio Code')};
  for(const [name,found] of Object.entries(clients))console.log(found?'✓':'–',name);
  const [action,target,...extra]=args;
  if(!action||action==='detect'){
    console.log('PATH + macOS Applications. Install one target: install claude-code | claude-desktop | antigravity');
  }else if(action!=='install'||extra.length||!['claude-code','claude-desktop','antigravity'].includes(target)){
    throw Error('Choose one supported install target.');
  }else if(target==='claude-code'){
    if(!cli)throw Error('Missing claude CLI');
    const version=JSON.parse(readFileSync(join(root,'package.json'))).version;
    const dest=join(home,'.local','share','richui-for-agents',version);
    const source=join(root,'skills/rich-ui');
    mkdirSync(dest,{recursive:true,mode:0o700});
    for(const f of ['LICENSE','scripts/server.mjs','scripts/extensions/index.mjs','scripts/extensions/views.js','scripts/extensions/market.py','scripts/extensions/offers.mjs','scripts/extensions/compare.mjs','scripts/extensions/search.mjs','scripts/spec.mjs','scripts/ui.js','scripts/ui.css','scripts/render.mjs']){
      const file=join(dest,f),src=join(source,f);
      if(!existsSync(file))cpSync(src,file,{force:false,errorOnExist:true});
      if(!readFileSync(file).equals(readFileSync(src)))throw Error('Existing file differs: '+file);
    }
    execFileSync(cli,['mcp','add','--scope','user','rich-ui','--',process.execPath,join(dest,'scripts/server.mjs')],{stdio:'inherit'});
  }else if(target==='antigravity'){
    if(!agy)throw Error('Missing agy CLI');
    const dir=mkdtempSync(join(tmpdir(),'richui-plugin-'));
    cpSync(join(root,'integrations/antigravity'),dir,{recursive:true});
    cpSync(join(root,'skills/rich-ui'),join(dir,'skills/rich-ui'),{recursive:true});
    cpSync(join(root,'LICENSE'),join(dir,'LICENSE'));
    execFileSync(agy,['plugin','validate',dir,'--strict'],{stdio:'inherit'});
    execFileSync(agy,['plugin','install',dir],{stdio:'inherit'});
  }else{
    const bundle=join(root,'dist/richui.mcpb');
    if(process.platform!=='darwin'||!clients['Claude Desktop'])console.log('Import this bundle in Claude Desktop:',bundle);
    else execFileSync('/usr/bin/open',['-a','Claude',bundle]);
  }
}
