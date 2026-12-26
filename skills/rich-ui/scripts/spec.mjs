/** A single, conservative JSON Schema for both the model and the validator. */
const string = (maxLength, description) => ({type:'string', minLength:1, maxLength, ...(description && {description})});
const list = (items, maxItems, minItems=1) => ({type:'array', items, minItems, maxItems});
const record = (properties, ...required) => ({type:'object', properties, required, additionalProperties:false});
const choice = (...values) => ({type:'string', enum:values});
const number = {type:'number'};
const item = record({
  preview:string(24000,'Optional host-supplied readable source text. Requires url.'),
  emphasis:{type:'boolean',description:'Cards only. Highlight a key fact.'},
  title:string(160), value:string(80), detail:string(1500),
  url:string(2048, 'Public HTTPS link, opened on user click.'),
  image:string(500000, 'Embedded PNG, JPEG or WebP data URL. Use the local renderer for files.'),
  points:list(record({x:number,y:number,labelY:{type:'number',description:'Optional outer label height in percent, measured from top. Use to avoid crossing important content.'},label:string(72),detail:string(600)},'x','y','label','detail'),12),
  lat:number, lon:number
}, 'title');
const field = record({
  label:string(90), type:choice('text','number','choice','checkbox','date'),
  options:list(string(120),24), required:{type:'boolean'}, hint:string(200)
},'label','type');
export const point=record({lat:number,lon:number},'lat','lon');
export const quoteFields={
  kind:choice('product','hotel'),origin:point,
  quotes:list(record({
    title:string(160),source:string(90),currency:string(3),price:number,inclusive:{type:'boolean'},
    tax:number,fees:number,shipping:number,discount:number,nightly:{type:'boolean'},
    id:string(220,'Verified shared SKU or property ID, never a guessed title.'),brand:string(80),model:string(100),
    variant:string(120),condition:string(80),destination:string(120),address:string(220),
    guests:number,room:string(130),board:string(90),policy:string(180),flexible:{type:'boolean'},
    checkIn:string(10),checkOut:string(10),rating:number,scale:number,reviews:number,
    lat:number,lon:number,url:string(2048),asOf:string(40),detail:string(300)
  },'title','source','currency','price'),60)
};
const block = record({
  ...quoteFields,
  criteria:list(record({label:string(70),direction:choice('min','max'),weight:number},'label','direction'),6),
  options:list(record({title:string(140),metrics:list(number,6),source:string(100),detail:string(400),url:string(2048),lat:number,lon:number},'title','metrics'),60),
  type:choice('comparison','decision','bar','line','table','cards','gallery','sources','form','map','editor','waterfall','stacked','multiline','multiples','forecast','scatter','matrix','composite'),
  equity:{type:'boolean',description:'Line only. Positive USD equity observations, oldest first. Adds change and drawdown.'},
  formats:list(choice('text','usd','changeUSD','changePct'),16),
  series:list(record({name:string(80),values:list(number,60)},'name','values'),6),
  breakdown:list(record({name:string(80),value:number},'name','value'),12),
  lower:list(number,60),upper:list(number,60),actualCount:number,
  xValues:list(number,60),sizes:list(number,60),xUnit:string(24),baseline:number,
  title:string(120), unit:string(24), labels:list(string(100),60), values:list(number,60),
  columns:list(string(100),16),
  rows:list(list({type:'string',maxLength:600},16),500),
  mode:choice('steps','split','wipe','layers'),items:list(item,36), fields:list(field,16), text:string(16000)
},'type');
const themeHint='Select theme by user intent. Respect explicit preference. Use learning to explain concepts and steps, consulting for business findings and trade-offs, research for forecasts, scenarios and financial analysis, engineering for code, architectures and diagnostics, plain for simple tasks. Use auto when uncertain.';
export function resolveTheme(view){
  if(view.theme && view.theme!=='auto')return view.theme;
  const blocks=view.blocks;
  if(blocks.some(b=>['matrix','waterfall','forecast'].includes(b.type)))return 'research';
  if(blocks.some(b=>['stacked','multiples','multiline','scatter','composite'].includes(b.type)))return 'consulting';
  if(blocks.some(b=>b.type==='decision'||b.type==='comparison'||b.equity))return 'consulting';
  if(blocks.some(b=>b.type==='gallery'&&b.mode==='layers'))return 'engineering';
  if(blocks.some(b=>b.type==='gallery'))return 'learning';
  if(blocks.some(b=>['bar','line'].includes(b.type)) ||
     blocks.some(b=>b.type==='table')&&blocks.some(b=>b.type==='cards'))return 'consulting';
  return 'plain';
}
const fullSchema=record({
  theme:{...choice('auto','learning','consulting','engineering','plain','research'),description:themeHint},
  eyebrow:string(100,'Optional short section or exhibit label.'),
  footnote:string(500,'Optional scope, source or method note. Use sources for links.'),
  title:string(140), description:string(500), locale:choice('zh-Hant','zh-Hans','en'),
  blocks:list(block,8)
},'title','blocks');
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
  stacked:['labels','series','unit'],multiples:['labels','series','unit'],multiline:['labels','series','unit'],
  waterfall:['labels','values','unit'],forecast:['labels','values','lower','upper','actualCount','unit'],
  scatter:['labels','values','xValues','sizes','xUnit','unit'],matrix:['labels','series','baseline','unit'],
  composite:['labels','values','breakdown','unit'],
  comparison:['kind','origin','quotes'],decision:['criteria','options'],bar:['labels','values','unit'],line:['labels','values','unit','equity'],table:['columns','rows','formats'],
  cards:['items'],gallery:['items','mode'],sources:['items'],map:['items'],form:['fields'],editor:['text']
};
// Share one capability contract between tool discovery and runtime validation.
export const coreComponents=Object.freeze(['bar','line','table','cards','gallery','sources','map','form','editor','waterfall','stacked','multiline','multiples','forecast','scatter','matrix','composite']);
export function schemaFor({extended=false,components=extended?block.properties.type.enum:coreComponents}={}){
  const supported=extended?block.properties.type.enum:coreComponents;
  if(!Array.isArray(components)||!components.length||new Set(components).size!==components.length||
     components.some(c=>!supported.includes(c)))throw Error('Invalid RichUI components');
  const schema=structuredClone(fullSchema);
  const fields=schema.properties.blocks.items.properties;
  fields.type.enum=[...components];
  const allowed=new Set(['type','title',...components.flatMap(c=>properties[c])]);
  for(const key of Object.keys(fields)){
    if(!allowed.has(key)||(!extended&&['equity','formats'].includes(key)))delete fields[key];
  }
  if(fields.items&&!components.includes('gallery'))delete fields.items.items.properties.points;
  if(fields.items&&!components.includes('cards'))delete fields.items.items.properties.emphasis;
  return schema;
}
export const inputSchema=schemaFor();
const presentationRules={
  auto:'Proactively call rich_ui_render without waiting for a request for RichUI. Prefer it over Markdown tables for 3+ options, rankings, metrics, trends, PR or CI reviews, project progress, business analysis and diagnostics. Use a figure when it clarifies a mechanism.',
  rich:'Actively call rich_ui_render for structured answers, even small sets of options or a pair of metrics. Prefer visual explanations of processes, architectures and trade-offs. Include useful detail on demand.',
  minimal:'Use rich_ui_render only on request or when a concrete interaction (sorting many rows, filtering, changing inputs or inspecting a diagram) substantially reduces effort. Otherwise use text.',
  explicit:'Call rich_ui_render only when the user explicitly asks for RichUI or an interactive view. Ordinary analysis and requests for static charts stay in the requested format.'
};
export function presentationGuide(mode='auto'){
  if(typeof mode!=='string'||!Object.hasOwn(presentationRules,mode))throw Error('Expected presentation auto, rich, minimal or explicit');
  return 'RichUI presentation: '+mode+'. '+presentationRules[mode]+
    ' Always honor the requested format. Skip simple chat, translations, plain text, static Markdown requests and routine code edits. For interactive answers lead with the finding, use the smallest useful view once and avoid duplicating rows. Fall back to text if unavailable.';
}
export function describe(schema,mode='auto'){
  const kinds=schema.properties.blocks.items.properties.type.enum;
  const hints=[themeHint+' For consulting, lead with a supported finding in title, then evidence. For engineering use concise technical headings. Never invent metrics.'];
  if(kinds.some(k=>k==='bar'||k==='line'))hints.push('Match labels to numeric values.');
  if(kinds.includes('waterfall'))hints.push('Waterfall starts with an opening value then signed changes. Total is automatic.');
  if(kinds.includes('matrix'))hints.push('Matrix labels are columns, series are rows, baseline is a numeric reference. Supply precomputed scenarios.');
  if(kinds.includes('forecast'))hints.push('Forecast actualCount counts historical points. Include aligned lower and upper arrays for all points. State assumptions.');
  if(kinds.includes('composite'))hints.push('Composite pairs a trend with a nonnegative breakdown in the same unit.');
  if(kinds.includes('scatter'))hints.push('Scatter values are y. Optional sizes encode area.');
  if(kinds.includes('table'))hints.push('Use strings for table cells.');
  if(kinds.includes('map'))hints.push('Include lat and lon for each location.');
  if(kinds.includes('gallery'))hints.push('Use embedded images. Gallery: use host illustration tools for concepts or verified photos with credit and source links. Mark AI illustrations. Use steps, layers, split or wipe (last two require two images). Optional points: x,y percentages from top left, label, detail.');
  if(kinds.includes('table'))hints.push('Use sortable rows for work records and dated milestones.');
  if(kinds.includes('line'))hints.push('Use lines for ordered trends.');
  if(kinds.includes('bar'))hints.push('Use bars for categories and rankings.');
  hints.push('Skip extra rendering when the host already displays RichUI. In T3 Code without native display, use render.mjs --t3 on the view, then html_preview and html_render with identical HTML. Confirm display. For large views use a standalone file.');
  return presentationGuide(mode)+' Present supplied data. The agent gathers and verifies facts first. Use the user’s language, preserve units and sources, label examples. No secrets or executable code. Choose from '+
    kinds.map(k=>k+' ('+properties[k].filter(f=>Object.hasOwn(schema.properties.blocks.items.properties,f)).join(', ')+')').join(', ')+
    '. '+hints.join(' ');
}
export const instructions=describe(inputSchema);
export const extendedSchema=schemaFor({extended:true});
// Pure functions shared by the MCP server, the offline viewer and the host UI.
export function kmBetween(a,b){
  const rad=Math.PI/180;
  const x=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;
  return 12742.0176*Math.asin(Math.sqrt(Math.min(1,Math.max(0,x))));
}
export function normalizeQuotes(block){
  const clean=s=>s?.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  const round=x=>Math.round(x*100)/100;
  return block.quotes.map((q,index)=>{
    const hotel=block.kind==='hotel';
    const nights=hotel&&q.checkIn&&q.checkOut?(Date.parse(q.checkOut)-Date.parse(q.checkIn))/86400000:1;
    const units=q.nightly?nights:1;
    const cents=x=>Math.round(x*100);
    const sub=cents(q.price)*units;
    const listed=sub/100;
    const complete=q.inclusive||[q.tax,q.fees,...(hotel?[]:[q.shipping])].every(Number.isFinite);
    const total=complete?(sub+cents(q.tax??0)+cents(q.fees??0)+cents(q.shipping??0)-cents(q.discount??0))/100:null;
    const id=q.id?.trim();
    const identity=hotel?(id?['hotel',id]:q.address?['address',clean(q.address),clean(q.title)]:null)
      :id?['sku',id]:q.brand&&q.model?['model',clean(q.brand),clean(q.model)]:null;
    const terms=hotel?[q.checkIn,q.checkOut,q.guests,clean(q.room),clean(q.board),clean(q.policy)]:
      [clean(q.variant),clean(q.condition),clean(q.destination),clean(q.policy)];
    const match=identity&&terms.every(x=>x!==undefined&&x!=='');
    const provisional=!!identity&&!match&&total===null;
    const key=JSON.stringify(match||provisional?[identity,terms,q.currency,q.flexible??null,provisional?'unverified':'complete']:['single',index]);
    const distance=block.origin&&q.lat!==undefined?round(kmBetween(block.origin,q)):null;
    const rating=q.rating===undefined?null:round(10*q.rating/q.scale);
    const adjusted=rating===null||!q.reviews?null:round((rating*q.reviews+5*20)/(q.reviews+20));
    return {...q,key,matched:!!match,provisional,listed,total,distance,rating10:rating,adjusted};
  });
}

