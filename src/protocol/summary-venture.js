      const tr=(tw,eng,cn=tw)=>en?eng:view.locale==='zh-Hans'?cn:tw;
      const v=venturePlan(b),state={stop:tr('暫停推進','Pause','暂停推进'),verify:tr('先補證據','Verify gaps','先补证据'),
        ready:tr('可進行下一項測試','Ready to test','可进行下一项测试'),supported:tr('有佐證','Supported','有佐证'),unknown:tr('待確認','Unknown','待确认'),blocked:tr('受阻','Blocked')};
      lines.push([b.perspective,state[v.decision],tr('缺口','Gaps')+' '+v.gaps+'/'+b.checks.length,b.why].filter(Boolean).join(' · '));
      for(const c of b.checks)lines.push([c.method,c.label,c.critical&&tr('關鍵','Critical','关键'),state[c.status],c.detail,
        c.source&&tr('來源','Source','来源')+' · '+c.source,c.assumption&&tr('假設','Assumption','假设')+' · '+c.assumption,
        tr('下一項測試','Next test','下一项测试')+' · '+c.action].filter(Boolean).join(' · '));
