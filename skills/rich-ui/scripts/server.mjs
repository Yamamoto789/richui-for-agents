import {isT3,t3Limits,t3HTMLNotice} from './targets.mjs';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {basename,dirname,join,resolve} from 'node:path';
import {homedir} from 'node:os';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {render} from './render.mjs';
import {inputSchema as coreSchema, extendedSchema, describe, summary, validate} from './spec.mjs';

const flags=process.argv.slice(2).filter(f=>f.startsWith('--'));
const modules=['--compare','--offers','--market','--library','--routes'].some(f=>flags.includes(f));
const extended=flags.includes('--extended')||modules;
const inputSchema=extended?extendedSchema:coreSchema;
function presentation(){
  const args=process.argv.slice(2);
  const options=args.filter(a=>a==='--presentation'||a.startsWith('--presentation='));
  if(options.length>1)throw Error('Specify --presentation once');
  if(options.length)return options[0]==='--presentation'
    ?args[args.indexOf('--presentation')+1]??'':options[0].slice('--presentation='.length);
  if(process.env.RICHUI_PRESENTATION!==undefined)return process.env.RICHUI_PRESENTATION;
  const path=join(homedir(),'.richui','config.json');
  try{
    const stat=statSync(path);
    if(!stat.isFile()||stat.size>1048576)throw Error();
    return JSON.parse(readFileSync(path,'utf8')).presentation??'auto';
  }catch(error){
    if(error.code==='ENOENT')return 'auto';
    console.error('Cannot read RichUI settings. Using explicit presentation.');
    return 'explicit';
  }
}
// Some hosts proxy their client identity. Allow explicit selection for those sessions.
// Explicit per-server transport choice for T3 installations with an HTML display surface.
const delivery=process.env.RICHUI_T3_DELIVERY;
const forcedT3=delivery==='html'||delivery==='native'||process.env.RICHUI_HOST==='t3';
let sessionRoute=chooseDelivery();
const mode=presentation();
const baseInstructions=describe(inputSchema,mode);
const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const modern='2026-07-28';
const cacheable=new Set(['server/discover','tools/list','resources/list','resources/templates/list','resources/read']);
const info={name:'rich-ui',title:'RichUI',version:'2.15.2'};
const capabilities={tools:{},resources:{}};
// Hosts may cache an MCP App by URI across process restarts and local rebuilds.
const html=render(undefined,{extended});
const legacyUri='ui://rich-ui/view-v1.html';
const knownUri=/^ui:\/\/rich-ui\/view-(v1|[0-9a-f]{16})\.html$/;
const uri='ui://rich-ui/view-'+createHash('sha256').update(html).digest('hex').slice(0,16)+'.html';
const tool={
  name:'rich_ui_render',title:'RichUI',description:baseInstructions,
  inputSchema:{...inputSchema,properties:{...inputSchema.properties,reviseBlock:{
    type:'integer',minimum:0,description:'Optional zero-based block index. Send the complete view with only this block changed to revise an existing answer in a reused frame.'
  }}},
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
  _meta:{ui:{resourceUri:uri,visibility:['model']},'ui/resourceUri':uri}
};
// Request upfront discovery for the primary tool only. Host settings take precedence.
const workspace={
  ...tool,name:'rich_ui_workspace',title:'RichUI Workspace',
  description:'RichUI presentation: '+mode+'. Only on explicit request. Open a side panel with a RichUI view. Pass {view: {title, locale, blocks}} or {} for the USD sample.',
  inputSchema:{type:'object',properties:{view:inputSchema},additionalProperties:false},
  _meta:{...tool._meta,'com.google.antigravity/ui':{entrypoints:[
    {type:'aux_pane',title:'RichUI'},{type:'global',title:'RichUI Workspace'}
  ]}}
};
if(mode==='rich'||mode==='auto')tool._meta['anthropic/alwaysLoad']=true;

// Negotiate before tools/list. A native route is not proof of display.
function chooseDelivery(client,capabilities){
  if(!forcedT3&&!isT3(client?.name))return null;
  const types=capabilities?.extensions?.['io.modelcontextprotocol/ui']?.mimeTypes;
  const apps=Array.isArray(types)&&types.includes('text/html;profile=mcp-app');
  return delivery==='html'||(delivery!=='native'&&!apps)?'html':'native';
}
function advertisedTools(route,description){
  if(!route)return tools;
  const meta={...tool._meta};
  if(route==='html'){
    delete meta.ui;
    delete meta['ui/resourceUri'];
  }
  return [{...tool,description,_meta:meta},...tools.slice(1)];
}
const tools=process.argv.includes('--antigravity')?[tool,workspace]:[tool];
const extensions=modules||flags.includes('--management')
  ?await (await import('./extensions/index.mjs')).loadExtensions(flags,tool,info,true):null;
