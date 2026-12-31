import {sourceExample} from './source-example.mjs';

export function challengeExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const doc=sourceExample(locale),b=doc.blocks[0];
  doc.title=t('烘焙坊能達到月營收 USD 6,000 嗎？','Can the bakery reach USD 6,000 a month?','烘焙坊能达到月营收 USD 6,000 吗？');
  doc.description=t('合成案例。核對帳本、簡報和收款報表。','Synthetic case. Compare ledger, slides and receipts.','合成案例。核对账本、简报和收款报表。');
  b.goal={revenue:6000,ordersPerCustomer:2,leads:1000,conversion:20,capacity:400,cashAvailable:4400};
  const [price,orders]=b.citations;
  const scope=t('五月試點 · 已付款','May pilot · paid','五月试点 · 已付款');
  Object.assign(orders,{scope,metric:orders.label,kind:'payment'});
  Object.assign(price,{scope,metric:price.label,kind:'payment'});
  b.citations=[
    orders,
    {...orders,doc:'Pilot slides',page:3,origin:'sales-report',kind:'claim',value:210,quote:'The May pilot recorded 210 paid orders.'},
    price,
    {...price,doc:'Settlement',page:2,origin:'bank',quote:'For each paid order we received USD 12.'},
    ...b.citations.slice(2,4),
    ...[
      ['revenue',1,'USD 6,000','USD',t('月營收目標','Monthly target','月营收目标')],
      ['capacity',1,'The kitchen can handle 400 orders per month at current staffing.','orders',t('月產能','Monthly capacity','月产能')],
      ['leads',2,'1,000 leads','leads',t('潛在客戶','Leads','潜在客户')],
      ['conversion',2,'Management expects a 20% conversion rate.','%',t('轉換率','Conversion','转化率')],
      ['ordersPerCustomer',2,'Each converted buyer is assumed to place 2 orders per month.','orders',t('每客單量','Orders per buyer','每客单量')]
    ].map(([goalField,page,quote,unit,label])=>({goalField,page,quote,unit,label,value:b.goal[goalField],
      origin:'sales-report',doc:'Pilot slides',kind:'forecast',basis:goalField==='revenue'?'target':'assumption'})),
    {goalField:'cashAvailable',page:1,quote:'USD 4,400',unit:'USD',label:t('可用資金','Available cash','可用资金'),value:4400,
      origin:'bank',doc:'Settlement',kind:'payment',basis:'observed'}
  ];
  return doc;
}
