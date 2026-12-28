// The pinned npm CLI can exit 0 on an unauthenticated dry run. Require its
// positive exchange marker. Verbose logs include OIDC URLs, so never echo them.
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tag,tarball,verify} from './release-assets.mjs';

export function stage(mode,dir,env=process.env,run=spawnSync){
  if(!['preflight','stage'].includes(mode)||env.TAG!==tag)throw Error('Invalid npm staging operation or tag');
  if(!env.ACTIONS_ID_TOKEN_REQUEST_URL||!env.ACTIONS_ID_TOKEN_REQUEST_TOKEN)
    throw Error('GitHub OIDC unavailable. Check id-token: write and the runner.');
  if(env.NPM_ID_TOKEN||env.NODE_AUTH_TOKEN||env.NPM_TOKEN)
    throw Error('Unexpected credential override. Use GitHub OIDC only.');
  const dry=mode==='preflight';
  const args=['stage','publish','./'+join(dir,tarball),'--access=public','--tag=latest',
    '--ignore-scripts','--registry=https://registry.npmjs.org/','--logs-max=0','--loglevel=verbose','--no-color'];
  if(dry)args.push('--dry-run');
  const result=run(join(env.RUNNER_TEMP,'cli/node_modules/.bin/npm'),args,
    {env:{...env,NPM_CONFIG_USERCONFIG:'/dev/null'},encoding:'utf8',timeout:180000});
  const log=result.stderr||'';
  if(result.error||result.signal)throw Error('npm interrupted. Check Staged Packages before retrying.');
  if(/Failed to fetch id_token from GitHub/.test(log))throw Error('GitHub failed to issue an OIDC token.');
  if(/EAI_AGAIN|ETIMEDOUT|ENOTFOUND|ECONNRESET|ECONNREFUSED/.test(log))
    throw Error('Network error during npm staging. Check connectivity and Staged Packages before retrying.');
  if(/Failed token exchange|token exchange was missing/.test(log))
    throw Error('npm OIDC exchange failed. Check registry availability and the trusted publisher for Yamamoto789/richui-for-agents, release.yml, no environment, stage permission.');
  if(!/npm verbose oidc Successfully retrieved and set token/.test(log))
    throw Error('npm OIDC exchange unconfirmed. Check GitHub permissions, npm trust and the pinned CLI. Check Staged Packages before retrying.');
  if(/cannot publish over the previously published versions/i.test(log))
    throw Error('This npm version already exists. Verify its integrity before continuing.');
  if(result.status!==0){
    if(/E403|E401|ENEEDAUTH/.test(log))throw Error('npm denied staging after OIDC. Check the publisher stage permission.');
    throw Error('npm staging failed after OIDC. Check Staged Packages before retrying.');
  }
  if(dry)return 'npm OIDC exchange verified. No package was staged.';
  const id=result.stdout?.match(/\(staged with id ([a-f0-9-]{36})\)/i)?.[1];
  if(!id)throw Error('No stage ID confirmed. Check Staged Packages before retrying.');
  return 'Staged '+tag+' with ID '+id+'. Review in npm and approve with 2FA.';
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,mode,dir]=process.argv;
  verify(dir);
  console.log(stage(mode,dir));
}
