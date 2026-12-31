import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assemble,verify,tarball,examples,tag,checkPublished,verifyPages} from '../integrations/release-assets.mjs';

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'richui-release-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for(const file of ['stale.tgz',tarball,'richui.mcpb','richui-antigravity.zip','richui-business.zip',...examples.map(id=>id+'.html')]){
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
  const caller=workflow.split('\n  pages:\n')[1].split('\n  verify:\n')[0];
  const job=readFileSync('.github/workflows/pages.yml','utf8');
  assert.match(caller,/uses: \.\/\.github\/workflows\/pages.yml/);
  assert.match(caller,/needs.gate.result == 'success' &&\s+\(inputs.operation == 'pages' \|\| inputs.operation == 'demo' \|\| needs.publish.result == 'success'\)/);
  assert.match(job,/contents: read\s+pages: write\s+id-token: write/);
  assert.doesNotMatch(job,/git push|gh-pages|contents: write|pages\/builds/);
  assert.match(job,/check-public.sh[\s\S]*commits\/main[\s\S]*mkdir _site/);
  assert.match(job,/if .* == demo[\s\S]*node agent\/build.mjs[\s\S]*node viewer\/build.mjs[\s\S]*git diff --exit-code -- agent.html viewer.html/);
  assert.match(job,/cp agent.html _site\/index.html\s+cp viewer.html _site\/\s+cp downloaded\/compare.html _site\//);
  assert.match(job,/cp downloaded\/agent.html _site\/index.html\s+cp downloaded\/\{viewer,compare\}.html _site\//);
  assert.match(job,/upload-pages-artifact@[a-f0-9]{40}[\s\S]*path: _site[\s\S]*deploy-pages@[a-f0-9]{40}/);
});

test('a live demo must match one complete deployment, and demo dispatch rejects a stale release',t=>{
  const dir=fixture(t);
  const live=new Map();
  for(const file of ['agent.html','viewer.html','compare.html']){
    writeFileSync(join(dir,file),'released-'+file);
    live.set(file,readFileSync(join(dir,file)));
  }
  assert.match(verifyPages(dir,live,'all',true),/Release/);
  assert.throws(()=>verifyPages(dir,live,'demo',true),/Stale/);
  live.set('agent.html',readFileSync('agent.html'));
  assert.throws(()=>verifyPages(dir,live,'all',true),/mixed/);
  live.set('viewer.html',readFileSync('viewer.html'));
  assert.match(verifyPages(dir,live,'demo',true),/main demo/);
  assert.throws(()=>verifyPages(dir,live,'all',false),/Stale/);
  live.delete('compare.html');
  assert.throws(()=>verifyPages(dir,live,'demo',true),/Stale/);
});
