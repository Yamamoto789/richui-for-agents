      const l=investmentLabels((tw,eng,cn=tw)=>en?eng:view.locale==='zh-Hans'?cn:tw),p=appraise(b);
      const fmt=v=>Number(v.toLocaleString('en',{useGrouping:false,maximumFractionDigits:2}));
      lines.push([b.perspective,'DCF',b.currency||'USD',b.period,b.why].filter(Boolean).join(' · '),
        ['initial','rate',...b.operating?['revenue','growth','margin','overhead']:[]].map(k=>l[k]+' '+(b[k]??b.operating[k])).join(' · '),
        'NPV '+fmt(p.npv)+' · IRR '+(p.irrIssue?l[p.irrIssue]:fmt(p.irr)+'%'),
        l.payback+' '+(p.payback===null?l.unpaid:fmt(p.payback))+' · '+l.funding+' '+p.funding,
        [b.period,l.flow,l.pv].join(' / '));
      p.flows.forEach((f,i)=>lines.push([i+1,f,fmt(p.discounted[i])].join(' / ')));
      lines.push(l.source+' · '+b.source,b.assumption&&l.assumption+' · '+b.assumption);
