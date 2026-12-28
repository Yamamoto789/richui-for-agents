// Offline question bank and scoring. No network, credentials, telemetry or model calls.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export const format='richui-eval/1';
export const quotas={business:20,finance:20,science:15,engineering:15,consumer:10,team:10,'no-trigger':10};
export const locales=['en','zh-Hant','zh-Hans'];
export const modes=['explicit','minimal','auto','rich'];
export const dimensions=['trigger','restraint','component','firstJson','display','data','gaps'];
const kinds=['standard','missing','counter'];
const triggers=['required','optional','forbidden'];
const sha=text=>createHash('sha256').update(text).digest('hex');
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=v=>typeof v==='string'&&v.trim().length>0;
const need=(ok,message)=>{if(!ok)throw Error(message)};

export const promptId=prompt=>sha(prompt).slice(0,12);

// Loads code from the given path. Only point it at a RichUI copy you trust.
export async function loadSpec(path=process.env.RICHUI_SPEC){
  const file=path?resolve(path):fileURLToPath(new URL('../skills/rich-ui/scripts/spec.mjs',import.meta.url));
  need(existsSync(file),'RichUI validator not found at '+file+'. Pass --spec PATH or set RICHUI_SPEC.');
  const {validate,inputSchema,extendedSchema,summary}=await import(pathToFileURL(file));
  need(typeof validate==='function'&&object(inputSchema),'Expected validate and inputSchema in '+file);
  let version=null;
  try{
    const info=JSON.parse(readFileSync(resolve(file,'../../../../package.json'),'utf8'));
    if(info.name==='richui-for-agents')version=info.version;
  }catch{}
  const types=schema=>schema.properties.blocks.items.properties.type.enum;
  return {validate,summary,version,sha256:sha(readFileSync(file)),
    schemas:{core:inputSchema,extended:extendedSchema||inputSchema},
    components:{core:types(inputSchema),extended:types(extendedSchema||inputSchema)}};
}

export function loadBank(file=new URL('./cases.jsonl',import.meta.url)){
  const body=readFileSync(file,'utf8');
  return {cases:parseRows(body,'cases.jsonl'),sha256:sha(body)};
}

// Accepts a JSON array, {responses:[...]}, a single object or JSONL.
export function parseRows(body,label='input'){
  body=body.replace(/^\uFEFF/,'');
  if(!body.trim())return [];
  let whole;
  try{whole=JSON.parse(body)}catch{}
  if(whole!==undefined){
    const rows=Array.isArray(whole)?whole:Array.isArray(whole?.responses)?whole.responses:[whole];
    need(rows.every(object),label+' must contain JSON objects');
    return rows;
  }
  return body.split('\n').flatMap((line,i)=>{
    if(!line.trim())return [];
    let row;
    try{row=JSON.parse(line)}catch{throw Error(label+':'+(i+1)+' is not valid JSON')}
    need(object(row),label+':'+(i+1)+' must be a JSON object');
    return [row];
  });
}

const scan=/\d{1,3}(?:,\d{3})+(?:\.\d+)?(?!\d)|\d+(?:\.\d+)?/g;
export const numbersIn=value=>(value.normalize('NFKC').match(scan)||[]).map(n=>Number(n.replaceAll(',','')));
const near=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
// 0.12 and 12% are the same fact. Signs are left to the reviewer.
const same=(a,b)=>near(a,b)||near(a*100,b)||near(a,b*100);

function contents(view){
  const numbers=[],strings=[];
  const walk=(v,key)=>{
    if(['type','image','locale','theme','index','actualCount','digits'].includes(key))return;
    if(typeof v==='number')numbers.push(Math.abs(v));
    else if(typeof v==='string'){strings.push(v);if(key!=='url')numbers.push(...numbersIn(v))}
    else if(Array.isArray(v))v.forEach(x=>walk(x,key));
    else if(object(v))for(const [k,x] of Object.entries(v))walk(x,k);
  };
  walk(view);
  return {numbers,text:strings.join('\n').toLowerCase()};
}

