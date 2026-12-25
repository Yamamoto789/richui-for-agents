import {join} from 'node:path';
import {homedir} from 'node:os';
import {randomUUID} from 'node:crypto';
import * as fs from 'node:fs';
import {point,quoteFields,validate,normalizeQuotes,kmBetween,validPoint} from '../spec.mjs';

const text={type:'string',minLength:1,maxLength:100};
const choice=(...values)=>({type:'string',enum:values});
const locale=choice('en','zh-Hant','zh-Hans');
const obj=(properties,...required)=>({type:'object',properties,additionalProperties:false,required});
const quoteInput=obj({...quoteFields,locale},'kind','quotes');
const tool=(name,description,inputSchema,network=false,write=false)=>({
  name:'rich_ui_'+name,description,inputSchema,
  annotations:{readOnlyHint:!write,destructiveHint:write,openWorldHint:network}
});
export function comparisonTools(flags){
  const tools=[
    tool('compare','Group comparable quotes. Match only verified shared IDs or exact identity and terms. Use explicit costs or inclusive:true for confirmed totals.',quoteInput),
    tool('normalize','Normalize supplied totals, ratings and straight-line distances. Unknown charges produce null totals.',quoteInput),
    tool('distance','Straight-line km from origin to destination. With mode walk or drive, sends coordinates to the public FOSSGIS OSRM service. Ask before sharing locations.',obj({origin:point,destination:point,mode:choice('straight',...(flags.includes('--routes')?['walk','drive']:[]))},'origin','destination'),flags.includes('--routes'))
  ];
  if(flags.includes('--offers'))tools.push(tool('search','Search authorized providers in parallel. Games via CheapShark, products via SerpApi Shopping or eBay, hotels via SerpApi Hotels or Amadeus. Sends query, dates and hotel IDs to selected providers.',obj({
    kind:choice('product','hotel'),query:text,locale,origin:point,checkIn:text,checkOut:text,hotelIds:text,
    providers:{type:'array',items:choice('cheapshark','shopping','ebay','hotels','amadeus'),minItems:1,maxItems:3,uniqueItems:true}
  },'kind','providers','query'),true));
  if(flags.includes('--library')){
    tools.push(tool('shortlist','Private local named lists. Use save only on explicit user request. Save replaces that name. Get restores the comparison across conversations.',obj({
      action:choice('save','get','list','remove'),name:text,comparison:quoteInput
    },'action'),false,true));
    tools.push(tool('price_history','Explicit local final-price observations for a matching item, source and currency. Use record or clear only at user request. Get shows historical totals, never estimated.',obj({
      action:choice('record','get','clear'),name:text,comparison:quoteInput
    },'action','name'),false,true));
  }
  return tools;
}
const requireThat=(ok,message)=>{if(!ok)throw Error(message)};
function view(input){
  const {locale='en',...fields}=input;
  requireThat(Object.keys(fields).every(k=>Object.hasOwn(quoteFields,k)),'Unexpected quote parameter');
  return validate({locale,title:locale==='en'?'Compare offers':locale==='zh-Hans'?'多来源比价':'多來源比價',blocks:[{type:'comparison',...fields}]});
}
function checkShape(value,schema){
  if(schema.type==='object'){
    requireThat(value&&typeof value==='object'&&!Array.isArray(value)&&schema.required.every(k=>Object.hasOwn(value,k)),'Missing object fields');
    for(const [k,v] of Object.entries(value)){
      requireThat(Object.hasOwn(schema.properties,k),'Unknown parameter');
      checkShape(v,schema.properties[k]);
    }
  }else if(schema.type==='array'){
    requireThat(Array.isArray(value)&&value.length>=schema.minItems&&value.length<=schema.maxItems&&(!schema.uniqueItems||new Set(value).size===value.length),'Invalid list');
    for(const item of value)checkShape(item,schema.items);
  }else{
    requireThat(typeof value===schema.type&&(!schema.enum||schema.enum.includes(value)),'Invalid field type or choice');
    if(schema.type==='string')requireThat(value.trim()&&value.length<=(schema.maxLength??Infinity),'Invalid string');
    if(schema.type==='number')requireThat(Number.isFinite(value),'Invalid number');
  }
}
let nextRoute=0;
export const agent='RichUI-for-Agents/1.6 (https://github.com/Yamamoto789/richui-for-agents)';
export async function distance({origin,destination,mode='straight'}){
  requireThat(validPoint(origin)&&validPoint(destination),'Invalid coordinates');
  const km=kmBetween(origin,destination);
  const straightKm=Number(km.toFixed(4));
  if(mode==='straight')return {straightKm};
  requireThat(['walk','drive'].includes(mode)&&Date.now()>=nextRoute,'Please wait between route requests');
  nextRoute=Date.now()+1100;
  const coords=[origin,destination].map(p=>p.lon+','+p.lat).join(';');
  const url='https://routing.openstreetmap.de/routed-'+(mode==='walk'?'foot':'car')+'/route/v1/driving/'+coords+'?overview=false';
  const r=await fetch(url,{headers:{'User-Agent':agent},redirect:'error',signal:AbortSignal.timeout(12000)});
  requireThat(r.ok,'Routing HTTP '+r.status);
  const route=(await r.json()).routes?.[0];
  requireThat(Number.isFinite(route?.distance)&&Number.isFinite(route?.duration),'No route');
  return {mode,straightKm,routeKm:route.distance/1000,minutes:Number((route.duration/60).toFixed(1)),source:'OSRM / FOSSGIS · © OpenStreetMap contributors https://www.openstreetmap.org/copyright'};
}
function library(history,a){
  const dir=join(homedir(),'.richui','library');
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  requireThat(fs.lstatSync(dir).isDirectory(),'Invalid library directory');
  const lock=join(dir,'.lock');
  fs.mkdirSync(lock,{mode:0o700});
  try{
    const path=join(dir,history?'history.json':'lists.json');
    const entries=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):[];
    if(a.action==='list')return {names:entries.map(e=>e.name)};
    requireThat(a.name?.trim(),'Specify name');
    let entry=entries.find(e=>e.name===a.name);
    const save=()=>{
      const s=JSON.stringify(entries);
      requireThat(entries.length<=100&&Buffer.byteLength(s)<=4000000,'Library full');
      const tmp=join(dir,randomUUID());
      fs.writeFileSync(tmp,s,{mode:0o600,flag:'wx'});
      fs.renameSync(tmp,path);
    };
    if(['clear','remove'].includes(a.action)){
      requireThat(entry,'No such entry');
      entries.splice(entries.indexOf(entry),1);save();return {removed:a.name};
    }
    if(a.action==='save'||a.action==='record'){
      requireThat(a.comparison,'Supply comparison');
      const doc=view(a.comparison);
      if(!entry){entry={name:a.name};entries.push(entry)}
      if(history){
        const b=doc.blocks[0],q=normalizeQuotes(b)[0];
        requireThat(b.quotes.length===1&&q.matched&&q.total!==null,'One identified offer with complete terms and final price required');
        const key=JSON.stringify([q.key,q.source]);
        requireThat(!entry.key||entry.key===key,'Identity, source, currency or terms changed');
        entry.key=key;entry.currency=q.currency;entry.values??=[];
        const time=q.asOf||new Date().toISOString();
        requireThat(!entry.values.length||Date.parse(time)>Date.parse(entry.values.at(-1).time),'Observation must be newer');
        entry.values.push({time,total:q.total});
        entry.values=entry.values.slice(-500);
      }else entry.doc=doc;
      save();
    }
    requireThat(entry,'No such entry');
    if(!history)return {view:validate(entry.doc)};
    const values=entry.values.slice(-60),blocks=[];
    if(values.length>1)blocks.push({type:'line',unit:entry.currency,labels:values.map(x=>x.time),values:values.map(x=>x.total)});
    blocks.push({type:'table',columns:['Timestamp',entry.currency],rows:entry.values.map(x=>[x.time,String(x.total)])});
    return {view:validate({title:a.name,locale:'en',blocks})};
  }finally{fs.rmdirSync(lock)}
}
export async function dispatch(t,a){
  checkShape(a,t.inputSchema);
  switch(t.name){
    case 'rich_ui_compare':return {view:view(a)};
    case 'rich_ui_normalize':return {quotes:normalizeQuotes(view(a).blocks[0])};
    case 'rich_ui_distance':return distance(a);
    case 'rich_ui_shortlist':return library(false,a);
    case 'rich_ui_price_history':return library(true,a);
    case 'rich_ui_search':return (await import('./search.mjs')).search(a);
    default:throw Error('Unknown tool');
  }
}
