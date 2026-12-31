import {stressExample} from '../modules/business/stress-example.mjs';
import {challengeExample} from '../modules/business/challenge-example.mjs';
import {sourceExample} from '../modules/business/source-example.mjs';
import {gradeDocument} from '../evals/documents.mjs';
import {briefExample,mixedExample,partialExample} from '../modules/business/brief-example.mjs';
import {auditExample} from '../modules/business/audit-example.mjs';
import {strategyExample} from '../modules/business/strategy-example.mjs';
import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildBusiness} from '../modules/business/build.mjs';
import {example} from '../modules/business/example.mjs';
import * as core from '../skills/rich-ui/scripts/spec.mjs';

const dir=buildBusiness(tmpdir());
after(()=>rmSync(dir,{recursive:true}));
const script=name=>join(dir,'skills/rich-ui/scripts',name+'.mjs');
const spec=await import(pathToFileURL(script('spec')));
const {validate,schemaFor,summary,resolveTheme}=spec;
const view=example('en'),block=view.blocks[0];
const run=(patch,schema)=>validate({...view,blocks:[{...block,...patch}]},schema);

test('business is isolated from the portable core and restricted tool schemas',()=>{
  assert.throws(()=>core.validate(view));
  assert.deepEqual(schemaFor({components:core.coreComponents}),core.inputSchema);
  const one=schemaFor({components:['linked']});
  assert.equal(one.properties.blocks.items.properties.price.maximum,1e6);
  run({},one);
  assert.equal(resolveTheme({...view,theme:'auto'}),'consulting');
  assert.throws(()=>run({},schemaFor({components:['capacity']})));
  assert.throws(()=>validate({...view,blocks:[{type:'venture',checks:block.checks}]}));
});
test('inputs and alternatives reject invalid units, dependency typos, overflow and unsupported evidence',()=>{
  const alt=changes=>({alternatives:[{label:'Test',reason:'Pilot',changes}]});
  const check=c=>({checks:[{...block.checks[0],...c}]});
  const demand=step=>({demand:{base:100,steps:[{label:'Step',...step}]}});
  for(const patch of [check({dependsOn:['prices']}),check({dependsOn:['price','price']}),check({source:''}),
    {checks:[block.checks[0],block.checks[0]]},{delay:1.5},{periods:0},{adoption:101},{rate:-1},{variableCost:1.001},
    {ordersPerStore:1e6},{price:1e6,ordersPerStore:1e4},{initial:0},{price:1e6+1},demand({rate:20}),
    demand({rate:101,source:'Test'}),alt({}),alt({price:3}),alt({price:-1}),alt({orders:2}),alt({periods:13})])
    assert.throws(()=>run(patch),JSON.stringify(patch));
  assert.match(summary(run(demand({}))),/Verify before testing[\s\S]*— \/ — \/ — \/ —/);
  assert.match(summary(run(check({critical:true,status:'blocked'}))),/Baseline · Pause/);
});
test('three localized offline fallbacks preserve sources, baseline and independent alternatives',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=example(lang),copy=structuredClone(doc),text=summary(validate(doc));
    assert.match(text,/300 \/ 1100 \/ 0 \/ 0 \/ 259.10/);
    assert.match(text,/300 \/ 100 \/ 400 \/ 1200 \/ -929.02/);
    assert.match(text,/20 \/ 6 \/ 6 \/ 600/);
    for(const c of doc.blocks[0].checks)assert(text.includes(c.source)&&text.includes(c.action));
    assert.deepEqual(doc,copy);
  }
});
for(const delivery of ['html','native'])test('business MCP advertises both views within the T3 '+delivery+' budget',()=>{
  const input=[['initialize',{clientInfo:{name:'T3 Code'}}],['tools/list',{}],
    ['resources/read',{uri:'richui://guide/business'}],['tools/call',{name:'rich_ui_render',arguments:view}],
    ['tools/call',{name:'rich_ui_render',arguments:proposal}],
    ['tools/call',{name:'rich_ui_render',arguments:auditExample('en')}],
    ['tools/call',{name:'rich_ui_render',arguments:briefExample('en')}],
    ['tools/call',{name:'rich_ui_render',arguments:sourceExample('en')}],
    ['tools/call',{name:'rich_ui_render',arguments:challengeExample('en')}],
    ['tools/call',{name:'rich_ui_render',arguments:stressExample('en')}]]
    .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
  const [init,list,guide,result,review,traced,brief,cited,challenge,stress]=execFileSync(process.execPath,[script('server')],{encoding:'utf8',input,
    env:{...process.env,RICHUI_PRESENTATION:'rich',RICHUI_T3_DELIVERY:delivery}}).trim().split('\n').map(s=>JSON.parse(s).result);
  assert(Buffer.byteLength(init.instructions)<=2048);
  for(const type of ['linked','strategy','brief']){
    assert(init.instructions.includes(type));
    assert(list.tools[0].inputSchema.properties.blocks.items.properties.type.enum.includes(type));
  }
  assert(guide.contents[0].text.includes('幫我審查這份 BP'));
  assert.deepEqual(stress.structuredContent.view,stressExample('en'));
  assert.deepEqual(challenge.structuredContent.view,challengeExample('en'));
  assert.deepEqual(cited.structuredContent.view,sourceExample('en'));
  assert.deepEqual(brief.structuredContent.view,briefExample('en'));
  assert(guide.contents[0].text.includes('at-least'));
  assert.deepEqual(review.structuredContent.view,proposal);
  assert(guide.contents[0].text.includes('minOrigins'));
  assert(list.tools[0].inputSchema.properties.blocks.items.properties.audit);
  assert.deepEqual(traced.structuredContent.view,auditExample('en'));
  assert(guide.contents[0].text.includes('dependsOn'));
  assert.deepEqual(result.structuredContent.view,view);
});

