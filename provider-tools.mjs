/** Optional integration for an application that owns its model API requests.
 * No network or credentials. The caller displays html in a sandboxed frame
 * and returns the short tool result to the model after successful rendering.
 */
import {presentationGuide, describe, schemaFor, summary, validate} from './skills/rich-ui/scripts/spec.mjs';
import {render} from './skills/rich-ui/scripts/render.mjs';

const name='rich_ui_render';
// Accept direct results and the structured or JSON text envelopes used by MCP tools.
function receipt(result,key){
  if(!result||result.isError)return;
  if(result.structuredContent?.[key]!==undefined)return result.structuredContent[key];
  if(result[key]!==undefined)return result[key];
  for(const part of result.content??[]){
    if(part.type!=='text')continue;
    try{
      const value=JSON.parse(part.text)?.[key];
      if(value!==undefined)return value;
    }catch{}
  }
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
  async function deliverToHost(input,host={}){
    if(input?.isError)throw Error('MCP rendering failed');
    const view=structuredClone(input?.structuredContent ? validate(input.structuredContent.view,schema) : resolveView(input));
    if(host.displayed===true)return {status:'already-displayed'};
    const has=k=>typeof host[k]==='function';
    const page=target=>({title:view.title,html:render(view,{extended,target})});
    let route;
    try{
      if(has('showView')){
        route='native';
        if(receipt(await host.showView(structuredClone(view)),'displayed')===true)return {status:'displayed',route};
      }else if(has('html_preview')&&has('html_render')){
        route='t3';
        const {title,html}=page('t3');
        if(html.length>512000)throw Error('T3 size limit');
        const preview=await host.html_preview({html});
        if(receipt(preview,'consoleMessages')?.some(m=>m.level==='error'))throw Error('Preview error');
        const height=receipt(preview,'contentHeight');
        if(!Number.isFinite(height)||height<=0)throw Error('Invalid preview');
        const result=await host.html_render({html,title,height:Math.max(80,Math.min(2000,Math.ceil(height)))});
        const id=receipt(result,'htmlRender')?.attachmentId;
        if(typeof id==='string'&&id.trim())return {status:'displayed',route,attachmentId:id};
      }else if(has('showHtml')){
        route='html';
        if(receipt(await host.showHtml(page(target)),'displayed')===true)return {status:'displayed',route};
      }
    }catch{
      // A host may have shown the view before failing. Avoid a second inline copy.
    }
    if(has('saveHtml')){
      try{
        const path=(await host.saveHtml(page('standalone')))?.path;
        if(typeof path==='string'&&path.trim())return {status:'saved',path};
      }catch{}
    }
    return {status:'text',text:summary(view)};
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
  return {tools,renderCall,present,deliverToHost,presentation,instructions:presentationGuide(presentation)};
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
