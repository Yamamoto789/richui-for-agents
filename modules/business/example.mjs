// The records, terms and pilot are fictional. No private source material is distributed.
export function example(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  return {locale,theme:'consulting',title:t('第二條配送路線，現金夠用嗎？','Can we fund route two?','第二条配送路线，现金够用吗？'),
    description:t('烘焙坊模擬案例。試試月結，再看第一個月的準備金。','Mock bakery pilot. Try net 30.','烘焙坊模拟案例。试试月结，再看第一个月的准备金。'),
    blocks:[{type:'linked',currency:'USD',demand:{base:100,steps:[
      {label:t('配送範圍內','In range','配送范围内'),rate:40,source:t('模擬路線圖','Simulated route map','模拟路线图')},
      {label:t('可換供應商','Can switch','可换供应商'),rate:50,assumption:t('假設一半合約到期','Half of contracts expire','假设一半合同到期')}
    ]},adoption:20,maxStores:6,ordersPerStore:100,price:3,variableCost:1,fixedCost:600,
    opening:2000,reserve:500,initial:900,rate:1,delay:0,periods:6,
    source:t('合成門市名單與試點帳本','Synthetic store list and pilot ledger','合成门店名单与试点账本'),
    assumption:t('每月單量固定，期末未收款不計入淨現值。','Constant orders. Exclude uncollected invoices from NPV.','每月单量固定，期末未收款不计入净现值。'),
    alternatives:[
      {label:t('改月結','Net 30','改月结'),reason:t('當月先付成本，下月才收款。','Collect next month.','当月先付成本，下月才收款。'),changes:{delay:1}},
      {label:t('多接兩店','Add two stores','多接两店'),reason:t('假設採用率升到 30%，剛好用盡產能。','30% fills capacity.','假设采用率升到 30%，刚好用尽产能。'),changes:{adoption:30}}
    ],
    checks:[
      {label:t('競品替換','Switching','竞品替换'),method:'seven-domains',status:'supported',dependsOn:['demand','adoption','price'],
        detail:t('20 家中有 4 家照原價試訂。','Four of 20 tried the original price.','20 家中有 4 家按原价试订。'),
        source:t('模擬試單','Mock orders','模拟试单'),action:t('核對次月續訂','Check repeat orders','核对次月续订')},
      {label:t('人力','Staffing'),method:'timmons',status:'supported',dependsOn:['maxStores','ordersPerStore','adoption'],
        detail:t('每月最多配送 600 單。','Team tested up to 600 orders a month.','每月最多配送 600 单。'),
        source:t('模擬排班','Mock roster','模拟排班'),action:t('安排滿載試跑','Test full load','安排满载试跑')},
      {label:t('收款條件','Terms','收款条件'),method:'five-anchors',status:'supported',critical:true,dependsOn:['delay','opening','reserve'],
        detail:t('試單當月收現。','Pilot orders paid in the same month.','试单当月收现。'),
        source:t('模擬收據','Mock receipts','模拟收据'),action:t('確認到帳日期','Confirm settlement dates','确认到账日期')}
    ]}]};
}