const proposal=strategyExample('en'),strategy=proposal.blocks[0];
const eligible=schemaFor({components:['strategy']});
const assess=patch=>validate({...proposal,blocks:[{...strategy,...patch}]},eligible);

test('strategy profile reuses linked units without leaking factors or check dependencies',()=>{
  assert.throws(()=>core.validate(proposal));
  assert.throws(()=>validate(proposal,schemaFor({components:['linked']})));
  assert.throws(()=>run({factors:strategy.factors}));
  assert.equal(resolveTheme({...proposal,theme:'auto'}),'consulting');
  const fields=eligible.properties.blocks.items.properties;
  assert.equal(fields.price.maximum,1e6);
  assert.deepEqual(fields.factors.items.properties.axis.enum,strategy.factors.map(f=>f.axis));
  assert.equal(fields.factors.items.properties.axis.enum.length,26);
  assert(!schemaFor({components:['linked']}).properties.blocks.items.properties.factors);
  assert.throws(()=>assess({adoption:500}));
  const f=strategy.factors.find(x=>x.axis==='moat'),m=f.metric;
  for(const patch of [{refs:[]},{refs:['Other']},{refs:[...f.refs,...f.refs]},{axis:'fake'},{owner:' '},
    {metric:{...m,source:''}},{metric:{...m,direction:'higher'}},{metric:{...m,target:1e13}}])
    assert.throws(()=>assess({factors:[{...f,...patch}]}));
  const {source,...unsourced}=m;
  assert.throws(()=>assess({factors:[{...f,metric:unsourced}]}));
  assert.throws(()=>assess({factors:[f,f]}));
});
test('strategy text distinguishes actual performance from forecast gain and flags missing axes',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=strategyExample(lang),snapshot=structuredClone(doc),text=summary(validate(doc),true);
    assert(text.includes('259.10')&&text.includes('2577.29')&&text.includes('-929.02'));
    assert.match(text,/50 · ≥ 75 %/);
    for(const f of doc.blocks[0].factors)assert(text.includes(f.action)&&text.includes(f.owner));
    assert.equal(doc.blocks[0].factors.length,26);
    assert.deepEqual(doc,snapshot);
  }
  const partial=summary(assess({factors:strategy.factors.slice(0,1)}));
  assert.match(partial,/Baseline · Verify first/);
  assert.match(partial,/1\/5 · Missing New entrants/);
  const checks=strategy.checks.map((c,i)=>i===6?{...c,status:'blocked'}:c);
  assert.match(summary(assess({checks})),/Baseline · Pause/);
});

