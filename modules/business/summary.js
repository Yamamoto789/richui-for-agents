      const t=(tw,eng,cn=tw)=>en?eng:view.locale==='zh-Hans'?cn:tw;
      const status={ready:t('可進行下一項測試','Ready for the next test','可进行下一项测试'),
        verify:t('先查證再測試','Verify before testing','先查证再测试'),stop:t('暫停推進','Pause','暂停推进')};
      const labels={adoption:t('採用率 %','Adoption %','采用率 %'),maxStores:t('門市上限','Store limit','门店上限'),
        ordersPerStore:t('每店月單量','Monthly orders/store','每店月单量'),price:t('單價','Unit price','单价'),
        variableCost:t('每單變動成本','Variable cost/order','每单变动成本'),fixedCost:t('每月固定成本','Fixed cost/month'),
        opening:t('期初現金','Opening cash','期初现金'),reserve:t('準備金','Reserve','准备金'),
        initial:t('初始投資','Investment','初始投资'),rate:t('月折現率 %','Monthly discount %','月折现率 %'),
        delay:t('延遲收款月數','Months to collect','延迟收款月数'),periods:t('月數','Months','月数')};
      const issues={evidence:t('證據不足','Evidence gap','证据不足'),blocked:t('關鍵受阻','Blocked','关键受阻'),
        unknown:t('資料不足','Missing inputs','数据不足'),volume:t('未達損平','Below break-even','未达盈亏平衡'),
        margin:t('每單貢獻不足','Nonpositive margin','每单贡献不足'),reserve:t('低於準備金','Below reserve','低于准备金'),
        npv:t('淨現值不足','Nonpositive NPV','净现值不足'),recheck:t('需複查','Recheck','需复查')};
      const show=(data,label)=>{
        const r=linkedPlan(data,b);
        lines.push([label,status[r.decision],r.issues.map(k=>issues[k]).join(', '),b.currency||'USD'].filter(Boolean).join(' · '),
          t('可觸及 / 採用 / 服務 / 月單量','Reachable / adopted / served / monthly orders','可触及 / 采用 / 服务 / 月单量')+' · '+
          [r.reachable,r.adopted,r.stores,r.orders].map(n=>n??'—').join(' / '),
          t('損平單量 / 最低現金 / 缺口 / 期末應收 / NPV','Break-even orders / minimum cash / gap / pending / NPV','盈亏平衡单量 / 最低现金 / 缺口 / 期末应收 / NPV')+' · '+
          [r.capacity.orders,r.cash?.low,r.cash?.gap,r.cash?.pending,r.investment?.npv.toLocaleString('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2})].map(n=>n??'—').join(' / '));
        if(r.recheck.length)lines.push(t('複查','Recheck','复查')+' · '+r.recheck.map(i=>b.checks[i].label).join(', '));
        return r;
      };
      const plan=show(b,t('原始','Baseline'));
      lines.push(b.why,b.source,b.assumption,t('起始門市','Starting stores','初始门店')+' '+b.demand.base);
      for(const step of b.demand.steps)lines.push([step.label,step.rate==null?'—':step.rate+'%',step.source,step.assumption].filter(Boolean).join(' · '));
      lines.push(Object.keys(labels).map(k=>labels[k]+' '+b[k]).join(' · '));
      if(plan.cash){
        lines.push(t('月 / 收款 / 付款 / 餘額','Month / receipts / payments / balance','月 / 收款 / 付款 / 余额'));
        plan.cash.rows.forEach((r,i)=>lines.push([i+1,r.receipts,r.payments,r.balance].join(' / ')));
      }
      for(const c of b.checks)lines.push([c.label,c.method,c.status,c.critical?'critical':'',c.detail,c.source,c.assumption,c.action].filter(Boolean).join(' · '));
      for(const a of b.alternatives||[]){
        lines.push(a.reason,Object.entries(a.changes).map(([k,v])=>labels[k]+' '+v).join(' · '));
        show({...b,...a.changes},a.label);
      }
