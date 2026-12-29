// Explicit allowlist. Never upload dist/*, which can contain earlier releases.
import assert from 'node:assert/strict';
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
const files=[...Object.keys(sources),tarball,'richui.mcpb','richui-antigravity.zip',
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

export function verify(dir){
  assert.deepEqual(readdirSync(dir).sort(),[...files,'SHA256SUMS'].sort(),'Unexpected release file set');
  for(const name of [...files,'SHA256SUMS']){
    const stat=lstatSync(join(dir,name));
    assert(stat.isFile()&&stat.size>0,'Invalid file '+name);
  }
  assert.equal(readFileSync(join(dir,'SHA256SUMS'),'utf8'),sums(dir),'Checksum mismatch');
  for(const [file,path] of Object.entries(sources)){
    assert.equal(hash(join(dir,file)),hash(path),'Release differs from checkout: '+file);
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

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,dir,mode]=process.argv;
  assert.match(tag,/^v\d+\.\d+\.\d+$/);
  assert.equal(process.env.TAG,tag);
  assert([undefined,'npm','all'].includes(mode));
  const integrity=verify(dir);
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
  if(mode==='all'){
    const {server}=await (await get('https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Yamamoto789%2Frichui-for-agents/versions/latest')).json();
    const expected=JSON.parse(readFileSync(join(dir,'registry-bundle.json')));
    assert.equal(server.name,expected.name);
    assert.equal(server.version,pkg.version);
    assert.equal(server.packages.length,1);
    for(const key of ['identifier','registryType','fileSha256'])assert.equal(server.packages[0][key],expected.packages[0][key]);
    console.log('MCP Registry verified');
    for(const [page,file] of [['','agent.html'],['viewer.html','viewer.html'],['compare.html','compare.html']]){
      const live=await get('https://yamamoto789.github.io/richui-for-agents/'+page);
      assert(Buffer.from(await live.arrayBuffer()).equals(readFileSync(join(dir,file))),'Stale Pages file: '+file);
    }
    console.log('Pages verified');
  }
}