test('audit records have unambiguous ids, dates, sources, thresholds and links',()=>{
  const {audit}=auditExample('en').blocks[0],r=audit.records[0],review=audit.reviews[0],c=review.citations[0];
  const one=fields=>({reviews:[{...review,...fields}]});
  for(const change of [{asOf:'2026-02-29'},{asOf:'2026-7-01'},{records:[...audit.records,r]},
    ...[{date:'2026-06-31'},{origin:' '},{id:' pilot'},{n:-1},{locator:''},{kind:'url'}]
      .map(patch=>({records:[{...r,...patch},...audit.records.slice(1)]})),
    {reviews:[review,review]},one({check:'not in case'}),one({minOrigins:0}),one({maxAgeDays:-1}),
    one({minSample:1.5}),one({citations:[c,c]}),one({citations:[{...c,id:'missing'}]}),
    one({citations:[{...c,stance:'unknown'}]})]){
    assert.throws(()=>assess({audit:{...audit,...change}}),JSON.stringify(change));
  }
  assert.throws(()=>run({audit}));
  assert(!schemaFor({components:['linked']}).properties.blocks.items.properties.audit);
  const empty=assess({audit:{asOf:'2024-02-29',records:[],reviews:[]}});
  assert.match(summary(empty),/Flagged 8 \/ 8/);
});
test('audit summaries preserve original evidence, observed metrics and source locations',()=>{
  for(const locale of ['en','zh-Hant','zh-Hans']){
    const doc=auditExample(locale),baseline=structuredClone(doc);
    const text=summary(validate(doc,eligible),true);
    for(const r of doc.blocks[0].audit.records)assert(text.includes(r.locator)&&text.includes(r.origin));
    assert(text.includes('2026-07-01')&&text.includes('1/2')&&text.includes('50 · ≥ 75 %'));
    assert.deepEqual(doc,baseline);
  }
  const text=summary(validate(auditExample('en')));
  for(const label of ['Flagged 3 / 8','Shared origin','Conflicting evidence','Small sample','Out of date','D2:D5','p. 7'])
    assert(text.includes(label),label);
});

const onlyBrief=schemaFor({components:['brief']});
const request=patch=>validate({locale:'en',title:'Review',blocks:[{type:'brief',...patch}]},onlyBrief);
test('brief-only discovery validates selected analyses but does not expose a second top-level model',()=>{
  for(const make of [briefExample,mixedExample,partialExample])for(const locale of ['zh-Hant','zh-Hans','en']){
    const doc=make(locale),before=structuredClone(doc);
    assert.throws(()=>core.validate(doc));
    assert.throws(()=>validate(doc,eligible));
    assert.equal(resolveTheme(doc),'consulting');
    validate(doc,onlyBrief);
    assert.deepEqual(doc,before);
  }
  assert.throws(()=>validate(proposal,onlyBrief));
  assert.throws(()=>run({intent:'review'}));
  const text=summary(validate(briefExample('en')),true);
  for(const phrase of ['NPV is positive','259.10','2577.29','-929.02','Conflicting evidence','D2:D5','50 · ≥ 75 %'])
    assert(text.includes(phrase),phrase);
  const partial=summary(validate(partialExample('en')));
  assert.match(partial,/fixed cost per period/);
  assert(!partial.includes('NPV')&&!partial.includes('Break-even orders'));
  assert.match(summary(request({})),/price per order/);
});
test('invalid partial values, mixed projections and unsupported inputs fail before rendering',()=>{
  const base=briefExample('en').blocks[0];
  for(const patch of [{intent:'unknown'},{price:-1},{variableCost:.00001},{fixedCost:1e9+1},{rate:101},{initial:0},
    {flows:[1.005]},{adoption:-1},{delay:3.5},{ordersPerStore:1e7,opening:0},
    {operating:{periods:1,revenue:123,growth:0,margin:101,overhead:0}},
    {maxStores:6,period:'month'},{cash:{months:[{label:'one',orders:2}],opening:5,reserve:1,delay:0},adoption:20},
    {...base,flows:[1]},{...base,currentStores:5},{...base,ordersPerStore:1e6},
    {checks:[{...base.checks[0],source:''}]},{...base,checks:base.checks.slice(1)},
    {alternatives:[{label:'test',changes:{rate:101},reason:'test'}]}])assert.throws(()=>request(patch),JSON.stringify(patch));
  assert.match(summary(request({price:1.0001,variableCost:1,fixedCost:1,intent:'economics'})),/10000/);
});
test('scoped analyses distinguish invalid projections, blockers, unknowns and actual zeros',()=>{
  const b=briefExample('en').blocks[0],mixed=mixedExample('en').blocks[0];
  const blocked={...b,checks:b.checks.map((c,i)=>i===6?{...c,status:'blocked'}:c)};
  assert.match(summary(request(blocked)),/Resolve the critical blocker/);
  const narrow=summary(request({...blocked,intent:'economics'}));
  assert.doesNotMatch(narrow,/NPV USD|259\.10/);
  assert.match(narrow,/Critical blocker/);
  assert.match(narrow,/Exclude uncollected invoices from NPV/);
  assert.match(summary(request({...mixed,intent:'investment'})),/259.10/);
  assert.match(summary(request({price:3,variableCost:1,fixedCost:0,intent:'economics'})),/Break-even orders 0/);
  const missing=structuredClone(b);
  delete missing.demand.steps[0].rate;
  const result=summary(request(missing));
  assert.match(result,/missing conditional rates/);
  assert(!result.includes('259.10'));
});

