import {render} from './render.mjs';
import {summary,resolveTheme} from './spec.mjs';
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

// Split only between independent blocks. Shared cursors and perspective tabs
// need a single document, even when another block is interleaved.
function splitIndex(blocks){
  let best=0;
  for(let i=1;i<blocks.length;i++){
    const crosses=blocks.slice(0,i).some(a=>blocks.slice(i).some(b=>
      (a.sync&&a.sync===b.sync)||(a.perspective&&b.perspective)));
    if(!crosses&&Math.abs(i-blocks.length/2)<Math.abs(best-blocks.length/2))best=i;
  }
  return best;
}

async function t3Pages(view,host,page){
  const supplied=host.capabilities?.width;
  const width=Number.isInteger(supplied)&&supplied>=240&&supplied<=1600?supplied:t3Limits.previewWidth;
  const theme=resolveTheme(view);
  // Bound the work before rendering anything, including pathological one-row pages.
  let remaining=31;
  async function measure(doc,offset=0,baseTitle){
    if(remaining--<=0)throw Error('Too many inline sections');
    const {html,title}=page('t3',false,doc);
    if(new TextEncoder().encode(html).length>t3Limits.html)throw Error('T3 size limit');
    const preview=await host.html_preview({html,width});
    if(receipt(preview,'consoleMessages')?.some(m=>m.level==='error'))throw Error('Preview error');
    const height=receipt(preview,'contentHeight');
    if(!Number.isFinite(height)||height<=0)throw Error('Invalid preview');
    if(height>t3Limits.maxHeight){
      if(host.capabilities?.multipleViews===false)throw Error('Single frame too short');
      const i=splitIndex(doc.blocks);
      if(i){
        const first=await measure({...doc,theme,blocks:doc.blocks.slice(0,i)});
        const rest=await measure({...doc,theme,blocks:doc.blocks.slice(i)});
        return first.concat(rest);
      }
      // Keep linked charts together. Only a standalone table can be divided by rows.
      const [table]=doc.blocks;
      if(doc.blocks.length!==1||table.type!=='table'||table.rows.length<2)throw Error('Cannot fit complete view');
      const mid=Math.ceil(table.rows.length/2);
      const label=baseTitle??table.title??doc.title;
      const part=(rows,start)=>{
        const title=label.slice(0,96)+' · '+(start+1)+'–'+(start+rows.length);
        return measure({...doc,theme,blocks:[{...table,title,rows}]},start,label);
      };
      const first=await part(table.rows.slice(0,mid),offset);
      return first.concat(await part(table.rows.slice(mid),offset+mid));
    }
    return [{html,title,height:Math.max(t3Limits.minHeight,Math.ceil(height))}];
  }
  return measure(view);
}

export async function deliverView(view,host,{extended,target,htmlOnly=false}){
  const plan=hostCapabilities(host,htmlOnly);
  if(plan.route==='existing')return {status:'already-displayed'};
  const page=(target,file=false,source=view)=>{
    const doc=file||plan.followUp?source:{...source,interaction:'minimal'};
    return {title:view.title,html:render(doc,{extended,target,scheme:file?null:plan.theme})};
  };
  let route;
  try{
    if(plan.route==='native'){
      route='native';
      if(receipt(await host.showView(structuredClone(view)),'displayed')===true)return {status:'displayed',route};
    }else if(plan.route==='t3'){
      route='t3';
      // Finish every preview before displaying the first part. Never retry an
      // unconfirmed attachment or treat an incomplete report as delivered.
      const pages=await t3Pages(view,host,page);
      const ids=[];
      for(const part of pages){
        const rendered=receipt(await host.html_render(part),'htmlRender');
        const id=rendered?.attachmentId;
        if(typeof id!=='string'||!id.trim())throw Error('Unconfirmed attachment');
        if(rendered.height!==undefined&&(!Number.isFinite(rendered.height)||rendered.height<part.height))
          throw Error('Incomplete frame');
        ids.push(id);
      }
      return {status:'displayed',route,attachmentId:ids[0],...(ids.length>1&&{attachmentIds:ids})};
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