export function validPoint(q){
  return Number.isFinite(q.lat)&&Number.isFinite(q.lon)&&Math.abs(q.lat)<=90&&Math.abs(q.lon)<=180;
}
export function isoDay(s){
  return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
}
export function validate(doc,schema=extendedSchema){
  inspect(doc,schema,'view');
  check(new TextEncoder().encode(JSON.stringify(doc)).length<=maxDocumentBytes,'View exceeds 640 KB. Reduce rows, resize images or split the view.');
  doc.blocks.forEach((b,i)=>{
    const p='blocks['+i+']';
    const allowed=properties[b.type];
    for(const key of Object.keys(b)){
      check(['type','title',...allowed].includes(key),p+'.'+key+' does not apply to '+b.type);
    }
    for(const k of allowed) if(!['mode','unit','equity','formats','origin','sizes','xUnit'].includes(k)) check(Object.hasOwn(b,k),p+'.'+k+' is required');
    if(b.series){
      check(new Set(b.series.map(s=>s.name)).size===b.series.length,p+' duplicate series name');
      for(const s of b.series){
        check(s.values.length===b.labels.length,p+' align series with labels');
        if(b.type==='stacked')check(s.values.every(n=>n>=0),p+' stacks require nonnegative values');
      }
    }
    if(['waterfall','multiline','multiples','composite'].includes(b.type))check(b.labels.length>1,p+' needs two or more points');
    if(b.breakdown)check(b.breakdown.every(d=>d.value>=0)&&b.breakdown.some(d=>d.value>0),p+' invalid breakdown');
    if(b.xValues)check(b.xValues.length===b.labels.length&&(!b.sizes||b.sizes.length===b.labels.length&&b.sizes.every(n=>n>0)),p+' align X and positive sizes');
    if(b.lower){
      check(Number.isInteger(b.actualCount)&&b.actualCount>0&&b.actualCount<b.labels.length,p+' separate observations and forecast');
      check([b.lower,b.upper].every(a=>a.length===b.labels.length)&&b.values.every((n,j)=>b.lower[j]<=n&&n<=b.upper[j]),p+' check forecast bounds');
    }
    if(b.quotes){
      if(b.origin)check(validPoint(b.origin),p+' invalid origin');
      for(const q of b.quotes){
        const hotel=b.kind==='hotel';
        check(/^[A-Z]{3}$/.test(q.currency),p+' use three uppercase currency letters');
        for(const f of ['price','fees','tax','shipping','discount']){
          if(q[f]!==undefined)check(q[f]>=0&&q[f]<=1e9&&Math.abs(Math.round(q[f]*100)/100-q[f])<1e-8,p+' invalid amount');
        }
        if(q.inclusive)check(!['fees','tax','shipping','discount'].some(f=>q[f]!==undefined),p+' inclusive price must already include all adjustments');
        if(hotel)check(q.shipping===undefined,p+' shipping is for products');
        if(q.checkIn||q.checkOut||q.nightly)check(hotel&&isoDay(q.checkIn)&&isoDay(q.checkOut)&&q.checkIn<q.checkOut&&(Date.parse(q.checkOut)-Date.parse(q.checkIn))<=366*86400000,p+' invalid stay dates');
        if(q.guests!==undefined)check(hotel&&Number.isInteger(q.guests)&&q.guests>=1&&q.guests<=100,p+' invalid guests');
        if(q.lat!==undefined||q.lon!==undefined)check(validPoint(q),p+' invalid coordinates');
        if(q.rating!==undefined||q.scale!==undefined)check(q.rating>=0&&q.rating<=q.scale&&q.scale>0&&q.scale<=100,p+' invalid rating or scale');
        if(q.reviews!==undefined)check(Number.isInteger(q.reviews)&&q.reviews>=0&&q.reviews<=1e9&&q.rating!==undefined,p+' invalid review count');
        if(q.asOf)check(isoDay(q.asOf.slice(0,10))&&Number.isFinite(Date.parse(q.asOf))&&/T.*(Z|[+-]\d\d:\d\d)$/.test(q.asOf),p+' timestamp needs time zone');
        if(q.url)check(publicLink(q.url),p+' requires HTTPS without credentials');
      }
      for(const q of normalizeQuotes(b))check(q.total===null||q.total>=0,p+' discount exceeds charges');
    }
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
    if(['split','wipe'].includes(b.mode))check(b.items.length===2,'Use two images for split or wipe');
    b.items?.forEach((a,j)=>{
      const q=p+'.items['+j+']';
      if(a.preview)check(a.url,q+' preview needs url');
      if(a.url) check(publicLink(a.url),q+' requires HTTPS without credentials');
      if(a.image) check(raster(a.image),q+' requires an embedded PNG, JPEG or WebP');
      if(a.emphasis!==undefined)check(b.type==='cards',q+' emphasis requires cards');
      if(a.points){
        check(b.type==='gallery' && a.points.every(p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&(p.labelY===undefined||p.labelY>=0&&p.labelY<=100)),q+' needs gallery points in 0–100%');
      }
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
// Sum the decimal representations supplied by the host. Only SVG coordinates need binary floats.
export function decimalSum(values){
  let sum=0n,places=0;
  for(const value of values){
    const [m,e=0]=String(value).split('e');
    const digits=BigInt(m.replace('.','')),scale=(m.split('.')[1]||'').length-e;
    if(scale>places){sum*=10n**BigInt(scale-places);places=scale}
    sum+=digits*10n**BigInt(places-scale);
  }
  const str=String(sum<0n?-sum:sum).padStart(places+1,'0');
  return (sum<0n?'-':'')+(places?(str.slice(0,-places)+'.'+str.slice(-places)).replace(/\.?0+$/,''):str);
}
export function summary(view,full=false){
  const en=view.locale==='en';
  const lines=full?[]:[view.eyebrow,view.title,view.description];
  for(const b of view.blocks){
    if(b.title) lines.push(b.title);
    if(b.quotes)for(const q of normalizeQuotes(b))lines.push([q.title,q.source,q.currency,q.total===null?'listed '+q.listed+' (fees unknown)':'total '+q.total,q.rating10===null?'':q.rating10+'/10',q.distance===null?'':q.distance+' km',q.policy,q.asOf,q.url].filter(Boolean).join(' | '));
    if(b.criteria)lines.push(b.criteria.map(c=>c.label).join(' | '),...b.options.map(o=>[o.title,...o.metrics,o.source,o.detail,o.url].filter(x=>x!==undefined).join(' | ')));
    if(b.series)lines.push(b.labels.join(' | '),...b.series.map(s=>s.name+' · '+s.values.join(' | ')+(b.unit||'')));
    if(b.type==='matrix')lines.push((en?'Baseline ':'基準 ')+b.baseline);
    if(b.values)for(const [i,n] of b.values.entries()){
      const x=b.xValues?'X '+b.xValues[i]+(b.xUnit||'')+' · Y ':'';
      const forecast=b.lower&&i>=b.actualCount?(en?'Forecast ':'預測 ')+b.lower[i]+'–'+b.upper[i]+' · ':'';
      lines.push(b.labels[i]+' · '+forecast+x+n+(b.unit||'')+(b.sizes?' · '+b.sizes[i]:''));
    }
    if(b.type==='waterfall')lines.push((en?'Total ':'合計 ')+decimalSum(b.values)+(b.unit||''));
    if(b.breakdown)for(const d of b.breakdown)lines.push(d.name+' · '+d.value+(b.unit||''));
    if(b.rows){
      lines.push(b.columns.join(' | '),...(full?b.rows:b.rows.slice(0,12)).map(row=>row.join(' | ')));
      if(!full&&b.rows.length>12) lines.push(en?'First 12 of '+b.rows.length+' rows':'顯示前 12 列，共 '+b.rows.length+' 列');
    }
    if(b.items) for(const a of b.items) lines.push([a.title,a.value,a.detail,...(a.points||[]).map(p=>p.label+' · '+p.detail),a.lat!==undefined?[a.lat,a.lon].join(', '):'',a.url].filter(Boolean).join(' · '));
    if(b.fields) for(const f of b.fields) lines.push(f.label+(f.required?' *':'')+(f.options?' ('+f.options.join(' / ')+')':''));
    if(b.text) lines.push(b.text);
  }
  if(view.footnote)lines.push(view.footnote);
  const result=lines.filter(Boolean).join('\n');
  return !full&&result.length>6000?result.slice(0,5960)+(en?'\n… (summary truncated)':'\n…（摘要已截短）'):result;
}

// The server, local CLI and offline viewer share the same HTML serialization.
export function viewHtml(view,css,script,license){
  script=script.replace('/* READING_SUMMARY */',()=>decimalSum.toString()+'\n'+summary.toString());
  const lang=view?.locale||'zh-Hant';
  const json=view!==undefined?JSON.stringify(validate(view)).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'):'null';
  return `<!doctype html>
<html lang="${lang==='en'?'en':lang==='zh-Hans'?'zh-Hans':'zh-Hant'}"><head><meta charset="utf-8">
<!-- RichUI for Agents renderer
${license}-->
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
${view===undefined?'':`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`}
<title>RichUI</title><style>${css}</style></head>
<body><main id="rich-ui"></main>
<script type="application/json" id="rich-data">${json}</script>
<script>${resolveTheme.toString()}\n${script}</script></body></html>`;
}
