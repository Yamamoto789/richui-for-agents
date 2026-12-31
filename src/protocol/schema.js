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
/* DOMAIN_SCHEMA */
/* REGISTRY */
const financial=record({
  digits:{type:'integer',minimum:0,maximum:8},
  sign:choice('auto','always','accounting'),currency:string(3,'ISO currency code, e.g. USD'),
  suffix:string(12,'Display only, e.g. %, bp or ×. No scaling.')
});
const actionKinds=['confirmation','approval','selection','input','authentication','secureInput','status','retry'];
const marketKinds=['candlestick','price','valuation','yieldCurve','drawdown','volatility'];
const frameworkTypes={"bcg":"quadrant","ansoff":"canvas","swot":"canvas","vrio":"scorecard","porter-five-forces":"relationship","bmc":"canvas","raci":"scorecard","okr":"tree","toc":"process","aarrr":"funnel","ltv-cac":"scenario","break-even":"scenario","seven-domains":"scorecard","five-anchors":"scorecard","timmons":"canvas","value-net":"relationship","vrin":"scorecard","pestel":"canvas"};
const money={type:'number',minimum:0,maximum:1e9};
const amount={type:'number',minimum:0,maximum:1e6};
const block = record({
  checks:list(record({method:choice('seven-domains','five-anchors','timmons','quick-screen'),label:string(90),detail:string(500),
    status:choice('supported','unknown','blocked'),critical:{type:'boolean'},source:string(300),assumption:string(400),action:string(300)},
    'method','label','detail','status','action'),16),
  initial:{...money,minimum:0.01},rate:{type:'number',minimum:0,maximum:100},period:string(24),
  flows:list({...money,minimum:-1e9},24),
  operating:record({revenue:money,growth:{type:'number',minimum:-100,maximum:100},margin:{type:'number',minimum:0,maximum:100},
    overhead:money,periods:{type:'integer',minimum:1,maximum:24}},'revenue','growth','margin','overhead','periods'),
  demand:record({
    base:{type:'integer',minimum:0,maximum:1e9},
    steps:list(record({label:string(60),rate:{type:'number',minimum:0,maximum:100,description:'Conditional percent of preceding estimate. Omit unknowns.'},
      source:string(300),assumption:string(400)},'label'),6)
  },'base','steps'),
  cash:record({
    opening:amount,reserve:amount,delay:{type:'integer',minimum:0,maximum:12,description:'Full months from order to collection'},
    months:list(record({label:string(30),orders:{type:'integer',minimum:0,maximum:1e6},extraIn:amount,extraOut:amount},'label','orders'),12)
  },'opening','reserve','delay','months'),
  fixedCost:money,price:money,variableCost:money,
  ordersPerStore:{type:'integer',minimum:1,maximum:1e9},
  currentStores:{type:'integer',minimum:0,maximum:1e9},
  currency:string(3),source:string(300),assumption:string(400),
  frameworkId:choice(...Object.keys(frameworkTypes)),
  ...domainFields,
  id:string(64,'Unique action ID. Use letters, digits, dot, hyphen or underscore.'),
  detail:string(600),choices:list(string(120),16,2),label:string(90,'Public, non-sensitive input only.'),
  url:string(2048,'Public HTTPS sign-in page only. Never include credentials or one-time links.'),
  state:choice('pending','running','failed','cancelled','succeeded'),
  framework:string(80,'Localized display name. Prefer frameworkId for machine-readable classification.'),
  why:string(400,'Why this lens answers the question, including evidence gaps.'),
  perspective:string(60,'Alternative view button label. Use distinct labels across blocks.'),
  axes:list(string(80),2,2),cuts:list(number,2,2),zones:list(string(64),4,4),
  reverseX:{type:'boolean'},grid:list(string(60),4,4),center:string(100),
  headings:list(string(80),12),drivers:list(string(80),4,2),
  formula:choice('difference','ratio','breakEven','profit','roi','product'),
  edges:list(record({from:string(90,'Source node label'),to:string(90,'Destination node label'),label:string(90,'Condition or connection')},'from','to'),72),
  nodes:list(record({
    label:string(90),detail:string(700),source:string(300),assumption:string(400),action:string(400),
    x:number,y:number,rival:number,size:number,value:number,parent:string(90),
    cells:list(string(180),12),inputs:list(number,4,0),bottleneck:{type:'boolean'},
    via:string(90,'Process only. Label the connection from the previous step.'),
    modules:list(record({label:string(90),detail:string(400),parts:list(string(90),12)},'label'),16)
  },'label'),24),

  name:string(80),format:financial,columnFormat:list(financial,16),
  open:list(number,240),high:list(number,240),low:list(number,240),volume:list(number,240),
  sync:string(64),events:list(record({index:{type:'integer',minimum:0,maximum:239},label:string(60),detail:string(320)},'index','label'),32),
  type:choice(...Object.keys(properties)),
  series:list(record({name:string(80),values:list(number,60)},'name','values'),6),
  breakdown:list(record({name:string(80),value:number},'name','value'),12),
  lower:list(number,60),upper:list(number,60),actualCount:number,
  xValues:list(number,60),sizes:list(number,60),xUnit:string(24),baseline:number,
  title:string(120), unit:string(24), labels:list(string(100),60), values:list(number,60),
  columns:list(string(100),16),
  rows:list(list({type:'string',maxLength:600},16),500),
  mode:choice('steps','split','wipe','layers'),items:list(item,36), fields:list(field,16), text:string(16000)
},'type');
/* MODULE_SCHEMA */const fullSchema=record({
  layout:choice('single','columns'),
  density:choice('normal','compact','comfortable'),
  contrast:choice('auto','normal','high'),
  interaction:choice('standard','minimal','rich'),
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
  if(schema.type==='integer'){
    check(Number.isInteger(value)&&value>=schema.minimum&&value<=schema.maximum,path+' is outside the integer range');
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
// Share one capability contract between tool discovery and runtime validation.
export function schemaFor({extended=false,components=extended?block.properties.type.enum:coreComponents}={}){
  const supported=extended?block.properties.type.enum:coreComponents;
  if(!Array.isArray(components)||!components.length||new Set(components).size!==components.length||
     components.some(c=>!supported.includes(c)))throw Error('Invalid RichUI components');
  const schema=structuredClone(fullSchema);
  const fields=schema.properties.blocks.items.properties;
  fields.type.enum=[...components];
  fields.kind=choice(...(components.includes('market')?marketKinds:[]),
    ...(components.includes('comparison')?domainFields.kind.enum:[]),...(components.includes('action')?actionKinds:[]));
  if(components.includes('market')){
    for(const a of [fields.labels,fields.values,fields.lower,fields.upper,fields.series.items.properties.values])a.maxItems=240;
  }
  // Avoid conditional schemas on hosts supporting only the common JSON subset.
  schema.properties.blocks.items.required.push(...required[components[0]].filter(
    key=>components.every(id=>required[id].includes(key))));
  const allowed=new Set(['type','title',...components.flatMap(c=>properties[c])]);
  for(const key of Object.keys(fields)){
    if(!allowed.has(key)||(!extended&&['equity','formats'].includes(key)))delete fields[key];
  }
  if(fields.nodes&&!components.includes('process')){
    for(const key of ['via','modules','bottleneck'])delete fields.nodes.items.properties[key];
  }
  if(fields.frameworkId)fields.frameworkId.enum=fields.frameworkId.enum.filter(id=>components.includes(frameworkTypes[id]));
  if(fields.items&&!components.includes('gallery'))delete fields.items.items.properties.points;
  if(fields.items&&!components.includes('cards'))delete fields.items.items.properties.emphasis;
/* MODULE_FILTER */  return schema;
}
export const inputSchema=schemaFor();
