// Shared by the text fallback and the embedded renderer. Needs nothing else in scope.
// Compares observed figures across documents. Matching figures are consistent, not proven.
function crossPlan(b,review){
  // Strongest first. This is what a citation declares, never proof that money was received.
  const kinds=['payment','contract','intent','interview','forecast','claim'];
  // With a field issue the block differs from the quote. The quoted figure itself still counts.
  const usable=['field','unverified','duplicate'];
  const list=v=>Array.isArray(v)?v.map(x=>x||{}):[];
  const named=v=>typeof v==='string'&&v.trim()!=='';
  const citations=list(b?.citations),rows=list(review?.rows),flagged=Array.isArray(review?.flagged)?review.flagged:[];
  const matches=new Map();
  citations.forEach((c,i)=>{
    // A citation without a review row was never checked, so it is not compared.
    const issues=rows[i]?.issues;
    if(!Array.isArray(issues)||!issues.every(code=>usable.includes(code)))return;
    if(flagged.includes(i)&&!issues.includes('field'))return;
    if(c.basis!=='observed'||!Number.isFinite(c.value))return;
    // Names match exactly. Without all three there is no safe comparison.
    const names=[c.metric,c.scope,c.unit];
    if(!names.every(named))return;
    const key=JSON.stringify(names);
    if(!matches.has(key))matches.set(key,[]);
    matches.get(key).push(i);
  });
  const groups=Array.from(matches.values(),indices=>{
    const cited=indices.map(i=>citations[i]),{metric,scope,unit}=cited[0];
    const values=Array.from(new Set(cited.map(c=>c.value)));
    // Collapse whitespace like sourcePlan, so both count the same origins.
    const origins=new Set(cited.filter(c=>named(c.origin)).map(c=>c.origin.replace(/\s+/g,' ').trim())).size;
    const strongest=kinds.find(kind=>cited.some(c=>c.kind===kind))||'claim';
    // One origin can contradict itself. It still counts once.
    return {metric,scope,unit,indices,origins,conflict:values.length>1,values,strongest};
  });
  const conflicts=groups.flatMap(g=>g.conflict?g.indices:[]).sort((x,y)=>x-y);
  const blocked=Array.from(new Set(conflicts.map(i=>citations[i].field).filter(named)));
  return {groups,conflicts,blocked};
}