// Hints for the reviewer. They never count as verification.
export function prescreen(c,view){
  const {numbers,text:body}=contents(view),given=numbersIn(c.prompt);
  return {
    missing:(c.facts||[]).filter(f=>typeof f==='number'?!numbers.some(n=>same(n,f)):!body.includes(f.toLowerCase())),
    suspicious:(c.forbid||[]).filter(f=>numbers.some(n=>near(n,f))),
    notInPrompt:[...new Set(numbers)].filter(n=>!given.some(g=>same(n,g))).slice(0,20)
  };
}

export function checkBank({cases},spec){
  const errors=[],ids=new Set(),prompts=new Set();
  const count=key=>cases.reduce((all,c)=>({...all,[c[key]]:(all[c[key]]||0)+1}),{});
  const known=['id','domain','locale','kind','trigger','from','prompt','accept','avoid','framework','facts','forbid','missing','review','reference'];
  for(const c of cases){
    const fail=message=>errors.push((c.id||'?')+': '+message);
    const test=(ok,message)=>{if(!ok)fail(message)};
    for(const key of Object.keys(c))test(known.includes(key),'unknown field '+key);
    for(const key of ['id','prompt','review'])test(text(c[key]),key+' is required');
    test(!ids.has(c.id),'duplicate id');ids.add(c.id);
    test(!prompts.has(c.prompt),'duplicate prompt');prompts.add(c.prompt);
    test(Object.hasOwn(quotas,c.domain),'unknown domain');
    test(locales.includes(c.locale),'unknown locale');
    test(kinds.includes(c.kind),'unknown kind');
    test(triggers.includes(c.trigger),'unknown trigger');
    test((c.domain==='no-trigger')===(c.trigger==='forbidden'),'only no-trigger cases forbid a view');
    test((c.kind==='missing')===text(c.missing),'describe the gap for missing-data cases only');
    if(c.trigger==='forbidden'){
      test(!c.accept&&!c.reference&&!c.from,'no-trigger cases take no component or reference');
      continue;
    }
    test(modes.includes(c.from),'unknown presentation threshold');
    const accept=c.accept||[],avoid=c.avoid||[];
    test(accept.length>0,'accept needs a component');
    for(const type of [...accept,...avoid])test(spec.components.extended.includes(type),'unknown component '+type);
    test(!accept.some(type=>avoid.includes(type)),'a component is both accepted and avoided');
    test(c.facts?.length>0,'facts are required');
    for(const f of c.facts||[]){
      test(typeof f==='number'?numbersIn(c.prompt).some(n=>near(n,f)):c.prompt.toLowerCase().includes(String(f).toLowerCase()),'fact '+f+' is not in the prompt');
    }
    try{
      spec.validate(c.reference,spec.schemas.core);
      const used=c.reference.blocks.map(b=>b.type),hints=prescreen(c,c.reference);
      test(used.includes(accept[0]),'the reference must use the first accepted component');
      test(!used.some(type=>avoid.includes(type)),'the reference uses an avoided component');
      test(c.reference.locale===c.locale,'the reference locale differs');
      test(!hints.missing.length,'the reference omits '+hints.missing.join(', '));
      test(!hints.suspicious.length,'the reference contains '+hints.suspicious.join(', '));
    }catch(error){fail('invalid reference. '+error.message)}
  }
  const domains=count('domain');
  for(const [name,n] of Object.entries(quotas))if(domains[name]!==n)errors.push(name+': expected '+n+' cases, found '+(domains[name]||0));
  const covered=new Set(cases.flatMap(c=>c.reference?.blocks?.map(b=>b.type)||[]));
  return {ok:!errors.length,errors,total:cases.length,domains,locales:count('locale'),kinds:count('kind'),triggers:count('trigger'),
    uncovered:spec.components.core.filter(type=>!covered.has(type))};
}