const pages=[
  'The pilot price was USD 12 per order.\nThe ledger shows 180 paid orders.',
  'Variable cost is estimated at USD 7 per order. Monthly fixed cost is budgeted at USD 1,500.',
  'The target is 350 orders next month. Renewals have not been confirmed.'
].map((text,i)=>({text,page:i+1,doc:'Harbor Bakery'}));

test('cited briefs preserve page provenance offline and require independent pages for verification',()=>{
  for(const locale of ['zh-Hant','en','zh-Hans']){
    const doc=sourceExample(locale),b=doc.blocks[0];
    validate(doc,onlyBrief);
    assert.throws(()=>core.validate(doc));
    const text=summary(doc,true);
    for(const c of b.citations)for(const part of [c.quote,c.origin,'p. '+c.page])assert(text.includes(part));
    const report=spec.briefReport(b,locale);
    assert(report.sources.rows.every(r=>!r.verified&&r.issues.includes('unverified')));
    const score=gradeDocument(doc,pages,spec);
    assert.deepEqual([score.matched,score.origins,score.flagged,score.excluded],[6,4,[],[]]);
    assert.deepEqual(score.models,['capacity','venture']);
    assert(!JSON.stringify(score).includes(b.source));
    assert(!JSON.stringify(score).includes(b.citations[0].quote));
    assert.throws(()=>validate({...doc,blocks:[{...b,pages}]},onlyBrief));
  }
});
test('page, number, field, units and unsupported basis cannot enter the calculated baseline',()=>{
  for(const patch of [{page:2},{page:99},{doc:'Other'},{value:120},{unit:'EUR'},{basis:'target'},{basis:'unknown'},
    {quote:'The pilot price was USD 112 per order.'}]){
    const doc=sourceExample('en');
    Object.assign(doc.blocks[0].citations[0],patch);
    const before=structuredClone(doc);
    const score=gradeDocument(doc,pages,spec);
    assert.deepEqual(score.excluded,['price'],JSON.stringify(patch));
    assert.deepEqual(score.models,['venture']);
    assert.notEqual(score.decision,'ready');
    assert.deepEqual(doc,before);
  }
  const doc=sourceExample('en');
  doc.blocks[0].price=19;
  assert.deepEqual(gradeDocument(doc,pages,spec).excluded,['price']);
  assert.deepEqual(spec.briefReport(doc.blocks[0],'en').excluded,['price']);
  assert.match(summary(doc,true),/Excluded inputs/);
});
test('invalid locators, unsupported bindings and self-certified citations fail schema checks',()=>{
  for(const patch of [{page:0},{page:1.5},{origin:' '},{field:'cash'},{verified:true},{unit:undefined},
    {basis:'fact'},{value:undefined},{quote:''},{quote:'a'.repeat(481)}]){
    const doc=sourceExample('en');
    Object.assign(doc.blocks[0].citations[0],patch);
    assert.throws(()=>validate(JSON.parse(JSON.stringify(doc)),onlyBrief),JSON.stringify(patch));
  }
});

test('a Han and digit spacing hint never promotes a near match or joins separate numbers',()=>{
  for(const [quote,hint] of [['售價12元','han-number-spacing'],['售價 1 2 元',undefined],['售價 13 元',undefined]]){
    const doc=sourceExample();
    doc.blocks[0].citations[0].quote=quote;
    const report=gradeDocument(doc,[{...pages[0],text:'售價 12 元。'+pages[0].text},...pages.slice(1)],spec);
    assert.equal(report.rows[0].hint,hint);
    assert.equal(report.rows[0].verified,false);
    assert.deepEqual(report.excluded,['price']);
    assert.deepEqual(report.flagged,[1]);
  }
});

