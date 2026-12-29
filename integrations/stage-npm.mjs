// The pinned npm CLI can exit 0 on an unauthenticated dry run. Require its
// positive exchange marker. Verbose logs include OIDC URLs and registry text,
// so never echo them. Report only the statuses and codes that facts() extracts.
import {spawnSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tag,tarball,verify} from './release-assets.mjs';

const network=/^(ECONN\w+|ENOTFOUND|EAI_\w+|ETIMEDOUT|E\w+TIMEOUT|ERR_SOCKET_TIMEOUT)$/;
const signing=/^(CA|IDENTITY_TOKEN|TLOG|TSA)_/;
const http=status=>status?' (HTTP '+status+')':'';

export function facts(log){
  const find=pattern=>log.match(pattern)?.[1];
  return {
    cli:find(/^npm info using npm@([\d.]+)$/m),
    // npm logs GitHub replies as URL then status, registry replies as status then URL.
    github:find(/^npm http fetch GET https?:\/\/\S+ (\d{3}) \d+ms$/m),
    trust:find(/^npm http fetch POST (\d{3}) \S+\/-\/npm\/v1\/oidc\/token\/exchange\//m),
    exchanged:/^npm verbose oidc Successfully retrieved and set token$/m.test(log),
    sending:/^npm notice Staging to /m.test(log),
    upload:find(/^npm http fetch POST (\d{3}) \S+\/-\/stage\/package\//m),
    code:find(/^npm error code ([A-Z][A-Z0-9_]{1,48})\b/m)
  };
}

function cause(result,log,{github,trust,exchanged,upload,code}){
  if(result.error?.code==='ENOENT')return 'The pinned npm CLI is missing. Check its install step.';
  if(result.error||result.signal)return 'npm interrupted ('+code+').';
  if(!exchanged){
    if(/Failed to fetch id_token from GitHub/.test(log))
      return 'GitHub failed to issue an OIDC token'+http(github)+'. Check id-token: write.';
    if(/Failed token exchange|token exchange was missing/.test(log)){
      if(/^(429|5)/.test(trust))return 'npm OIDC exchange failed'+http(trust)+'. The registry is unavailable. Try again later.';
      return 'npm OIDC exchange failed'+(http(trust)||' without a logged reply')+
        '. Check registry availability and the trusted publisher for Yamamoto789/richui-for-agents, release.yml, no environment, stage permission.';
    }
    if(/Failure with message/.test(log))return 'Network error or invalid reply from the GitHub OIDC service'+http(github)+'.';
    return 'npm OIDC exchange unconfirmed. Check GitHub permissions, npm trust and the pinned CLI.';
  }
  if(/cannot publish over the previously published versions/i.test(log))
    return 'This npm version already exists. Verify its integrity before continuing.';
  if(result.status===0)return 'No stage ID confirmed'+http(upload)+'.';
  if(signing.test(code))return 'Provenance signing failed ('+code+'). Check Sigstore availability.';
  if(/^(E401|E403|ENEEDAUTH|EOTP)$/.test(code))
    return 'npm denied staging after OIDC'+http(upload)+'. Check the publisher stage permission.';
  if(upload==='409')return 'npm reported a conflict (HTTP 409). Check whether this version is already staged or published.';
  if(network.test(code))return 'Network error during npm staging ('+code+').';
  return 'npm staging failed after OIDC'+(http(upload)||(code?' ('+code+')':''))+'.';
}

// npm logs "Staging to" before signing and sending. Without it, a finished
// process never reached the upload. An interrupted log may lack its last lines.
function consequence(result,{exchanged,sending,upload,code},dry){
  const unsent=dry||signing.test(code)||(result.error||result.signal
    ?!exchanged&&result.error?.code!=='ENOBUFS'
    :result.status!==0&&!sending&&!upload);
  if(unsent)return ' Nothing was uploaded.';
  if(/^4(?!08)/.test(upload))return ' npm rejected this upload.';
  return ' This version may already be staged. Check Staged Packages (npm stage list richui-for-agents) before retrying.';
}

function submit(mode,dir,env,run,seen){
  if(!['preflight','stage'].includes(mode)||env.TAG!==tag)throw Error('Invalid npm staging operation or tag');
  if(!env.ACTIONS_ID_TOKEN_REQUEST_URL||!env.ACTIONS_ID_TOKEN_REQUEST_TOKEN)
    throw Error('GitHub OIDC unavailable. Check id-token: write and the runner.');
  if(env.NPM_ID_TOKEN||env.NODE_AUTH_TOKEN||env.NPM_TOKEN)
    throw Error('Unexpected credential override. Use GitHub OIDC only.');
  const dry=mode==='preflight';
  // A re-run cannot see whether an earlier attempt uploaded, so it could stage the version twice.
  if(!dry&&Number(env.GITHUB_RUN_ATTEMPT||1)>1)
    throw Error('Staging is blocked on a re-run because an earlier attempt may have uploaded. Check Staged Packages. If this version is absent, dispatch a new run with the stage operation.');
  const args=['stage','publish','./'+join(dir,tarball),'--access=public','--tag=latest',
    '--ignore-scripts','--registry=https://registry.npmjs.org/','--logs-max=0','--loglevel=verbose','--no-color'];
  if(dry)args.push('--dry-run');
  // Inherited npm_config_* values could change the credentials or the output format.
  const clean=Object.fromEntries(Object.entries(env).filter(([key])=>!/^npm_config_/i.test(key)));
  const result=run(join(env.RUNNER_TEMP,'cli/node_modules/.bin/npm'),args,
    {env:{...clean,NPM_CONFIG_USERCONFIG:'/dev/null'},encoding:'utf8',timeout:dry?180000:300000,maxBuffer:32*1024*1024});
  const log=result.stderr||'';
  Object.assign(seen,facts(log),{exit:result.status});
  seen.code??=result.error?.code||result.signal||undefined;
  const id=result.stdout?.match(/\(staged with id ([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\)/i)?.[1];
  if(dry&&(id||seen.upload))throw Error('The preflight reached the staging endpoint. Check Staged Packages and the pinned CLI.');
  // The ID is npm's receipt. Retried reads or a late exit error do not undo the upload.
  if(id&&!seen.exchanged)throw Error('npm returned stage ID '+id+' but OIDC was not confirmed. Inspect Staged Packages. Do not resubmit.');
  if(id)return 'Staged '+tag+' with ID '+id+'. Review in npm and approve with 2FA.';
  if(dry&&result.status===0&&seen.exchanged&&!result.error)
    return 'npm OIDC exchange verified. No package was staged. Only a real upload can confirm the stage permission.';
  throw Error(cause(result,log,seen)+consequence(result,seen,dry));
}

function summary(mode,message,failed,seen){
  const lines=['### npm '+mode+(failed?' failed':' passed'),'',message,''];
  if('exit' in seen){
    const reply=status=>status?'HTTP '+status:'no reply logged';
    lines.push('| Check | Result |','| --- | --- |',
      '| GitHub OIDC token | '+reply(seen.github)+' |',
      '| npm token exchange | '+(seen.exchanged?'confirmed, ':'not confirmed, ')+reply(seen.trust)+' |',
      '| Upload | '+(mode==='preflight'?'dry run':seen.sending||seen.upload?reply(seen.upload):'not started in the log')+' |',
      '| npm CLI | '+[seen.cli||'unknown version','exit '+(seen.exit??'none'),seen.code].filter(Boolean).join(', ')+' |','');
  }
  return lines.join('\n')+'\n';
}

export function stage(mode,dir,env=process.env,run=spawnSync){
  const seen={};
  let message,failure;
  try{message=submit(mode,dir,env,run,seen);}catch(error){failure=error;}
  if(env.GITHUB_STEP_SUMMARY){
    // An unwritable summary must not turn a finished upload into a failed step.
    try{appendFileSync(env.GITHUB_STEP_SUMMARY,summary(mode,failure?.message||message,failure,seen));}
    catch{console.error('GitHub step summary is not writable.');}
  }
  if(failure)throw failure;
  return message;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,mode,dir]=process.argv;
  verify(dir);
  try{console.log(stage(mode,dir));}
  catch(error){
    console.log('::error title=npm '+mode+'::'+error.message);
    process.exitCode=1;
  }
}
