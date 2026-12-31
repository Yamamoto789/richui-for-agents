const linkedFields={
  adoption:{type:'number',minimum:0,maximum:100,description:'Percent of reachable stores won'},
  maxStores:{type:'integer',minimum:0,maximum:1e6},
  ordersPerStore:{type:'integer',minimum:1,maximum:1e6},
  price:amount,variableCost:amount,fixedCost:amount,opening:amount,reserve:amount,
  initial:{...amount,minimum:.01},rate:block.properties.rate,
  delay:{type:'integer',minimum:0,maximum:12},periods:{type:'integer',minimum:1,maximum:12}
};
const linkedKeys=Object.keys(linkedFields);
for(const key of linkedKeys)block.properties[key]??=linkedFields[key];
block.properties.checks.items.properties.dependsOn=list(choice('demand',...linkedKeys),1+linkedKeys.length);
block.properties.alternatives=list(record({label:string(60),reason:string(200),changes:record(linkedFields)},
  'label','reason','changes'),3);
const strategyAxes=strategyFrameworks().flatMap(([,axes])=>axes);
const observation={type:'number',minimum:-1e12,maximum:1e12};
block.properties.factors=list(record({
  axis:choice(...strategyAxes),label:string(90),claim:string(350),
  refs:list(string(90),16),action:string(200),owner:string(80),due:string(60),critical:{type:'boolean'},
  metric:record({label:string(80),unit:string(24),direction:choice('at-least','at-most'),
    current:observation,target:observation,source:string(300)},'label','unit','direction','target')
},'axis','label','claim','refs','action','owner'),52);
// A record is one representation. An origin identifies the underlying evidence.
const recordKey=string(64);
const day=string(10,'Calendar date, YYYY-MM-DD.');
const population={type:'integer',minimum:0,maximum:1e9};
block.properties.audit=record({
  asOf:day,
  records:list(record({
    id:recordKey,origin:recordKey,title:string(140),kind:choice('document','interview','order','finance','other'),
    date:day,locator:string(140,'Page, row or other non-sensitive location.'),n:population,note:string(240)
  },'id','origin','title','kind','date','locator'),64,0),
  reviews:list(record({
    check:string(90),citations:list(record({id:recordKey,stance:choice('supports','challenges')},'id','stance'),12,0),
    minSample:{...population,minimum:1},maxAgeDays:{type:'integer',minimum:0,maximum:36525},
    minOrigins:{type:'integer',minimum:1,maximum:12}
  },'check','citations'),16,0)
},'asOf','records','reviews');
block.properties.intent=choice('review','economics','investment','operations','strategy','evidence');
block.properties.citations=list(record({
  doc:string(100,'Public-safe document label, not a path.'),page:{type:'integer',minimum:1,maximum:100000},
  label:string(90),quote:string(480,'Exact contiguous excerpt from this page.'),
  metric:string(80,'Compare the same metric within the same scope and unit only.'),
  scope:string(120,'Period, population and accounting basis.'),
  kind:choice('payment','contract','intent','interview','forecast','claim'),
  origin:string(64),basis:choice('observed','assumption','target','unknown'),
  field:choice(...linkedKeys,'currentStores'),value:observation,unit:string(24)
},'doc','page','label','quote','origin','basis'),32);
const monthlyCount={type:'integer',minimum:0,maximum:1e9};
block.properties.goal=record({
  revenue:{type:'number',minimum:0.0001,maximum:1e9,description:'Monthly revenue target in the case currency.'},
  ordersPerCustomer:{...monthlyCount,minimum:1},
  leads:monthlyCount,conversion:{type:'number',minimum:0,maximum:100},
  capacity:monthlyCount,cashAvailable:{type:'number',minimum:0,maximum:1e9}
},'revenue');
block.properties.citations.items.properties.goalField=choice(...Object.keys(block.properties.goal.properties));
const stressCount={type:'integer',minimum:0,maximum:100000};
const stressPercent={type:'number',minimum:0,maximum:100};
const stressChanges={
  price:{...amount,minimum:.01},variableCost:amount,fixedCost:amount,cac:amount,
  capacity:stressCount,leads:stressCount,conversion:stressPercent,churn:stressPercent,
  delay:{type:'integer',minimum:0,maximum:6}
};
const stressFields={
  months:{type:'integer',minimum:1,maximum:24},customers:stressCount,leads:stressCount,
  capacity:stressCount,cac:amount,conversion:stressPercent,churn:stressPercent,
  elasticity:{type:'number',minimum:0,maximum:5}
};
block.properties.stress=record({...stressFields,
  cases:list(record({label:string(60),changes:record(stressChanges)},'label','changes'),4)
},...Object.keys(stressFields));
block.properties.citations.items.properties.stressField=choice(...Object.keys(stressFields));
