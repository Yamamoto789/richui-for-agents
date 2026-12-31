      const report=briefReport(b,view.locale);
      lines.push(report.intent,report.headline,...report.findings,...report.questions);
      for(const a of report.priorities)lines.push([a.label+' ('+a.count+')',a.owner,a.action].join(' · '));
      if(report.stress){
        const x=report.stress,cn=view.locale==='zh-Hans',t=(tw,eng,zh=tw)=>en?eng:cn?zh:tw;
        const money=n=>x.currency+' '+n.toLocaleString('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2});
        lines.push(t('現金壓力測試','Cash stress test','现金压力测试')+' · '+x.months+t(' 個月',' months',' 个月'));
        for(const c of [{label:t('基準','Baseline','基准'),changes:{}},...x.cases]){
          const {plan,limits,drivers,lowMonth}=stressReview(x,c.changes,view.locale);
          const month=n=>n===null?t('期內未發生','None in horizon','期内未发生'):n===0?'T0':'M'+n;
          lines.push([c.label,t('期末','Close')+' '+money(plan.endCash),t('最低','Low')+' '+money(plan.minCash)+' ('+month(lowMonth)+')',
            t('應收','Receivables','应收')+' '+money(plan.receivables),t('首次虧損','First loss','首次亏损')+' '+month(plan.firstLoss),
            t('低於準備金','Below reserve','低于准备金')+' '+month(plan.firstBreach),
            t('現金轉負','Negative cash','现金转负')+' '+month(plan.firstDeficit)].join(' · '),
            [t('留存率','Retention')+' '+plan.retention+'%',t('有效轉換率','Effective conversion','有效转化率')+' '+plan.conversion.toLocaleString('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2})+'%',
              'LTV '+(plan.ltv===null?'—':money(plan.ltv)),'LTV / CAC '+(plan.ltvCac===null?'—':plan.ltvCac.toLocaleString('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2})),
              t('月均耗現','Mean burn','月均耗现')+' '+money(plan.burn)].join(' · '),
            ...drivers.map(d=>d.label+' '+c.changes[d.key]+' · Δ '+money(d.delta)),...limits);
        }
      }
      if(report.lens){
        const lens=report.lens,cn=view.locale==='zh-Hans';
        for(const g of lens.groups)lines.push([g.metric,g.scope,g.values.join(' / ')+' '+g.unit,
          (en?'Origins':cn?'来源':'來源')+' '+g.origins,g.strongest].join(' · '));
        if(lens.assumptions)lines.push(lens.assumptions);
        for(const m of lens.metrics)lines.push(m.label+' · '+m.value);
        if(lens.stress)lines.push(en?'Price-only scenario':cn?'仅调整单价':'僅調整單價',lens.stress.assumptions,
          ...lens.stress.metrics.map(m=>m.label+' · '+m.value),...lens.stress.investor);
        lines.push(en?'Management':cn?'管理层':'管理層',...lens.management,en?'Investor':cn?'投资人':'投資人',...lens.investor);
      }
      if(report.sources){
        const basis=en?['Observation','Assumption','Target','Unknown']:
          view.locale==='zh-Hans'?['观察记录','假设','目标','未知']:['觀察紀錄','假設','目標','未知'];
        for(const [i,c] of b.citations.entries()){
          const parts=[c.label,basis[['observed','assumption','target','unknown'].indexOf(c.basis)],c.doc+' p. '+c.page,c.origin,c.quote];
          if(c.metric)parts.push(c.metric,c.scope,c.kind||'claim');
          if(c.value!==undefined)parts.push(c.value+' '+c.unit);
          if(c.stressField)parts.push('stress.'+c.stressField+' = '+(b.stress[c.stressField]??'—'));
          if(c.goalField)parts.push('goal.'+c.goalField+' = '+(b.goal[c.goalField]??'—'));
          if(c.field)parts.push(c.field+' = '+(b[c.field]??'—'));
          parts.push(...report.sources.rows[i].issues);
          lines.push(parts.join(' · '));
        }
      }
      for(const {block,label,reason} of report.models){
        lines.push(label+' · '+reason,summary({locale:view.locale,blocks:[block]},true));
      }
