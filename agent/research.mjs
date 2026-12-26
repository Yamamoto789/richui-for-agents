// Keep the same figures, assumptions and chart order in all three examples.
export function researchExample(view,lang){
  if(lang==='zh-Hant')return view;
  const en=lang==='en';
  view.locale=lang;
  view.eyebrow=en?'2026 Q4  /  Sales research · Simulated figures · USD thousands':'2026 Q4　／　销售研究　·　模拟数据　·　千美元';
  view.title=en?'Revenue grew 20%, but each extra dollar added only 30 cents in gross profit':'营收环比增长 20%，每新增 1 美元营收带来约 30 美分毛利';
  view.description=en?'Q4 revenue reached $1.152 million and gross profit reached $451,800. Marketplace margin fell from 25% to 15%.':'第四季度营收 115.2 万美元，毛利 45.18 万美元。平台毛利率从 25% 降至 15%，拖累整体毛利率。';
  view.footnote=en?'Simulated data. Q3 revenue was $960k and gross profit was $394.5k. Direct combines web and stores. Scenario profit equals revenue times margin. Forecast bounds are illustrative, with no assigned probabilities.':'模拟数据。第三季度营收 960，毛利 394.5。自营含官网与门店。情景毛利＝营收 × 毛利率。预测区间仅为示例，未估计概率。';
  const titles=en?[
    'Revenue rose every month · Q4 mix at right',
    'A $14.7k marketplace decline offset part of the $72k gain in direct gross profit',
    'Marketplace gross profit by revenue and margin · Q3 baseline 52.5',
    'Monthly revenue mix in Q4',
    'Direct and marketplace revenue',
    'Monthly gross profit on a shared scale',
    'Revenue vs. margin · Bubble area represents gross profit',
    'Q1 scenario · Revenue rises $10k per month as the range widens'
  ]:[
    '月营收逐月攀升，右列为第四季度渠道构成','自营渠道新增 7.2 万美元毛利，平台抵消其中两成',
    '平台毛利测算 ｜ 行为营收，列为毛利率，基准为上季度 52.5','第四季度每月营收构成',
    '自营与平台营收走势','各渠道月毛利使用相同刻度','营收与毛利率的关系，面积代表毛利',
    '明年首季度营收情景，假设每月增加 10，区间逐月放宽'
  ];
  const names=new Map(['官網','門市','電商平台','自營','平台','第三季','自營增量','平台增量'].map((name,i)=>[name,
    (en?['Web','Stores','Marketplace','Direct','Marketplace','Q3','Direct','Marketplace']:['官网','门店','电商平台','自营','平台','第三季度','自营增量','平台增量'])[i]]));
  view.blocks.forEach((b,i)=>{
    b.title='0'+(i+1)+'　'+titles[i];
    for(const key of ['unit','xUnit'])if(en&&b[key]===' 千美元')b[key]=' USD k';
    b.labels=b.labels.map(l=>names.get(l)??(en&&l.endsWith('月')?'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[parseInt(l)-1]:l));
    for(const s of b.breakdown||b.series||[])s.name=names.get(s.name)??s.name;
  });
  return view;
}
