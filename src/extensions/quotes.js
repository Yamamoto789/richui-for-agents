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
