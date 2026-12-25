import {once} from 'node:events';
import {render} from './render.mjs';
import {inputSchema, instructions, summary, validate} from './spec.mjs';

const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const modern='2026-07-28';
const cacheable=new Set(['server/discover','tools/list','resources/list','resources/templates/list','resources/read']);
const info={name:'rich-ui',title:'RichUI',version:'1.6.0'};
const capabilities={tools:{},resources:{}};
const uri='ui://rich-ui/view-v1.html';
const tool={
  name:'rich_ui_render',title:'RichUI',description:instructions,inputSchema,
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
  _meta:{ui:{resourceUri:uri,visibility:['model']},'ui/resourceUri':uri}
};
const workspace={
  ...tool,name:'rich_ui_workspace',title:'RichUI Workspace',
  description:'Open a side panel with a RichUI view. Pass {view: {title, locale, blocks}} or {} for the USD sample.',
  inputSchema:{type:'object',properties:{view:inputSchema},additionalProperties:false},
  _meta:{...tool._meta,'com.google.antigravity/ui':{entrypoints:[
    {type:'aux_pane',title:'RichUI'},{type:'global',title:'RichUI Workspace'}
  ]}}
};
const tools=process.argv.includes('--antigravity')?[tool,workspace]:[tool];
const extras=['--compare','--library','--routes','--offers'].some(f=>process.argv.includes(f))
  ?(await import('./compare.mjs')).comparisonTools(process.argv):[];
for(const extra of extras){
  const visual=['rich_ui_compare','rich_ui_search'].includes(extra.name);
  tools.push(visual?{...tool,...extra}:extra);
}
if(process.argv.includes('--offers'))tools.push({...tool,...(await import('./offers.mjs')).offerTool});
if(process.argv.includes('--management')){
  for(const online of [false,true])tools.push({
    name:online?'rich_ui_check_update':'rich_ui_status',
    description:online?'Read latest RichUI version from npm. No updates applied.':'Report running RichUI version and supported components.',
    inputSchema:{type:'object',properties:{},additionalProperties:false},
    annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:online}
  });
}
if(process.argv.includes('--market'))tools.push({
  ...tool,name:'rich_ui_prices',title:'RichUI · Market data',
  description:'Fetch a public hourly snapshot. Sends one symbol to Binance Spot or Yahoo Finance (personal use). May be delayed. No orders.',
  annotations:{...tool.annotations,openWorldHint:true,idempotentHint:false},
  inputSchema:{type:'object',additionalProperties:false,required:['source','symbol'],properties:{
    source:{type:'string',enum:['binance','yfinance']},symbol:{type:'string',minLength:1,maxLength:24},
    locale:{type:'string',enum:['en','zh-Hant','zh-Hans']}
  }}
});
async function prices(args){
  const {execFile}=await import('node:child_process');
  const {fileURLToPath}=await import('node:url');
  return new Promise((resolve,reject)=>{
    const path=fileURLToPath(new URL('market.py',import.meta.url));
    const child=execFile(process.env.RICHUI_PYTHON||'python3',['-I',path],{timeout:30000,maxBuffer:128000},(error,out)=>{
      try{
        if(error)throw error;
        resolve(JSON.parse(out));
      }catch{reject(Error('Market data unavailable. Check source, symbol, provider access and RICHUI_PYTHON.'))}
    });
    child.stdin.on('error',()=>{});
    child.stdin.end(JSON.stringify(args));
  });
}
const sample={title:'RichUI · USD',description:'Illustrative data · 示範資料',locale:'en',blocks:[
  {type:'line',title:'Revenue',labels:['Jan','Feb','Mar'],values:[1250,980,1440],unit:' USD'},
  {type:'table',columns:['Month','Revenue (USD)'],rows:[['Jan','1250'],['Feb','980'],['Mar','1440']]}
]};
const resource={
  name:'rich-ui-view',uri,mimeType:'text/html;profile=mcp-app',
  _meta:{ui:{prefersBorder:false,csp:{connectDomains:[],resourceDomains:[]}}}
};
const html=render();
const problem=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...data&&{data}}});
const record=v=>v!==null && typeof v==='object' && !Array.isArray(v);

