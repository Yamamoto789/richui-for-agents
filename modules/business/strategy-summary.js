      const t=(tw,eng,cn=tw)=>en?eng:view.locale==='zh-Hans'?cn:tw;
      const label=key=>strategyLabel(key,view.locale);
      const states={stop:t('暫停推進','Pause','暂停推进'),verify:t('先查證','Verify first','先查证'),
        ready:t('可進行下一項測試','Ready for the next test','可进行下一项测试'),
        supported:t('有佐證','Supported','有佐证'),unknown:t('待確認','Unknown','待确认'),
        blocked:t('受阻','Blocked'),recheck:t('需複查','Recheck','需复查'),missed:t('未達標','Target missed','未达标'),
        met:t('已達標','Target met','已达标')};
      const show=(data,name)=>{
        const result=strategyPlan(data,b),plan=result.plan;
        lines.push([name,states[result.decision],b.currency||'USD',t('月單量','Orders/month','月单量')+' '+(plan.orders??'—'),
          t('準備金缺口','Reserve gap','准备金缺口')+' '+(plan.cash?.gap??'—'),'NPV '+(plan.investment?.npv.toLocaleString('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2})??'—')].join(' · '));
        if(plan.recheck.length)lines.push(states.recheck+' · '+plan.recheck.map(i=>b.checks[i].label).join(' / '));
        if(result.priority.length)lines.push(t('優先處理','First action','优先处理')+' · '+b.factors[result.priority[0]].action);
        return result;
      };
      const result=show(b,t('原始','Baseline'));
      lines.push(b.why,b.source,b.assumption);
      for(const a of b.alternatives||[]){
        show({...b,...a.changes},a.label);
        lines.push(a.reason+' · '+Object.entries(a.changes).map(([k,v])=>k+' '+v).join(' / '));
      }
      if(result.audit){
        const {rows,origins,flagged}=result.audit;
        const term=key=>auditLabel(key,view.locale);
        lines.push([t('證據查核','Evidence audit','证据核查'),b.audit.asOf,
          t('待核','Flagged','待核')+' '+flagged.length+' / '+rows.length].join(' · '));
        // Put flagged claims and their source locations before the long framework listing.
        const sequence=flagged.concat(rows.flatMap((r,j)=>flagged.includes(j)?[]:[j]));
        for(const j of sequence){
          const row=rows[j],c=b.checks[j],rule=b.audit.reviews.find(x=>x.check===c.label);
          lines.push([c.label,c.status==='supported'&&flagged.includes(j)?states.unknown:states[c.status],
            t('有效支持來源','Valid supporting origins','有效支持来源')+' '+row.eligible+'/'+row.required,
            rule?.minSample!=null&&'n ≥ '+rule.minSample,
            rule?.maxAgeDays!=null&&t('天數上限','Max days','天数上限')+' '+rule.maxAgeDays,
            ...row.issues.map(term)].filter(Boolean).join(' · '),c.detail,c.source,c.assumption,c.action);
          for(const cite of row.cites){
            const r=b.audit.records[cite.record];
            lines.push([term(cite.stance),r.title,term(r.kind),r.id,r.origin,r.locator,r.date,
              r.n!=null&&'n = '+r.n,r.note,...cite.issues.map(term)].filter(Boolean).join(' · '));
          }
        }
        for(const o of origins)if(o.checks.length)lines.push([o.id,o.checks.map(j=>b.checks[j].label).join(' / '),
          o.factors.map(i=>b.factors[i].label).join(' / ')].filter(Boolean).join(' → '));
      }
      for(const g of result.groups)lines.push([label(g.id),g.covered+'/'+g.total,
        g.missing.length?t('未涵蓋','Missing','未覆盖')+' '+g.missing.map(label).join(' / '):''].filter(Boolean).join(' · '));
      for(const [i,f] of b.factors.entries()){
        const r=result.rows[i],m=f.metric;
        lines.push([label(f.axis),f.label,states[r.state],f.critical&&t('關鍵','Critical','关键'),f.claim].filter(Boolean).join(' · '),
          f.refs.join(' / '),[f.owner,f.action,f.due].filter(Boolean).join(' · '));
        if(m)lines.push([m.label,states[r.metric],t('實測','Observed','实测')+' '+(m.current??'—'),
          (m.direction==='at-least'?'≥ ':'≤ ')+m.target+' '+m.unit,m.source].filter(Boolean).join(' · '));
      }
      if(!result.audit)for(const c of b.checks)lines.push([c.label,states[c.status],c.detail,c.source,c.assumption,c.action].filter(Boolean).join(' · '));
