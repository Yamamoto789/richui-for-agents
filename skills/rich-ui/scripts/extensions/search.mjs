import {agent} from './compare.mjs';
import {validate,isoDay} from '../spec.mjs';
import {offers} from './offers.mjs';

const money=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
function quality(rating,scale,reviews){
  if(!money(rating)||rating>scale)return {};
  return {rating,scale,...(Number.isSafeInteger(reviews)&&reviews>=0?{reviews}:{})};
}
function link(raw){
  try{
    const u=new URL(raw);
    if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048&&!u.searchParams.has('api_key'))return {url:u.href};
  }catch{}
  return {};
}
async function get(path,params){
  const url=new URL(path);
  url.search=new URLSearchParams(params);
  const response=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  if(data.error)throw Error('Provider rejected query');
  return data;
}
export function games(deals,stores){
  const names=new Map(stores.map(s=>[s.storeID,s.storeName]));
  return deals.filter(d=>d.gameID&&d.dealID&&d.title&&/^\d+(\.\d{1,2})?$/.test(d.salePrice)).map(d=>({
    id:'cheapshark:'+d.gameID,title:d.title.slice(0,160),source:names.get(d.storeID)||('Store '+d.storeID),
    currency:'USD',price:+d.salePrice,detail:'CheapShark · check region, DRM and tax',
    url:'https://www.cheapshark.com/redirect?dealID='+encodeURIComponent(decodeURIComponent(d.dealID)),
    ...quality(Number.parseFloat(d.steamRatingPercent),100,Number.parseInt(d.steamRatingCount,10))
  }));
}
export function serp(data,a){
  if(a.kind==='product')return (data.shopping_results||[]).filter(r=>r.title&&r.source&&money(r.extracted_price)).map(r=>({
    title:r.title.slice(0,160),source:r.source.slice(0,90),price:r.extracted_price,currency:'USD',
    ...(r.product_id?{id:'google:'+r.product_id}:{}),...link(r.product_link||r.link),
    ...quality(r.rating,5,r.reviews),...(r.delivery?{detail:r.delivery.slice(0,300)}:{})
  }));
  const rows=[];
  for(const h of data.properties||[]){
    if(!h.name)continue;
    const gps=h.gps_coordinates;
    const entries=h.prices?.length?h.prices:[h];
    for(const p of entries){
      const amount=r=>[r?.extracted_display_price,r?.extracted_lowest].find(money);
      const stay=amount(p.total_rate),night=amount(p.rate_per_night);
      if(stay===undefined&&night===undefined)continue;
      rows.push({title:h.name.slice(0,160),source:(p.source||'Google Hotels').slice(0,90),
        ...(h.property_token&&h.property_token.length<=213?{id:'google:'+h.property_token}:{}),
        checkIn:a.checkIn,checkOut:a.checkOut,guests:2,price:stay??night,nightly:stay===undefined,currency:'USD',
        ...quality(h.overall_rating,5,h.reviews),...link(p.link||h.link),
        ...(Number.isFinite(gps?.latitude)&&Number.isFinite(gps?.longitude)?{lat:gps.latitude,lon:gps.longitude}:{})});
    }
  }
  return rows;
}
async function provider(name,a){
  if(name==='cheapshark'){
    const base='https://www.cheapshark.com/api/1.0/';
    const deals=await get(base+'deals',{title:a.query,pageSize:'30'});
    return games(deals,await get(base+'stores',{}));
  }
  if(name==='shopping'||name==='hotels'){
    const api_key=process.env.RICHUI_SERPAPI_KEY;
    if(!api_key)throw Error('Missing token');
    const params={engine:'google_'+name,q:a.query,gl:'us',hl:'en',api_key};
    if(name==='hotels')Object.assign(params,{currency:'USD',check_in_date:a.checkIn,check_out_date:a.checkOut,adults:'2'});
    return serp(await get('https://serpapi.com/search.json',params),a);
  }
  const hotel=name==='amadeus';
  const doc=await offers(hotel?{source:name,hotelIds:a.hotelIds,checkIn:a.checkIn,checkOut:a.checkOut}:{source:name,query:a.query});
  return doc.blocks[0].options.map(({metrics,...o})=>({...o,price:metrics[0],currency:'USD',
    ...(hotel?{checkIn:a.checkIn,checkOut:a.checkOut,guests:2}:{})}));
}
export async function search(a){
  const hotel=a.kind==='hotel';
  if(a.providers.some(p=>hotel!==['hotels','amadeus'].includes(p)))throw Error('Choose providers for one category');
  if(hotel&&(!isoDay(a.checkIn)||!isoDay(a.checkOut)||a.checkIn>=a.checkOut))throw Error('Hotel dates required');
  const results=await Promise.allSettled(a.providers.map(p=>provider(p,a)));
  const quotes=[],coverage=[],asOf=new Date().toISOString();
  for(const [i,result] of results.entries()){
    const name=a.providers[i];
    const limit=Math.floor(60/results.length);
    let accepted=0;
    if(result.status==='fulfilled'){
      for(const row of result.value){
        const q={...row,asOf};
        try{validate({title:name,blocks:[{type:'comparison',kind:a.kind,quotes:[q]}]})}catch{continue}
        quotes.push(q);
        if(++accepted>=limit)break;
      }
    }
    coverage.push(name+' '+(result.status==='rejected'?'unavailable':accepted));
  }
  if(!quotes.length)throw Error(coverage.join(' · ')+'. Check credentials, dates and availability.');
  const locale=a.locale||'en';
  const block={type:'comparison',kind:a.kind,quotes,...(a.origin?{origin:a.origin}:{})};
  const description=coverage.join(' · ')+' · '+asOf+' · '+(locale==='en'?'Limited results. Verify taxes and terms.':locale==='zh-Hans'?'限本次结果，请核对税费与条款。':'限本次結果，請核對稅費與條款。');
  return {view:validate({title:a.query,locale,description,blocks:[block]}),coverage};
}