async function handle(line){
  let q;
  try{q=JSON.parse(line)}catch{return problem(null,-32700,'Invalid JSON')}
  if(!record(q)||q.jsonrpc!=='2.0'||typeof q.method!=='string')return problem(null,-32600,'Invalid request');
  if(!Object.hasOwn(q,'id')) return;
  const {id,params={},method}=q;
  if(typeof id!=='string'&&!Number.isSafeInteger(id)) return problem(null,-32600,'Invalid ID');
  if(!record(params))return problem(id,-32602,'Expected params object');
  const version=params._meta?.['io.modelcontextprotocol/protocolVersion'];
  if(version!==undefined && version!==modern && !legacy.includes(version))
    return problem(id,-32022,'Unsupported protocol version',{requested:version,supported:[modern,...legacy]});
  const current=version===modern || method==='server/discover';
  if(current && (version!==modern || !record(params._meta?.['io.modelcontextprotocol/clientCapabilities'])))
    return problem(id,-32602,'Expected protocolVersion and clientCapabilities in _meta');
  const done=result=>({jsonrpc:'2.0',id,result:current?{
    resultType:'complete',_meta:{'io.modelcontextprotocol/serverInfo':info},
    ...(cacheable.has(method)?{ttlMs:0,cacheScope:'private'}:{}),...result
  }:result});
  switch(method){
    case 'initialize':
      return done({protocolVersion:legacy.includes(params.protocolVersion)?params.protocolVersion:legacy[0],
        capabilities,serverInfo:info,instructions});
    case 'server/discover':
      return done({supportedVersions:[modern,...legacy],capabilities,instructions});
    case 'ping':return done({});
    case 'tools/list': return done({tools});
    case 'resources/list':return done({resources:[resource]});
    case 'resources/templates/list':return done({resourceTemplates:[]});
    case 'resources/read':
      if(params.uri!==uri)return problem(id,current?-32602:-32002,'Unknown RichUI resource');
      return done({contents:[{uri,mimeType:resource.mimeType,text:html,_meta:resource._meta}]});
    case 'tools/call':{
      if(!tools.some(t=>t.name===params.name))return problem(id,-32602,'Unknown tool');
      try{
        const args=params.arguments===undefined?{}:params.arguments;
        const extra=extras.find(t=>t.name===params.name);
        if(extra){
          const data=await (await import('./compare.mjs')).dispatch(extra,args);
          return done({content:[{type:'text',text:data.view?summary(data.view):JSON.stringify(data)}],structuredContent:data});
        }
        if(['rich_ui_status','rich_ui_check_update'].includes(params.name)){
          if(!record(args)||Object.keys(args).length)throw Error('Expected {}');
          const data={version:info.version,components:inputSchema.properties.blocks.items.properties.type.enum};
          if(params.name==='rich_ui_check_update'){
            const r=await fetch('https://registry.npmjs.org/richui-for-agents/latest',{signal:AbortSignal.timeout(8000),redirect:'error'});
            if(!r.ok)throw Error('Registry unavailable');
            data.latest=(await r.json()).version;
          }
          return done({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data});
        }
        const panel=params.name===workspace.name;
        if(panel && (!record(args)||Object.keys(args).some(k=>k!=='view')))throw Error('Expected {view} or {}');
        const view=params.name==='rich_ui_offers'?validate(await (await import('./offers.mjs')).offers(args)):
          params.name==='rich_ui_prices'?validate(await prices(args)):validate(panel?(Object.hasOwn(args,'view')?args.view:sample):args);
        return done({content:[{type:'text',text:summary(view)}],structuredContent:{view}});
      }catch(err){
        return done({isError:true,content:[{type:'text',text:'Check the RichUI input. '+err.message}]});
      }
    }
    default:return problem(id,-32601,'Method not found');
  }
}

// Line-delimited stdio with backpressure and a hard request limit. No logs on stdout.
const limit=2*1024*1024;
async function reply(value){
  if(value && !process.stdout.write(JSON.stringify(value)+'\n')) await once(process.stdout,'drain');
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
