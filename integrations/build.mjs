import {buildBusiness} from '../modules/business/build.mjs';
import {writeFileSync,rmSync,cpSync, mkdirSync, mkdtempSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {desktopBundle} from './desktop.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'dist');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'richui.mcpb'),desktopBundle());
const dir=mkdtempSync(join(tmpdir(),'richui-'));
try{
  cpSync(join(root,'integrations/antigravity'),dir,{recursive:true});
  cpSync(join(root,'skills/rich-ui'),join(dir,'skills/rich-ui'),{recursive:true});
  copyFileSync(join(root,'LICENSE'),join(dir,'LICENSE'));
  const file=join(dir,'richui-antigravity.zip');
  execFileSync('zip',['-X9qr',file,'.'],{cwd:dir});
  copyFileSync(file,join(out,'richui-antigravity.zip'));
}finally{rmSync(dir,{recursive:true,force:true})}

// Keep the optional business Skill separate from the portable npm and desktop packages.
const business=buildBusiness(tmpdir());
try{
  const file=join(business,'richui-business.zip');
  copyFileSync(join(root,'LICENSE'),join(business,'LICENSE'));
  execFileSync('zip',['-X9qr',file,'skills','LICENSE'],{cwd:business});
  copyFileSync(file,join(out,'richui-business.zip'));
}finally{rmSync(business,{recursive:true,force:true})}
