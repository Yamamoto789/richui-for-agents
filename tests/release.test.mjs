import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assemble,verify,tarball,examples,tag,checkPublished} from '../integrations/release-assets.mjs';

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'richui-release-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for(const file of ['stale.tgz',tarball,'richui.mcpb','richui-antigravity.zip',...examples.map(id=>id+'.html')]){
    writeFileSync(join(dir,file),'test-'+file);
  }
  const server=JSON.parse(readFileSync('server.json'));
  server.packages=[{registryType:'mcpb',identifier:server.repository.url+'/releases/download/'+tag+'/richui.mcpb',
    fileSha256:createHash('sha256').update('test-richui.mcpb').digest('hex'),transport:{type:'stdio'}}];
  writeFileSync(join(dir,'registry-bundle.json'),JSON.stringify(server));
  return dir;
}

test('release has a closed file list, excludes stale assets and detects tampering',t=>{
  const release=assemble(fixture(t));
  assert(!readdirSync(release).includes('stale.tgz'));
  for(const name of ['agent.html','compare.html','SHA256SUMS'])assert(readdirSync(release).includes(name));
  writeFileSync(join(release,tarball),'changed');
  assert.throws(()=>verify(release),/Checksum mismatch/);
  writeFileSync(join(release,'extra.html'),'old');
  assert.throws(()=>verify(release),/Unexpected release/);
});
test('a checksum manifest cannot bless a stale MCP bundle',t=>{
  const dir=fixture(t);
  writeFileSync(join(dir,'richui.mcpb'),'old bundle');
  assert.throws(()=>assemble(dir),assert.AssertionError);
});
test('release gate requires exact npm version, name and integrity',t=>{
  const integrity=verify(assemble(fixture(t)));
  const doc={name:'richui-for-agents',version:tag.slice(1),dist:{integrity}};
  checkPublished(doc,integrity);
  for(const mismatch of [{name:'other'},{version:'0.0.0'},{dist:{integrity:'sha512-no'}}])
    assert.throws(()=>checkPublished({...doc,...mismatch},integrity),assert.AssertionError);
});

test('Pages deploys only verified HTML and needs no branch write access',()=>{
  const workflow=readFileSync('.github/workflows/release.yml','utf8');
  const job=workflow.split('\n  pages:\n')[1].split('\n  verify:\n')[0];
  assert.match(job,/needs.gate.result == 'success' &&\s+\(inputs.operation == 'pages' \|\| needs.publish.result == 'success'\)/);
  assert.match(job,/contents: read\s+pages: write\s+id-token: write/);
  assert.doesNotMatch(job,/git push|gh-pages|contents: write|pages\/builds/);
  assert.match(job,/releases\/latest[\s\S]*fetch-release.sh public[\s\S]*release-assets.mjs downloaded npm[\s\S]*mkdir _site/);
  assert.match(job,/cp downloaded\/agent.html _site\/index.html\s+cp downloaded\/\{viewer,compare\}.html _site\//);
  assert.match(job,/upload-pages-artifact@[a-f0-9]{40}[\s\S]*path: _site[\s\S]*deploy-pages@[a-f0-9]{40}/);
});
