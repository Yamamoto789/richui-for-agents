import {auditExample} from './audit-example.mjs';

// All examples use the same entry point. No caller selects a renderer.
export function briefExample(locale='zh-Hant'){
  const doc=auditExample(locale);
  doc.title=locale==='en'?'Bakery expansion review':locale==='zh-Hans'?'烘焙坊扩张审查':'烘焙坊擴張審查';
  doc.description=locale==='en'?'Synthetic pilot · USD':locale==='zh-Hans'?'模拟试点 · USD':'模擬試點 · USD';
  doc.blocks[0].type='brief';
  delete doc.theme;
  return doc;
}

export function mixedExample(locale='zh-Hant'){
  const doc=briefExample(locale),b=doc.blocks[0];
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  doc.title=t('試點能回收投資嗎？','Can the pilot pay back?','试点能收回投资吗？');
  // The cash series is independently supplied, not derived from the unit economics.
  doc.blocks=[{type:'brief',price:b.price,variableCost:b.variableCost,fixedCost:b.fixedCost,
    initial:900,rate:1,period:t('月','month'),flows:[200,200,200,200,200,200],source:b.source,
    assumption:t('現金流為獨立預測。','Cash flows are a separate forecast.','现金流为独立预测。'),
    checks:[{method:'seven-domains',label:t('續訂意願','Renewal intent','续订意愿'),status:'unknown',
      detail:t('只有首月試單。','First-month orders only.','只有首月试单。'),
      action:t('核對次月實際續訂單','Check second-month renewals','核对次月实际续订单')}]}];
  return doc;
}

export function partialExample(locale='zh-Hant'){
  const doc=mixedExample(locale);
  doc.title=locale==='en'?'What is missing?':locale==='zh-Hans'?'试点还缺哪些资料？':'試點還缺哪些資料？';
  const {price,variableCost,checks,source}=doc.blocks[0];
  doc.blocks=[{type:'brief',price,variableCost,checks,source}];
  return doc;
}
