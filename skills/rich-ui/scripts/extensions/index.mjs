import {validate} from '../spec.mjs';

export async function loadExtensions(flags,tool,info,separate=false){
  const tools=[];
  const record=v=>v!==null && typeof v==='object' && !Array.isArray(v);
  const extras=['--compare','--library','--routes','--offers'].some(f=>flags.includes(f))
    ?(await import('./compare.mjs')).comparisonTools(flags):[];
  for(const extra of extras){
    const visual=['rich_ui_compare','rich_ui_search'].includes(extra.name);
    tools.push(visual?{...tool,...extra}:extra);
  }
  if(flags.includes('--offers'))tools.push({...tool,...(await import('./offers.mjs')).offerTool});
  if(flags.includes('--management')){
    for(const online of [false,true])tools.push({
      name:online?'rich_ui_check_update':'rich_ui_status',
      description:online?'Read latest RichUI version from npm. No updates applied.':'Report running RichUI version and supported components.',
      inputSchema:{type:'object',properties:{},additionalProperties:false},
      annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:online}
    });
  }
  if(flags.includes('--market'))tools.push({
    ...tool,name:'rich_ui_prices',title:'RichUI · Market data',
    description:'Fetch a public hourly snapshot. Sends one symbol to Binance Spot or Yahoo Finance (personal use). May be delayed. No orders.',
    annotations:{...tool.annotations,openWorldHint:true,idempotentHint:false},
    inputSchema:{type:'object',additionalProperties:false,required:['source','symbol'],properties:{
      source:{type:'string',enum:['binance','yfinance']},symbol:{type:'string',minLength:1,maxLength:24},
      locale:{type:'string',enum:['en','zh-Hant','zh-Hans']}
    }}
  });
  async function prices(args){
    if(args?.source==='binance'&&process.env.RICHUI_BINANCE!=='python'){
      return (await import('./binance.mjs')).binance(args);
    }
    const {execFile}=await import('node:child_process');
    const {fileURLToPath}=await import('node:url');
    return new Promise((resolve,reject)=>{
      const path=fileURLToPath(new URL('market.py',import.meta.url));
      const child=execFile(process.env.RICHUI_PYTHON||'python3',['-I',path],{timeout:30000,maxBuffer:128000},(error,out)=>{
        try{
          if(error)throw error;
          resolve(JSON.parse(out));
        }catch{reject(Error('Market data unavailable. Check symbol, access and RICHUI_PYTHON (Python 3.10+, Yahoo needs yfinance in the selected venv).'))}
      });
      child.stdin.on('error',()=>{});
      child.stdin.end(JSON.stringify(args));
    });
  }
  let nextRoute=0;
  async function call(name,args){
    const entry=tools.find(t=>t.name===name);
    if(!entry)throw Error('Extension not enabled');
    if(separate&&(entry.annotations.openWorldHint||entry.annotations.destructiveHint)){
      // A fresh child cannot remember earlier calls from this session.
      if(name==='rich_ui_distance'&&['walk','drive'].includes(args?.mode)){
        if(Date.now()<nextRoute)throw Error('Please wait between route requests');
        nextRoute=Date.now()+1100;
      }
      const {isolated}=await import('./worker.mjs');
      return isolated(name,args,info,tool.inputSchema.properties.blocks.items.properties.type.enum);
    }
    const extra=extras.find(t=>t.name===name);
    if(extra){
      const data=await (await import('./compare.mjs')).dispatch(extra,args);
      return data;
    }
    if(['rich_ui_status','rich_ui_check_update'].includes(name)){
      if(!record(args)||Object.keys(args).length)throw Error('Expected {}');
      const data={version:info.version,components:tool.inputSchema.properties.blocks.items.properties.type.enum};
      if(name==='rich_ui_check_update'){
        const r=await fetch('https://registry.npmjs.org/richui-for-agents/latest',{signal:AbortSignal.timeout(8000),redirect:'error'});
        if(!r.ok)throw Error('Registry unavailable');
        data.latest=(await r.json()).version;
      }
      return data;
    }
    if(name==='rich_ui_offers')return {view:validate(await (await import('./offers.mjs')).offers(args))};
    if(name==='rich_ui_prices')return {view:validate(await prices(args))};
    throw Error('Unknown extension');
  }
  return {tools,call};
}
