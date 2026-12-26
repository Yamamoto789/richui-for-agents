// No network work on import. The host opts in with --market.
const base='https://data-api.binance.vision/api/v3/';
async function get(path){
  const response=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok){
    await response.body?.cancel();
    throw Error([418,429].includes(response.status)?'Binance rate limited. Retry later.':'Binance unavailable. Check symbol and provider access.');
  }
  const chunks=[];
  let size=0;
  for await(const chunk of response.body){
    if((size+=chunk.length)>256*1024)throw Error('Oversized Binance response');
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString())}
  catch{throw Error('Invalid Binance response')}
}

// Same significant digits and exponent thresholds as the Python adapter.
function format(value,digits=10,group=false){
  const [mantissa,exponent]=Math.abs(value).toExponential(digits-1).split('e');
  const e=Number(exponent),sign=value<0||Object.is(value,-0)?'-':'';
  const compact=mantissa.replace(/\.?0+$/,'');
  if(e< -4||e>=digits)return sign+compact+'e'+(e<0?'-':'+')+String(Math.abs(e)).padStart(2,'0');
  const raw=compact.replace('.','');
  const fixed=e<0?'0.'+'0'.repeat(-e-1)+raw:raw.length>e+1?raw.slice(0,e+1)+'.'+raw.slice(e+1):raw.padEnd(e+1,'0');
  const [whole,fraction]=fixed.split('.');
  return sign+(group?whole.replace(/\B(?=(\d{3})+(?!\d))/g,','):whole)+(fraction?'.'+fraction:'');
}

export async function binance(args,env=process.env){
  const {symbol,locale='en'}=args;
  const lang=['en','zh-Hant','zh-Hans'].indexOf(locale);
  if(lang<0||Object.keys(args).some(k=>!['source','symbol','locale'].includes(k))||
    typeof symbol!=='string'||!/^[A-Za-z0-9]{3,24}$/.test(symbol))throw Error('Invalid single ticker or locale');
  if(['HTTPS_PROXY','HTTP_PROXY','ALL_PROXY'].some(k=>env[k]||env[k.toLowerCase()])){
    const [major,minor]=process.versions.node.split('.').map(Number);
    if(!(env.HTTPS_PROXY||env.https_proxy)||env.ALL_PROXY||env.all_proxy||env.NODE_USE_ENV_PROXY!=='1'||!(major>=25||major===24&&minor>=5||major===22&&minor>=21))
      throw Error('Proxy configured. Use RICHUI_BINANCE=python with an HTTPS proxy or configure native Node proxy support.');
  }
  const pair=symbol.toUpperCase();
  const info=(await get('exchangeInfo?symbol='+pair)).symbols?.[0];
  const unit=info?.quoteAsset;
  if(info?.symbol!==pair||info.status!=='TRADING'||typeof unit!=='string'||!/^[A-Za-z0-9]{1,16}$/.test(unit))throw Error('Inactive symbol or invalid quote currency');
  const rows=await get('klines?symbol='+pair+'&interval=1h&limit=48');
  const now=Date.now();
  if(!Array.isArray(rows)||rows.length<2||rows.length>48)throw Error('Insufficient price data');
  const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ');
  const bars=rows.map((row,i)=>{
    if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||row[0]<0||row[0]>now+60000||
      (i&&row[0]<=rows[i-1][0])||typeof row[4]!=='string'||!/^\d+(?:\.\d+)?$/.test(row[4])||
      !Number.isFinite(+row[4])||+row[4]<=0)throw Error('Invalid Binance hourly data');
    return {time:stamp(row[0]),price:+row[4]};
  });
  const tr=(...s)=>s[lang],last=bars.at(-1),delta=last.price-bars.at(-2).price;
  const name=tr('Hour start (UTC)','小時起點 (UTC)','小时起点 (UTC)');
  let note=tr('May be delayed or incomplete','可能延遲或尚未收盤','可能延迟或尚未收盘');
  if(now-rows.at(-1)[0]>7200000)note+=tr(' · Bar start >2h ago',' · 最新一根起點已超過兩小時',' · 最新一根起点已超过两小时');
  return {title:pair+' · '+unit,locale,
    description:'Binance Spot · '+tr('Fetched','擷取','获取')+' '+stamp(now)+' UTC · '+note,
    blocks:[
      {type:'cards',items:[
        {title:tr('Latest hourly close','最新小時收盤欄位','最新小时收盘字段'),value:format(last.price,10,true)+' '+unit,detail:name+' · '+last.time},
        {title:tr('Change vs prior bar','較前一根變動','较前一根变化'),value:(delta>=0?'+':'')+format(delta,8,true)+' '+unit}]},
      {type:'line',unit:' '+unit,title:name,labels:bars.map(b=>b.time.slice(5)),values:bars.map(b=>b.price)},
      {type:'table',columns:[name,tr('Close','收盤價','收盘价')+' · '+unit],rows:bars.reverse().map(b=>[b.time,format(b.price)])}
    ]};
}