test('an unsupported start-up plan cannot turn normalized indices or unknown thresholds into a cash model',()=>{
  const doc=sourceExample('en'),b=doc.blocks[0];
  for(const key of ['price','variableCost','fixedCost'])delete b[key];
  b.citations=[
    {label:'Commercial',doc:'Pilot',page:1,origin:'sales',basis:'observed',quote:'Contracts signed: 0.',value:0,unit:'contracts'},
    {label:'Plan',doc:'Pilot',page:2,origin:'budget',basis:'assumption',quote:'Baseline index 80.',value:80,unit:'index'},
    {label:'Threshold',doc:'Pilot',page:3,origin:'board',basis:'unknown',quote:'Acceptance criteria are pending.'}
  ];
  const sheet=b.citations.map(({page,doc,quote:text})=>({page,doc,text}));
  const report=gradeDocument(doc,sheet,spec);
  assert.deepEqual(report.models,['venture']);
  assert.equal(report.matched,3);
  assert.equal(report.decision,'verify');
  assert.doesNotMatch(summary(doc,true),/NPV|break-even/i);
  b.intent='investment';
  assert.deepEqual(gradeDocument(doc,sheet,spec).models,[]);
});

test('review reconciles observations separately from target assumptions and price sensitivity',()=>{
  for(const locale of ['en','zh-Hant','zh-Hans']){
    const doc=challengeExample(locale);
    validate(doc,onlyBrief);
    assert.throws(()=>core.validate(doc));
    const saved=structuredClone(doc);
    const report=spec.briefReport(doc.blocks[0],locale),{lens}=report;
    assert.deepEqual(report.excluded,[]);
    assert.equal(report.decision,'verify');
    assert.deepEqual(lens.groups.map(g=>[g.values,g.conflict,g.origins]),[[[180,210],true,2],[[12],false,2]]);
    assert.deepEqual(report.sources.flagged,[0,1]);
    assert.deepEqual(lens.goal,{revenue:'6000.00',orders:'500',customers:'250',requiredLeads:'1250',minConversion:'25.00',
      orderGap:'100',priceFloor:'15.00',upfront:'5000.00',cashGap:'600.00',constraints:['capacity','funnel','cash']});
    assert.deepEqual(lens.stress.goal.constraints,[]);
    assert.equal(lens.stress.goal.orders,'400');
    assert.equal(lens.stress.goal.upfront,'4300.00');
    const text=summary(doc,true);
    for(const s of ['180 / 210','25.00%','20.00%','USD 600.00','USD 4300.00','Pilot slides p. 3'])assert(text.includes(s),s);
    assert.deepEqual(doc,saved);
  }
});

test('even an unbound conflicting record removes the linked price before routing and stress testing',()=>{
  const doc=challengeExample('en'),b=doc.blocks[0],c=b.citations[3];
  delete c.field;
  c.quote='Bank receipt USD 11.';
  c.value=11;
  validate(doc,onlyBrief);
  const report=spec.briefReport(b,'en');
  assert.deepEqual(report.excluded,['price']);
  assert.deepEqual(report.models.map(m=>m.block.type),['venture']);
  assert.deepEqual(report.lens.goal.constraints,['price']);
  assert.equal(report.lens.stress,undefined);
  assert.equal(report.lens.goal.orders,undefined);
  assert.equal(report.lens.assumptions.includes('USD 12'),false);
  assert.equal(b.price,12);
});

test('monthly ceilings, zero supply, no cost data and large scaled amounts stay distinct',()=>{
  const plan=(price,goal,other={})=>spec.goalPlan({price,goal,...other});
  assert.equal(plan(0.1,{revenue:0.3}).orders,'3');
  assert.equal(plan(3,{revenue:1,capacity:3}).priceFloor,'0.3334');
  assert.deepEqual(plan(0,{revenue:1}).constraints,['zeroPrice']);
  const r=plan(1,{revenue:1,ordersPerCustomer:1,leads:0,capacity:0,conversion:0,cashAvailable:0});
  assert.deepEqual(r.constraints,['capacity','funnel']);
  for(const k of ['upfront','cashGap','priceFloor','requiredLeads','minConversion'])assert.equal(r[k],undefined);
  const m=plan(0.0001,{revenue:1e9,ordersPerCustomer:1,conversion:0.0001},{fixedCost:0,variableCost:1e6});
  assert.equal(m.requiredLeads,'10000000000000000000');
  assert.equal(m.upfront,'10000000000000000000.00');
  const n=plan(10,{revenue:100,ordersPerCustomer:3,leads:3,conversion:100});
  assert.equal(n.minConversion,'133.3334');
  assert.deepEqual(n.constraints,['funnel']);
});

