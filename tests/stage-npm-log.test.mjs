// Log lines follow npm 11.15.0. Recheck them against a new CLI before changing the pin:
// RICHUI_STAGE_CLI=<folder containing cli/node_modules/.bin/npm> node --test tests/stage-npm-log.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stage} from '../integrations/stage-npm.mjs';
import {tag,tarball} from '../integrations/release-assets.mjs';

const id='01234567-89ab-4cde-8fab-0123456789ab';
const secret='SECRETVALUE';
const base='https://registry.npmjs.org/';
const oidc='https://runner.invalid/token?key='+secret+'&audience=npm%3Aregistry.npmjs.org';
const start='npm info using npm@11.15.0\n';
const github='npm http fetch GET '+oidc+' 200 10ms\n';
const trust=status=>'npm http fetch POST '+status+' '+base+'-/npm/v1/oidc/token/exchange/package/richui-for-agents 9ms\n';
const exchanged=start+github+trust(201)+'npm verbose oidc Successfully retrieved and set token\n';
const sending=exchanged+'npm notice Staging to '+base+' with tag latest and public access\n';
const upload=status=>'npm http fetch POST '+status+' '+base+'-/stage/package/richui-for-agents 9ms\n';
const code=value=>'npm error code '+value+'\nnpm error '+secret+'\n';
const receipt='+ richui-for-agents@'+tag.slice(1)+' (staged with id '+id+')\n';
const needAuth=code('ENEEDAUTH');

const maybe=/may already be staged.*before retrying/;
const unsent=/Nothing was uploaded/;

function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'stage-npm-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'summary.md');
  const env={TAG:tag,RUNNER_TEMP:dir,GITHUB_STEP_SUMMARY:file,ACTIONS_ID_TOKEN_REQUEST_URL:oidc,
    ACTIONS_ID_TOKEN_REQUEST_TOKEN:secret};
  const read=()=>existsSync(file)?readFileSync(file,'utf8'):'';
  return {dir,file,env,read};
}

