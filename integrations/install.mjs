#!/usr/bin/env node
import {writeFileSync,readdirSync,lstatSync,renameSync,rmSync,mkdtempSync,accessSync,constants,existsSync,cpSync,mkdirSync,readFileSync,realpathSync} from 'node:fs';
import {delimiter,join} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
// npx with no arguments must start MCP without printing installer output on stdout.
const args=process.argv.slice(2);
const chosen=[],rest=args.filter((a,i)=>{
  if(a==='--presentation')chosen.push(args[i+1]);
  else if(a.startsWith('--presentation='))chosen.push(a.slice(15));
  else return args[i-1]!=='--presentation';
});
const unknown=rest.find(a=>!['--extended','--compare','--library','--routes','--market','--offers','--antigravity','--management'].includes(a));
if(unknown===undefined || (chosen.length&&args[0].startsWith('--'))){
  // Only checked here. server.mjs reads the same process.argv itself.
  if(chosen.length){
    const {modes}=await import('./manage.mjs');
    if(chosen.length>1||!modes.includes(chosen[0]))throw Error('Expected one --presentation with '+modes.join(', '));
    if(unknown!==undefined)throw Error('Unknown argument '+unknown);
  }
  await import('../skills/rich-ui/scripts/server.mjs');
}else if(args[0]==='disconnect'||args[0]==='install'&&(!args[1]||args[1].startsWith('--'))){
  const {wizard}=await import('./wizard.mjs');
  try{await wizard(args[0],args.slice(1))}catch(e){console.error('RichUI: '+e.message);process.exitCode=1}
}else if(args[0]==='prompt'){
  if(unknown!=='prompt'||rest.length!==1||chosen.length>1)throw Error('Expected prompt [--presentation mode]');
  const {presentationGuide,persistentGuide}=await import('../skills/rich-ui/scripts/spec.mjs');
  if(chosen.length&&!chosen[0])throw Error('Missing presentation mode');
  console.log(chosen.length?presentationGuide(chosen[0]):persistentGuide());
}else if(args[0]==='render'){
  const {renderCLI}=await import('../skills/rich-ui/scripts/render.mjs');
  renderCLI(args.slice(1));
}else if(args[0]==='--version'){
  console.log(JSON.parse(readFileSync(join(root,'package.json'))).version);
}else if(['setup','serve','link-skill','channel','presentation','status','doctor','check-update','update','pin','rollback','prune','uninstall'].includes(args[0])){
  const {manage}=await import('./manage.mjs');
  await manage(args);
}else{
  const {runtimeFiles}=await import('./runtime-files.mjs');
  await install(args,runtimeFiles);
}

