export function stressExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  return {locale,title:t('訂閱制烘焙坊的現金壓力','Can the bakery fund subscriptions?','订阅制烘焙坊的现金压力'),
    description:t('合成案例。每位活躍客戶每月一單，先付成本，再按帳期收款。','Synthetic example. One order per active buyer per month. Costs are paid immediately.','合成案例。每位活跃客户每月一单，先付成本，再按账期收款。'),
    blocks:[{type:'brief',currency:'USD',source:t('合成營運預算','Synthetic budget','合成运营预算'),
      price:36,variableCost:16,fixedCost:2250,opening:8500,reserve:1500,delay:0,
      stress:{months:12,customers:150,leads:200,conversion:15,churn:8,elasticity:1.5,capacity:320,cac:22,
        cases:[
          {label:t('收款放慢與成本上升','Late payments and higher costs','收款放慢与成本上升'),
            changes:{delay:2,variableCost:19,cac:30,churn:12}},
          {label:t('漲價 20%','Price up 20%','涨价 20%'),changes:{price:43.2}},
          {label:t('續訂改善與擴產','Higher retention and capacity','续订改善与扩产'),changes:{churn:4,capacity:420,fixedCost:2800}},
          {label:t('獲客減速','Slower acquisition','获客减速'),changes:{leads:120,conversion:10,cac:34}}
        ]}}]};
}