test('challenge inputs require explicit compatible units, periods, precision and ranges',()=>{
  for(const goal of [{},{revenue:0},{revenue:-1},{revenue:1e10},{revenue:1,conversion:101},{revenue:1,conversion:-1},
    {revenue:1,ordersPerCustomer:0},{revenue:1,cashAvailable:-1},{revenue:1.00001},{revenue:2,capacity:1.5}])
    assert.throws(()=>request({goal}));
  for(const patch of [{metric:undefined},{scope:undefined},{scope:' Q1'},{kind:'guaranteed'},{unit:'USD '} ]){
    const doc=challengeExample('en');
    Object.assign(doc.blocks[0].citations[0],patch);
    assert.throws(()=>validate(JSON.parse(JSON.stringify(doc)),onlyBrief));
  }
});

test('offline grading returns safe conflict indices and constraints without business data',()=>{
  const doc=challengeExample('en');
  const result=gradeDocument(doc,[...pages,
    {doc:'Pilot slides',page:1,text:'USD 6,000. The kitchen can handle 400 orders per month at current staffing.'},
    {doc:'Pilot slides',page:2,text:'1,000 leads. Management expects a 20% conversion rate. Each converted buyer is assumed to place 2 orders per month.'},
    {doc:'Settlement',page:1,text:'USD 4,400.'},
    {doc:'Pilot slides',page:3,text:'The May pilot recorded 210 paid orders.'},
    {doc:'Settlement',page:2,text:'For each paid order we received USD 12.'}],spec);
  assert.deepEqual([result.pageMatches,result.matched],[12,10]);
  assert.deepEqual(result.comparisons.map(g=>[g.indices,g.conflict]),[[[1,2],true],[[3,4],false]]);
  assert.deepEqual(result.flagged,[1,2]);
  assert.deepEqual(result.constraints,['capacity','funnel','cash']);
  assert.doesNotMatch(JSON.stringify(result),/Harbor|Settlement|Pilot|6000|210/);
});

test('goal citations cannot override a target or retain unsupported assumptions',()=>{
  for(const [key,patch,result] of [
    ['revenue',{basis:'observed'},'orders'],['revenue',{value:6100},'orders'],
    ['conversion',{unit:'index'},'requiredLeads'],['capacity',{basis:'target'},'priceFloor'],
    ['cashAvailable',{quote:'No cash reported.'},'cashGap'],['leads',{value:55},'minConversion']
  ]){
    const doc=challengeExample('en'),b=doc.blocks[0];
    Object.assign(b.citations.find(c=>c.goalField===key),patch);
    validate(doc,onlyBrief);
    const copy=structuredClone(doc);
    const report=spec.briefReport(b,'en');
    assert.deepEqual(report.excluded,['goal.'+key]);
    assert.equal(report.lens.goal?.[result],undefined);
    assert.equal(report.lens.stress?.goal?.[result],undefined);
    assert.deepEqual(doc,copy);
  }
});

test('monthly stress inputs stay in the optional brief and retain one shared baseline',()=>{
  for(const locale of ['en','zh-Hant','zh-Hans']){
    const doc=stressExample(locale),before=structuredClone(doc);
    validate(doc,onlyBrief);
    assert.throws(()=>core.validate(doc));
    const report=spec.briefReport(doc.blocks[0],locale),x=report.stress;
    assert.equal(report.decision,'verify');
    assert.equal(report.models.length,1);
    assert(!report.questions.join().includes('discount'));
    const r=spec.stressReview(x,x.cases[0].changes,locale);
    assert.deepEqual([r.base.endCash,r.plan.endCash,r.plan.minCash,r.plan.firstDeficit,r.plan.firstLoss,r.gap],
      [30920,-4404,-6019,2,1,7519]);
    assert.equal(r.plan.rows[11].profit,743);
    assert.deepEqual(r.drivers.map(d=>[d.key,d.delta]),[['delay',-20772],['churn',-8780],['variableCost',-8601],['cac',-2880]]);
    assert.notEqual(r.drivers.reduce((amount,d)=>amount+d.delta,0),r.plan.endCash-r.base.endCash);
    assert.equal(spec.stressReview(x,x.cases[1].changes,locale).plan.conversion,10.5);
    const text=summary(doc,true);
    for(const value of ['30920.00','-4404.00','7519.00','M2',x.cases[1].label])assert(text.includes(value),value);
    assert.deepEqual(doc,before);
  }
});