async function install(args,runtimeFiles){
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
  // Same version with other files. They may hold local work, so replacing them needs --replace and keeps a copy.
  const replace=extra[0]==='--replace'&&target!=='claude-desktop';
  if(replace)extra.shift();
  const refuse=path=>{throw Error('Existing file differs: '+path+'. Nothing was changed. Add --replace to save the current folder as a backup and install this package.')};
  function swap(stage,dir){
    const saved=dir+'.backup-'+new Date().toISOString().replace(/\D/g,'');
    renameSync(dir,saved);
    try{renameSync(stage,dir)}
    catch(e){renameSync(saved,dir);throw e}
    console.log('Previous files saved to '+saved+'. Restart open sessions.');
  }
  if(!action||action==='detect'){
    console.log('PATH + macOS Applications. Install one target: install claude-code | claude-desktop | antigravity');
  }else if(action!=='install'||extra.length||!['claude-code','claude-desktop','antigravity'].includes(target)){
    throw Error('Choose one supported install target.');
  }else if(target==='claude-code'){
    if(!cli)throw Error('Missing claude CLI');
    const version=JSON.parse(readFileSync(join(root,'package.json'))).version;
    const dest=join(home,'.local','share','richui-for-agents',version);
    const source=join(root,'skills/rich-ui');
    const other=runtimeFiles.map(f=>[join(dest,f),join(source,f)]).find(([file,src])=>existsSync(file)&&!readFileSync(file).equals(readFileSync(src)));
    if(other&&!replace)refuse(other[0]);
    mkdirSync(dest,{recursive:true,mode:0o700});
    const stage=other&&mkdtempSync(join(dest,'../.stage-'));
    try{
      for(const f of runtimeFiles){
        const file=join(stage||dest,f);
        if(!existsSync(file))cpSync(join(source,f),file,{force:false,errorOnExist:true});
      }
      if(stage)swap(stage,dest);
    }finally{if(stage)rmSync(stage,{recursive:true,force:true})}
    // Keep the stable Homebrew link only when it resolves to this exact runtime.
    const brew=process.execPath.match(/^(.*)\/Cellar\/(node(?:@\d+)?)\/[^/]+\/bin\/node$/);
    const stable=brew&&join(brew[1],'opt',brew[2],'bin/node');
    const node=stable&&existsSync(stable)&&realpathSync(stable)===process.execPath?stable:process.execPath;
    try{execFileSync(cli,['mcp','add','--scope','user','rich-ui','--',node,join(dest,'scripts/server.mjs')],{stdio:'inherit'})}
    catch(e){
      if(!other)throw e;
      // An existing registration is fine only when the command and entry point match.
      try{
        const lines=execFileSync(cli,['mcp','get','rich-ui'],{timeout:10000,encoding:'utf8',stdio:['ignore','pipe','ignore']})
          .split(/\r?\n/).map(s=>s.trim());
        const bin=lines.find(s=>s.startsWith('Command: '))?.slice(9);
        if(bin&&realpathSync(bin)===process.execPath&&lines.includes('Args: '+join(dest,'scripts/server.mjs')))return;
      }catch{}
      console.error('Files replaced. Cannot verify registration. Check claude mcp get rich-ui for '+dest);
      throw e;
    }
  }else if(target==='antigravity'){
    if(!agy)throw Error('Missing agy CLI');
    // A host can retain its plugin source. Reuse one immutable directory per release.
    const base=join(home,'.local','share','richui-for-agents','antigravity');
    const dir=join(base,JSON.parse(readFileSync(join(root,'package.json'))).version);
    mkdirSync(base,{recursive:true,mode:0o700});
    const stage=mkdtempSync(join(base,'.stage-'));
    try{
      cpSync(join(root,'integrations/antigravity'),stage,{recursive:true});
      cpSync(join(root,'skills/rich-ui'),join(stage,'skills/rich-ui'),{recursive:true});
      cpSync(join(root,'LICENSE'),join(stage,'LICENSE'));
      if(existsSync(dir)){
        // The first path that differs.
        const differs=(src,dest)=>{
          if(!lstatSync(dest,{throwIfNoEntry:false})?.isDirectory())return dest;
          const files=readdirSync(src);
          if(files.length!==readdirSync(dest).length)return dest;
          for(const file of files){
            const from=join(src,file),to=join(dest,file);
            if(lstatSync(from).isDirectory()){
              const path=differs(from,to);
              if(path)return path;
            }else if(!lstatSync(to,{throwIfNoEntry:false})?.isFile()||!readFileSync(from).equals(readFileSync(to)))return to;
          }
        };
        const other=differs(stage,dir);
        if(other&&!replace)refuse(other);
        if(other)swap(stage,dir);
      }else renameSync(stage,dir);
    }finally{rmSync(stage,{recursive:true,force:true})}
    execFileSync(agy,['plugin','validate',dir,'--strict'],{stdio:'inherit'});
    execFileSync(agy,['plugin','install',dir],{stdio:'inherit'});
  }else{
    const {desktopBundle}=await import('./desktop.mjs');
    const bundle=join(mkdtempSync(join(tmpdir(),'richui-desktop-')),'richui.mcpb');
    writeFileSync(bundle,desktopBundle(),{flag:'wx',mode:0o600});
    if(process.platform!=='darwin'||!clients['Claude Desktop'])console.log('Import this bundle in Claude Desktop:',bundle);
    else execFileSync('/usr/bin/open',['-a','Claude',bundle]);
  }
}
