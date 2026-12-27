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
const domainFields={
  ...quoteFields,
  criteria:list(record({label:string(70),direction:choice('min','max'),weight:number},'label','direction'),6),
  options:list(record({title:string(140),metrics:list(number,6),source:string(100),detail:string(400),url:string(2048),lat:number,lon:number},'title','metrics'),60),
  equity:{type:'boolean',description:'Line only. Positive USD equity observations, oldest first. Adds change and drawdown.'},
  formats:list(choice('text','usd','changeUSD','changePct'),16),
};
