import {waitForNpm} from '../integrations/wait-npm.mjs';
import {tag} from '../integrations/release-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {waitForPages} from '../integrations/pages-artifact.mjs';
import {report} from '../integrations/release-report.mjs';
import {probe} from '../integrations/check-trust.mjs';

const env={GITHUB_REPOSITORY:'owner/repo',GITHUB_RUN_ID:'2026',GITHUB_RUN_ATTEMPT:'2',PAGES_NAME:'richui-pages-2026-2',ARTIFACT_ID:'27',GH_TOKEN:'example'};
const file={name:env.PAGES_NAME,id:27,size_in_bytes:128,expired:false};
const list=(...artifacts)=>Response.json({total_count:artifacts.length,artifacts});
const pause=async()=>{};
const workflow=readFileSync('.github/workflows/release.yml','utf8');

test('wait for visibility across transient failures, no upload or deployment retries',async()=>{
  const sequence=[null,new Response(null,{status:503}),list(),list({...file,size_in_bytes:0}),list(file)];
  const delays=[];
  assert.equal(await waitForPages(env,async(url,options)=>{
    assert.ok(url.endsWith('/runs/2026/artifacts?name=richui-pages-2026-2'));
    assert.equal(options.redirect,'error');
    const result=sequence.shift();
    if(!result)throw Error('transient');
    return result;
  },async ms=>delays.push(ms)),'27');
  assert.deepEqual(delays,[2000,4000,8000,12000]);
});

test('retry inconsistent Pages metadata, log only safe diagnostics and require an exact receipt',async()=>{
  const sequence=[
    Response.json({total_count:1,artifacts:[]}),
    Response.json({total_count:0,artifacts:[file]}),
    list(file,file),list({...file,name:'untrusted-name',id:91,expired:true}),
    list({...file,size_in_bytes:'128'}),list(file)
  ];
  const logs=[],delays=[];
  const result=await waitForPages(env,async()=>sequence.shift(),async ms=>delays.push(ms),s=>logs.push(s));
  assert.equal(result,'27');
  assert.equal(sequence.length,0);
  assert.deepEqual(delays,[2000,4000,8000,12000,12000]);
  assert.match(logs[0],/count=1 rows=0/);
  assert.match(logs[3],/nameMatch=false idMatch=false expired=true/);
  assert.doesNotMatch(logs.join(' '),/untrusted-name|example|Bearer/);
});

test('wrong attempt, ambiguous receipt, wrong id, expired artifact or denied request never deploy',async()=>{
  for(const artifacts of [[file,file],[{...file,id:28}],[{...file,expired:true}],[{...file,name:'old'}]]){
    let reads=0;
    await assert.rejects(waitForPages(env,async()=>{reads++;return list(...artifacts)},pause),/ambiguous/);
    assert.equal(reads,7);
  }
  await assert.rejects(waitForPages({...env,GITHUB_RUN_ATTEMPT:'3'},assert.fail,pause),/Invalid/);
  await assert.rejects(waitForPages(env,async()=>new Response(null,{status:403}),pause),/403/);
  let attempts=0;
  await assert.rejects(waitForPages(env,async()=>{attempts++;return list();},pause),/did not become visible/);
  assert.equal(attempts,7);
});

test('upload and deploy share the same attempt-specific identity and require a receipt',()=>{
  const workflow=readFileSync('.github/workflows/pages.yml','utf8');
  assert.ok(workflow.includes('PAGES_NAME: richui-pages-${{ github.run_id }}-${{ github.run_attempt }}'));
  assert.match(workflow,/name: \$\{\{ env.PAGES_NAME \}\}[\s\S]*steps.upload.outputs.artifact_id[\s\S]*pages-artifact.mjs[\s\S]*artifact_name: \$\{\{ env.PAGES_NAME \}\}/);
});