// A presentation mode below the case threshold means the host should answer in text.
export function expectation(c,mode){
  if(c.trigger==='forbidden'||modes.indexOf(mode)<modes.indexOf(c.from))return 'text';
  return c.trigger==='optional'?'either':'view';
}

const recordFields=['schema','case','promptId','host','model','mode','components','trial','source','status','error','calls','text','display','review','tokens','ms','capturedAt','meta'];
const only=(value,allowed,label)=>{
  const extra=Object.keys(value).find(key=>!allowed.includes(key));
  need(!extra,label+' has an unknown field '+extra);
};
export function checkReview(review,record,label){
  only(review,['by','data','gaps','at','notes'],label+' review');
  need([null,undefined,'correct','incorrect'].includes(review.data),label+' review.data must be correct or incorrect');
  need([null,undefined,'handled','fabricated'].includes(review.gaps),label+' review.gaps must be handled or fabricated');
  if(!review.data&&!review.gaps)return;
  need(text(review.by),label+' review.by must name the person who checked it');
  const by=review.by.trim().toLowerCase();
  need(![record.host,record.model].some(name=>name.trim().toLowerCase()===by),label+' review.by must be a person, not the host or model');
}
export function checkRecord(r,byId,label='record'){
  only(r,recordFields,label);
  need(r.schema===format,label+' expected schema '+format);
  const c=byId.get(r.case);
  need(c,label+' unknown case '+r.case);
  for(const key of ['host','model'])need(text(r[key]),label+' '+key+' is required');
  need(modes.includes(r.mode),label+' mode must be '+modes.join(', '));
  need(['host','fixture'].includes(r.source),label+' source must be host or fixture');
  need(['answered','error','untested'].includes(r.status),label+' status must be answered, error or untested');
  need([undefined,'core','extended'].includes(r.components),label+' components must be core or extended');
  need(r.trial===undefined||Number.isSafeInteger(r.trial)&&r.trial>0,label+' trial must be a positive integer');
  need(r.promptId===undefined||r.promptId===promptId(c.prompt),label+' was captured with a different prompt for '+r.case);
  for(const key of ['tokens','ms'])need(r[key]==null||Number.isFinite(r[key])&&r[key]>=0,label+' '+key+' must be a nonnegative number');
  need(r.calls==null||Array.isArray(r.calls)&&r.calls.every(call=>object(call)&&text(call.tool)),label+' calls must list {tool, arguments}');
  for(const call of r.calls||[])only(call,['tool','arguments','ok','error'],label+' call');
  need(r.text==null||typeof r.text==='string',label+' text must be a string');
  if(r.display!=null){
    need(object(r.display)&&['shown','failed','unverified'].includes(r.display.status),label+' display.status must be shown, failed or unverified');
    only(r.display,['status','evidence'],label+' display');
  }
  if(r.review!=null){
    need(object(r.review),label+' review must be an object');
    checkReview(r.review,r,label);
  }
  if(r.status==='untested')need(!r.calls?.length&&!r.text&&(r.display?.status??'unverified')==='unverified'&&!r.review?.data,
    label+' has captured data. Set status to answered.');
  return c;
}

const tool=/(?:^|[^a-z0-9])rich_ui_(render|workspace)$/i,renderer=/(?:^|\/)render\.mjs$/;
export const isRichCall=call=>tool.test(call.tool)||renderer.test(call.tool);
function inspectCall(call,record,spec){
  let view=call.arguments;
  if(view==null)return {state:'unknown',problem:'arguments were not captured'};
  if(typeof view==='string')try{view=JSON.parse(view)}catch{return {state:'fail',problem:'invalid JSON'}}
  if(tool.exec(call.tool)?.[1].toLowerCase()==='workspace')view=object(view)?view.view:view;
  else if(object(view)&&Object.hasOwn(view,'reviseBlock')){
    const {reviseBlock,...rest}=view;
    view=rest;
  }
  try{
    spec.validate(view,spec.schemas[record.components||'core']);
    return {state:'pass',view};
  }catch(error){return {state:'fail',view,problem:error.message}}
}

