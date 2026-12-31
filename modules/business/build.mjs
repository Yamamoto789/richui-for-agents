// Only repository sources are compiled. All generated files live in a separate directory.
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {compile} from '../../src/compile.mjs';
import {buildCSS} from '../../design/build.mjs';
import {stressExample} from './stress-example.mjs';
import {challengeExample} from './challenge-example.mjs';
import {sourceExample} from './source-example.mjs';
import {briefExample,mixedExample,partialExample} from './brief-example.mjs';
import {example} from './example.mjs';
import {auditExample} from './audit-example.mjs';
import {strategyExample} from './strategy-example.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const linked={
  required:['demand','adoption','maxStores','ordersPerStore','price','variableCost','fixedCost','opening','reserve','initial','rate','delay','periods','checks','source'],
  optional:['assumption','currency','why','perspective','alternatives'],summary:['linked'],renderer:'linkedView',
  hint:'Monthly store funnel, capacity, collections, DCF and evidence. Each supplied demand rate needs a source or assumption.',
  sample:({tr})=>[tr('聯動試算','Linked plan','联动试算'),{type:'linked',demand:{base:100,steps:[
    {label:tr('可觸及','Reachable','可触及'),rate:20,assumption:tr('假設兩成','Assume 20%','假设两成')}]},
    adoption:20,maxStores:6,ordersPerStore:100,price:3,variableCost:1,fixedCost:600,opening:2000,reserve:500,
    initial:900,rate:1,delay:0,periods:6,source:tr('模擬','Synthetic','模拟'),checks:[{
      label:tr('收款','Collection'),detail:tr('尚未確認','Unverified','尚未确认'),status:'unknown',method:'quick-screen',
      dependsOn:['delay'],action:tr('核對合約','Read terms','核对合同')}]}]
};
const strategy={
  required:[...linked.required,'factors'],optional:[...linked.optional,'audit'],summary:['strategyReview'],renderer:'businessStrategyView',
  hint:'Review strategy against linked outcomes. Reference checks by label. Use observed metrics only. Use audit for dated records with shared origins.',
  sample:({tr})=>{
    const label=tr('留存','Retention','留存');
    return [tr('策略執行','Strategy review','战略执行'),{type:'strategy',demand:{base:20,steps:[
      {label:tr('可觸及','Reachable','可触达'),rate:100,assumption:tr('同區','Local','同区')}]},
      adoption:20,maxStores:6,ordersPerStore:100,price:3,variableCost:1,fixedCost:600,opening:2000,reserve:500,
      initial:900,rate:1,delay:0,periods:6,source:tr('模擬','Synthetic','模拟'),
      checks:[{label,method:'seven-domains',status:'unknown',detail:tr('僅有試單','Trial only','只有试单'),
        action:tr('查核回購','Check reorders','核实复购'),dependsOn:['price']}],
      factors:[{axis:'moat',label,claim:tr('留存待驗證','Retention untested','留存待验证'),refs:[label],
        owner:tr('業務','Sales','销售'),action:tr('回訪買家','Contact buyers','回访买家')}]}];
  }
};
const brief={
  required:[],optional:[...strategy.required,...strategy.optional,'citations','goal','stress','intent','flows','period','operating','cash','currentStores'],
  renderer:'briefView',summary:['brief'],
  hint:'BP review: supply known facts only. Default review chooses the most complete applicable models. Never invent missing assumptions.',
  sample:({tr})=>[tr('計畫審查','Plan review','计划审查'),{type:'brief',price:3,variableCost:1,fixedCost:600,
    source:tr('模擬','Synthetic','模拟'),checks:[{label:tr('續訂','Renewal','续订'),method:'quick-screen',status:'unknown',
      detail:tr('僅有試單','Pilot only','仅有试单'),action:tr('查核續訂單','Check renewals','核查续订单')}]}]
};
export function buildBusiness(parent){
  mkdirSync(parent,{recursive:true});
  const out=mkdtempSync(join(parent,'richui-business-'));
  const skill=join(out,'skills/rich-ui'),scripts=join(skill,'scripts');
  for(const file of JSON.parse(read('../../integrations/npm-files.json'))){
    if(!file.startsWith('skills/rich-ui/'))continue;
    mkdirSync(dirname(join(out,file)),{recursive:true});
    copyFileSync(join(root,file),join(out,file));
  }
  compile(pathToFileURL(scripts+'/'),{
    components:{linked,strategy,brief},consulting:['linked','strategy','brief'],schema:read('schema.js'),filter:read('filter.js'),validate:read('validate.js')+read('brief-validate.js'),
    logic:read('linked.js')+read('frameworks.js')+read('audit.js')+read('audit-labels.js')+read('strategy.js')+read('labels.js')+read('brief.js')+
      read('source-plan.js')+read('cross-plan.js')+read('challenge.js')+read('source-case.js')+read('stress-plan.js')+read('stress-review.js')+read('brief-report.js')+'\nexport {sourceCase,briefReport,goalPlan,stressReview,stressPlan};\n',
    helpers:['auditPlan','auditLabel','linkedPlan','strategyFrameworks','strategyPlan','strategyLabel','briefPlan','sourcePlan','crossPlan','goalPlan','challengeLens','sourceCase','stressPlan','stressReview','stressInput','briefReport'],
    // The default diagrams already use strategyView. Scope the business renderer independently.
    views:read('panel.js')+read('trace.js')+'const businessStrategyView=('+read('strategy-view.js')+');\n'+read('source-view.js')+read('lens-view.js')+read('stress-view.js')+read('brief-view.js'),
    summaries:{linked:read('summary.js'),strategyReview:read('strategy-summary.js'),brief:read('brief-summary.js')},
    guidance:"  if(kinds.includes('brief'))priority.push('brief: BP review.');\n  if(kinds.includes('linked'))priority.push('linked: DCF.');\n  if(kinds.includes('strategy'))priority.push('strategy: audit.');\n"
  });
  writeFileSync(join(scripts,'ui.css'),buildCSS()+'\n'+read('panel.css')+'\n'+read('strategy.css')+'\n'+read('trace.css')+'\n'+read('brief.css')+'\n'+read('source.css')+'\n'+read('lens.css')+'\n'+read('stress.css'));
  const guide=read('brief-guide.md')+'\n'+read('guide.md')+'\n';
  writeFileSync(join(skill,'frameworks.md'),guide+read('../../skills/rich-ui/frameworks.md'));
  appendFileSync(join(skill,'SKILL.md'),'\n'+guide);
  return out;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out=buildBusiness(join(root,'dist'));
  const {render}=await import(pathToFileURL(join(out,'skills/rich-ui/scripts/render.mjs')));
  for(const [id,make] of [['linked',example],['strategy',strategyExample],['audit',auditExample],
    ['brief',briefExample],['mixed',mixedExample],['partial',partialExample],['sources',sourceExample],['challenge',challengeExample],['stress',stressExample]])for(const locale of ['zh-Hant','en','zh-Hans']){
    const doc=make(locale),base=join(out,id+'.'+locale);
    writeFileSync(base+'.json',JSON.stringify(doc,null,2)+'\n');
    writeFileSync(base+'.html',render(doc));
  }
  console.log(out);
}
