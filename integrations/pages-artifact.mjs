import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';

export async function waitForPages(env,request=fetch,pause=delay){
  const {GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:attempt,PAGES_NAME:name,ARTIFACT_ID:id,GH_TOKEN:token}=env;
  if(!token||![run,attempt,id].every(x=>/^[1-9]\d*$/.test(x))||name!=='richui-pages-'+run+'-'+attempt)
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
    const {total_count:count,artifacts}=await res.json();
    if(count===0&&artifacts?.length===0)continue;
    const file=artifacts?.[0];
    if(count!==1||artifacts?.length!==1||file?.name!==name||String(file.id)!==id||file.expired!==false)
      throw Error('Pages artifact is ambiguous, expired or different from the upload receipt');
    if(file.size_in_bytes>0)return id;
  }
  throw Error('Pages upload did not become visible. Retry only the pages operation.');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await waitForPages(process.env);
