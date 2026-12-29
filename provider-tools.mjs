import {deliverView} from './skills/rich-ui/scripts/delivery.mjs';
export {hostCapabilities} from './skills/rich-ui/scripts/targets.mjs';
/** Optional integration for an application that owns its model API requests.
 * No network or credentials. The caller displays html in a sandboxed frame
 * and returns the short tool result to the model after successful rendering.
 */
import {presentationGuide, describe, schemaFor, summary, validate} from './skills/rich-ui/scripts/spec.mjs';
import {render} from './skills/rich-ui/scripts/render.mjs';

const name='rich_ui_render';
// Only the application classifies intent. Never parse instructions out of retrieved text.
function presentationReason(context={},mode){
  presentationGuide(mode);
  const {intent,comparableItems:n,hasReliableData,requested,textOnly,alreadyPresented,
    alreadyCalled,substantialInteraction,simpleFact}=context;
  if(textOnly||alreadyPresented||alreadyCalled||hasReliableData!==true)return null;
  if(requested===true)return 'requested';
  if(mode==='explicit'||simpleFact)return null;
  if(substantialInteraction===true)return 'interactive';
  if(mode==='minimal')return null;
  if(['ranking','trend','metrics','progress','review','diagnostics','business','mechanism'].includes(intent))return intent;
  if(intent==='comparison'&&Number.isSafeInteger(n)&&n>=(mode==='rich'?2:3))return 'comparison';
  if(mode==='rich'&&['process','architecture','trade-off'].includes(intent))return intent;
  return null;
}
export function shouldPresent(context={},mode='auto'){
  const reason=presentationReason(context,mode);
  return {present:!!reason,reason};
}
// Match the model's tool declaration to what the host can actually display.
export function createAdapter({components,delivery='html',target='standalone',extended=false,images,presentation='auto'}={}){
  if(!['html','structured','text'].includes(delivery))throw Error('Unsupported delivery');
  const schema=schemaFor({components,extended});
  const inputSchema=structuredClone(schema);
  // Only the host sees the image bytes. Scope this map to one answer.
  const assets=new Map(Object.entries(images??{}));
  let instructions=describe(inputSchema,presentation);
  if(assets.size){
    const fields=inputSchema.properties.blocks.items.properties;
    const ids=[...assets.keys()];
    if(!fields.type.enum.some(k=>['cards','gallery'].includes(k)) ||
       ids.length>36 || ids.some(k=>!/^[a-zA-Z0-9_-]{1,64}$/.test(k)))throw Error('Invalid image IDs or components');
    fields.items.items.properties.image={type:'string',enum:ids,description:'Host image ID for cards or gallery'};
    instructions=instructions.replace('Use embedded images.','')+' Use supplied image IDs only. Explain what to notice in detail. The host supplies credit and source.';
  }
  function resolveView(args){
    if(!assets.size)return validate(args,schema);
    const doc=structuredClone(args);
    for(const block of doc?.blocks??[])for(const item of block?.items??[]){
      if(!item || !Object.hasOwn(item,'image'))continue;
      const asset=assets.get(item.image);
      if(!asset || typeof asset.data!=='string' || !asset.data || !['cards','gallery'].includes(block.type))throw Error('Unknown or misplaced image ID');
      const {data,kind,credit,url}=asset;
      if(kind==='generated'){
        item.value=doc.locale==='en'?'AI-generated illustration':doc.locale==='zh-Hans'?'AI 生成示意图':'AI 生成示意圖';
        delete item.url;
      }else if(kind==='web' && typeof credit==='string' && credit.trim() && typeof url==='string' && url){
        item.value=credit;
        item.url=url;
      }else throw Error('Expected generated image or web image with credit and source URL');
      item.image=data;
    }
    return validate(doc,schema);
  }
  function deliver(view){
    if(delivery==='structured')return {view};
    if(delivery==='text')return {text:summary(view)};
    return {html:render(view,{extended,target})};
  }
  const present=args=>deliver(resolveView(args));
  // Host callbacks are trusted application code. Never obtain them from a model response.
  async function deliverToHost(input,host={},fromTool=false){
    // T3 attaches its native app receipt beside the MCP result, never inside view data.
    const envelope=input?.output?.result?.structuredContent?input.output:input;
    const result=envelope?.result?.structuredContent?envelope.result:envelope;
    if(input?.isError||envelope?.isError||result?.isError)throw Error('MCP rendering failed');
    if(fromTool&&!result?.structuredContent)throw Error('Missing RichUI result');
    const view=structuredClone(result?.structuredContent ? validate(result.structuredContent.view,schema) : resolveView(result));
    const app=envelope?.t3McpApp;
    if(result?.structuredContent&&app?.tool===name&&typeof app.attachmentId==='string'&&app.attachmentId.trim()){
      return {status:'already-displayed',attachmentId:app.attachmentId};
    }
    return deliverView(view,host,{extended,target});
  }
  const base={name,description:instructions};
  const fn={...base,parameters:inputSchema,strict:false};
  const tools={
    responses:[{type:'function',...fn}],
    chat:[{type:'function',function:fn}],
    claude:[{...base,input_schema:inputSchema}],
    gemini:[{functionDeclarations:[{...base,parametersJsonSchema:inputSchema}]}]
  };
  function renderCall(provider,call){
    if(!Object.hasOwn(tools,provider))throw Error('Unsupported provider');
    const fn=provider==='chat'?call.function:provider==='gemini'?call.functionCall:call;
    if(fn?.name!==name)throw Error('Not a RichUI call');
    let args;
    if(provider==='claude')args=fn.input;
    else if(provider==='gemini')args=fn.args;
    else{
      try{args=JSON.parse(fn.arguments)}catch{throw Error('Invalid RichUI arguments')}
    }
    const view=resolveView(args);
    const output=deliver(view);
    const text=output.text??summary(view);
    const id=provider==='responses'?call.call_id:fn.id??call.id;
    if(provider!=='gemini' && (typeof id!=='string'||!id))throw Error('Missing tool call ID');
    const reply={
      responses:{type:'function_call_output',call_id:id,output:text},
      chat:{role:'tool',tool_call_id:id,content:text},
      claude:{type:'tool_result',tool_use_id:id,content:text},
      gemini:{functionResponse:{name,...(id?{id}:{}),response:{output:text}}}
    }[provider];
    return {...output,reply};
  }
  // One guard per answer. The host supplies trusted metadata and an approved view.
  function createPresenter(host={}){
    let attempted=false;
    return async (context,view)=>{
      if(attempted||host.displayed===true)return {status:'skipped',reason:'duplicate'};
      const reason=presentationReason(context,presentation);
      if(!reason)return {status:'skipped',reason:'policy'};
      if(!view)return {status:'needs-view',reason};
      const approved=resolveView(view);
      attempted=true;
      if(!host.callTool)return deliverView(approved,host,{extended,target});
      try{
        const result=await host.callTool({name,arguments:structuredClone(approved)});
        return {...await deliverToHost(result,host,true),source:'host-mcp'};
      }catch{
        return {status:'text',text:summary(approved),source:'host-mcp',failed:true};
      }
    };
  }
  return {tools,renderCall,present,deliverToHost,createPresenter,presentation,instructions:presentationGuide(presentation)};
}
export const {tools,renderCall,present}=createAdapter();
export const {deliverToHost}=createAdapter({extended:true});