test('Registry recovery is read-only until the verified public release gate passes',()=>{
  const gate=workflow.split('\n  recover-registry:')[1].split('\n  registry:')[0];
  assert.match(gate,/needs: gate[\s\S]*inputs.operation == 'registry'[\s\S]*check-public.sh/);
  assert.doesNotMatch(gate,/contents: write|id-token|stage-npm|gh release edit/);
  assert.match(workflow,/needs.publish.result == 'success' \|\| needs.recover-registry.result == 'success'/);
  const check=readFileSync('integrations/check-public.sh','utf8');
  assert.match(check,/set -euo pipefail[\s\S]*releases\/latest[\s\S]*commits\/\$TAG[\s\S]*fetch-release.sh public[\s\S]*release-assets.mjs downloaded npm/);
});

test('trust probe uses only preflight with a disposable manifest on an existing version',t=>{
  const dir=mkdtempSync(join(tmpdir(),'richui-probe-')),original=process.cwd();
  t.after(()=>{process.chdir(original);rmSync(dir,{force:true,recursive:true});});
  process.chdir(dir);
  assert.throws(()=>probe({...env,GITHUB_RUN_ID:'bad'},assert.fail,assert.fail),/Expected/);
  const result=probe(env,(cmd,args,{cwd})=>{
    assert.equal(cmd,'npm');
    assert.deepEqual(args,['pack','--ignore-scripts','--silent']);
    const {name,version}=JSON.parse(readFileSync(join(cwd,'package.json')));
    assert.equal(version,'0.0.0-trust.2026.2');
    const tgz=name+'-'+version+'.tgz';
    writeFileSync(join(cwd,tgz),'fixture');
    return tgz;
  },mode=>mode);
  assert.equal(result,'preflight');
});

test('report shows both recovery paths without leaking outputs or claiming delivery',()=>{
  const failure={result:'failure',outputs:{detail:'private'}},ok={result:'success'};
  const summary=report('publish',{publish:ok,registry:failure,pages:failure,verify:{result:'skipped'}});
  assert.match(summary,/Retry only .registry./);
  assert.match(summary,/Retry only .pages./);
  assert.doesNotMatch(summary,/private|Verified public|Review the exact/);
  assert.match(report('stage',{stage:failure}),/before retrying/);
  assert.match(report('prepare',{stage:ok}),/staged-packages.*2FA/);
  assert.match(report('verify',{verify:ok}),/Verified public/);
});

test('only explicit opt-in after a successful stage or a manual publish can release',()=>{
  assert.match(workflow,/inputs.finish && needs.stage.result == 'success'/);
  assert.match(workflow,/needs.gate.result == 'success' &&\s+\(inputs.operation == 'publish' \|\| needs.approval.result == 'success'\)/);
  assert.match(workflow,/release-assets.mjs downloaded npm\s+test .*commits\/main.*GITHUB_SHA[\s\S]*gh release edit/);
  const ok={result:'success'};
  assert.match(report('prepare',{stage:ok,approval:ok,verify:ok}),/Verified public/);
  assert.match(report('stage',{stage:ok,approval:{result:'failure'}}),/Do not stage again/);
});

test('approval gate retries only reads and refuses drift, nonmatching bytes or expired waits',async()=>{
  const pkg={name:'richui-for-agents',version:tag.slice(1),dist:{integrity:'expected'}};
  const responses=[new Response(null,{status:503}),Response.json({...pkg,version:'0.0.1'}),Response.json(pkg)];
  await waitForNpm('expected',async(url,opts)=>{
    assert.equal(url,'https://registry.npmjs.org/richui-for-agents/latest');
    assert.equal(opts.method,undefined);
    return responses.shift();
  },pause);
  assert.equal(responses.length,0);
  await assert.rejects(waitForNpm('wrong',async()=>Response.json(pkg),pause),/differs/);
  await assert.rejects(waitForNpm('expected',async()=>Response.json({...pkg,version:'99.0.0'}),pause),/order/);
  let clock=0;
  await assert.rejects(waitForNpm('expected',async()=>{throw Error('network');},async ms=>{clock+=ms;},()=>clock),/pending/);
  assert.equal(clock,1200000);
});