test('an npm stage ID wins over retried reads, late errors and interruptions',t=>{
  const {env,read}=setup(t);
  const retried=sending+'npm http fetch GET '+base+'richui-for-agents attempt 1 failed with ECONNRESET\n'+upload(201);
  for(const result of [
    {status:0,stderr:retried},
    {status:1,stderr:sending+upload(201)+code('ETIMEDOUT')},
    {status:null,signal:'SIGTERM',error:{code:'ETIMEDOUT'},stderr:sending+upload(201)}
  ])assert(stage('stage','downloaded',env,()=>({...result,stdout:receipt})).includes(id));
  assert.match(read(),/### npm stage passed[\s\S]*Upload \| HTTP 201/);
});

test('stage failures separate uploads that never started, were rejected or need a manual check',t=>{
  const {env,read}=setup(t);
  for(const [result,...expected] of [
    [{status:1,stderr:start+github+trust(404)+'npm verbose oidc Failed token exchange request with body message: '+secret+'\n'+needAuth},/HTTP 404.*trusted publisher/,unsent],
    [{status:1,stderr:start+github+trust(503)+'npm verbose oidc Failed token exchange request with body message: '+secret+'\n'+needAuth},/HTTP 503.*unavailable/,unsent],
    [{status:1,stderr:start+github+'npm verbose oidc Failed token exchange request with body message: Unknown error\n'+needAuth},/without a logged reply/,unsent],
    [{status:1,stderr:start+github.replace(' 200 ',' 403 ')+'npm verbose oidc Failed to fetch id_token from GitHub: received an invalid response\n'+needAuth},/GitHub failed.*HTTP 403/,unsent],
    [{status:1,stderr:start+'npm verbose oidc Failure with message: request to '+oidc+' failed, reason: socket hang up\n'+needAuth},/Network error/,unsent],
    [{status:1,stderr:exchanged+'npm error You cannot publish over the previously published versions: 1.0.0.\n'},/already exists/,unsent],
    [{status:1,stderr:sending+code('TLOG_CREATE_ENTRY_ERROR')},/Provenance signing/,unsent],
    [{status:1,stderr:sending+upload(403)+code('E403')},/denied staging.*HTTP 403/,/rejected this upload/],
    [{status:1,stderr:sending+upload(409)+code('E409')},/conflict/,/rejected this upload/],
    [{status:1,stderr:sending+upload(422)+code('E422')},/HTTP 422/,/rejected this upload/],
    [{status:1,stderr:sending+upload(500)+code('E500')},/HTTP 500/,maybe],
    [{status:1,stderr:sending+upload(408)+code('E408')},/HTTP 408/,maybe],
    [{status:1,stderr:sending+code('ECONNRESET')},/Network error.*ECONNRESET/,maybe],
    [{status:0,stderr:sending+upload(201),stdout:'+ richui-for-agents (staged)'},/No stage ID confirmed.*HTTP 201/,maybe],
    [{status:null,signal:'SIGTERM',error:{code:'ETIMEDOUT'},stderr:sending},/interrupted.*ETIMEDOUT/,maybe],
    [{status:null,signal:'SIGTERM',error:{code:'ETIMEDOUT'},stderr:exchanged},/interrupted/,maybe],
    [{status:null,signal:'SIGTERM',error:{code:'ENOBUFS'},stderr:start},/interrupted.*ENOBUFS/,maybe],
    [{status:null,signal:'SIGTERM',error:{code:'ETIMEDOUT'},stderr:start+github},/interrupted/,unsent],
    [{status:null,error:{code:'ENOENT'},stderr:null,stdout:null},/CLI is missing/,unsent]
  ]){
    assert.throws(()=>stage('stage','downloaded',env,()=>result),error=>{
      for(const pattern of expected)assert.match(error.message,pattern);
      assert.doesNotMatch(error.message,/\n/);
      return !error.message.includes(secret);
    });
  }
  assert.match(read(),/### npm stage failed[\s\S]*npm token exchange \| not confirmed, HTTP 404/);
  assert.doesNotMatch(read(),new RegExp(secret+'|runner.invalid'));
});

test('staging runs once and is blocked on a re-run, while the preflight may be repeated',t=>{
  const {env,read}=setup(t);
  let calls=0;
  const fail=()=>{calls++;return {status:1,stderr:sending+code('ECONNRESET')}};
  assert.throws(()=>stage('stage','downloaded',env,fail),maybe);
  assert.equal(calls,1);
  assert.throws(()=>stage('stage','downloaded',{...env,GITHUB_RUN_ATTEMPT:'2'},fail),/blocked on a re-run/);
  assert.equal(calls,1);
  assert.match(read(),/blocked on a re-run/);
  assert.match(stage('preflight','release',{...env,GITHUB_RUN_ATTEMPT:'2'},()=>({status:0,stderr:exchanged})),/No package was staged/);
  assert.match(stage('stage','downloaded',{...env,GITHUB_RUN_ATTEMPT:'1'},()=>({status:0,stderr:sending,stdout:receipt})),/2FA/);
});

test('preflight fails if the CLI ever uploads, and inherited npm settings are ignored',t=>{
  const {env}=setup(t);
  for(const result of [{stderr:exchanged+upload(201)},{stderr:exchanged,stdout:receipt}])
    assert.throws(()=>stage('preflight','release',env,()=>({status:0,...result})),/reached the staging endpoint/);
  stage('preflight','release',{...env,npm_config_userconfig:'/other','npm_config_//registry.npmjs.org/:_authToken':secret,NPM_CONFIG_JSON:'true'},
    (cli,args,options)=>{
      const keys=Object.keys(options.env).filter(key=>/^npm_config_/i.test(key));
      assert.deepEqual(keys,['NPM_CONFIG_USERCONFIG']);
      return {status:0,stderr:exchanged};
    });
});

test('an unwritable step summary does not fail a finished upload',t=>{
  const {dir,env}=setup(t);
  t.mock.method(console,'error',()=>{});
  assert(stage('stage','downloaded',{...env,GITHUB_STEP_SUMMARY:dir},()=>({status:0,stderr:sending,stdout:receipt})).includes(id));
  assert.equal(console.error.mock.callCount(),1);
});

// spawnSync blocks this process, so the loopback registry needs its own.
const registry=`
let reads=0;
const server=require('node:http').createServer((req,res)=>{
  const mode=process.argv[1],send=(status,body)=>{res.statusCode=status;res.end(JSON.stringify(body))};
  req.resume().on('end',()=>{
    if(req.url.startsWith('/github'))return send(200,{value:'e30.e30.${secret}'});
    if(req.url.includes('/oidc/token/exchange/'))return mode==='untrusted'?send(404,{message:'${secret}'}):send(201,{token:'${secret}'});
    if(req.url.startsWith('/-/stage/')){
      if(mode==='reset')return req.socket.destroy();
      return mode==='denied'?send(403,{error:'${secret}'}):send(201,{stageId:'${id}'});
    }
    if(mode==='retry'&&!reads++)return req.socket.destroy();
    send(200,{name:'richui-for-agents',versions:{}});
  });
}).listen(0,'127.0.0.1',()=>console.log(server.address().port));`;

test('the real pinned CLI matches these logs against a loopback registry',{skip:!process.env.RICHUI_STAGE_CLI},async t=>{
  const {dir,env,read}=setup(t);
  const cli=join(process.env.RICHUI_STAGE_CLI,'cli/node_modules/.bin/npm');
  mkdirSync(join(dir,'package'));
  writeFileSync(join(dir,'package/package.json'),JSON.stringify({name:'richui-for-agents',version:tag.slice(1)}));
  const home={PATH:process.env.PATH,HOME:dir,GITHUB_ACTIONS:'true',CI:'true'};
  const packed=spawnSync(cli,['pack','./package','--offline'],{cwd:dir,env:home,encoding:'utf8'});
  assert.equal(packed.status,0,packed.stderr);
  for(const [mode,operation,expected] of [
    ['ok','preflight',/exchange verified/],['ok','stage',id],['retry','stage',id],
    ['untrusted','preflight',/HTTP 404.*trusted publisher/],['untrusted','stage',/HTTP 404.*Nothing was uploaded/],
    ['denied','stage',/denied staging.*HTTP 403/],['reset','stage',maybe]
  ]){
    const server=spawn(process.execPath,['-e',registry,mode],{stdio:['ignore','pipe','inherit']});
    t.after(()=>server.kill());
    const url='http://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).trim()+'/';
    const local=(file,args,options)=>spawnSync(cli,args.map(arg=>
      arg.startsWith('./')?'./'+tarball:arg.startsWith('--registry=')?'--registry='+url:arg),{...options,cwd:dir});
    let message;
    try{message=stage(operation,'release',{...env,...home,ACTIONS_ID_TOKEN_REQUEST_URL:url+'github?x=1'},local);}
    catch(error){message=error.message;}
    server.kill();
    assert.match(message,new RegExp(expected),mode+' '+operation);
    assert(!message.includes(secret));
  }
  assert.doesNotMatch(read(),new RegExp(secret));
});

test('a receipt without confirmed OIDC requires review and never auto-continues',t=>{
  const {env}=setup(t);
  assert.throws(()=>stage('stage','downloaded',env,()=>({status:0,stdout:receipt})),/Do not resubmit/);
  assert.throws(()=>stage('stage','downloaded',env,()=>({status:0,stderr:exchanged,stdout:receipt.replace(id,'-'.repeat(36))})),/No stage ID/);
});
