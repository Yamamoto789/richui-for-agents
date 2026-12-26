// Editorial summaries refer to the original example, never a user's live filter.
function brief(key,view){
  const base=t('Baseline','原始情境','原始情景');
  const source=t('Source · RichUI simulated data','來源 · RichUI 模擬資料','来源 · RichUI 模拟数据');
  const settings={
    products:['01',t('The shirt leads revenue, but the tote attracts nearly twice as many orders','襯衫營收居首，帆布袋訂單數卻接近兩倍','衬衫营收居首，帆布袋订单数却接近两倍'),
      [[t('Shirt revenue','襯衫營收','衬衫营收'),'US$3,927'],[t('Shirt orders','襯衫訂單','衬衫订单'),'21'],[t('Tote orders','帆布袋訂單','帆布袋订单'),'41']],
      view.description],
    finance:['02',t('The portfolio gained 17% over 25 observations despite a 10% drawdown','投資組合一度回撤 10%，全期仍累計上漲 17%','投资组合一度回撤 10%，全期仍累计上涨 17%'),
      [],t('D1–D25 · USD · No deposits or withdrawals','D1–D25 · 美元 · 期間無出入金','D1–D25 · 美元 · 期间无出入金')],
    comparison:['03',t('At Harbour, the highest nightly rate gives the lowest two-night total','Harbour 每晚房價最高的平台，兩晚含稅總價反而最低','Harbour 每晚房价最高的平台，两晚含税总价反而最低'),
      [['Stay A','US$288'],['Stay B','US$268'],['Stay C','US$292']],
      t('Harbour · Two adults, two nights, taxes and fees included','Harbour · 兩人兩晚，含稅費','Harbour · 两人两晚，含税费')],
    decision:['04',t('Garden leads on a balance of price, distance and guest ratings','綜合價格、距離與評分，Garden 以 69.8 分領先','综合价格、距离与评分，Garden 以 69.8 分领先'),
      [['Harbour','40.0'],['Central','42.0'],['Garden','69.8']],
      t('Hotels · Price 40%, distance 30%, rating 30% · Scores out of 100','飯店 · 價格 40%、距離 30%、評分 30% · 滿分 100','酒店 · 价格 40%、距离 30%、评分 30% · 满分 100')]
  };
  const info=settings[key];if(!info)return;
  const [id,title,metrics,basis]=info;
  view.title=key==='decision'?t('Starting weights · ','初始權重下 · ','初始权重下 · ')+title:title;
  view.description=base+'   /   '+basis;
  if(key==='products'){
    view.blocks[0].title=t('Revenue by product, top five · USD','前五款商品營收 · 美元','前五款商品营收 · 美元');
    view.blocks[1].title=t('Orders and revenue by product','各品項訂單與營收','各品项订单与营收');
  }
  if(key==='finance')view.blocks[0].title=t('Performance over the selected period','所選區間表現','所选区间表现');
  if(metrics.length)view.blocks.unshift({type:'cards',items:metrics.map(([title,value],i)=>({title,value,emphasis:i==={products:0,comparison:1,decision:2}[key]}))});
  const caption=t('Exhibit','圖表','图表')+' '+id+'    /    '+stories[key][0];
  return {caption,source:source+'   ·   '+basis};
}