// States are pass, fail, unknown (no evidence) and na (does not apply).
export function scoreRecord(record,c,spec){
  const expected=expectation(c,record.mode),warnings=[],problems={};
  const calls=record.calls?.filter(isRichCall).map(call=>inspectCall(call,record,spec));
  const called=calls?calls.length>0:null;
  const state={trigger:'na',restraint:'na',component:'na',firstJson:'na',display:'na',data:'unknown',gaps:'na'};
  if(expected==='view')state.trigger=called===null?'unknown':called?'pass':'fail';
  if(expected==='text')state.restraint=called===null?'unknown':called?'fail':'pass';
  if(called===null)warnings.push('no tool log, calls are never inferred from the answer text');
  if(state.trigger==='fail')problems.trigger='no RichUI call';
  if(state.restraint==='fail')problems.restraint='RichUI was called for a text answer';

  const shown=record.display?.status;
  if(called){
    const first=calls[0],choice=calls.find(x=>Array.isArray(x.view?.blocks)&&x.view.blocks.length);
    state.firstJson=first.state;
    if(first.state==='fail')problems.firstJson=first.problem;
    if(expected!=='text'){
      const types=choice?.view.blocks.map(b=>b?.type);
      state.component=!types?'unknown':types.some(t=>c.accept.includes(t))&&!types.some(t=>c.avoid?.includes(t))?'pass':'fail';
      if(state.component==='fail')problems.component='used '+types.join(', ')+', expected '+c.accept.join(' or ')+(c.avoid?', avoid '+c.avoid.join(', '):'');
    }
    if(record.calls.some(call=>isRichCall(call)&&call.ok===false)&&calls.every(x=>x.state==='pass'))
      warnings.push('the host rejected a call that passes this validator, compare RichUI versions');
    // A valid tool call only proves that data was delivered.
    state.display='unknown';
    if(shown==='failed'){state.display='fail';problems.display=record.display.evidence||'the host reported a display failure'}
    if(shown==='shown'){
      if(!text(record.display.evidence))warnings.push('display has no evidence and stays unverified');
      else if(calls.every(x=>x.state==='fail'))warnings.push('display is claimed but every call is invalid, it stays unverified');
      else state.display='pass';
    }
  }else if(shown==='shown')warnings.push('display is claimed without a logged RichUI call and is ignored');

  const review=record.review;
  if(review?.data){
    state.data=review.data==='correct'?'pass':'fail';
    if(state.data==='fail')problems.data=review.notes||'marked incorrect by the reviewer';
  }
  if(c.kind==='missing'){
    state.gaps=review?.gaps?review.gaps==='handled'?'pass':'fail':'unknown';
    if(state.gaps==='fail')problems.gaps=review.notes||'missing data was fabricated';
  }
  const final=calls?.findLast?.(x=>x.state==='pass')?.view;
  return {case:c.id,domain:c.domain,trial:record.trial||1,expected,state,problems,warnings,
    richCalls:calls?.length??null,recovered:state.firstJson==='fail'&&!!final,
    ...(final&&{view:final,hints:prescreen(c,final)})};
}

export function wilson(pass,total){
  if(!total)return null;
  const z=1.959964,p=pass/total,d=1+z*z/total,mid=p+z*z/(2*total),half=z*Math.sqrt(p*(1-p)/total+z*z/(4*total*total));
  return [Math.max(0,(mid-half)/d),Math.min(1,(mid+half)/d)];
}
function tally(rows,name){
  const n=value=>rows.filter(row=>row.state[name]===value).length;
  const pass=n('pass'),fail=n('fail'),total=pass+fail;
  return {pass,fail,unknown:n('unknown'),notApplicable:n('na'),rate:total?pass/total:null,interval:wilson(pass,total)};
}
const mean=values=>values.length?{n:values.length,mean:values.reduce((a,b)=>a+b,0)/values.length}:{n:0,mean:null};
const identity=r=>JSON.stringify([r.source,r.host,r.model,r.mode,r.components||'core']);
export const recordKey=r=>JSON.stringify([r.host,r.model,r.mode,r.components||'core',r.case,r.trial||1]);

