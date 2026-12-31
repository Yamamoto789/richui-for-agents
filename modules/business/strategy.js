// Shared by the text fallback and the embedded renderer. Needs linkedPlan in the same scope.
// Rates evidence only. It never scores a framework or fills in a missing axis.
function strategyPlan(b,original=b){
  // Most urgent first. The first state that applies to a factor wins.
  const states=['blocked','unknown','recheck','missed','supported'];
  const frameworks=strategyFrameworks();
  const text=v=>typeof v==='string'?v.trim():'';
  const target=m=>{
    if(m===undefined)return 'none';
    if(!text(m?.source)||!Number.isFinite(m.current)||!Number.isFinite(m.target))return 'unknown';
    if(m.direction==='at-least')return m.current>=m.target?'met':'missed';
    if(m.direction==='at-most')return m.current<=m.target?'met':'missed';
    return 'unknown';
  };
  const assess=(block,plan)=>{
    const audit=block?.audit?auditPlan(block):null;
    const checks=Array.isArray(block?.checks)?block.checks.map(c=>c||{}):[];
    const factors=Array.isArray(block?.factors)?block.factors.map(f=>f||{}):[];
    const rows=factors.map(f=>{
      // A label that matches no check is a gap, even next to supported evidence.
      const found=(Array.isArray(f.refs)?f.refs:[]).map(ref=>
        checks.flatMap((c,i)=>text(ref)&&text(c.label)===text(ref)?[i]:[]));
      const refs=Array.from(new Set(found.flat())),metric=target(f.metric);
      const applies={
        blocked:refs.some(i=>checks[i].status==='blocked'),
        unknown:refs.some(i=>audit?.flagged.includes(i))||!found.length||found.some(m=>!m.length)||metric==='unknown'||
          refs.some(i=>checks[i].status!=='supported'||!text(checks[i].source)),
        recheck:refs.some(i=>plan.recheck.includes(i)),
        missed:metric==='missed',
        supported:true
      };
      return {state:states.find(state=>applies[state]),refs,metric};
    });
    const supplied=new Set(factors.map(f=>f.axis));
    const groups=frameworks.map(([id,axes])=>{
      const missing=axes.filter(axis=>!supplied.has(axis));
      return {id,covered:axes.length-missing.length,total:axes.length,missing};
    });
    // Critical factors lead within the same state. Ties keep the input order.
    const rank=i=>states.indexOf(rows[i].state)*2+(factors[i].critical?0:1);
    const priority=rows.flatMap((r,i)=>r.state==='supported'?[]:[i]).sort((x,y)=>rank(x)-rank(y));
    const stop=plan.decision==='stop'||rows.some((r,i)=>r.state==='blocked'&&factors[i].critical);
    const verify=audit?.flagged.length||plan.decision!=='ready'||priority.length>0||groups.some(g=>g.missing.length>0);
    return {...(audit&&{audit}),plan,decision:stop?'stop':verify?'verify':'ready',rows,groups,priority};
  };
  const now=assess(b,linkedPlan(b,original)),before=b===original?now:assess(original,linkedPlan(original));
  // A what-if can lower the baseline decision but never raise it. New evidence needs a new baseline.
  const decision=['stop','verify','ready'].find(d=>d===now.decision||d===before.decision);
  return {...now,decision};
}
