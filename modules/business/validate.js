    if(b.type==='venture')check(!b.checks.some(c=>c.dependsOn),p+' dependsOn requires linked or strategy');
    if(b.type==='linked'||b.type==='strategy'){
      const distinct=rows=>new Set(rows.map(c=>c.label.trim())).size===rows.length;
      check(distinct(b.checks)&&distinct(b.demand.steps)&&distinct(b.alternatives||[]),p+' use distinct labels in each list');
      for(const c of b.checks){
        check(c.status==='unknown'||c.source,p+' evidence requires a source');
        if(c.dependsOn)check(new Set(c.dependsOn).size===c.dependsOn.length,p+' repeated dependency');
      }
      for(const step of b.demand.steps){
        if(step.rate===undefined)continue;
        check(step.source||step.assumption,p+' explain each demand rate');
        check(step.rate>=0&&step.rate<=100&&Math.round(step.rate*100)/100===step.rate,p+' invalid demand rate');
      }
      function scenario(plan){
        for(const key of linkedKeys){
          const v=plan[key],s=linkedFields[key];
          check(v>=s.minimum&&v<=s.maximum&&Math.round(v*100)/100===v,p+' invalid '+key);
        }
        const result=linkedPlan(plan);
        check(result.reachable===null||result.orders!==null,p+' exceeds one million orders per month');
        check(!result.flows||result.investment,p+' monthly flow exceeds investment limit');
      }
      scenario(b);
      for(const a of b.alternatives||[]){
        check(Object.keys(a.changes).some(k=>a.changes[k]!==b[k]),p+' alternative must change an input');
        scenario({...b,...a.changes});
      }
    }
    if(b.type==='strategy'||(b.type==='brief'&&b.factors)){
      const labels=new Set((b.checks||[]).map(c=>c.label));
      check(new Set(b.factors.map(f=>f.label.trim())).size===b.factors.length,p+' use distinct factor labels');
      for(const [j,f] of b.factors.entries()){
        const path=p+'.factors['+j+']';
        check(new Set(f.refs).size===f.refs.length&&(!b.checks||f.refs.every(k=>labels.has(k))),path+' reference distinct check labels exactly');
        if(f.metric){
          const m=f.metric;
          check(Math.abs(m.target)<=1e12&&(m.current===undefined||Math.abs(m.current)<=1e12),path+' metric outside range');
          check(m.current===undefined||m.source,path+' observed metric requires source');
        }
      }
    }
    if((b.type==='strategy'||b.type==='brief')&&b.audit){
      const {asOf,records,reviews}=b.audit,known=new Set((b.checks||[]).map(c=>c.label));
      const isDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&
        new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
      const key=s=>s.trim()===s&&s.normalize('NFC')===s;
      const ids=new Set(),seen=new Set();
      check(isDay(asOf),p+'.audit.asOf expected YYYY-MM-DD');
      for(const r of records){
        check(key(r.id)&&key(r.origin)&&!ids.has(r.id),p+'.audit expected unique record ids and unpadded keys');
        check(isDay(r.date),p+'.audit invalid record date');
        ids.add(r.id);
      }
      for(const review of reviews){
        check((!b.checks||known.has(review.check))&&!seen.has(review.check),p+'.audit review must name one distinct check');
        seen.add(review.check);
        const cited=new Set();
        for(const citation of review.citations){
          check(ids.has(citation.id)&&!cited.has(citation.id),p+'.audit reference each known record once per check');
          cited.add(citation.id);
        }
      }
    }