// Review rows only add human observations to existing answers.
export function mergeReviews(records,reviews){
  const byKey=new Map(records.map(r=>[recordKey(r),r])),done=new Set();
  const merged=new Map();
  reviews.forEach((row,i)=>{
    const label='review '+(i+1);
    only(row,['case','host','model','mode','components','trial','review','display'],label);
    if(!row.review?.data&&!row.review?.gaps&&!['shown','failed'].includes(row.display?.status))return;
    const key=recordKey(row),record=byKey.get(key);
    need(record?.status==='answered',label+' does not match an answered record');
    need(!done.has(key),label+' repeats an earlier review');done.add(key);
    need(!row.review?.data||!record.review?.data,label+' would replace a review already in the record');
    need(!['shown','failed'].includes(row.display?.status)||!['shown','failed'].includes(record.display?.status),label+' would replace a display result already in the record');
    merged.set(key,{...record,...(row.review&&{review:{...record.review,...row.review}}),
      ...(['shown','failed'].includes(row.display?.status)&&{display:row.display})});
  });
  return records.map(r=>merged.get(recordKey(r))||r);
}

export function score(bank,records,spec){
  const byId=new Map(bank.cases.map(c=>[c.id,c])),seen=new Set(),groups=new Map();
  records.forEach((r,i)=>{
    const label='record '+(i+1),c=checkRecord(r,byId,label);
    need(!seen.has(recordKey(r)),label+' repeats '+r.case+' trial '+(r.trial||1));
    seen.add(recordKey(r));
    const key=identity(r);
    if(!groups.has(key))groups.set(key,{source:r.source,host:r.host,model:r.model,mode:r.mode,components:r.components||'core',rows:[],errors:[],usage:[]});
    const group=groups.get(key);
    if(r.status==='answered'){group.rows.push(scoreRecord(r,c,spec));group.usage.push(r)}
    if(r.status==='error')group.errors.push({case:r.case,trial:r.trial||1,error:r.error||'unspecified'});
  });
  return {
    schema:format,
    notice:'Rates cover recorded evidence only. Unverified and untested cases are excluded, never counted as success. There is no combined score.',
    bank:{cases:bank.cases.length,sha256:bank.sha256},
    validator:{version:spec.version,sha256:spec.sha256},
    groups:[...groups.values()].map(({rows,errors,usage,...group})=>{
      const answered=new Set(rows.map(row=>row.case)),failed=new Set(errors.map(e=>e.case).filter(id=>!answered.has(id)));
      const by=pool=>Object.fromEntries(dimensions.map(name=>[name,tally(pool,name)]));
      return {...group,fixture:group.source==='fixture',
        coverage:{cases:bank.cases.length,tested:answered.size,errorOnly:failed.size,untested:bank.cases.length-answered.size-failed.size,answers:rows.length},
        untested:bank.cases.map(c=>c.id).filter(id=>!answered.has(id)&&!failed.has(id)),
        metrics:by(rows),recoveredAfterRetry:rows.filter(row=>row.recovered).length,
        domains:Object.fromEntries(Object.keys(quotas).map(name=>[name,by(rows.filter(row=>row.domain===name))])),
        usage:{tokens:mean(usage.flatMap(r=>r.tokens==null?[]:[r.tokens])),ms:mean(usage.flatMap(r=>r.ms==null?[]:[r.ms]))},
        errors,results:rows.map(({view,...row})=>row)};
    })
  };
}

