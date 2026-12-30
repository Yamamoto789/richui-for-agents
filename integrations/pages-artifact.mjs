import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';

export async function waitForPages(env,request=fetch,pause=delay,log=()=>{}){
  const {GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:attempt,PAGES_NAME:name,ARTIFACT_ID:id,GH_TOKEN:token}=env;
  const prefix=env.GITHUB_JOB==='test'?'richui-probe-':'richui-pages-';
  if(!token||![run,attempt,id].every(x=>/^[1-9]\d*$/.test(x))||name!==prefix+run+'-'+attempt)
    throw Error('Invalid Pages upload receipt');
  const repo=env.GITHUB_REPOSITORY;
  if(!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repo))throw Error('Invalid repository');
  const url='https://api.github.com/repos/'+repo+'/actions/runs/'+run+'/artifacts?name='+name;
  for(let i=0;i<7;i++){
    if(i)await pause(Math.min(1000*2**i,12000));
    let res;
    try{
      res=await request(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000),redirect:'error'});
    }catch{continue;}
    if([404,408,429,500,502,503,504].includes(res.status))continue;
    if(!res.ok)throw Error('Pages artifact lookup returned HTTP '+res.status);
    // Re-read the same attempt only. Never select one entry out of several.
    let data;
    try{data=await res.json()}catch{log('Pages receipt: invalid JSON');continue}
    const count=data?.total_count,files=data?.artifacts;
    const rows=Array.isArray(files)?files.length:undefined;
    const file=rows===1?files[0]:null;
    const nameMatch=file?.name===name,idMatch=Number.isSafeInteger(file?.id)&&String(file.id)===id;
    const size=file?.size_in_bytes,expired=file?.expired;
    if(count===1&&rows===1&&nameMatch&&idMatch&&expired===false&&Number.isSafeInteger(size)&&size>0)return id;
    const number=n=>Number.isSafeInteger(n)?n:'unknown';
    log('Pages receipt '+(i+1)+'/7: count='+number(count)+' rows='+number(rows)+
      ' nameMatch='+nameMatch+' idMatch='+idMatch+' expired='+(typeof expired==='boolean'?expired:'unknown')+' bytes='+number(size));
  }
  throw Error('Pages upload did not become visible with a unique matching receipt (missing, ambiguous, expired or mismatched). Retry only the Pages step.');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await waitForPages(process.env,fetch,delay,console.warn);
