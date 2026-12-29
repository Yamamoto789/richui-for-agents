// Use a disposable manifest so an already published version cannot mask the
// identity test. Only the dry-run branch of the staging helper is reachable.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {stage} from './stage-npm.mjs';
import {tarball} from './release-assets.mjs';

export function probe(env=process.env,run=execFileSync,check=stage){
  const {GITHUB_RUN_ID:id,GITHUB_RUN_ATTEMPT:attempt}=env;
  if(![id,attempt].every(x=>/^[1-9]\d*$/.test(x)))throw Error('Expected GitHub run and attempt');
  const dir=mkdtempSync('trust-');
  const name='richui-for-agents',version='0.0.0-trust.'+id+'.'+attempt;
  writeFileSync(join(dir,'package.json'),JSON.stringify({name,version}));
  const tgz=run('npm',['pack','--ignore-scripts','--silent'],{cwd:dir,encoding:'utf8'}).trim();
  if(tgz!==name+'-'+version+'.tgz')throw Error('Unexpected probe package');
  // The helper accepts only the fixed release filename, even in a dry run.
  renameSync(join(dir,tgz),join(dir,tarball));
  return check('preflight',dir,env);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(probe());