test('cash lows include opening outlay, earliest ties and deficits hidden by a positive close',()=>{
  const x={price:10,variableCost:0,fixedCost:4,opening:3,reserve:2,delay:1,months:3,
    customers:1,capacity:1,leads:0,cac:0,conversion:0,churn:0,elasticity:0};
  const r=spec.stressReview(x,{},'en');
  assert.deepEqual([r.plan.endCash,r.plan.minCash,r.lowMonth,r.gap],[11,-1,1,3]);
  assert.equal(spec.stressReview(x,{fixedCost:10}).lowMonth,1);
  assert.equal(spec.stressReview({...x,outlay:5},{fixedCost:0}).lowMonth,0);
  const text=summary(validate(stressExample('en')),true);
  assert.match(text,/Low USD -6019\.00 \(M6\)/);
  assert.match(text,/Low USD 8500\.00 \(T0\)/);
});

test('reverse stress thresholds are the first failing cent and shortest lag, including opening shortfalls',()=>{
  const b=stressExample('en').blocks[0],x=spec.briefReport(b,'en').stress;
  for(const changes of [{},...x.cases.map(c=>c.changes),{capacity:0,fixedCost:0}]){
    const r=spec.stressReview(x,changes,'en');
    for(const [threshold,flag] of [[r.firstLossCost,'firstLoss'],[r.firstDeficitCost,'firstDeficit']]){
      assert.notEqual(spec.stressPlan(x,{...changes,fixedCost:threshold})[flag],null);
      if(threshold>0)assert.equal(spec.stressPlan(x,{...changes,fixedCost:Math.round(threshold*100-1)/100})[flag],null);
    }
    const delays=Array.from({length:7},(_,delay)=>spec.stressPlan(x,{...changes,delay}).firstBreach);
    const first=delays.findIndex(m=>m!==null);
    assert.equal(r.breachDelay,first<0?null:first);
  }
  const opening=spec.stressReview({...x,opening:0},{},'en');
  assert.equal(opening.plan.firstBreach,0);
  assert.equal(opening.breachDelay,0);
  assert.equal(opening.gap,1500);
  assert.equal(spec.stressReview({...x,opening:1e6},{},'en').breachDelay,null);
});

test('invalid scenarios, scales, hidden changes and incomplete stress data never manufacture a result',()=>{
  const b=stressExample('en').blocks[0],base=b.stress;
  for(const patch of [{price:0},{delay:7},{variableCost:1.111},{opening:-1}])assert.throws(()=>request({...b,...patch}));
  for(const patch of [{months:25},{churn:100.01},{elasticity:-1},{capacity:1.5},{conversion:0.001},{cac:1e7},
    {cases:[base.cases[0],base.cases[0]]},... [{},{opening:8},{churn:101},{price:0},{delay:7},{fixedCost:-1},
      {conversion:3.333}].map(changes=>({cases:[{label:'Test',changes}]}))])
    assert.throws(()=>request({...b,stress:{...base,...patch}}),JSON.stringify(patch));
  for(const key of ['opening','price','delay','reserve','fixedCost','variableCost']){
    const partial=structuredClone(b);
    delete partial[key];
    request(partial);
    const report=spec.briefReport(partial,'en');
    assert.equal(report.stress,null);
    assert.equal(report.decision,'incomplete');
  }
});

test('contradictory source records and goal values cannot be silently reused in stress cases',()=>{
  const doc=stressExample('en'),b=doc.blocks[0];
  const c={doc:'Ledger',page:1,label:'Acquisition',quote:'Cost USD 22.',value:22,unit:'USD',origin:'ledger',
    basis:'observed',stressField:'cac',metric:'CAC',scope:'May paid'};
  b.citations=[c];
  validate(doc,onlyBrief);
  assert(spec.briefReport(b,'en').stress);
  b.citations.push({...c,doc:'Bank',origin:'bank',quote:'Cost USD 28.',value:28});
  const report=spec.briefReport(b,'en');
  assert.deepEqual(report.excluded,['stress.cac']);
  assert.equal(report.stress,null);
  assert.equal(report.models[0].block.type,'capacity');
  for(const patch of [{unit:'%'},{basis:'target'},{basis:'unknown'},{value:23},{quote:'Undisclosed.'}]){
    b.citations=[{...c,...patch}];
    assert.equal(spec.briefReport(b,'en').stress,null);
  }
  b.citations=[{...c,field:'price'}];
  assert.throws(()=>validate(doc,onlyBrief));
});

