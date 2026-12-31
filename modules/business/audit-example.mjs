import {strategyExample} from './strategy-example.mjs';

// Synthetic records. The slide repeats a ledger, while interviews use a different definition.
export function auditExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const doc=strategyExample(locale),b=doc.blocks[0];
  doc.title=t('到底有幾家續訂？','How many stores renewed?','到底有几家续订？');
  doc.description=t('模擬試點。核對訂單、簡報與訪談，再反查受影響的決策。',
    'Mock pilot. Compare orders, slides and interviews, then trace affected decisions.',
    '模拟试点。核对订单、简报与访谈，再反查受影响的决策。');
  const records=[],reviews=[];
  function cite(index,id,kind,locator,n,options={}){
    const {date='2026-06-30',origin=id,title=b.checks[index].source,note,stance='supports',...policy}=options;
    records.push({id,origin,title,kind,date,locator,...(n!=null&&{n}),...(note&&{note})});
    const check=b.checks[index].label;
    const review=reviews.find(r=>r.check===check);
    if(review)review.citations.push({id,stance});
    else reviews.push({check,citations:[{id,stance}],...policy});
  }
  cite(0,'pilot','order','A2:A21',20,{minSample:20});
  cite(1,'rota','document',t('早班表','AM roster','早班表'),null,{maxAgeDays:30});
  cite(2,'terms','finance','B2:B5',4,{minSample:4});
  cite(3,'quotes','document','C2:C3',2,{minSample:4});
  cite(4,'flour','document','§ 2',null,{date:'2026-03-01',maxAgeDays:90});
  cite(5,'dispatch','other',t('配送日誌 06','Dispatch log 06','配送日志 06'),null);
  cite(6,'ledger','order','D2:D5',4,{minSample:4,minOrigins:2,maxAgeDays:30,
    note:t('兩家有次月訂單。','Two placed repeat orders.','两家有次月订单。')});
  cite(6,'slides','document','p. 7',4,{origin:'ledger',title:t('模擬月報','Mock monthly deck','模拟月报'),
    note:t('引用同一份帳本。','Reuses the same ledger.','引用同一份账本。')});
  cite(6,'calls','interview',t('訪談 1–4','Calls 1–4','访谈 1–4'),4,{stance:'challenges',
    title:t('模擬回訪','Mock follow-up','模拟回访'),
    note:t('三家自述已續訂，第三家待核單。','Three reported renewal. Check the third order.','三家自述已续订，第三家待核单。')});
  cite(7,'costs','finance','F2:F6',null,{maxAgeDays:30});
  // The dispatch test and staffing assessment both refer to this roster.
  reviews[5].citations.push({id:'rota',stance:'supports'});
  b.audit={asOf:'2026-07-01',records,reviews};
  b.checks[6].action=t('核對第三家的訂單編號','Verify the third order ID','核对第三家的订单编号');
  b.factors.find(f=>f.axis==='moat').action=b.checks[6].action;
  return doc;
}
