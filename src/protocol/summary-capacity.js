      const r=capacityPlan(b),unit=b.currency||'USD';
      const label=(tw,english,cn=tw)=>en?english:view.locale==='zh-Hans'?cn:tw;
      const field=(name,n)=>name+' '+(n??'—');
      lines.push([b.perspective,label('損益兩平','Break-even','盈亏平衡'),unit].filter(Boolean).join(' · '),
        [field(label('固定成本','Fixed cost'),b.fixedCost),field(label('每單售價','Price per order','每单售价'),b.price),
          field(label('每單變動成本','Variable cost per order','每单变动成本'),b.variableCost),
          field(label('每單貢獻','Margin per order','每单贡献'),r.margin)].join(' · '),
        [field(label('每店單量','Orders per store','每店单量'),b.ordersPerStore),field(label('現有門市','Current stores','现有门店'),b.currentStores)].join(' · '),
        [field(label('損平訂單量','Break-even orders','盈亏平衡订单量'),r.orders),field(label('所需門市','Required stores','所需门店'),r.stores),
          field(label('需新增','Additional stores','需新增'),r.gap)].join(' · '));
      if(r.issue==='margin')lines.push(label('售價須高於每單變動成本','Price must exceed variable cost','售价须高于每单变动成本'));
      if(r.issue==='volume')lines.push(label('缺少每店單量','Orders per store missing','缺少每店单量'));
      if(r.issue==='stores')lines.push(label('缺少現有門市數','Current store count missing','缺少现有门店数'));
      if(b.source)lines.push(label('來源','Source','来源')+' · '+b.source);
      if(b.assumption)lines.push(label('假設','Assumption','假设')+' · '+b.assumption);
      if(b.demand||b.cash){
        const {demand:d,cash:c}=projectionPlan(b);
        if(d){
          lines.push(field(label('市場推估 · 起始家數','Market estimate · Starting stores','市场预估 · 初始门店数'),b.demand.base));
          b.demand.steps.forEach((s,i)=>lines.push([s.label,(s.rate??'—')+'%',d.counts[i]??'—',
            s.source&&field(label('來源','Source','来源'),s.source),s.assumption&&field(label('假設','Assumption','假设'),s.assumption)].filter(v=>v!=null).join(' · ')));
          lines.push(field(label('預估損平門市缺口','Estimated store shortfall','预计盈亏平衡门店缺口'),d.shortfall));
        }
        if(c){
          const {opening,reserve,delay,months}=b.cash;
          lines.push([field(label('期初','Opening'),opening),field(label('準備金','Reserve','准备金'),reserve),
            field(label('收款延遲（月）','Collection delay (months)','收款延迟（月）'),delay)].join(' · '),
            label('月份 / 訂單 / 收款 / 付款 / 月末餘額','Month / Orders / Receipts / Payments / Closing balance','月份 / 订单 / 收款 / 付款 / 月末余额'));
          c.rows.forEach((r,i)=>{
            const m=months[i];
            lines.push([m.label,m.orders,r.receipts,r.payments,r.balance].join(' / '));
            if(m.extraIn||m.extraOut)lines.push(field(label('其他收款','Other receipts'),m.extraIn??0)+' · '+field(label('其他付款','Other payments'),m.extraOut??0));
          });
          lines.push([field(label('最低月末餘額','Lowest closing balance','最低月末余额'),c.low),
            field(label('準備金缺口','Reserve shortfall','准备金缺口'),c.gap),
            field(label('首次低於準備金','First month below reserve','首次低于准备金'),months[c.first]?.label??label('無','None','无')),
            field(label('期末未收款','Uncollected','期末未收款'),c.pending)].join(' · '));
        }
      }
