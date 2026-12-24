import {once} from 'node:events';
import {render} from './render.mjs';
import {inputSchema, instructions, summary, validate} from './spec.mjs';

const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const modern='2026-07-28';
const cacheable=new Set(['server/discover','tools/list','resources/list','resources/templates/list','resources/read']);
const info={name:'rich-ui',title:'RichUI',version:'1.0.0'};
const capabilities={tools:{},resources:{}};
const uri='ui://rich-ui/view-v1.html';
const tool={
  name:'rich_ui_render',title:'RichUI',description:instructions,inputSchema,
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
  _meta:{ui:{resourceUri:uri,visibility:['model']},'ui/resourceUri':uri}
};
const resource={
  name:'rich-ui-view',uri,mimeType:'text/html;profile=mcp-app',
  _meta:{ui:{prefersBorder:false,csp:{connectDomains:[],resourceDomains:[]}}}
};
const html=render();
const problem=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...data&&{data}}});
const record=v=>v!==null && typeof v==='object' && !Array.isArray(v);

function handle(line){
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
    case 'tools/list': return done({tools:[tool]});
    case 'resources/list':return done({resources:[resource]});
    case 'resources/templates/list':return done({resourceTemplates:[]});
    case 'resources/read':
      if(params.uri!==uri)return problem(id,current?-32602:-32002,'Unknown RichUI resource');
      return done({contents:[{uri,mimeType:resource.mimeType,text:html,_meta:resource._meta}]});
    case 'tools/call':{
      if(params.name!==tool.name)return problem(id,-32602,'Unknown tool');
      try{
        const view=validate(params.arguments);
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
    else if(line.trim())await reply(handle(line));
    line='';over=false;start=end+1;
  }
}
if(line.trim() && !over)await reply(handle(line));
