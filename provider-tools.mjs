import {deliverView} from './skills/rich-ui/scripts/delivery.mjs';
import {t3HTMLNotice} from './skills/rich-ui/scripts/targets.mjs';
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
  if(['ranking','trend','metrics','progress','review','diagnostics','business','mechanism','architecture','process'].includes(intent))return intent;
  if(intent==='comparison'&&Number.isSafeInteger(n)&&n>=(mode==='rich'?2:3))return 'comparison';
  if(mode==='rich'&&intent==='trade-off')return intent;
  return null;
}
export function shouldPresent(context={},mode='auto'){
  const reason=presentationReason(context,mode);
  return {present:!!reason,reason};
}
// Final-answer scanner. Conservative by design: a missed diagram stays as text, which is safe.
const diagramFences=new Set(['','text','txt','plain','plaintext','ascii','diagram']);
const keepAsText=/\b(?:ascii|plain[- ]?text|text[- ]only|verbatim|literal)\b|純文字|纯文[字本]|原樣|原样|逐字/i;
const arrow=/<?[-─━═=]+[>►▶→]|[→⇒⟶➜➔➡►▶←⇐◄◀⟵↔⇄⇆]|<[-─═]{2,}/g;
const boxTop=/[┌╭╔┏][─═━]/g;
const tableRule=/^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;
const codeLine=/[;{]\s*$|^\s*[})\]]+[;,]?\s*$|::\s|=>\s*[{(]|\)\s*(?:->|=>|\{)|^\s*(?:\/\/|#!|\/\*|<\/?[a-z!][^>]*>)|^\s*(?:import|from|export|const|let|var|def|class|function|fn|func|public|private|static|return|if|for|while|SELECT|INSERT|CREATE)\b.*[=({:'"]/;
// A shell prompt, compiler location or commit graph settles it. Log prefixes need repetition.
const terminalLine=/^\s*(?:[$❯]\s+[a-z.\/~]|➜\s+\S+\s+git:|PS [A-Z]:|\w+@[\w.-]+[: ].*[$#%]\s|-->\s+\S+:\d+|[|\\\/ ]*\*[|\\\/ ]*\s+[0-9a-f]{7,}\b)/;
const logLine=/^\s*(?:\[?\d{4}-\d\d-\d\d[T ]\d\d:\d\d|\[?\d\d:\d\d:\d\d|\[?(?:INFO|WARN(?:ING)?|ERROR|DEBUG|TRACE|FATAL)\b|at \S+ ?\(?.*:\d+|npm (?:ERR|WARN|notice)|(?:PASS|FAIL|ok|not ok)\s|File ".*", line \d+|[0-9a-f]{7,40}\b)|\b[0-9a-f]{7,}\.\.[0-9a-f]{7,}/;
const treeLine=/^[\s│┃|]*(?:[├└┣┗][─━]+┬?|[|`+\\]-{2,})\s*([^\s\-─━+|>►▶→┬┴┼┐┘┤].*?)\s*$/;
const maxLine=500; // Longer lines are data, and the bound keeps matching fast.
const count=(text,re)=>(text.match(re)??[]).length;

// A line that only connects the rows around it, optionally with a label such as "↓ JWT".
function isLink(line){
  const text=line.trim();
  if(/^[│┃║|]$/.test(text))return true;
  if(/^[\s│┃║|↓↑⇓⇑▼▲⬇⬆\uFE0FvV^\\/]+$/.test(text))return /[↓↑⇓⇑▼▲⬇⬆vV]/.test(text);
  return /^(?:[│┃]|[↓⇓▼⬇]\uFE0F?)\s*[^\s\d.,%+$€£¥├└-][^│┃|]*$/.test(text);
}
// Files and packages, not a hierarchy of concepts. Single-word trees stay as text.
function isDirectory(lines){
  const labels=lines.map(l=>l.match(treeLine)?.[1]).filter(Boolean);
  if(labels.length<2)return false;
  const root=lines.find(l=>!treeLine.test(l))?.trim()??'';
  const files=labels.map(l=>l.replace(/\s+(?:#|\/\/|←|<-|\().*$/,''))
    .filter(l=>/^[\w@.+()[\]-]+$|\/$|\.\w{1,5}$|\bv?\d+\.\d+\.\d+/.test(l));
  return /^\.$|\/$/.test(root)||files.length*2>=labels.length;
}
function isDiagram(text,fenced){
  const lines=text.split('\n').filter(l=>l.trim());
  const hits=re=>lines.filter(l=>re.test(l)).length;
  const mostly=re=>{const n=hits(re);return n>1||n*4>=lines.length&&n>0};
  // Common three-stage chains. Avoid prose, menu breadcrumbs and code.
  if(lines.length===1&&text.length<=240&&!hits(codeLine)&&!hits(terminalLine)&&!hits(logLine)&&
     !/^(?:settings|preferences|設定|设置|選單|菜单)\s/i.test(text.trim())&&
     !/[。.!?！？:：;,，|\x60]/.test(text)){
    const labels=text.split(/\s*(?:-+>|→|⇒)\s*/);
    if(labels.length>=3&&labels.every(x=>/^[\p{L}\p{N}][\p{L}\p{N} \/_+-]{0,35}$/u.test(x.trim())))return true;
  }
  if(lines.length<(fenced?1:3)||lines.some(l=>l.length>maxLine)||hits(tableRule)||hits(terminalLine)||mostly(codeLine)||mostly(logLine))return false;
  const tops=count(text,boxTop);
  if(!tops&&isDirectory(lines))return false;
  const arrows=lines.map(l=>count(l,arrow));
  const total=arrows.reduce((a,b)=>a+b,0);
  const links=lines.filter(isLink).length;
  const labels=lines.filter(l=>!isLink(l)&&/[\p{L}\p{N}]/u.test(l)).length;
  // A ruled grid without a connecting row is a table, even below a caption.
  const bordered=hits(/^\s*[│┃║|+┌├└╔╠╚┏┣┗╭╰].*[│┃║|+┐┤┘╗╣╝┓┫┛╮╯]\s*$/)*4>=lines.length*3;
  if(bordered&&!links&&/[─═━][┬╦┳][─═━]|\+[-=]+\+[-=]+\+/.test(text))return false;
  const rules=count(text,/[├╠┣][─═━]+[┤╣┫]/g);
  const boxes=tops+Math.floor(hits(/\+[-=]{2,}\+/)/2);
  if(boxes&&(boxes>1||total||links||rules>1))return true;
  if(labels>1&&links>(fenced&&/[↓↑⇓⇑▼▲⬇⬆]/.test(text)?0:1))return true;
  if(hits(treeLine)>2)return true;
  if(!fenced)return false;
  // Several one-arrow lines are usually a rename or mapping list, so require a chain or drawn arrows.
  return total>2&&Math.max(...arrows)>1||hits(/[-─━═]{2,}[>►▶→]/)>1||total>0&&hits(/[├└┬┴┼]─/)>0;
}
const isShape=l=>l.length<=maxLine&&(isLink(l)||/[┌┐└┘├┤┬┴┼╭╮╰╯╔╗╚╝╠╣]|\+[-=]{2,}/.test(l)||/[-─━═]{2,}[>►▶→]/.test(l));
const isSentence=l=>l.trim().length>100||/[.。:：!?！？;；]\s*$/.test(l);

/** Split a Markdown answer at ATX headings and locate likely text diagrams, fenced or bare.
 * Pure and synchronous. It never turns characters into data, it only reports offsets:
 * [{index,heading,start,end,diagrams:[{text,start,end,fenced}]}]
 * Skipped: other fence languages (code, mermaid, svg), code, logs, tables, directory trees, quotes,
 * "```text literal", and text introduced as ASCII, plain text, verbatim or literal.
 */
export function scanAnswer(markdown){
  if(typeof markdown!=='string')throw Error('Expected the final answer as Markdown text');
  const lines=[];
  for(let at=0;at<markdown.length;){
    const next=markdown.indexOf('\n',at);
    const end=next<0?markdown.length:next+1;
    lines.push({text:markdown.slice(at,end).replace(/\r?\n$/,''),start:at,end});
    at=end;
  }
  const sections=[{index:0,heading:null,start:0,end:markdown.length,diagrams:[]}];
  let run=[],intro='';
  const add=(rows,text,fenced)=>sections.at(-1).diagrams.push({text,start:rows[0].start,end:rows.at(-1).end,fenced});
  function flush(){
    let rows=run;run=[];
    const shapes=rows.flatMap((r,i)=>isShape(r.text)?[i]:[]);
    if(shapes.length){
      // Keep node labels beside a connector. Leave introductions and conclusions in the answer.
      const [first,last]=[shapes[0],shapes.at(-1)];
      let from=first,to=last;
      if(isLink(rows[first].text))while(from>0&&!isSentence(rows[from-1].text))from--;
      if(isLink(rows[last].text))while(to<rows.length-1&&!isSentence(rows[to+1].text))to++;
      while(!rows[from].text.trim())from++;
      while(!rows[to].text.trim())to--;
      const before=rows.slice(0,from).findLast(r=>r.text.trim())?.text??intro;
      const text=rows.slice(from,to+1).map(r=>r.text).join('\n');
      if(!keepAsText.test(before)&&isDiagram(text,false))add(rows.slice(from,to+1),text,false);
    }
    intro=rows.findLast(r=>r.text.trim())?.text??intro;
  }
  // Whether the nearest line with text above or below is a connector.
  const joins=Array(lines.length).fill(false);
  for(const order of [[...joins.keys()],[...joins.keys()].reverse()]){
    let link=false;
    for(const i of order){
      joins[i]||=link;
      if(lines[i].text.trim())link=isLink(lines[i].text);
    }
  }
  for(let i=0;i<lines.length;i++){
    const {text,start}=lines[i];
    const fence=text.match(/^\s*(`{3,}(?=[^`]*$)|~{3,})\s*(.*?)\s*$/);
    if(fence){
      flush();
      const close=RegExp('^\\s*'+fence[1][0]+'{'+fence[1].length+',}\\s*$');
      let j=i+1;
      while(j<lines.length&&!close.test(lines[j].text))j++;
      if(j===lines.length)break; // An unclosed fence may still be streaming.
      const [language,...info]=fence[2].toLowerCase().split(/\s+/);
      const inner=lines.slice(i+1,j).map(r=>r.text).join('\n');
      if(diagramFences.has(language)&&!info.includes('literal')&&!keepAsText.test(intro)&&isDiagram(inner,true))
        add(lines.slice(i,j+1),inner,true);
      intro='';i=j;
      continue;
    }
    const heading=text.match(/^ {0,3}#{1,6}\s+(.*?)\s*#*\s*$/);
    if(heading){
      flush();
      sections.at(-1).end=start;
      sections.push({index:sections.length,heading:heading[1],start,end:markdown.length,diagrams:[]});
      intro=heading[1];
      continue;
    }
    if(text.length<=240&&/(?:-+>|→|⇒)/.test(text)&&!joins[i]&&isDiagram(text,false)){
      flush();
      if(!keepAsText.test(intro))add([lines[i]],text,false);
      intro='';
      continue;
    }
    const blank=!text.trim();
    // Loose Markdown puts blank lines around each arrow. Lists and quotes otherwise end a drawing.
    if(blank?!joins[i]:/^\s*(?:>|<[a-z!/])/i.test(text)||/^\s*(?:[-*+]|\d+[.)])\s+\S/.test(text)&&!joins[i]){
      flush();
      if(!blank)intro=text;
    }else if(!blank||run.length)run.push(lines[i]);
  }
  flush();
  if(sections.length>1&&!markdown.slice(0,sections[0].end).trim())sections.shift();
  return sections.map((s,index)=>({...s,index}));
}
const sorted=(key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?
  Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:1)):value;
const viewKey=view=>JSON.stringify(view,sorted);
// Leading spaces in a fork can change which node owns a branch.
const textKey=text=>text.split('\n').map(l=>isLink(l)&&/^[ ↓↑]+$/.test(l)?l.trim():l.trimEnd()).join('\n');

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
  // T3 attaches its native app receipt beside the MCP result, never inside view data.
  function openResult(input,fromTool=false,host={}){
    const t3=target==='t3'||typeof host.html_preview==='function'&&typeof host.html_render==='function';
    const envelope=input?.output?.result?.structuredContent?input.output:input;
    const result=envelope?.result?.structuredContent?envelope.result:envelope;
    if(input?.isError||envelope?.isError||result?.isError)throw Error('MCP rendering failed');
    if(fromTool&&!result?.structuredContent)throw Error('Missing RichUI result');
    const view=structuredClone(result?.structuredContent ? validate(result.structuredContent.view,schema) : resolveView(result));
    const app=envelope?.t3McpApp;
    const native=result?.structuredContent&&app?.tool===name&&typeof app.attachmentId==='string'&&app.attachmentId.trim();
    // A T3 proxy may expose just the MCP content and view after attaching the app.
    // Only a server-issued HTML-only notice permits replay of that envelope.
    const route=result?._meta?.['io.github.yamamoto789/t3Delivery'];
    const parts=result?.content;
    const stripped=t3&&Array.isArray(parts)&&!route;
    const htmlNotice=parts?.length>=2&&parts[0]?.type==='text'&&parts[0].text===t3HTMLNotice;
    const nativeOnly=result?.structuredContent&&(route==='native'||(stripped&&!htmlNotice));
    const htmlOnly=!!result?.structuredContent&&(route==='html'||(stripped&&htmlNotice));
    return {view,attachmentId:native?app.attachmentId:null,nativeOnly,htmlOnly};
  }
  // Host callbacks are trusted application code. Never obtain them from a model response.
  async function deliverToHost(input,host={},fromTool=false){
    const {view,attachmentId,nativeOnly,htmlOnly}=openResult(input,fromTool,host);
    if(attachmentId)return {status:'already-displayed',attachmentId};
    if(nativeOnly&&host.displayed!==true)return {status:'text',reason:'unconfirmed',text:summary(view)};
    return deliverView(view,host,{extended,target,htmlOnly});
  }
  async function send(approved,host){
    if(!host.callTool)return deliverView(approved,host,{extended,target});
    try{
      const result=await host.callTool({name,arguments:structuredClone(approved)});
      return {...await deliverToHost(result,host,true),source:'host-mcp'};
    }catch{
      return {status:'text',text:summary(approved),source:'host-mcp',failed:true};
    }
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
    const attempted=new Set();
    return async (context,view)=>{
      if(host.displayed===true||host.capabilities?.multipleViews===false&&attempted.size)return {status:'skipped',reason:'duplicate'};
      const reason=presentationReason(context,presentation);
      if(!reason)return {status:'skipped',reason:'policy'};
      if(!view)return {status:'needs-view',reason};
      const approved=resolveView(view);
      const key=viewKey(approved);
      if(attempted.has(key))return {status:'skipped',reason:'duplicate'};
      attempted.add(key);
      return send(approved,host);
    };
  }
  /** Final-answer preflight. Create one per answer, then await it before showing the text:
   *
   *   const preflight=adapter.createAnswerPresenter(host,{shown});
   *   const {body,sections}=await preflight(markdown,{hasReliableData:true});
   *
   * host.requestViews(requests,{attempt}) is trusted application code that asks the model for views.
   * Requests are [{id,section,heading,text,context,reason,error?}] with context as section Markdown. Return
   * {[id]: view | MCP result | null}. Null declines. A native T3 receipt counts as displayed.
   * An invalid view is requested once more with error. The host owns timeouts.
   * Display callbacks and callTool are the same as deliverToHost and createPresenter.
   * shown lists views or tool results already on screen in this turn.
   *
   * context is the shouldPresent metadata, or a function of the section returning it. Intent
   * defaults to mechanism. Set textOnly when the user asked for ASCII, plain text or any static
   * format. An earlier view never blocks a different one, so alreadyPresented, alreadyCalled and
   * host.displayed are ignored here and only identical content is suppressed.
   *
   * Returns {body,changed,sections:[{index,heading,status,diagrams}]}. Each diagram has id, fenced,
   * status, removed, reason and any receipt. offset is where a displayed view belongs in body.
   * Status: displayed, already-displayed, duplicate, saved, text, skipped or needs-view.
   * A section reports its shared status, mixed, or clear without diagrams. Text leaves
   * the body only after a confirmed display. Nothing here derives data from the drawing.
   */
  function createAnswerPresenter(host={},{shown=[]}={}){
    // host.displayed describes the whole answer. Here each view needs its own receipt.
    const screen={capabilities:host.capabilities};
    for(const key of ['showView','html_preview','html_render','showHtml','saveHtml','callTool']){
      if(typeof host[key]==='function')screen[key]=host[key].bind(host);
    }
    const views=new Set(),attempted=new Set(),handled=new Map();
    for(const item of shown)try{views.add(viewKey(openResult(item).view))}catch{} // A failed result was never shown.
    async function request(items){
      let pending=items;
      for(const attempt of [1,2]){
        let replies;
        try{
          replies=await host.requestViews(pending.map(d=>({...d.request,...(d.error&&{error:d.error})})),{attempt});
        }catch{
          for(const d of pending)d.outcome={status:'text',reason:d.error?'invalid':'request-failed'};
          return;
        }
        for(const d of pending){
          const id=d.request.id;
          const reply=replies instanceof Map?replies.get(id):replies&&Object.hasOwn(replies,id)?replies[id]:null;
          delete d.error;
          if(reply==null){d.outcome={status:'text',reason:'declined'};continue}
          try{
            d.reply=openResult(reply,false,screen);
            // A later section may already have attached an earlier section's view.
            const {view,attachmentId,nativeOnly}=d.reply;
            if(attachmentId)views.add(viewKey(view));
            else if(nativeOnly)attempted.add(viewKey(view));
          }catch(error){d.error=error.message}
        }
        pending=pending.filter(d=>d.error);
        if(!pending.length)return;
      }
      for(const d of pending)d.outcome={status:'text',reason:'invalid',error:d.error};
    }
    async function display({view,attachmentId,htmlOnly}){
      if(attachmentId)return {status:'already-displayed',attachmentId};
      const key=viewKey(view);
      // The drawing differs from what that view replaced, so its text stays.
      if(views.has(key))return {status:'duplicate',reason:'identical-view'};
      // An attachment can outlive its receipt. Keep the text without resending.
      if(attempted.has(key))return {status:'text',reason:'unconfirmed'};
      if(views.size&&host.capabilities?.multipleViews===false)return {status:'skipped',reason:'single-view'};
      attempted.add(key);
      try{
        const {text,...result}=await (htmlOnly?deliverView(view,screen,{extended,target,htmlOnly}):send(view,screen));
        if(['displayed','already-displayed'].includes(result.status))views.add(key);
        return result.status==='text'?{...result,reason:'unconfirmed'}:result;
      }catch{
        return {status:'text',reason:'unconfirmed'};
      }
    }
    async function run(markdown,context={}){
      const sections=scanAnswer(markdown);
      const all=[],fresh=new Map();
      for(const section of sections){
        const source=markdown.slice(section.start,section.end);
        let facts=null;
        try{facts=typeof context==='function'?await context({...section,text:source}):context}catch{}
        const reason=presentationReason({intent:'mechanism',...facts,alreadyPresented:false,alreadyCalled:false},presentation);
        for(const found of section.diagrams){
          const d={...found,section,key:textKey(found.text),request:{id:'diagram-'+(all.length+1),
            section:section.index,heading:section.heading,text:found.text,context:source,reason}};
          all.push(d);
          if(!reason)d.outcome={status:'skipped',reason:'policy'};
          else if(handled.has(d.key)||fresh.has(d.key))continue;
          else if(typeof host.requestViews!=='function')d.outcome={status:'needs-view',reason};
          else fresh.set(d.key,d);
        }
      }
      if(fresh.size)await request([...fresh.values()]);
      // Display in reading order, one at a time. Never retry a view the host may have shown.
      for(const d of all){
        if(!d.outcome&&handled.has(d.key)){
          const earlier=handled.get(d.key);
          d.outcome=earlier.removed?{status:'duplicate',reason:'identical-diagram',removed:true}:earlier;
          continue;
        }
        const requested=fresh.get(d.key)===d;
        d.outcome??=await display(d.reply);
        d.outcome={...d.outcome,removed:['displayed','already-displayed'].includes(d.outcome.status)};
        if(requested)handled.set(d.key,d.outcome);
      }
      let body='',at=0;
      for(const d of all){
        if(!d.outcome.removed)continue;
        body+=markdown.slice(at,d.start);
        at=d.end;
        if(/(?:^|\n)[ \t]*\r?\n$|^$/.test(body))at+=markdown.slice(at).match(/^(?:[ \t]*\r?\n)*/)[0].length;
        d.offset=body.length;
      }
      body+=markdown.slice(at);
      return {body,changed:body!==markdown,sections:sections.map(section=>{
        const diagrams=all.filter(d=>d.section===section).map(d=>({id:d.request.id,fenced:d.fenced,...d.outcome,
          ...(d.outcome.removed&&{offset:d.offset})}));
        const statuses=new Set(diagrams.map(d=>d.status));
        return {index:section.index,heading:section.heading,diagrams,
          status:!statuses.size?'clear':statuses.size>1?'mixed':diagrams[0].status};
      })};
    }
    // Calls share one queue, so a repeated finalization cannot show the same view twice.
    let queue=Promise.resolve();
    return (markdown,context)=>{
      const next=queue.then(()=>run(markdown,context));
      queue=next.catch(()=>{});
      return next;
    };
  }
  return {tools,renderCall,present,deliverToHost,createPresenter,createAnswerPresenter,presentation,instructions:presentationGuide(presentation)};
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
