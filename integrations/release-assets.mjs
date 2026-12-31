// Explicit allowlist. Never upload dist/*, which can contain earlier releases.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, lstatSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const pkg=JSON.parse(readFileSync('package.json'));
export const tag='v'+pkg.version;
export const tarball=pkg.name+'-'+pkg.version+'.tgz';
export const examples=['research','strategy.en','strategy.zh-Hant','strategy.zh-Hans','markets.en','markets.zh-Hant','markets.zh-Hans','comparison.en','comparison.zh-Hant','comparison.zh-Hans',
  'finance.zh-Hant','decision.zh-Hant','decision.en','decision.zh-Hans'];
const sources={
  'LICENSE':'LICENSE','server.json':'server.json','compare.html':'examples/compare.html',
  'sales.html':'examples/sales.html','viewer.html':'viewer.html','agent.html':'agent.html'
};
const files=[...Object.keys(sources),tarball,'richui.mcpb','richui-antigravity.zip','richui-business.zip',
  'registry-bundle.json',...examples.map(id=>id+'.html')].sort();
const hash=(file,algorithm='sha256',format='hex')=>createHash(algorithm).update(readFileSync(file)).digest(format);
const sums=dir=>files.map(name=>hash(join(dir,name))+'  '+name+'\n').join('');

export function assemble(dist='dist'){
  const dir=mkdtempSync(join(dist,'release-'));
  for(const name of files)copyFileSync(sources[name]||join(dist,name),join(dir,name));
  writeFileSync(join(dir,'SHA256SUMS'),sums(dir));
  verify(dir);
  return dir;
}

const demoFiles=['agent.html','viewer.html'];
export function verify(dir,publicSha){
  if(publicSha)assert.match(publicSha,/^[a-f0-9]{40}$/);
  assert.deepEqual(readdirSync(dir).sort(),[...files,'SHA256SUMS'].sort(),'Unexpected release file set');
  for(const name of [...files,'SHA256SUMS']){
    const stat=lstatSync(join(dir,name));
    assert(stat.isFile()&&stat.size>0,'Invalid file '+name);
  }
  assert.equal(readFileSync(join(dir,'SHA256SUMS'),'utf8'),sums(dir),'Checksum mismatch');
  for(const [file,path] of Object.entries(sources)){
    // Pages may advance independently. Verify the immutable downloads against their tagged blobs.
    if(publicSha&&demoFiles.includes(file)){
      const blob=execFileSync('git',['rev-parse',publicSha+':'+path],{encoding:'utf8'}).trim();
      assert.equal(execFileSync('git',['hash-object',join(dir,file)],{encoding:'utf8'}).trim(),blob,'Release differs from tag: '+file);
    }else assert.equal(hash(join(dir,file)),hash(path),'Release differs from checkout: '+file);
  }
  const descriptor=JSON.parse(readFileSync('server.json'));
  assert.equal(descriptor.name,'io.github.Yamamoto789/richui-for-agents');
  assert.equal(descriptor.version,pkg.version);
  assert.equal(descriptor.repository.url,'https://github.com/Yamamoto789/richui-for-agents');
  descriptor.packages=[{registryType:'mcpb',identifier:descriptor.repository.url+'/releases/download/'+tag+'/richui.mcpb',
    fileSha256:hash(join(dir,'richui.mcpb')),transport:{type:'stdio'}}];
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'registry-bundle.json'))),descriptor);
  return 'sha512-'+hash(join(dir,tarball),'sha512','base64');
}

export function checkPublished(doc,integrity){
  assert.equal(doc.name,pkg.name);
  assert.equal(doc.version,pkg.version,'Unexpected npm latest');
  assert.equal(doc.dist.integrity,integrity,'npm tarball differs from release');
}

// A rollback and a demo refresh are both valid for manual verification, never a mixture.
export function verifyPages(dir,liveFiles,mode,allowDemo){
  const matches=demo=>['agent.html','viewer.html','compare.html'].every(file=>
    liveFiles.get(file)?.equals(readFileSync(demo&&demoFiles.includes(file)?sources[file]:join(dir,file))));
  const demo=mode==='demo'||(allowDemo&&!matches(false));
  assert(matches(demo),'Stale or mixed Pages files');
  return demo?'Tested main demo verified':'Release Pages verified';
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,dir,mode]=process.argv;
  assert.match(tag,/^v\d+\.\d+\.\d+$/);
  assert.equal(process.env.TAG,tag);
  assert([undefined,'npm','all','demo'].includes(mode));
  const integrity=verify(dir,process.env.RICHUI_PUBLIC_SHA);
  console.log(tag,tarball,integrity);
  async function get(url){
    const res=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{'cache-control':'no-cache'}});
    assert(res.ok,url+' returned '+res.status);
    return res;
  }
  if(mode){
    checkPublished(await (await get('https://registry.npmjs.org/richui-for-agents/latest')).json(),integrity);
    const response=await get('https://registry.npmjs.org/richui-for-agents/-/'+tarball);
    assert(Buffer.from(await response.arrayBuffer()).equals(readFileSync(join(dir,tarball))),'Public npm bytes differ from release');
    console.log('npm latest and public bytes verified');
  }
  if(mode==='all'||mode==='demo'){
    const {server}=await (await get('https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest')).json();
    const expected=JSON.parse(readFileSync(join(dir,'registry-bundle.json')));
    assert.equal(server.name,expected.name);
    assert.equal(server.version,pkg.version);
    assert.equal(server.packages.length,1);
    for(const key of ['identifier','registryType','fileSha256'])assert.equal(server.packages[0][key],expected.packages[0][key]);
    console.log('MCP Registry verified');
    const liveFiles=new Map();
    for(const [page,file] of [['','agent.html'],['viewer.html','viewer.html'],['compare.html','compare.html']]){
      const live=await get('https://yamamoto789.github.io/richui-for-agents/'+page);
      liveFiles.set(file,Buffer.from(await live.arrayBuffer()));
    }
    console.log(verifyPages(dir,liveFiles,mode,!!process.env.RICHUI_PUBLIC_SHA));
  }
}