if(extensions)tools.push(...extensions.tools);
const sample={title:'RichUI · USD',description:'Illustrative data · 示範資料',locale:'en',blocks:[
  {type:'line',title:'Revenue',labels:['Jan','Feb','Mar'],values:[1250,980,1440],unit:' USD'},
  {type:'table',columns:['Month','Revenue (USD)'],rows:[['Jan','1250'],['Feb','980'],['Mar','1440']]}
]};
// Only static names from this bundle can be read. Never turn a client URI into a path.
const guides=new Map(['business','presentation','engineering','finance','science','interaction'].map(name=>{
  const uri='richui://guide/'+name;
  const file=new URL(name==='business'?'../frameworks.md':'../references/'+name+'.md',import.meta.url);
  return [uri,{file,entry:{name:'richui-'+name,uri,mimeType:'text/markdown'}}];
}));
const catalogue={name:'richui-components',uri:'richui://guide/components',mimeType:'text/plain'};
const resource={
  name:'rich-ui-view',uri,mimeType:'text/html;profile=mcp-app',
  _meta:{ui:{prefersBorder:false,csp:{connectDomains:[],resourceDomains:[]}}}
};
const problem=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...data&&{data}}});
const record=v=>v!==null && typeof v==='object' && !Array.isArray(v);

// A managed update moves ~/.richui/current. This process keeps its own files and schema until the host reconnects.
const build=resolve(fileURLToPath(import.meta.url),'../../../..');
function replaced(){
  try{
    const base=join(homedir(),'.richui'),next=realpathSync(join(base,'current'));
    if(next!==build&&dirname(build)===realpathSync(join(base,'versions')))return {running:basename(build),installed:basename(next)};
  }catch{}
}
const reconnect=r=>'This session runs RichUI '+r.running+' but '+r.installed+' is installed. Tell the user once to reconnect the rich-ui MCP server or restart the agent.';

// Calls that may wait on the network run beside the reader. Local calls stay in input order.
const slots=4,backlog=32,jobs=[];
function pump(){
  const waiting=jobs.filter(j=>!j.finished);
  for(const job of waiting.slice(0,slots-jobs.length+waiting.length)){
    job.finished=job.run().then(value=>{
      jobs.splice(jobs.indexOf(job),1);
      pump();
      if(!job.cancelled)return reply(value);
    });
  }
}
async function background(id,run){
  const job={id,run};
  jobs.push(job);
  pump();
  // A lone quick answer keeps its place in line. A slow one lets later requests pass.
  if(jobs.length===1)await Promise.race([job.finished,sleep(100,undefined,{ref:false})]);
}
// Extensions have their own timeouts. A cancelled call keeps its slot until then but never answers.
function cancel(id){
  for(const job of jobs.filter(j=>j.id===id)){
    if(job.finished)job.cancelled=true;
    else jobs.splice(jobs.indexOf(job),1);
  }
}

