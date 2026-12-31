// Shared by the text fallback and the embedded renderer. Needs nothing else in scope.
// Rates the cited records only. It never adds sample sizes together or reads the current date.
function auditPlan(b){
  if(b?.audit===undefined||b.audit===null)return null;
  // Output order of issue codes in every list.
  const codes=['missing','duplicate','conflict','challenge','future','stale','small','unsampled','insufficient'];
  const text=v=>typeof v==='string'?v.trim():'';
  const list=v=>Array.isArray(v)?v.map(x=>x||{}):[];
  const whole=(v,least)=>Number.isInteger(v)&&v>=least;
  // UTC midnight, or null for anything but a real calendar day.
  const day=v=>{
    const s=text(v),ms=/^\d{4}-\d{2}-\d{2}$/.test(s)?Date.parse(s):NaN;
    return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s?ms:null;
  };
  // Index of the only match. An unknown or ambiguous name matches nothing.
  const find=(rows,key,name)=>{
    const hits=rows.flatMap((r,i)=>text(name)&&text(r[key])===text(name)?[i]:[]);
    return hits.length===1?hits[0]:null;
  };
  const checks=list(b.checks),factors=list(b.factors);
  const records=list(b.audit.records),reviews=list(b.audit.reviews),today=day(b.audit.asOf);
  const names=Array.from(new Set(records.map(r=>text(r.origin)).filter(Boolean)));
  const rows=checks.map(check=>{
    const at=find(reviews,'check',check.label),review=at===null?{}:reviews[at];
    const {minSample,maxAgeDays,minOrigins}=review;
    const cites=list(review.citations).map(c=>{
      const record=find(records,'id',c.id),r=record===null?{}:records[record];
      const origin=names.includes(text(r.origin))?names.indexOf(text(r.origin)):null;
      const stance=c.stance==='supports'||c.stance==='challenges'?c.stance:null;
      const made=day(r.date),age=today===null||made===null?null:(today-made)/86400000;
      // An unreadable date, sample or limit fails its test instead of passing unnoticed.
      const applies={
        future:age!==null&&age<0,
        stale:age===null||maxAgeDays!==undefined&&!(whole(maxAgeDays,0)&&age<=maxAgeDays),
        small:whole(minSample,1)&&whole(r.n,0)&&r.n<minSample,
        unsampled:minSample!==undefined&&!(whole(minSample,1)&&whole(r.n,0))
      };
      // Without a record, origin or stance there is nothing left to rate.
      const issues=origin===null||stance===null?['missing']:codes.filter(code=>applies[code]);
      return {record,origin,stance,age,issues};
    });
    const cited=cites.flatMap(c=>c.origin===null?[]:[c.origin]);
    const supports=cites.some(c=>c.stance==='supports'),challenges=cites.some(c=>c.stance==='challenges');
    // Copies from one origin earn one credit, however many of them pass.
    const eligible=new Set(cites.filter(c=>c.stance==='supports'&&!c.issues.length).map(c=>c.origin)).size;
    const required=whole(minOrigins,1)?minOrigins:1;
    const applies={
      missing:!cites.length,
      duplicate:new Set(cited).size<cited.length,
      conflict:supports&&challenges,
      challenge:challenges&&!supports,
      insufficient:eligible<required||minOrigins!==undefined&&!whole(minOrigins,1)
    };
    const issues=codes.filter(code=>applies[code]||cites.some(c=>c.issues.includes(code)));
    return {issues,cites,eligible,required};
  });
  const origins=names.map((id,o)=>{
    const uses=rows.flatMap((row,i)=>row.cites.some(c=>c.origin===o)?[i]:[]);
    const labels=uses.map(i=>text(checks[i].label));
    return {id,records:records.flatMap((r,i)=>text(r.origin)===id?[i]:[]),checks:uses,
      factors:factors.flatMap((f,i)=>list(f.refs).some(ref=>labels.includes(text(ref)))?[i]:[])};
  });
  // Repeated origins are worth showing but are not a fault on their own.
  const flagged=rows.flatMap((row,i)=>row.issues.some(code=>code!=='duplicate')?[i]:[]);
  return {rows,origins,flagged};
}
