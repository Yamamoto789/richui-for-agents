import {rmSync,cpSync, mkdirSync, mkdtempSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'dist');
mkdirSync(out,{recursive:true});
for(const kind of ['antigravity','claude']){
  const dir=mkdtempSync(join(tmpdir(),'richui-'));
  try{
    cpSync(join(root,'integrations',kind),dir,{recursive:true});
    const target=join(dir,kind==='claude'?'server':'skills/rich-ui');
    cpSync(join(root,'skills/rich-ui'),target,{recursive:true});
    copyFileSync(join(root,'LICENSE'),join(dir,'LICENSE'));
    const name=kind==='claude'?'richui.mcpb':'richui-antigravity.zip';
    const file=join(dir,name);
    execFileSync('zip',['-X9qr',file,'.'],{cwd:dir});
    copyFileSync(file,join(out,name));
  }finally{rmSync(dir,{recursive:true,force:true})}
}
