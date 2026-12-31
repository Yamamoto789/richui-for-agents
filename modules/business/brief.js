// Shared by the text fallback and the embedded renderer. Needs nothing else in scope.
// Picks views by the inputs supplied. It never rates evidence, checks a value or fills a gap.
function briefPlan(b){
  const costs=['price','variableCost','fixedCost'];
  const model=['demand','adoption','maxStores','ordersPerStore',...costs,'opening','reserve','initial','rate','delay','periods','checks','source'];
  // Required inputs, then optional ones, for each view.
  const fields={
    capacity:[costs,['ordersPerStore','currentStores','demand','cash','currency','source','assumption']],
    investment:[['initial','rate','period','source'],['flows','operating','currency','assumption','why']],
    venture:[['checks'],['why']],
    linked:[model,['alternatives','currency','assumption','why']],
    strategy:[[...model,'factors'],['audit','alternatives','currency','assumption','why']]
  };
  // Zero is a value. Blank text and empty lists are not.
  const has=key=>{
    const v=b[key];
    return typeof v==='string'?v.trim()!=='':Array.isArray(v)?v.length>0:v!==undefined&&v!==null;
  };
  const any=(...keys)=>keys.some(has);
  const gaps=type=>{
    const keys=fields[type].flat(),list=fields[type][0].filter(key=>!has(key));
    // Two projections leave the choice open, just like none.
    if(type==='investment'&&has('flows')===has('operating'))list.push('projection');
    if(keys.includes('demand')&&b.demand?.steps?.some(s=>s.rate===undefined||s.rate===null))list.push('stepRates');
    return list;
  };
  // An unknown step rate leaves later estimates open but does not hide the view.
  const ready=type=>gaps(type).every(key=>key==='stepRates');
  const block=type=>{
    const r={type};
    for(const key of fields[type].flat())if(has(key))r[key]=b[key];
    // Only strategy shows the audit. Elsewhere audited support is unconfirmed, while blockers stay.
    if(r.checks&&type!=='strategy')r.checks=r.checks.map(c=>{
      const check={...c};
      if(has('audit')&&c.status==='supported')check.status='unknown';
      if(type==='venture')delete check.dependsOn;
      return check;
    });
    return r;
  };

  const intent=['economics','investment','operations','strategy','evidence'].includes(b.intent)?b.intent:'review';
  const integrated=['strategy','linked'].find(ready);
  // Inputs that no standalone view accepts show that the integrated model was intended.
  const started=any('adoption','maxStores','periods','alternatives','factors','audit')||
    !b.stress&&any('opening','reserve','delay');
  const target=any('factors','audit')?'strategy':'linked';
  const direct=any('period','flows','operating');

  // Views to show if ready, and views whose gaps are worth asking about.
  let views=[intent],asks=[intent];
  if(intent==='economics')views=asks=['capacity'];
  if(intent==='evidence'){
    views=[integrated==='strategy'?'strategy':'venture'];
    asks=[started?'strategy':'venture'];
  }
  if(intent==='operations'){
    views=[integrated||'capacity'];
    asks=[started?target:'capacity'];
  }
  if(intent==='investment'&&!ready('investment')){
    views=integrated?[integrated]:[];
    asks=[integrated||started&&!direct?target:'investment'];
  }
  if(intent==='review'){
    views=integrated?[integrated]:['capacity','investment','venture'];
    asks=started?[target]:[];
    if(!integrated){
      if(any(...costs,'ordersPerStore','currentStores','demand','cash'))asks.push('capacity');
      // The integrated model shares the outlay and rate, so alone they do not ask for a second projection.
      if(direct||!started&&any('initial','rate'))asks.push('investment');
      if(!asks.length&&!has('checks'))asks=['venture','capacity'];
    }
  }
  const blocks=views.filter(ready).map(block);
  return {intent,primary:blocks[0]?.type??null,blocks,missing:Array.from(new Set(asks.flatMap(gaps)))};
}