async function handle(line){
  let q;
  try{q=JSON.parse(line)}catch{return problem(null,-32700,'Invalid JSON')}
  if(!record(q)||q.jsonrpc!=='2.0'||typeof q.method!=='string')return problem(null,-32600,'Invalid request');
  if(!Object.hasOwn(q,'id')){
    if(q.method==='notifications/cancelled')cancel(q.params?.requestId);
    return;
  }
  const {id,params={},method}=q;
  if(typeof id!=='string'&&!Number.isSafeInteger(id)) return problem(null,-32600,'Invalid ID');
  if(!record(params))return problem(id,-32602,'Expected params object');
  const version=params._meta?.['io.modelcontextprotocol/protocolVersion'];
  if(version!==undefined && version!==modern && !legacy.includes(version))
    return problem(id,-32022,'Unsupported protocol version',{requested:version,supported:[modern,...legacy]});
  const current=version===modern || method==='server/discover';
  if(current && (version!==modern || !record(params._meta?.['io.modelcontextprotocol/clientCapabilities'])))
    return problem(id,-32602,'Expected protocolVersion and clientCapabilities in _meta');
  // Sessionless clients can skip discovery. Keep per-call metadata out of the legacy session.
  if(!current&&method==='initialize')sessionRoute=chooseDelivery(params.clientInfo,params.capabilities);
  const route=current?chooseDelivery(params._meta['io.modelcontextprotocol/clientInfo'],
    params._meta['io.modelcontextprotocol/clientCapabilities']):sessionRoute;
  const htmlOnly=route==='html';
  const instructions=baseInstructions+(!route?'':htmlOnly?
    ' T3 HTML only. Preview at reply width (default 320px). Show full height once. Never clamp.':
    ' T3 native only. A hidden receipt is not a failure. Never replay this call via HTML.');
  const done=result=>{
    if(route&&method==='tools/call'&&params.name===tool.name&&result.structuredContent?.view){
      result._meta={...result._meta,'io.github.yamamoto789/t3Delivery':route};
      result.content.unshift({type:'text',text:htmlOnly?t3HTMLNotice:
        'T3 native delivery only. Do not replay via HTML or call again. A missing attachment receipt means display is unconfirmed.'});
    }
    if(route&&result.structuredContent&&Buffer.byteLength(JSON.stringify(result))>t3Limits.result){
      result={isError:true,content:[{type:'text',text:'RichUI result exceeds the T3 inline budget. Split the view or use richui-for-agents render with the original view JSON to save an HTML file. No rows were silently removed.'}]};
    }
    const old=['tools/call','resources/read'].includes(method)&&replaced();
    if(old){
      result={...result,_meta:{...result._meta,'io.github.yamamoto789/reconnect':old}};
      if(result.content)result.content=[...result.content,{type:'text',text:reconnect(old)}];
    }
    return {jsonrpc:'2.0',id,result:current?{
      resultType:'complete',...(cacheable.has(method)?{ttlMs:0,cacheScope:'private'}:{}),
      ...result,_meta:{'io.modelcontextprotocol/serverInfo':info,...result._meta}
    }:result};
  };
  switch(method){
    case 'initialize':
      return done({protocolVersion:legacy.includes(params.protocolVersion)?params.protocolVersion:legacy[0],
        capabilities,serverInfo:info,instructions});
    case 'server/discover':
      return done({supportedVersions:[modern,...legacy],capabilities,instructions});
    case 'ping':return done({});
    case 'tools/list': return done({tools:advertisedTools(route,instructions)});
    case 'resources/list':return done({resources:[resource,catalogue,...Array.from(guides.values(),g=>g.entry)]});
    case 'resources/templates/list':return done({resourceTemplates:[]});
    case 'resources/read':{
      const missing=(message,data)=>problem(id,current?-32602:-32002,message,data);
      if(params.uri===catalogue.uri)return done({contents:[{uri:catalogue.uri,mimeType:catalogue.mimeType,text:describe(inputSchema,mode,true)}]});
      const guide=guides.get(params.uri);
      if(guide){
        try{return done({contents:[{uri:params.uri,mimeType:guide.entry.mimeType,text:readFileSync(guide.file,'utf8')}]})}
        catch{return missing('Guide unavailable in this installation')}
      }
      if(typeof params.uri!=='string'||!knownUri.test(params.uri))return missing('Unknown RichUI resource');
      // Hosts may reopen a view under the URI of an earlier build. After an update the URI could also
      // belong to the new build, and answering would cache this older HTML under it.
      const old=params.uri!==uri&&params.uri!==legacyUri&&replaced();
      if(old)return missing(reconnect(old),old);
      return done({contents:[{uri:params.uri,mimeType:resource.mimeType,text:html,_meta:resource._meta}]});
    }
    case 'tools/call':{
      if(!tools.some(t=>t.name===params.name))return problem(id,-32602,'Unknown tool');
      const args=params.arguments===undefined?{}:params.arguments;
      const failed=message=>done({isError:true,content:[{type:'text',text:message}]});
      const invalid=err=>failed('Check the RichUI input. '+err.message);
      const extra=extensions?.tools.find(t=>t.name===params.name);
      if(extra){
        const run=async()=>{
          try{
            const data=await extensions.call(params.name,args);
            return done({content:[{type:'text',text:data.view?summary(data.view):JSON.stringify(data)}],structuredContent:data});
          }catch(err){return invalid(err)}
        };
        if(!extra.annotations?.openWorldHint)return run();
        if(jobs.length>=slots+backlog)return failed('RichUI is busy with '+jobs.length+' lookups. Try again when they finish.');
        return background(id,run);
      }
      try{
        const panel=params.name===workspace.name;
        if(panel && (!record(args)||Object.keys(args).some(k=>k!=='view')))throw Error('Expected {view} or {}');
        if(!panel&&record(args)&&Object.hasOwn(args,'reviseBlock')){
          const {reviseBlock,...candidate}=args;
          const view=validate(candidate,inputSchema);
          if(!Number.isInteger(reviseBlock)||!view.blocks[reviseBlock])throw Error('Invalid reviseBlock index');
          return done({content:[{type:'text',text:summary(view)}],structuredContent:{view,reviseBlock}});
        }
        const view=validate(panel?(Object.hasOwn(args,'view')?args.view:sample):args,inputSchema);
        return done({content:[{type:'text',text:summary(view)}],structuredContent:{view}});
      }catch(err){return invalid(err)}
    }
    default:return problem(id,-32601,'Method not found');
  }
}

// Line-delimited stdio with backpressure and a hard request limit. No logs on stdout.
const limit=2*1024*1024;
let writes=Promise.resolve();
function reply(value){
  if(value)writes=writes.then(async()=>{
    if(!process.stdout.write(JSON.stringify(value)+'\n'))await once(process.stdout,'drain');
  });
  return writes;
}
let line='',over=false;
process.stdin.setEncoding('utf8');
for await(const chunk of process.stdin){
  let start=0;
  while(start<chunk.length){
    const end=chunk.indexOf('\n',start);
    if(!over){
      line+=chunk.slice(start,end<0?chunk.length:end);
      if(line.length>limit){over=true;line=''}
    }
    if(end<0)break;
    if(over)await reply(problem(null,-32600,'Request too large'));
    else if(line.trim())await reply(await handle(line));
    line='';over=false;start=end+1;
  }
}
if(line.trim() && !over)await reply(await handle(line));
// Jobs start in order, so the first one is always running.
while(jobs.length)await jobs[0].finished;
await writes;
