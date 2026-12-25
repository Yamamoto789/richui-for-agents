// No arbitrary hosts, model-supplied credentials, orders or bookings.
export const offerTool={
  name:'rich_ui_offers',title:'RichUI · US listings or hotel quotes',
  description:'Read eBay US item prices with query, or Amadeus hotel offers with hotelIds (comma separated), checkIn and checkOut YYYY-MM-DD for two adults. USD only. Verify taxes and availability.',
  inputSchema:{type:'object',additionalProperties:false,required:['source'],properties:{
    source:{type:'string',enum:['ebay','amadeus']},query:{type:'string',maxLength:100},
    hotelIds:{type:'string',maxLength:89},checkIn:{type:'string'},checkOut:{type:'string'}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:true}
};
const money=x=>typeof x==='string'&&/^\d{1,10}(\.\d{1,2})?$/.test(x);
export function convert(source,data){
  const hotel=source==='amadeus',options=[];
  if(hotel){
    for(const {hotel:h,offers} of data.data||[]){
      for(const o of offers||[]){
        if(!h?.name||o.price?.currency!=='USD'||!money(o.price.total))continue;
        const item={title:String(h.name).slice(0,140),metrics:[+o.price.total],source:'Amadeus',
          detail:[o.room?.type,o.boardType,o.policies?.refundable?.cancellationRefund,o.checkInDate,o.checkOutDate].filter(Boolean).join(' · ').slice(0,400)||'Confirm terms'};
        if(Number.isFinite(h.latitude)&&Number.isFinite(h.longitude))Object.assign(item,{lat:h.latitude,lon:h.longitude});
        options.push(item);
      }
    }
  }else{
    for(const o of data.itemSummaries||[]){
      if(!o.title||o.price?.currency!=='USD'||!money(o.price.value)||!o.buyingOptions?.includes('FIXED_PRICE'))continue;
      const item={title:String(o.title).slice(0,140),metrics:[+o.price.value],source:'eBay US',detail:String(o.condition||'Check condition').slice(0,400)};
      if(/^https:\/\/(www\.)?ebay\.com\//i.test(o.itemWebUrl))item.url=o.itemWebUrl;
      options.push(item);
    }
  }
  if(!options.length)throw Error('No comparable USD offers found');
  return {locale:'en',title:hotel?'Hotel quotes · 2 adults':'Fixed-price listings',description:new Date().toISOString()+
    (hotel?' · Quoted stay totals. Verify taxes, room and cancellation terms.':' · Item prices exclude shipping and taxes. Check exact model and condition.')+' Limited results from one source.',
    blocks:[{type:'decision',criteria:[{label:hotel?'Stay USD':'Item USD',direction:'min'}],options:options.slice(0,60)}]};
}
function date(s){
  return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
}
export async function offers(args){
  const {source,query,hotelIds,checkIn,checkOut}=args;
  let url,token;
  if(source==='ebay'&&typeof query==='string'&&query.trim()&&query.length<=100&&Object.keys(args).length===2){
    url=new URL('https://api.ebay.com/buy/browse/v1/item_summary/search');
    url.search=new URLSearchParams({q:query,limit:'30'});
    token=process.env.RICHUI_EBAY_TOKEN;
  }else if(source==='amadeus'&&typeof hotelIds==='string'&&/^[A-Z0-9]{8}(,[A-Z0-9]{8}){0,9}$/.test(hotelIds)&&date(checkIn)&&date(checkOut)&&checkIn<checkOut&&Object.keys(args).length===4){
    url=new URL('https://api.amadeus.com/v3/shopping/hotel-offers');
    url.search=new URLSearchParams({hotelIds,checkInDate:checkIn,checkOutDate:checkOut,adults:'2',currency:'USD'});
    token=process.env.RICHUI_AMADEUS_TOKEN;
  }else throw Error('Check source and search parameters');
  if(!token)throw Error('Offer provider token missing on host');
  const res=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!res.ok)throw Error('Offer provider HTTP '+res.status);
  return convert(source,await res.json());
}
