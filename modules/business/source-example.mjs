// Entirely synthetic. Quotes are from the three-page Harbor Bakery evaluation memo.
export function sourceExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const doc='Harbor Bakery',origin='pilot-ledger';
  return {locale,title:t('烘焙坊的擴張依據','Bakery expansion evidence','烘焙坊的扩张依据'),
    description:t('合成案例。對照報價、訂單和預算。','Synthetic case. Check the quote, orders and budget.','合成案例。对照报价、订单和预算。'),
    blocks:[{type:'brief',price:12,variableCost:7,fixedCost:1500,currency:'USD',source:doc,
      checks:[{label:t('付費續訂','Paid renewals','付费续订'),method:'quick-screen',status:'unknown',
        detail:t('只有試點訂單，還缺續訂紀錄。','Pilot orders only. Renewals are unconfirmed.','只有试点订单，还缺续订记录。'),
        action:t('核對下一期的實收款','Check next-period receipts','核对下期实收款')}],
      citations:[
        {doc,origin,page:1,label:t('實收單價','Realized price','实收单价'),basis:'observed',quote:'The pilot price was USD 12 per order.',field:'price',value:12,unit:'USD'},
        {doc,origin,page:1,label:t('試點單量','Pilot volume','试点单量'),basis:'observed',quote:'The ledger shows 180 paid orders.',value:180,unit:'orders'},
        {doc,origin:'supplier',page:2,label:t('每單變動成本','Variable cost','每单变动成本'),basis:'assumption',quote:'Variable cost is estimated at USD 7 per order.',field:'variableCost',value:7,unit:'USD'},
        {doc,origin:'budget',page:2,label:t('月固定成本','Monthly fixed cost','月固定成本'),basis:'assumption',quote:'Monthly fixed cost is budgeted at USD 1,500.',field:'fixedCost',value:1500,unit:'USD'},
        {doc,origin:'board',page:3,label:t('下月目標','Next-month target','下月目标'),basis:'target',quote:'The target is 350 orders next month.',value:350,unit:'orders'},
        {doc,origin:'board',page:3,label:t('續訂狀態','Renewal status','续订状态'),basis:'unknown',quote:'Renewals have not been confirmed.'}
      ]}]};
}
