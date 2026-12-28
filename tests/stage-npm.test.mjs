import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stage} from '../integrations/stage-npm.mjs';
import {tag,tarball} from '../integrations/release-assets.mjs';

const env={TAG:tag,RUNNER_TEMP:'/runner',ACTIONS_ID_TOKEN_REQUEST_URL:'https://example.invalid',
  ACTIONS_ID_TOKEN_REQUEST_TOKEN:'test-only'};
const exchange='npm verbose oidc Successfully retrieved and set token\n';
const id='01234567-89ab-4cde-8fab-0123456789ab';

test('preflight cannot stage, actual staging requires a receipt from npm',()=>{
  for(const mode of ['preflight','stage']){
    const result=stage(mode,'downloaded',env,(cli,args,opts)=>{
      assert.equal(opts.env.NPM_CONFIG_USERCONFIG,'/dev/null');
      assert.deepEqual(args.slice(0,3),['stage','publish','./downloaded/'+tarball]);
      assert(args.includes('--ignore-scripts'));
      assert(args.includes('--logs-max=0'));
      assert.equal(args.includes('--dry-run'),mode==='preflight');
      return {status:0,stderr:exchange,stdout:mode==='stage'?'(staged with id '+id+')':''};
    });
    assert(result.includes(mode==='stage'?id:'No package was staged'));
  }
  assert.throws(()=>stage('stage','downloaded',env,()=>({status:0,stderr:exchange})),/No stage ID/);
});

test('missing credentials, unauthenticated dry runs and OIDC failures fail closed without exposing logs',()=>{
  assert.throws(()=>stage('preflight','release',{TAG:tag}),/GitHub OIDC unavailable/);
  assert.throws(()=>stage('stage','release',{...env,NPM_TOKEN:'test'}),/override/);
  assert.throws(()=>stage('publish','release',env),/Invalid/);
  for(const [line,expected] of [
    ['npm warn stage publish This command requires you to be logged in',/unconfirmed/],
    ['Failed token exchange request with body message',/trusted publisher/],
    ['Failed to fetch id_token from GitHub',/issue an OIDC/],
    ['Failure with message ETIMEDOUT',/Network/],
    [exchange+'npm error code E403',/denied staging/],
    [exchange+'You cannot publish over the previously published versions',/already exists/]
  ]){
    const run=()=>({status:line.startsWith('npm warn')?0:1,stderr:line+' sensitive',stdout:'sensitive'});
    assert.throws(()=>stage('preflight','release',env,run),e=>expected.test(e.message)&&!e.message.includes('sensitive'));
  }
});

test('only prepare needs preflight, retry still checks the existing draft and stages its verified files',()=>{
  const yaml=readFileSync('.github/workflows/release.yml','utf8');
  const check=yaml.split('\n  preflight:')[1].split('\n  draft:')[0];
  assert.match(check,/if: inputs.operation == 'prepare'/);
  assert.match(check,/id-token: write/);
  assert.match(check,/stage-npm.mjs preflight release/);
  assert.match(yaml,/needs: \[gate, build, preflight\]/);
  assert.match(yaml,/inputs.operation == 'stage' \|\| \(inputs.operation == 'prepare' && needs.build.result == 'success' && needs.preflight.result == 'success'/);
  assert.match(yaml,/fetch-release.sh draft[\s\S]+stage-npm.mjs stage downloaded/);
  assert.doesNotMatch(yaml,/NODE_AUTH_TOKEN|secrets\.NPM_TOKEN/);
});

test('manual-draft verifies the same artifact without npm credentials or publication',()=>{
  const yaml=readFileSync('.github/workflows/release.yml','utf8');
  const section=(from,to)=>yaml.split('\n  '+from+':')[1].split('\n  '+to+':')[0];
  const draft=section('draft','stage');
  assert.match(section('build','preflight'),/inputs.operation == 'manual-draft'/);
  assert.match(draft,/needs.gate.result == 'success'[\s\S]*inputs.operation == 'manual-draft' && needs.build.result == 'success'/);
  assert.equal(draft.split("if: inputs.operation == 'prepare' || inputs.operation == 'manual-draft'").length,3);
  assert.match(draft,/release-assets.mjs release[\s\S]*--draft[\s\S]*fetch-release.sh draft[\s\S]*cmp release\/SHA256SUMS downloaded\/SHA256SUMS/);
  assert.doesNotMatch(draft,/id-token|npm publish|stage-npm/);
  assert.match(section('stage','publish'),/needs.draft.result == 'success' && \(inputs.operation == 'prepare' \|\| inputs.operation == 'stage'\)/);
  assert.doesNotMatch(yaml.split('\n  stage:')[1],/manual-draft/);
});
