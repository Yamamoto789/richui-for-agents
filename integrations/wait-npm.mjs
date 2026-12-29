// Read only. Approval stays on npm, with no signing credentials in this job.
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {checkPublished,verify,tag} from './release-assets.mjs';

export async function waitForNpm(integrity,request=fetch,sleep=delay,now=Date.now){
  const deadline=now()+20*60*1000;
  const version=tag.slice(1);
  while(now()<deadline){
    let res;
    try{
      res=await request('https://registry.npmjs.org/richui-for-agents/latest',{
        signal:AbortSignal.timeout(12000),headers:{'cache-control':'no-cache'},redirect:'error'
      });
    }catch{ /* retry only public metadata reads */ }
    if(res?.ok){
      const doc=await res.json();
      if(doc.version===version){
        checkPublished(doc,integrity);
        return;
      }
      if(!/^\d+\.\d+\.\d+$/.test(doc.version)||doc.version.localeCompare(version,'en',{numeric:true})>0)
        throw Error('Unexpected npm latest. Check release order.');
    }else if(res&&![404,408,429,500,502,503,504].includes(res.status)){
      throw Error('npm metadata returned HTTP '+res.status);
    }
    await sleep(20000);
  }
  throw Error('Approval or propagation pending. Resume with publish once npm latest matches.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  await waitForNpm(verify(process.argv[2]));
