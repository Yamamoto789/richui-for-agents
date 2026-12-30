import {pathToFileURL} from 'node:url';

const approval='[Review the exact package in npm Staged Packages](https://www.npmjs.com/settings/yamamoto789/staged-packages) with 2FA. After npm latest matches, run `publish`.';
const trust='Check npm Trusted Publisher for Yamamoto789/richui-for-agents, workflow `release.yml`, no environment, staging only. Run `check-trust` after correction.';
const fixes={
  gate:'Check the tag, main SHA and successful push tests. Do not advance main while publishing.',
  build:'Fix the build or tests and rehearse the release again.',
  trust,preflight:trust+' No draft was requested after this failure.',
  draft:'Inspect the draft and all checksums. Never overwrite a release. Reuse a verified draft with `stage`.',
  stage:'Check [Staged Packages](https://www.npmjs.com/settings/yamamoto789/staged-packages) before retrying. If absent, retry `stage` from the same draft. Never approve different bytes.',
  approval:'Check whether approval is pending or the bytes differ. Once the exact package is public, resume with `publish` on this commit. Do not stage again.',
  publish:'Check npm latest and its integrity against the draft and inspect the GitHub tag before retrying `publish`.',
  'recover-registry':'Confirm the latest public tag and npm bytes before retrying `registry`.',
  registry:'Retry only `registry` on the verified public version.',
  pages:'Retry only `pages` with a new dispatch and a fresh artifact.',
  verify:'Check propagation and run `verify` again. Do not re-publish npm.'
};
export function report(operation,results){
  const lines=['## RichUI release','', '| Step | Result |','| --- | --- |'];
  const problems=[];
  for(const [job,help] of Object.entries(fixes)){
    const state=results[job]?.result;
    if(!state||state==='skipped')continue;
    lines.push('| '+job+' | '+state+' |');
    if(state!=='success')problems.push(job==='pages'&&operation==='demo'?'Retry only `demo` on tested main.':help);
  }
  lines.push('');
  if(problems.length)lines.push(...problems.map(x=>'- '+x));
  else if(results.verify?.result==='success')lines.push('Verified public npm, Registry and Pages.');
  else if(results.stage?.result==='success')lines.push(approval);
  else if(results.draft?.result==='success')lines.push('Verify the draft before staging. '+approval);
  else if(['registry','pages'].includes(operation))lines.push('Run `verify` to check all public destinations.');
  else if(operation==='check-trust')lines.push('Dry run only. No upload or approval.');
  else if(operation==='rehearse')lines.push('Rehearsal only. No release was created.');
  return lines.join('\n');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(report(process.env.OPERATION,JSON.parse(process.env.RESULTS)));
