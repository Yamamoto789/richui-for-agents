import {homedir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {lstatSync,readFileSync,mkdirSync,realpathSync,writeFileSync,symlinkSync} from 'node:fs';

// Share a single snapshot instead of executing a mutable project checkout in other projects.
const source=fileURLToPath(new URL('./skills/rich-ui',import.meta.url));
const target=join(homedir(),'.agents/skills/rich-ui');
const files=['LICENSE','SKILL.md','agents/openai.yaml','scripts/render.mjs','scripts/ui.css','scripts/ui.js','scripts/spec.mjs','scripts/server.mjs','scripts/extensions/index.mjs','scripts/extensions/views.js','scripts/extensions/market.py','scripts/extensions/offers.mjs','scripts/extensions/compare.mjs','scripts/extensions/search.mjs'];
const aliases=['.codex','.claude'].map(p=>join(homedir(),p))
  .filter(p=>lstatSync(p,{throwIfNoEntry:false})?.isDirectory()).map(p=>join(p,'skills/rich-ui'));
const exists=path=>lstatSync(path,{throwIfNoEntry:false});
const apply=process.argv.includes('--install');
for(const location of aliases){
  if(exists(location) && (!exists(target)||realpathSync(location)!==realpathSync(target)))
    throw Error('An existing skill would conflict at '+location);
}
for(const path of [target,join(target,'agents'),join(target,'scripts'),join(target,'scripts/extensions')]){
  if(exists(path)&&!exists(path).isDirectory())throw Error('Unexpected entry at '+path);
}
for(const file of files){
  const out=join(target,file);
  if(exists(out)&&(!exists(out).isFile()||!readFileSync(out).equals(readFileSync(join(source,file)))))
    throw Error('Keeping existing file unchanged: '+out);
}
console.log(apply?'Install':'Dry run',target,'and',aliases);
if(apply){
  for(const file of files){
    const out=join(target,file);
    mkdirSync(dirname(out),{recursive:true,mode:0o700});
    if(!exists(out))writeFileSync(out,readFileSync(join(source,file)),{flag:'wx',mode:0o600});
  }
  for(const alias of aliases){
    mkdirSync(dirname(alias),{recursive:true,mode:0o700});
    if(!exists(alias))symlinkSync(target,alias,'dir');
    if(realpathSync(alias)!==realpathSync(target)) throw Error('Unexpected skill target');
  }
  console.log('Skill installed. The MCP host can launch',process.execPath,join(target,'scripts/server.mjs'));
}