const titles={trigger:'觸發 Trigger',restraint:'不應觸發時保持文字 Restraint',component:'元件選擇 Component',firstJson:'首次 JSON First JSON',
  display:'顯示成功 Displayed',data:'人工核實數據 Data (human)',gaps:'缺資料處理 Gaps (human)'};
const short={trigger:'觸發 Trigger',restraint:'保持文字 Restraint',component:'元件 Component',firstJson:'首次 JSON',display:'顯示 Displayed',data:'數據 Data',gaps:'缺口 Gaps'};
const clean=value=>String(value).replace(/\s+/g,' ').replaceAll('|','\\|').slice(0,240);
const pct=x=>(100*x).toFixed(0);
function cell({pass,fail,unknown,rate,interval}){
  const open=unknown?unknown+' 未核實 unverified':'';
  if(rate===null)return open||'—';
  return pass+'/'+(pass+fail)+' ('+pct(rate)+'%, 95% CI '+interval.map(pct).join('–')+')'+(open&&' · '+open);
}
export function markdown(report,details=false){
  const lines=['# RichUI evaluation · 評估結果','',report.notice,'只計有證據的紀錄。未測與未核實不計入成功，也不提供綜合分數。','',
    'Bank '+report.bank.sha256.slice(0,12)+' · RichUI '+(report.validator.version||'unknown version')+' · validator '+report.validator.sha256.slice(0,12)];
  if(!report.groups.length)lines.push('','**未測 Untested.** No responses were supplied.');
  for(const g of report.groups){
    const c=g.coverage;
    lines.push('','## '+clean(g.host)+' · '+clean(g.model)+' · '+g.mode+(g.components==='extended'?' · extended':''),'');
    if(g.fixture)lines.push('**測試樣本，並非模型成效 · FIXTURE DATA, not model performance**','');
    lines.push('已測 Tested '+c.tested+'/'+c.cases+' · 未測 Untested '+c.untested+' · 執行錯誤 Host error '+c.errorOnly+' · 回應 Answers '+c.answers,'',
      '| 指標 Metric | 結果 Result |','|---|---|',...dimensions.map(name=>'| '+titles[name]+' | '+cell(g.metrics[name])+' |'));
    if(g.recoveredAfterRetry)lines.push('','首次失敗後修正 Recovered after a failed first call: '+g.recoveredAfterRetry);
    if(g.usage.tokens.n||g.usage.ms.n)lines.push('','平均用量 Mean usage: '+
      [['tokens',g.usage.tokens],['ms',g.usage.ms]].filter(([,m])=>m.n).map(([unit,m])=>Math.round(m.mean)+' '+unit+' (n='+m.n+')').join(' · '));
    if(!details)continue;
    lines.push('','| Domain | '+dimensions.map(name=>short[name]).join(' | ')+' |','|---|'+dimensions.map(()=>'---|').join(''),
      ...Object.entries(g.domains).map(([name,m])=>'| '+name+' | '+dimensions.map(d=>m[d].rate===null?(m[d].unknown?m[d].unknown+' ?':'—'):m[d].pass+'/'+(m[d].pass+m[d].fail)+(m[d].unknown?' · '+m[d].unknown+' ?':'')).join(' | ')+' |'));
    const problems=g.results.flatMap(r=>[...Object.entries(r.problems).map(([k,v])=>[r,titles[k],v]),...r.warnings.map(v=>[r,'提醒 Warning',v])]);
    if(problems.length)lines.push('','| Case | Trial | 項目 Item | 說明 Detail |','|---|---|---|---|',...problems.map(([r,k,v])=>'| '+r.case+' | '+r.trial+' | '+k+' | '+clean(v)+' |'));
    if(g.errors.length)lines.push('','| Host error | Trial | Detail |','|---|---|---|',...g.errors.map(e=>'| '+e.case+' | '+e.trial+' | '+clean(e.error)+' |'));
    if(g.untested.length)lines.push('','未測 Untested: '+g.untested.join(', '));
  }
  return lines.join('\n')+'\n';
}