test('critical checks and market constraints override a narrow positive verdict',()=>{
  const check={label:'Permit',source:'Synthetic',method:'quick-screen',detail:'Denied',action:'Review',critical:true,status:'blocked'};
  const costs={price:1,variableCost:0,fixedCost:100,ordersPerStore:1};
  const invest={initial:1000,rate:.125,period:'Year',flows:[600,600,600],source:'Synthetic'};
  const report=b=>spec.briefReport(request(b).blocks[0],'en');
  for(const intent of ['economics','investment','operations']){
    const r=report({intent,...intent==='investment'?invest:costs,checks:[check]});
    assert.equal(r.decision,'stop');
    assert.match(r.findings.join(),/Permit/);
  }
  assert.equal(report({...costs,intent:'economics'}).decision,'verify');
  const market=report({...costs,demand:{base:1,steps:[{label:'Reach',rate:100,source:'Synthetic'}]},checks:[{...check,status:'supported'}]});
  assert.equal(market.decision,'verify');
  assert.match(market.findings.join(),/shortfall 99/);
  const sub=report({price:.01,fixedCost:.0001,variableCost:0,cash:{opening:0,reserve:0,delay:0,months:[{label:'M1',orders:0}]}});
  assert.match(sub.findings.join(),/USD -0.0001.*USD 0.0001/);
  for(const constraint of [{leads:0},{conversion:0}]){
    assert(report({...costs,goal:{revenue:1,...constraint}}).lens.goal.constraints.includes('funnel'));
  }
});

test('stress shares the linked T0 outlay and keeps direct forecasts independent',()=>{
  const stress={months:1,customers:1,capacity:1,leads:0,cac:0,churn:0,conversion:0,elasticity:0};
  const inputs={price:1,variableCost:0,fixedCost:0,opening:100,reserve:50,delay:0,stress};
  const report=b=>spec.briefReport(request({...inputs,...b}).blocks[0],'en');
  const linked={...block,...inputs,type:"brief",initial:100,rate:0,periods:1};
  delete linked.alternatives;
  const rejected={doc:'A',page:1,label:'Outlay',origin:'ledger',basis:'observed',quote:'EUR 100.',field:'initial',value:100,unit:'USD'};
  assert.equal(report({...linked,citations:[rejected]}).stress,null);
  const x=report(linked).stress,r=spec.stressReview(x,{},'en');
  assert.deepEqual([r.plan.minCash,r.plan.endCash,r.gap],[0,1,50]);
  assert.equal(spec.stressReview({...x,outlay:110},{},'en').plan.firstDeficit,0);
  assert.equal(spec.stressReview(report({initial:100,rate:.125,period:'Year',flows:[150],source:'Synthetic'}).stress,{},'en').plan.endCash,101);
  assert(report({ordersPerStore:1,currentStores:1}).stress);
  assert.match(spec.stressReview({...x,opening:1e6,outlay:0},{},'en').limits[1],/Outside simulation range/);
  const small=spec.stressPlan({...x,months:24,capacity:19,customers:19,churn:5,price:10,variableCost:1,fixedCost:100});
  assert(small.rows.at(-1).customers<8&&small.firstLoss!==null);
  assert.equal(spec.stressPlan({...x,months:2,customers:0,leads:1,conversion:50}).rows[1].customers,1);
});

test('quoted currency and precision must support the numeric binding',()=>{
  const b={price:12,currency:'USD'};
  for(const quote of ['Price EUR 12.','Price 12 EUR.','Price USD 1.200.']){
    const citation={doc:'A',page:1,label:'Price',origin:'ledger',basis:'observed',quote,field:'price',value:quote.includes('1.200')?1.2:12,unit:'USD'};
    const r=spec.briefReport({...b,price:citation.value,citations:[citation]},'en',[{doc:'A',page:1,text:quote}]);
    assert.deepEqual(r.excluded,['price']);
    assert(!r.sources.rows[0].verified);
  }
  assert.match(summary(request({initial:1,rate:100,period:'Year',flows:[4.01],source:'Synthetic',intent:'investment'})),/NPV 1.01/);
});
