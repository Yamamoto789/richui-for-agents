// The summary and interactive overview use the same baseline. Never read edited DOM values.
function briefReport(input,locale,pages){
  const {usable:b,review:sources,excluded,cross}=sourceCase(input,pages);
  const needsOutlay=excluded.includes('initial')&&!b.flows&&!b.operating&&!b.period;
  const stress=needsOutlay?null:stressInput(b);
  const lens=challengeLens(b,cross,locale);
  // Stress only the monthly target. Neither the evidence nor the routed baseline changes.
  if(lens?.goal?.priceFloor&&lens.goal.constraints.includes('capacity')){
    const price=Number(lens.goal.priceFloor);
    lens.stress=challengeLens({...b,price},cross,locale);
  }
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const route=briefPlan(b),findings=[],questions=[],scenarios=[],priorities=[];
  const intent={
    review:t('商業計畫審查','Business plan review','商业计划审查'),
    economics:t('單位經濟','Unit economics','单位经济'),operations:t('營運試算','Operations','运营测算'),
    investment:t('投資試算','Investment','投资测算'),strategy:t('策略審查','Strategy','战略审查'),
    evidence:t('證據查核','Evidence','证据核查')
  }[route.intent];
  const names={
    capacity:[t('損益平衡','Break-even','盈亏平衡'),t('用單價、變動成本與固定成本推算所需單量。','Price and costs determine the volume needed to break even.','用单价、变动成本和固定成本推算所需单量。')],
    investment:[t('投資現金流','Discounted cash flows','投资现金流'),t('依提供的投資額、期間及折現率計算現值。','The outlay, period and discount rate support a present-value calculation.','按提供的投资额、期间和折现率计算现值。')],
    venture:[t('商業證據','Venture evidence','商业证据'),t('逐項核對來源、阻礙和下一次測試。','Review the source, blocker and next test for each claim.','逐项核对来源、阻碍和下一次测试。')],
    linked:[t('營運與現金流','Operating model','运营与现金流'),t('由可服務門市推算訂單、收款與投資回報。','Connect reachable stores to orders, receipts and returns.','从可服务门店推算订单、收款和投资回报。')],
    strategy:[b.audit?t('策略與證據追溯','Strategy and sources','战略与证据追溯'):t('策略與執行','Strategy and execution','战略与执行'),
      t('把經營試算和各項主張、實測指標及負責人對照。','Compare operating projections with claims, observations and owners.','对照经营预测、各项主张、实测指标和负责人。')]
  };
  const models=route.blocks.map(block=>({block,label:names[block.type][0],reason:names[block.type][1]}));
  const unit=b.currency||'USD';
  const decimal=new Intl.NumberFormat('en',{useGrouping:false,minimumFractionDigits:2,maximumFractionDigits:2});
  const money=n=>unit+' '+decimal.format(n);
  const precise=n=>unit+' '+n.toFixed(4).replace(/(\.\d{2})00$/,'$1');
  const find=type=>route.blocks.find(m=>m.type===type);
  const strategy=find('strategy'),linked=strategy||find('linked'),direct=find('investment'),capacity=find('capacity');
  const assessment=strategy&&strategyPlan(strategy);
  const plan=assessment?.plan||(linked&&linkedPlan(linked));
  const scope=!!b.checks;
  const evidence=scope&&b.checks?venturePlan(b):null;
  const audit=assessment?.audit||(scope&&b.audit&&b.checks?auditPlan(b):null);
  const open=new Set(audit?.flagged||[]);
  const blocker=scope&&b.checks?.find(c=>c.status==='blocked'&&(c.critical||b.factors?.some(f=>f.critical&&f.refs.includes(c.label))));
  let verify=!scope||!!(evidence?.gaps||open.size||assessment&&assessment.decision!=='ready'||plan&&plan.decision!=='ready');
  if(blocker)findings.push(t('關鍵阻礙','Critical blocker','关键阻碍')+' · '+blocker.label+' · '+blocker.detail);
  const costs=plan?.capacity||(capacity&&capacityPlan(capacity));
  if(costs){
    if(costs.orders===null){
      verify=true;
      findings.push(t('每單貢獻不足，增加單量也無法攤平固定成本。','Nonpositive contribution prevents volume from covering fixed costs.','每单贡献不足，增加单量也无法摊平固定成本。'));
    }else{
      findings.push([plan?.orders!=null&&t('月單量','Monthly orders','月单量')+' '+plan.orders,
        t('損平單量','Break-even orders','盈亏平衡单量')+' '+costs.orders,
        t('每單貢獻','Contribution per order','每单贡献')+' '+unit+' '+costs.margin].filter(Boolean).join(' · '));
      if(costs.gap>0){
        verify=true;
        findings.push(t('損平尚缺門市','Additional stores needed','盈亏平衡尚缺门店')+' '+costs.gap);
      }
    }
  }
  const projection=capacity&&projectionPlan(capacity);
  const market=projection?.demand;
  if(market?.shortfall>0){
    verify=true;
    findings.push(t('可觸及門市','Reachable stores','可触及门店')+' '+market.counts.at(-1)+' / '+costs.stores+
      ' · '+t('預估門市缺口','Estimated store shortfall','预计门店缺口')+' '+market.shortfall);
  }
  const cash=plan?.cash||projection?.cash;
  if(cash){
    findings.push(t('最低現金','Lowest cash','最低现金')+' '+precise(cash.low)+' · '+t('準備金缺口','Reserve gap','准备金缺口')+' '+precise(cash.gap));
    if(cash.gap>0){
      verify=true;
      questions.push(t('首次低於準備金之前，哪一筆款項可以提前收回？','Which receipt can move before the first reserve breach?','首次低于准备金之前，哪笔款项能提前收回？'));
    }
  }
  const investment=plan?.investment||(direct&&appraise(direct));
  if(investment){
    const period=direct?direct.period:t('月','month','月');
    findings.push('NPV '+money(investment.npv)+' · '+t('每期折現率','Discount per period','每期折现率')+' '+b.rate+'% ('+period+')');
    if(investment.npv<=0)verify=true;
    if(direct&&capacity)findings.push(t('現金流為另行提供的預測，未由損平單量推算。','Cash flows are supplied separately from break-even volume.','现金流为单独提供的预测，未由盈亏平衡单量推算。'));
  }
  // Compare named alternatives with exactly the same evidence and baseline.
  for(const a of linked?.alternatives||[]){
    const edited={...linked,...a.changes};
    const alt=linkedPlan(edited,linked);
    const metrics=[
      t('月單量','Orders/month','月单量')+' '+(alt.orders??'—'),
      'NPV '+(alt.investment?money(alt.investment.npv):'—'),
      t('準備金缺口','Reserve gap','准备金缺口')+' '+(alt.cash?money(alt.cash.gap):'—')
    ];
    const affected=alt.recheck.map(i=>linked.checks[i].label);
    scenarios.push({label:a.label,metrics:metrics.join(' · '),note:a.reason,
      review:affected.length?t('需複查','Recheck','需复查')+' · '+affected.join(' / '):''});
  }
  if(assessment){
    for(const [group,axes] of strategyFrameworks()){
      const due=assessment.priority.filter(i=>axes.includes(b.factors[i].axis));
      if(!due.length)continue;
      const f=b.factors[due[0]];
      priorities.push({label:strategyLabel(group,locale),count:due.length,action:f.action,owner:f.owner});
    }
    const gaps=assessment.groups.filter(g=>g.missing.length);
    if(gaps.length)questions.push(t('哪些紀錄能補足這些面向？','What records cover these gaps?','哪些记录能补足这些维度？')+' '+gaps.flatMap(g=>g.missing.map(k=>strategyLabel(k,locale))).join(' / '));
    for(const i of assessment.priority){
      const f=b.factors[i],m=f.metric;
      if(m&&assessment.rows[i].metric==='missed'){
        findings.push(m.label+' · '+t('實測','Observed','实测')+' '+m.current+' '+m.unit+' · '+t('目標','Target','目标')+
          (m.direction==='at-least'?' ≥ ':' ≤ ')+m.target+' '+m.unit);
        break;
      }
    }
    if(assessment.priority.length){
      const f=b.factors[assessment.priority[0]];
      findings.push(t('優先處理','First action','优先处理')+' · '+f.owner+' · '+f.action);
    }
  }
  if(audit)for(const j of open){
    const row=audit.rows[j],c=b.checks[j];
    findings.push(c.label+' · '+row.issues.map(k=>auditLabel(k,locale)).join(' / '));
  }
  if(scope)for(const [j,c] of (b.checks||[]).entries()){
    if(c.status==='supported'&&!open.has(j))continue;
    const row=audit?.rows[j],rule=b.audit?.reviews.find(r=>r.check===c.label);
    const ask=row?.issues.includes('conflict')?t('紀錄不一致，哪一筆原始資料可以核實？','Which original record resolves the conflict?','记录不一致，哪条原始资料可以核实？'):
      row?.issues.includes('small')?t('能否補齊至少 '+rule.minSample+' 筆樣本？','Can you supply at least '+rule.minSample+' observations?','能否补齐至少 '+rule.minSample+' 条样本？'):
      row?.issues.includes('stale')?t('有沒有 '+rule.maxAgeDays+' 天內的紀錄？','Is there a record from the last '+rule.maxAgeDays+' days?','有没有 '+rule.maxAgeDays+' 天内的记录？'):
      t('有什麼原始紀錄可供核對？','What original evidence can be checked?','有什么原始记录可以核对？');
    questions.push(c.label+' · '+ask+' '+c.action);
  }
  const fields={
    checks:t('可查核的主張、證據和下一步','claims, evidence and next actions','可核查的主张、证据和下一步'),
    demand:t('門市母數和篩選步驟','starting stores and funnel','门店基数和筛选步骤'),
    adoption:t('採用率','adoption rate','采用率'),maxStores:t('可服務門市上限','store capacity','可服务门店上限'),
    ordersPerStore:t('每店月單量','orders per store per month','每店月单量'),
    price:t('每單售價','price per order','每单售价'),variableCost:t('每單變動成本','variable cost per order','每单变动成本'),
    fixedCost:t('每期固定成本','fixed cost per period'),opening:t('投資前現金','opening cash','投资前现金'),
    reserve:t('最低準備金','reserve requirement','最低准备金'),initial:t('初始投資額','initial investment','初始投资额'),
    rate:t('每期折現率','discount rate per period','每期折现率'),delay:t('收款延遲月數','collection delay in months','收款延迟月数'),
    periods:t('預測月數','months forecast','预测月数'),period:t('現金流與折現率的共同期間','cash flow and discount period','现金流与折现率的共同期间'),
    source:t('資料來源','source','数据来源'),factors:t('策略主張、引用和負責人','strategic claims, references and owners','战略主张、引用和负责人'),
    projection:t('逐期現金流或營運預測','cash flows or operating forecast','逐期现金流或运营预测'),
    stepRates:t('各步驟尚未提供的條件比例','missing conditional rates','各步骤尚未提供的条件比例')
  };
  const missing=route.missing.map(k=>fields[k]||k);
  if(missing.length)questions.unshift(t('能否補充'+missing.join('、')+'？','Can you provide the following inputs? '+missing.join(', '),
    '能否补充'+missing.join('、')+'？'));
  if(!linked&&route.intent==='review'&&!b.checks&&models.length){
    verify=true;
    questions.push(t('有哪些實際訂單或訪談支持需求假設？','Which orders or interviews substantiate demand?','有哪些实际订单或访谈支持需求假设？'));
  }
  if(route.intent==='review'&&b.checks&&!costs&&!investment&&!missing.length){
    verify=true;
    questions.push(t('每單售價、每單成本與每月固定成本各多少？','What are the unit price, variable cost and monthly fixed costs?','每单售价、每单成本与每月固定成本各是多少？'));
  }
  if(sources){
    findings.unshift(t('文件引文','Document excerpts','文件引文')+' '+sources.rows.length+' · '+
      t('原始來源','Origins','原始来源')+' '+sources.origins);
    if(input.citations.some(c=>c.basis==='assumption'&&c.field&&!excluded.includes(c.field))){
      verify=true;
      findings.push(t('試算採用了假設值，請用實際記錄驗證。','The calculation uses assumptions. Check them against actual records.','测算采用了假设值，请用实际记录验证。'));
    }
    if(!pages)findings.push(t('目前只核對已提供的引文與輸入，未比對原檔。','Excerpts checked against inputs only. Original files have not been compared.','当前仅核对所提供的引文和输入，未比对原文件。'));
    if(sources.flagged.length||excluded.length){
      verify=true;
      const affected=input.citations.filter((c,i)=>excluded.includes(c.field)||sources.flagged.includes(i));
      questions.unshift(t('請核對原文、數值、單位和資料性質','Check excerpt, value, units and basis','请核对原文、数值、单位和数据性质')+' · '+affected.map(c=>c.label+' (p. '+c.page+')').join(' / '));
      if(excluded.length)findings.unshift(t('已排除未通過的試算輸入','Excluded inputs','已排除未通过的测算输入')+' · '+excluded.map(k=>fields[k]||k).join(' / '));
    }
  }
  if(lens){
    const conflicts=lens.groups.filter(g=>g.conflict);
    if(conflicts.length)findings.unshift(t('同口徑數值衝突','Conflicting figures','同口径数值冲突')+' · '+
      conflicts.map(g=>g.metric+' ('+g.values.join(' / ')+' '+g.unit+')').join(' · '));
    if(lens.goal){
      verify=true;
      if(lens.goal.constraints.length)findings.unshift(t('目前條件未能支持營收目標。','Current inputs do not support the revenue target.','当前条件未能支持营收目标。'));
    }
    if(lens.groups.some(g=>g.origins<2||g.strongest!=='payment'))verify=true;
  }
  if(b.stress){
    verify=true;
    if(!stress){
      const keys=['price','variableCost','fixedCost','opening','reserve','delay'].filter(k=>b[k]===undefined);
      if(needsOutlay)keys.push('initial');
      const needs=[...keys.map(k=>fields[k]),...excluded.filter(k=>k.startsWith('stress.'))];
      missing.push(...needs);
      questions.unshift(t('壓力測試待補資料','Stress test needs','压力测试待补资料')+' · '+needs.join(' / '));
    }else{
      const baseline=stressPlan(stress);
      if(stress.outlay)findings.push(t('期初已扣初始投資','Opening balance after initial investment','期初已扣初始投资')+' · '+money(stress.opening-stress.outlay));
      findings.push(t('流失與新增客戶的小數餘額逐月累積。','Fractional churn and acquisitions carry forward each month.','流失与新增客户的小数余额逐月累积。'));
      findings.push(t('損平單量未計獲客成本，月度試算另計新客成本。','Break-even volume excludes CAC. Monthly projections charge CAC for new customers.','盈亏平衡单量未计获客成本，月度测算另计新客成本。'));
      findings.unshift(t('基準期末現金','Baseline closing cash','基准期末现金')+' · '+money(baseline.endCash));
      const risks=[{label:t('基準','Baseline','基准'),changes:{}},...stress.cases].flatMap(c=>{
        const m=stressPlan(stress,c.changes).firstDeficit;
        return m===null?[]:[c.label+' · '+(m?'M'+m:'T0')];
      });
      if(risks.length)findings.unshift(t('現金首次轉負','Cash first negative','现金首次转负')+' · '+risks.join(' / '));
    }
  }
  const decision=blocker||assessment?.decision==='stop'?'stop':missing.length||!models.length?'incomplete':verify?'verify':'ready';
  const headline={
    stop:t('請先解除關鍵阻礙，再評估擴張。','Resolve the critical blocker before expanding.','请先解除关键阻碍，再评估扩张。'),
    incomplete:models.length?t('已列出能完成的分析，其餘項目需要補充資料。','Only supported analyses are shown. Supply the missing inputs below.','已列出能完成的分析，其余项目需要补充资料。'):
      t('目前無法完成指定分析，請先補齊下列資料。','The requested analysis needs the inputs below.','目前无法完成指定分析，请先补齐下列资料。'),
    verify:investment?.npv>0&&(open.size||evidence?.gaps)?t('淨現值為正，仍有商業證據待核對。','NPV is positive. Business evidence still needs review.','净现值为正，仍有商业证据待核对。'):
      t('請先核對以下限制與假設。','Review these constraints and assumptions.','请先核对以下限制和假设。'),
    ready:t('目前資料通過所選檢查，下一步請用實測驗證。','The selected checks passed. Validate the assumptions with a pilot.','当前资料通过所选检查，下一步请用实测验证。')
  }[decision];
  return {intent,decision,headline,findings,scenarios,priorities,sources,excluded,lens,stress,questions:[...new Set(questions)],models};
}
