// One authorized operation per child. The parent never sends its whole config or environment.
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validate} from '../spec.mjs';
const file=fileURLToPath(import.meta.url);
const modes={prices:'market',search:'offers',offers:'offers',distance:'routes',shortlist:'library',price_history:'library',check_update:'management'};
const keys={shopping:'SERPAPI_KEY',hotels:'SERPAPI_KEY',ebay:'EBAY_TOKEN',amadeus:'AMADEUS_TOKEN'};
export function environment(id,args,env=process.env){
  const names=['SYSTEMROOT','SystemRoot','WINDIR','TEMP','TMP','TMPDIR'];
  if(modes[id]==='library')names.push('HOME','USERPROFILE','HOMEDRIVE','HOMEPATH');
  else{
    for(const key of ['HTTPS_PROXY','HTTP_PROXY','ALL_PROXY','NO_PROXY'])names.push(key,key.toLowerCase());
    names.push('NODE_USE_ENV_PROXY','NODE_EXTRA_CA_CERTS','SSL_CERT_FILE','REQUESTS_CA_BUNDLE');
  }
  if(id==='prices')names.push('PATH','Path','RICHUI_PYTHON','RICHUI_BINANCE','HOME','USERPROFILE');
  if(id==='search'||id==='offers'){
    const list=id==='offers'?[args?.source]:args?.providers;
    if(Array.isArray(list))for(const source of list){
      if(typeof source==='string'&&Object.hasOwn(keys,source))names.push('RICHUI_'+keys[source]);
    }
  }
  return Object.fromEntries(names.filter(k=>env[k]!==undefined).map(k=>[k,env[k]]));
}
export function isolated(name,args,info,components){
  const id=name.slice(8);
  if(!Object.hasOwn(modes,id))throw Error('Unsupported extension');
  return new Promise((resolve,reject)=>{
    const child=execFile(process.execPath,[file,id],{env:environment(id,args),timeout:40000,maxBuffer:2097152,killSignal:'SIGKILL'},(err,out)=>{
      if(err)return reject(Error('Extension failed or exceeded its limits'));
      try{
        const {data,error}=JSON.parse(out);
        if(error)throw Error(error);
        if(data.view)validate(data.view);
        resolve(data);
      }catch(e){reject(e)}
    });
    child.stdin.on('error',()=>{});
    child.stdin.end(JSON.stringify({args,version:info.version,components}));
  });
}
async function main(id){
  if(!Object.hasOwn(modes,id))throw Error('Unknown extension');
  let text='';
  process.stdin.setEncoding('utf8');
  for await(const chunk of process.stdin)text+=chunk;
  const {args,version,components}=JSON.parse(text);
  const {loadExtensions}=await import('./index.mjs');
  const tool={inputSchema:{properties:{blocks:{items:{properties:{type:{enum:components}}}}}}};
  const ext=await loadExtensions(['--'+modes[id]],tool,{version});
  try{process.stdout.write(JSON.stringify({data:await ext.call('rich_ui_'+id,args)}))}
  catch(e){process.stdout.write(JSON.stringify({error:e.message||'Extension failed'}))}
}
if(process.argv[1]===file)await main(process.argv[2]);