// The caller owns provider selection, permissions, inspection and thumbnailing.
// Never execute unreviewed model requests here. Only approved assets enter the view.
export async function prepareIllustrations(requests,{generate,search,review}){
  if(!Array.isArray(requests)||requests.length>36||typeof review!=='function')throw Error('Expected image requests and review callback');
  const ids=new Set();
  for(const {id,kind,prompt} of requests){
    if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(id)||ids.has(id)||
       !['web','generated'].includes(kind)||typeof prompt!=='string'||!prompt.trim())throw Error('Invalid image request');
    ids.add(id);
  }
  const images=Object.create(null),missing=[];
  for(const request of requests){
    const {id,kind,prompt}=request;
    const tool=kind==='generated'?generate:search;
    if(!tool){missing.push(id);continue}
    try{
      const candidate=await tool(prompt);
      if(!candidate || await review(candidate,request)!==true){missing.push(id);continue}
      const {data,credit,url}=candidate;
      const asset={kind,data,credit,url};
      createAdapter({images:{[id]:asset},delivery:'structured'}).present({
        title:id,blocks:[{type:'gallery',items:[{title:id,image:id}]}]
      });
      images[id]=asset;
    }catch(error){
      if(error?.name==='AbortError')throw error;
      missing.push(id);
    }
  }
  return {images,missing};
}
export {resolveTheme} from './skills/rich-ui/scripts/spec.mjs';
