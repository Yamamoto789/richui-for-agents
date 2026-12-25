/** A single, conservative JSON Schema for both the model and the validator. */
const string = (maxLength, description) => ({type:'string', minLength:1, maxLength, ...(description && {description})});
const list = (items, maxItems, minItems=1) => ({type:'array', items, minItems, maxItems});
const record = (properties, ...required) => ({type:'object', properties, required, additionalProperties:false});
const choice = (...values) => ({type:'string', enum:values});
const number = {type:'number'};
const item = record({
  title:string(160), value:string(80), detail:string(1500),
  url:string(2048, 'Public HTTPS source or product link, opened on user click.'),
  image:string(500000, 'Embedded PNG, JPEG or WebP data URL. Use the local renderer for files.'),
  lat:number, lon:number
}, 'title');
const field = record({
  label:string(90), type:choice('text','number','choice','checkbox','date'),
  options:list(string(120),24), required:{type:'boolean'}, hint:string(200)
},'label','type');
const block = record({
  criteria:list(record({label:string(70),direction:choice('min','max'),weight:number},'label','direction'),6),
  options:list(record({title:string(140),metrics:list(number,6),source:string(100),detail:string(400),url:string(2048),lat:number,lon:number},'title','metrics'),60),
  type:choice('decision','bar','line','table','cards','gallery','sources','form','map','editor'),
  equity:{type:'boolean',description:'Line only. Positive USD equity observations, oldest first. Adds change and drawdown.'},
  formats:list(choice('text','usd','changeUSD','changePct'),16),
  title:string(120), unit:string(24), labels:list(string(100),60), values:list(number,60),
  columns:list(string(100),16),
  rows:list(list({type:'string',maxLength:600},16),500),
  items:list(item,36), fields:list(field,16), text:string(16000)
},'type');
export const inputSchema=record({
  title:string(140), description:string(500), locale:choice('zh-Hant','zh-Hans','en'),
  blocks:list(block,8)
},'title','blocks');
export const instructions = 'Render an interactive answer in chat. For a RichUI tour, render the example below and invite the user to expand Try 10 components. For decisions use decision with criteria [{label,direction:min|max,weight:0..100}] and options [{title,metrics:[numbers in criteria order],source,detail,url,lat,lon}]. Include units and compare like with like. Choose bar/line with labels and numeric values (+ unit), table with columns and rows of strings, cards/gallery/sources/map with items (title plus value/detail/url, embedded image for gallery, lat/lon for map), form with fields, or editor with text. For positive USD equity lines use equity:true and unit USD. Optional table formats per column: text, usd, changeUSD, changePct (percentage points), with plain decimal strings. Set locale to match the user. Use real data or clearly mark examples. No code, secrets or external actions. Example: {"title":"Orders","locale":"en","blocks":[{"type":"bar","labels":["Mar","Apr"],"values":[12,19]}]}.';
export const maxDocumentBytes=640000;
function check(ok,msg){if(!ok) throw new Error(msg)}
function inspect(value,schema,path){
  if(schema.type==='array'){
    check(Array.isArray(value) && value.length>=schema.minItems && value.length<=schema.maxItems,
      path+' must contain '+schema.minItems+'–'+schema.maxItems+' items');
    value.forEach((v,i)=>inspect(v,schema.items,path+'['+i+']'));
    return;
  }
  if(schema.type==='object'){
    check(value && typeof value==='object' && !Array.isArray(value),path+' must be an object');
    for(const key of schema.required) check(Object.hasOwn(value,key),path+'.'+key+' is required');
    for(const [key,v] of Object.entries(value)){
      check(Object.hasOwn(schema.properties,key),path+' contains an unknown property');
      inspect(v,schema.properties[key],path+'.'+key);
    }
    return;
  }
  check(typeof value===schema.type,path+' must be '+schema.type);
  if(schema.enum) check(schema.enum.includes(value),path+' must be one of '+schema.enum.join(', '));
  if(schema.type==='number') check(Number.isFinite(value) && Math.abs(value)<=1e18,path+' must be a finite number within ±10^18');
  if(schema.type==='string'){
    if(schema.minLength) check(value.trim().length>0,path+' cannot be empty');
    if(schema.maxLength) check([...value].length<=schema.maxLength,path+' is too long');
  }
}
function publicLink(value){
  try{
    const u=new URL(value);
    return /^https:\/\//i.test(value) && u.protocol==='https:' && !u.username && !u.password && !/[\s\\\x00-\x1f]/.test(value);
  }catch{return false}
}
export function raster(src){
  const m=/^data:image\/(png|jpeg|webp);base64,([a-z0-9+/]+={0,2})$/i.exec(src);
  if(!m || m[2].length%4) return false;
  const bytes=atob(m[2].slice(0,24));
  const type=m[1].toLowerCase();
  return type==='png' ? bytes.startsWith('\x89PNG\r\n\x1a\n')
    : type==='jpeg' ? bytes.startsWith('\xff\xd8\xff')
    : type==='webp' && bytes.startsWith('RIFF') && bytes.slice(8,12)==='WEBP';
}
const properties={
  decision:['criteria','options'],bar:['labels','values','unit'],line:['labels','values','unit','equity'],table:['columns','rows','formats'],
  cards:['items'],gallery:['items'],sources:['items'],map:['items'],form:['fields'],editor:['text']
};
export function validate(doc){
  inspect(doc,inputSchema,'view');
  check(new TextEncoder().encode(JSON.stringify(doc)).length<=maxDocumentBytes,'View exceeds 640 KB. Reduce rows, resize images or split the view.');
  doc.blocks.forEach((b,i)=>{
    const p='blocks['+i+']';
    const allowed=properties[b.type];
    for(const key of Object.keys(b)){
      check(['type','title',...allowed].includes(key),p+'.'+key+' does not apply to '+b.type);
    }
    for(const k of allowed) if(!['unit','equity','formats'].includes(k)) check(Object.hasOwn(b,k),p+'.'+k+' is required');
    if(b.criteria){
      check(new Set(b.criteria.map(c=>c.label.trim())).size===b.criteria.length,p+' needs unique criteria');
      for(const c of b.criteria)check(c.weight===undefined||Number.isInteger(c.weight)&&c.weight>=0&&c.weight<=100,p+' weight must be 0..100');
      check(b.criteria.some(c=>c.weight!==0),p+' needs a positive weight');
      for(const o of b.options){
        check(o.metrics.length===b.criteria.length,p+' needs a value per criterion');
        if(o.url)check(publicLink(o.url),p+' requires HTTPS without credentials');
        if(o.lat!==undefined||o.lon!==undefined)check(Math.abs(o.lat)<=90&&Math.abs(o.lon)<=180,p+' invalid coordinates');
      }
    }
    if(b.equity)check(b.unit?.trim()==='USD' && b.values.every(x=>x>=0.01),p+' requires positive USD equity of at least one cent');
    if(b.formats){
      check(b.formats.length===b.columns.length,p+' needs one format per column');
      for(const row of b.rows)b.formats.forEach((f,j)=>{
        if(f!=='text')check(/^[+-]?\d+(?:\.\d+)?$/.test(row[j]) && Math.abs(Number(row[j]))<=1e12,p+' needs plain decimal numbers in financial columns');
      });
    }
    if(b.values){
      check(b.labels.length===b.values.length,p+' needs equally many labels and values');
      if(b.type==='line') check(b.values.length>1,p+' needs at least 2 points for a line');
    }
    if(b.columns) b.rows.forEach((row,j)=>check(row.length===b.columns.length,p+'.rows['+j+'] must match the columns'));
    b.items?.forEach((a,j)=>{
      const q=p+'.items['+j+']';
      if(a.url) check(publicLink(a.url),q+' requires HTTPS without credentials');
      if(a.image) check(raster(a.image),q+' requires an embedded PNG, JPEG or WebP');
      if(b.type==='gallery') check(a.image,q+' needs image');
      if(b.type==='sources') check(a.url,q+' needs url');
      if(b.type==='map') check(Math.abs(a.lat)<=90 && Math.abs(a.lon)<=180,q+' needs valid lat and lon');
      if(b.type!=='map') check(a.lat===undefined && a.lon===undefined,q+' coordinates require map');
    });
    if(b.fields){
      check(new Set(b.fields.map(f=>f.label.trim())).size===b.fields.length,p+' requires unique field labels');
      for(const f of b.fields){
        check((f.type==='choice')===Boolean(f.options),p+' only choice fields must have options');
        if(f.options) check(new Set(f.options).size===f.options.length,p+' requires distinct choices');
      }
    }
  });
  return doc;
}
export function summary(view){
  const en=view.locale==='en';
  const lines=[view.title,view.description];
  for(const b of view.blocks){
    if(b.title) lines.push(b.title);
    if(b.criteria)lines.push(b.criteria.map(c=>c.label).join(' | '),...b.options.map(o=>[o.title,...o.metrics,o.source,o.detail,o.url].filter(x=>x!==undefined).join(' | ')));
    if(b.values) lines.push(...b.labels.map((l,i)=>l+' · '+b.values[i]+(b.unit||'')));
    if(b.rows){
      lines.push(b.columns.join(' | '),...b.rows.slice(0,12).map(row=>row.join(' | ')));
      if(b.rows.length>12) lines.push(en?'First 12 of '+b.rows.length+' rows':'顯示前 12 列，共 '+b.rows.length+' 列');
    }
    if(b.items) for(const a of b.items) lines.push([a.title,a.value,a.detail,a.lat!==undefined?[a.lat,a.lon].join(', '):'',a.url].filter(Boolean).join(' · '));
    if(b.fields) for(const f of b.fields) lines.push(f.label+(f.required?' *':'')+(f.options?' ('+f.options.join(' / ')+')':''));
    if(b.text) lines.push(b.text);
  }
  const result=lines.filter(Boolean).join('\n');
  return result.length>6000?result.slice(0,5960)+(en?'\n… (summary truncated)':'\n…（摘要已截短）'):result;
}

// The server, local CLI and offline viewer share the same HTML serialization.
export function viewHtml(view,css,script,license){
  const lang=view?.locale||'zh-Hant';
  const json=view!==undefined?JSON.stringify(validate(view)).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'):'null';
  return `<!doctype html>
<html lang="${lang==='en'?'en':lang==='zh-Hans'?'zh-Hans':'zh-Hant'}"><head><meta charset="utf-8">
<!-- RichUI for Agents renderer
${license}-->
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>RichUI</title><style>${css}</style></head>
<body><main id="rich-ui"></main>
<script type="application/json" id="rich-data">${json}</script>
<script>${script}</script></body></html>`;
}
