import {render} from './render.mjs';
import {summary} from './spec.mjs';
import {hostCapabilities,t3Limits} from './targets.mjs';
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

export async function deliverView(view,host,{extended,target}){
  const plan=hostCapabilities(host);
  if(plan.route==='existing')return {status:'already-displayed'};
  const page=(target,file=false)=>{
    const doc=file||plan.followUp?view:{...view,interaction:'minimal'};
    return {title:view.title,html:render(doc,{extended,target,scheme:file?null:plan.theme})};
  };
  let route;
  try{
    if(plan.route==='native'){
      route='native';
      if(receipt(await host.showView(structuredClone(view)),'displayed')===true)return {status:'displayed',route};
    }else if(plan.route==='t3'){
      route='t3';
      const {title,html}=page('t3');
      if(new TextEncoder().encode(html).length>t3Limits.html)throw Error('T3 size limit');
      // Measure at the chat column width when supplied. Narrow tables wrap onto more lines.
      const width=host.capabilities?.width;
      const preview=await host.html_preview(Number.isInteger(width)&&width>=240&&width<=1600?{html,width}:{html});
      if(receipt(preview,'consoleMessages')?.some(m=>m.level==='error'))throw Error('Preview error');
      const height=receipt(preview,'contentHeight');
      if(!Number.isFinite(height)||height<=0)throw Error('Invalid preview');
      const result=await host.html_render({html,title,height:Math.max(t3Limits.minHeight,Math.min(t3Limits.maxHeight,Math.ceil(height)))});
      const id=receipt(result,'htmlRender')?.attachmentId;
      if(typeof id==='string'&&id.trim())return {status:'displayed',route,attachmentId:id};
    }else if(plan.route==='html'){
      route='html';
      if(receipt(await host.showHtml(page(plan.contentHeight?'t3':target)),'displayed')===true)return {status:'displayed',route};
    }
  }catch{
    // A host may have shown the view before failing. Avoid a second inline copy.
  }
  if(plan.canSave){
    try{
      const path=(await host.saveHtml(page('standalone',true)))?.path;
      if(typeof path==='string'&&path.trim())return {status:'saved',path};
    }catch{}
  }
  return {status:'text',text:summary(view)};
}
