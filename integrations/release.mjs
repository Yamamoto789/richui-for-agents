// Build once. Publish the exact smoke-tested tarball and bundle.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const run=(bin,args,opts={})=>execFileSync(bin,args,{encoding:'utf8',...opts});
const read=p=>JSON.parse(readFileSync(p));
const pkg=read('package.json'),server=read('server.json');
assert.equal(pkg.version,server.version);
assert.match(pkg.version,/^\d+\.\d+\.\d+$/);
const tag='v'+pkg.version;
run('npm',['run','bundle'],{stdio:'inherit'});
run('npm',['test'],{stdio:'inherit'});
run('git',['diff','--exit-code','--','viewer.html','agent.html','examples/weekly.html']);
const [tar]=JSON.parse(run('npm',['pack','--ignore-scripts','--json','--pack-destination','dist']));
const paths=tar.files.map(f=>f.path);
for(const file of ['agent.html','examples/illustrations.mjs','assets/figures/earth.jpg','dist/richui.mcpb','dist/richui-antigravity.zip','integrations/manage.mjs','skills/rich-ui/scripts/extensions/index.mjs','skills/rich-ui/scripts/extensions/views.js','skills/rich-ui/scripts/extensions/market.py','skills/rich-ui/scripts/extensions/offers.mjs','skills/rich-ui/scripts/extensions/compare.mjs','skills/rich-ui/scripts/extensions/search.mjs'])assert(paths.includes(file));
assert(!paths.some(p=>/\.env|\.npmrc|\.DS_Store|node_modules|\.bak$/.test(p)));
const tmp=mkdtempSync(join(tmpdir(),'richui-release-'));
try{
  run('tar',['-xzf','dist/'+tar.filename,'-C',tmp]);
  run(process.execPath,['tests/interop.mjs',join(tmp,'package/integrations/install.mjs')],{stdio:'inherit'});
}finally{rmSync(tmp,{recursive:true,force:true})}
const bundle='richui.mcpb',fileSha256=createHash('sha256').update(readFileSync('dist/'+bundle)).digest('hex');
server.packages=[{registryType:'mcpb',identifier:server.repository.url+'/releases/download/'+tag+'/'+bundle,fileSha256,transport:{type:'stdio'}}];
writeFileSync('dist/registry-bundle.json',JSON.stringify(server,null,2)+'\n');
for(const id of ['comparison.en','comparison.zh-Hant','comparison.zh-Hans','finance.zh-Hant','decision.zh-Hant','decision.en','decision.zh-Hans']){
  writeFileSync('dist/'+id+'.html',run(process.execPath,['skills/rich-ui/scripts/render.mjs'],{input:readFileSync('examples/'+id+'.json')}));
}
console.log(tag,tar.filename,tar.integrity,fileSha256);
