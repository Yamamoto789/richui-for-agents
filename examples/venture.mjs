// All amounts, interviews and pilot records are fictional.
export function ventureExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  return {locale,title:t('要加開第二條配送路線嗎？','Should we add a second delivery route?','要增开第二条配送路线吗？'),
    description:t('烘焙坊試點 · 模擬資料。先檢查接單條件，再把現金貢獻率從 35% 調到 40%。','Bakery pilot · Synthetic data. Check the launch constraints, then change cash margin from 35% to 40%.','烘焙坊试点 · 模拟数据。先检查接单条件，再把现金贡献率从 35% 调到 40%。'),
    blocks:[
      {type:'venture',perspective:t('機會審查','Venture review','机会审查'),
        why:t('先驗證續約和準時交付，避免把試用當成常態需求。','Check renewal and reliability before counting trials as recurring demand.','先验证续约和准时交付，避免把试用当成常态需求。'),
        checks:[
          {method:'quick-screen',critical:true,status:'blocked',label:t('準時交付','On-time delivery','准时交付'),
            detail:t('20 趟中有 17 趟準時，低於 95% 的試點門檻。','17 of 20 trips arrived on time, below the 95% pilot target.','20 趟中有 17 趟准时，低于 95% 的试点门槛。'),
            source:t('首月送達紀錄','Month 1 delivery log','首月送达记录'),
            assumption:t('新路線沿用相同服務門檻。','Same target for both routes.','新路线沿用相同服务门槛。'),
            action:t('調整發車時間，再跑 20 趟，至少 19 趟準時。','Reschedule departures and test for 19 on-time trips out of 20.','调整发车时间，再跑 20 趟，至少 19 趟准时。')},
          {method:'five-anchors',critical:true,status:'unknown',label:t('付費續約','Paid renewal','付费续约'),
            detail:t('四家門市試用，尚未取得續約證據。','Four stores tried the service. Renewals are unverified.','四家门店试用，尚未取得续约证据。'),
            action:t('向四家門市報價，核對實付訂單。','Quote all four stores and verify paid orders.','向四家门店报价，核对实付订单。')},
          {method:'seven-domains',status:'supported',label:t('客群需求','Customer need','客户需求'),
            detail:t('六家受訪門市中，四家提到尖峰時段缺車。','Four of six interviewees reported peak-hour van shortages.','六家受访门店中，四家提到高峰时段缺车。'),
            source:t('試點訪談摘要','Pilot interview notes','试点访谈摘要'),
            action:t('用實際缺車紀錄核對訪談結果。','Check dispatch logs against interviews.','用实际缺车记录核对访谈结果。')},
          {method:'timmons',status:'supported',label:t('團隊與車輛','Team and vehicles','团队与车辆'),
            detail:t('已安排一位司機和一輛備用車。','One driver and one backup van are assigned.','已安排一位司机和一辆备用车。'),
            source:t('首月排班表','Month 1 roster'),
            action:t('演練司機臨時缺席時的替補方案。','Rehearse a driver absence.','演练司机临时缺席时的替补方案。')}
        ]},
      {type:'investment',perspective:t('投資試算','Investment','投资测算'),currency:'USD',period:t('年','Year'),
        initial:10000,rate:10,operating:{revenue:20000,growth:10,margin:35,overhead:4000,periods:3},
        source:t('路線預算草案（合成）','Synthetic route budget','路线预算草案（模拟）'),
        assumption:t('每年固定支出相同。未計稅、殘值及額外營運資金。','Fixed payments repeat. Excludes tax, salvage and working capital changes.','每年固定支出相同。未计税、残值及额外营运资金。'),
        why:t('以三年新增現金流評估購車支出。','Compare vehicle cost with three years of incremental cash.','以三年新增现金流评估购车支出。')}
    ],footnote:t('試改只影響本頁。投資試算不改變原始交付紀錄。','Edits stay local. Financial scenarios leave pilot evidence unchanged.','试改只影响本页。投资测算不改变原始交付记录。')};
}
