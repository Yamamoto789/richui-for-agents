// Build once. Publish the exact smoke-tested tarball and bundle.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {assemble,examples,verify} from './release-assets.mjs';
const run=(bin,args,opts={})=>execFileSync(bin,args,{encoding:'utf8',...opts});
const read=p=>JSON.parse(readFileSync(p));
const pkg=read('package.json'),server=read('server.json');
assert.equal(pkg.version,server.version);
assert.match(pkg.version,/^\d+\.\d+\.\d+$/);
const tag='v'+pkg.version;
assert.equal(run('git',['status','--porcelain']).trim(),'','Release requires a clean checkout');
if(process.argv[2]!=='--rehearse')assert.equal(run('git',['rev-parse','HEAD']),run('git',['rev-parse',tag+'^{commit}']),'Tag does not match HEAD');
run('npm',['run','bundle'],{stdio:'inherit'});
run('npm',['test'],{stdio:'inherit'});
assert.equal(run('git',['status','--porcelain']).trim(),'','Generated files differ');
const tar=JSON.parse(run(process.execPath,['integrations/check-package.mjs'],{stdio:['ignore','pipe','inherit']}));
for(const name of ['viewer.html','examples/sales.html'])writeFileSync('dist/'+name.split('/').pop(),readFileSync(name));
for(const name of ['dist/richui-antigravity.zip','dist/richui-business.zip','agent.html','examples/illustrations.mjs','assets/figures/earth.jpg'])assert(readFileSync(name).length);
const bundle='richui.mcpb',fileSha256=createHash('sha256').update(readFileSync('dist/'+bundle)).digest('hex');
server.packages=[{registryType:'mcpb',identifier:server.repository.url+'/releases/download/'+tag+'/'+bundle,fileSha256,transport:{type:'stdio'}}];
writeFileSync('dist/registry-bundle.json',JSON.stringify(server,null,2)+'\n');
for(const id of examples){
  writeFileSync('dist/'+id+'.html',run(process.execPath,['skills/rich-ui/scripts/render.mjs'],{input:readFileSync('examples/'+id+'.json')}));
}
const dir=assemble();
assert.equal(verify(dir),tar.integrity);
console.log(tag,tar.filename,tar.integrity,fileSha256);
console.log('Release assets in',dir);
if(process.env.GITHUB_OUTPUT)writeFileSync(process.env.GITHUB_OUTPUT,'directory='+dir+'\n',{flag:'a'});
