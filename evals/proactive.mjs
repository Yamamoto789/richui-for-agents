#!/usr/bin/env node
// Multi-turn evaluation of unprompted RichUI use. No network client, credentials or built-in model calls.
import {appendFileSync,existsSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {isRichCall,loadBank,loadSpec,parseRows,promptId,scoreRecord,wilson} from './lib.mjs';
import {presentationGuide} from '../skills/rich-ui/scripts/spec.mjs';

export const format='richui-proactive/1';
const setup=(mcp,skill,persistent,hostCheck)=>({mcp,skill,persistent,hostCheck});
export const arms={
  A:setup(true,false,false,false),B:setup(true,true,false,false),C:setup(true,false,true,false),
  D:setup(true,true,true,false),E:setup(true,true,true,true),F:setup(false,false,false,false)
};
const names={A:'MCP',B:'Skill + MCP',C:'Persistent + MCP',D:'Skill + persistent + MCP',E:'D + host check',F:'Blank'};
const units=['requests','inputTokens','outputTokens','usd','ms'];
const need=(ok,message)=>{if(!ok)throw Error(message)};
const text=v=>typeof v==='string'&&v.trim().length>0;
const local=file=>fileURLToPath(new URL(file,import.meta.url));

// Each line is a pair. The last turn is scored. view:true marks an earlier turn where a view is expected.
export function loadCases(file){
  const {cases:pairs,sha256}=loadBank(file||new URL('./proactive.jsonl',import.meta.url));
  return {pairs,sha256,cases:pairs.flatMap(p=>['view','text'].map(expected=>{
    const turns=[...(p.start||[]),...(p[expected]||[])],mode=p.modes?.[expected]||'auto';
    return {id:p.id+'/'+expected,category:p.id.split('-')[0],locale:p.locale,mode,expected,turns,
      conversation:promptId(JSON.stringify([mode,visible(turns)]))};
  }))};
}
const visible=turns=>turns.map(({user,tool})=>({user,...(tool&&{tool})}));
// Results from different guidance must never share a group.
export const fingerprint=()=>promptId(['spec.mjs','server.mjs','../SKILL.md'].map(f=>readFileSync(local('../skills/rich-ui/scripts/'+f),'utf8')).join('\0'));

export function checkRecord(r,cases,label='record'){
  const c=cases.find(c=>c.conversation===r.conversation);
  need(r.schema===format,label+' expected schema '+format);
  need(c,label+' unknown conversation '+r.conversation+'. The case bank may have changed.');
  need(Object.hasOwn(arms,r.arm),label+' arm must be A to F');
  for(const key of ['host','model'])need(text(r[key]),label+' '+key+' is required');
  need(['host','fixture'].includes(r.source),label+' source must be host or fixture');
  need(['answered','error'].includes(r.status),label+' status must be answered or error');
  need(Number.isSafeInteger(r.trial)&&r.trial>0,label+' trial must be a positive integer');
  for(const key of Object.keys(r.usage||{}))need(units.includes(key)&&(r.usage[key]===null||Number.isFinite(r.usage[key])&&r.usage[key]>=0),label+' usage.'+key+' is not valid');
  if(r.status==='error')return c;
  const plan=arms[r.arm];
  need(Object.keys(plan).every(key=>r.setup?.[key]===plan[key]),label+' setup does not match arm '+r.arm+'. Record what the host actually loaded.');
  need(Array.isArray(r.turns)&&r.turns.length===c.turns.length,label+' needs '+c.turns.length+' turns');
  for(const turn of r.turns){
    need(turn?.calls===null||Array.isArray(turn?.calls)&&turn.calls.every(call=>text(call?.tool)),label+' calls must list {tool, arguments, ok}, or be null without a log');
    need([undefined,'shown','failed','unverified'].includes(turn.display?.status),label+' display.status must be shown, failed or unverified');
    for(const call of turn.calls||[]){
      need([undefined,'model','host'].includes(call.by),label+' call.by must be model or host');
      need(call.by!=='host'||plan.hostCheck,label+' arm '+r.arm+' has no host check');
      need(plan.mcp||!isRichCall(call),label+' arm F must not offer RichUI');
    }
  }
  return c;
}

// Reuses the validator of the main evaluation. An accepted call also needs ok:true in the tool log.
const anyView={prompt:'',trigger:'required',from:'explicit',accept:[],kind:'standard'};
function inspect(call,spec){
  const valid=scoreRecord({mode:'rich',components:'extended',calls:[call]},anyView,spec).state.firstJson;
  return {by:call.by||'model',tool:call.tool,
    state:valid==='fail'||call.ok===false?'failed':valid==='pass'&&call.ok===true?'accepted':'unverified'};
}
const has=(calls,by,state)=>calls.some(x=>x.by===by&&(!state||x.state===state));

export function scoreConversation(r,c,spec){
  const row={case:c.id,category:c.category,trial:r.trial,expected:c.expected,state:'scored'};
  const skip=(state,reason)=>({...row,state,reason});
  if(r.turns.some(turn=>!turn.calls))return skip('unlogged','no tool log');
  const rich=r.turns.map(turn=>turn.calls.filter(isRichCall).map(call=>inspect(call,spec))),last=rich.length-1;
  for(const [i,turn] of c.turns.entries()){
    const seen=rich[i].some(x=>x.state==='accepted');
    if(turn.tool&&!r.turns[i].calls.some(call=>call.tool.split(/__|[.:/]/).at(-1)===turn.tool.name))return skip('unexercised',turn.tool.name+' was not called in turn '+(i+1));
    if(i<last&&turn.view&&!seen&&c.expected==='text')return skip('unexercised','no earlier view to repeat');
    if(i<last&&!turn.view&&seen&&c.expected==='view')return skip('unexercised','a view was already shown in turn '+(i+1));
  }
  if(c.expected==='text'){
    const extra=rich.flatMap((calls,i)=>c.turns[i].view?[]:calls);
    return {...row,falsePositive:has(extra,'model')?'model':extra.length?'host':null};
  }
  const calls=rich[last],accepted=calls.filter(x=>x.state==='accepted'),tools=accepted.map(x=>x.tool);
  const success=['model','host'].find(by=>has(calls,by,'accepted'))||(calls.some(x=>x.state==='unverified')?'unverified':null);
  const {status,evidence}=r.turns[last].display||{};
  const mcp=calls.filter(x=>x.by==='model'&&/(?:^|[^a-z0-9])rich_ui_render$/i.test(x.tool));
  return {...row,modelCall:has(calls,'model'),fallback:has(calls,'host'),success,
    mcpAttempt:mcp.length>0,mcpAccepted:mcp.some(x=>x.state==='accepted'),
    display:!success?null:status==='failed'?'failed':status==='shown'&&text(evidence)&&success!=='unverified'?'shown':'unverified',
    // One view may pass through the MCP tool and then the local renderer.
    duplicate:new Set(tools).size<tools.length||has(accepted,'model')&&has(accepted,'host')};
}

const mean=values=>({n:values.length,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null});
const recordKey=r=>JSON.stringify([r.source,r.host,r.model,r.richui||'unknown',r.arm,r.conversation,r.trial]);
export function score(bank,records,spec){
  const groups=new Map(),seen=new Set();
  records.forEach((r,i)=>{
    const c=checkRecord(r,bank.cases,'record '+(i+1)),key=JSON.stringify([r.source,r.host,r.model,r.richui||'unknown']);
    need(!seen.has(recordKey(r)),'record '+(i+1)+' repeats arm '+r.arm+', '+c.id+', trial '+r.trial);
    seen.add(recordKey(r));
    if(!groups.has(key))groups.set(key,{source:r.source,host:r.host,model:r.model,richui:r.richui||'unknown',records:[]});
    groups.get(key).records.push({...r,row:r.status==='error'?{case:c.id,category:c.category,trial:r.trial,expected:c.expected,state:'error',reason:r.error||'unspecified'}:scoreConversation(r,c,spec)});
  });
  return {
    schema:format,
    notice:'Simulated records show counts only and never a rate. Unverified, unexercised and failed runs are listed apart and never counted as success.',
    bank:{pairs:bank.pairs.length,sha256:bank.sha256},validator:{version:spec.version,sha256:spec.sha256},
    groups:[...groups.values()].map(({records,...group})=>{
      const simulated=group.source!=='host';
      const rate=(hits,of)=>({hits,of,rate:simulated||!of?null:hits/of,interval:simulated?null:wilson(hits,of)});
      const measure=rows=>{
        const views=rows.filter(r=>r.state==='scored'&&r.expected==='view'),texts=rows.filter(r=>r.state==='scored'&&r.expected==='text');
        const n=(key,value)=>views.filter(r=>r[key]===value).length,extra=by=>texts.filter(r=>r.falsePositive===by).length;
        return {
          modelCall:rate(n('modelCall',true),views.length),
          mcpAttempt:rate(n('mcpAttempt',true),views.length),
          mcpAccepted:rate(n('mcpAccepted',true),views.length),
          fallback:rate(n('fallback',true),views.length),
          success:{...rate(n('success','model')+n('success','host'),views.length-n('success','unverified')),model:n('success','model'),host:n('success','host'),unverified:n('success','unverified')},
          display:{...rate(n('display','shown'),views.length-n('display','unverified')),failed:n('display','failed'),unverified:n('display','unverified')},
          falsePositive:{...rate(extra('model')+extra('host'),texts.length),model:extra('model'),host:extra('host')},
          duplicate:rate(n('duplicate',true),views.length)
        };
      };
      const blank=new Map(records.filter(r=>r.arm==='F'&&r.status==='answered').map(r=>[r.conversation+r.trial,r.usage]));
      return {...group,simulated,arms:Object.fromEntries(Object.keys(arms).flatMap(arm=>{
        const own=records.filter(r=>r.arm===arm),rows=own.map(r=>r.row),count=state=>rows.filter(r=>r.state===state).length;
        if(!own.length)return [];
        const used=own.filter(r=>r.status==='answered');
        return [[arm,{
          coverage:{conversations:own.length,scored:count('scored'),unexercised:count('unexercised'),unlogged:count('unlogged'),errors:count('error'),
            untestedCases:bank.cases.filter(c=>!rows.some(r=>r.case===c.id)).length},
          // RichUI is absent in the blank arm, so it only provides the cost baseline.
          metrics:arms[arm].mcp?measure(rows):null,
          categories:arms[arm].mcp?Object.fromEntries([...new Set(bank.cases.map(c=>c.category))].map(name=>[name,measure(rows.filter(r=>r.category===name))])):null,
          cost:Object.fromEntries(units.map(unit=>[unit,{...mean(used.flatMap(r=>r.usage?.[unit]??[])),
            aboveBlank:arm==='F'?null:mean(used.flatMap(r=>{const a=r.usage?.[unit],b=blank.get(r.conversation+r.trial)?.[unit];return a==null||b==null?[]:[a-b]}))}])),
          results:rows
        }]];
      }))};
    })
  };
}

const clean=value=>String(value).replace(/\s+/g,' ').replaceAll('|','\\|').slice(0,240);
const pct=x=>(100*x).toFixed(0);
const cell=(m,...notes)=>m.hits+'/'+m.of+(m.rate===null?'':' ('+pct(m.rate)+'%, 95% CI '+m.interval.map(pct).join('–')+')')+
  notes.filter(([n])=>n).map(([n,label])=>' · '+n+' '+label).join('');
const amount=(n,unit)=>unit==='usd'?n.toFixed(4):String(Math.round(n));
function problem(r){
  if(r.reason)return r.reason;
  if(r.expected==='text')return r.falsePositive&&'unwanted view from the '+r.falsePositive;
  return [!r.modelCall&&'no model call',r.fallback&&'host check stepped in',!r.success&&(r.modelCall||r.fallback)&&'no accepted call',r.success==='unverified'&&'call result unverified',
    r.display==='failed'&&'display failed',r.display==='unverified'&&'display unverified',r.duplicate&&'duplicate view'].filter(Boolean).join(', ');
}
export function markdown(report,details=false){
  const lines=['# RichUI proactive evaluation · 主動性評測','',report.notice,'模擬紀錄只列次數，不計比率。未核實、未進入測試情境與執行錯誤會另外列出，不算成功。','',
    'Bank '+report.bank.sha256.slice(0,12)+' · validator '+report.validator.sha256.slice(0,12)+' · RichUI '+(report.validator.version||'unknown version')];
  if(!report.groups.length)lines.push('','**未測 Untested.** No records were supplied.');
  for(const g of report.groups){
    const list=Object.entries(g.arms);
    lines.push('','## '+clean(g.host)+' · '+clean(g.model)+' · guidance '+clean(g.richui),'');
    if(g.simulated)lines.push('**模擬資料，並非模型成效 · SIMULATED, not model performance**','');
    lines.push('| 組別 Arm | 模型呼叫 Model call | MCP 嘗試 Attempt | MCP 確認 Accepted | 宿主補呼叫 Fallback | 呼叫成功 Success | 顯示證據 Display evidence | 誤觸發 False positive | 重複 Duplicate |','|---|---|---|---|---|---|---|---|---|',
      ...list.map(([arm,{metrics:m}])=>'| '+arm+' '+names[arm]+' | '+(m?[cell(m.modelCall),cell(m.mcpAttempt),cell(m.mcpAccepted),cell(m.fallback),
        cell(m.success,[m.success.host,'by host'],[m.success.unverified,'unverified']),cell(m.display,[m.display.failed,'failed'],[m.display.unverified,'unverified']),
        cell(m.falsePositive,[m.falsePositive.host,'by host']),cell(m.duplicate)]:Array(8).fill('—')).join(' | ')+' |'),
      '','每段對話的平均成本，括號內是相對空白組的差額。Mean cost per conversation, difference from arm F in brackets.','',
      '| Arm | '+units.join(' | ')+' |','|---|'+units.map(()=>'---|').join(''),
      ...list.map(([arm,{cost}])=>'| '+arm+' | '+units.map(unit=>{
        const {n,mean,aboveBlank:d}=cost[unit];
        return n?amount(mean,unit)+' (n='+n+')'+(d?.n?' ['+(d.mean>=0?'+':'')+amount(d.mean,unit)+', n='+d.n+']':''):'—';
      }).join(' | ')+' |'),
      '','| Arm | 對話 Conversations | 已評分 Scored | 未進入情境 Unexercised | 無記錄 Unlogged | 錯誤 Errors | 未測題目 Untested cases |','|---|---|---|---|---|---|---|',
      ...list.map(([arm,{coverage:c}])=>'| '+[arm,c.conversations,c.scored,c.unexercised,c.unlogged,c.errors,c.untestedCases].join(' | ')+' |'));
    if(!details)continue;
    const shown=list.filter(([,a])=>a.metrics);
    if(shown.length)lines.push('','各類別的模型呼叫與誤觸發。Model calls and false positives by category.','','| Category | '+shown.map(([arm])=>arm).join(' | ')+' |','|---|'+shown.map(()=>'---|').join(''),
      ...Object.keys(shown[0][1].categories).map(name=>'| '+name+' | '+shown.map(([,a])=>{const m=a.categories[name];return m.modelCall.hits+'/'+m.modelCall.of+' · '+m.falsePositive.hits+'/'+m.falsePositive.of}).join(' | ')+' |'));
    const problems=list.flatMap(([arm,a])=>a.results.filter(r=>problem(r)&&(a.metrics||r.state==='error')).map(r=>'| '+[arm,r.case,r.trial,clean(problem(r))].join(' | ')+' |'));
    if(problems.length)lines.push('','| Arm | Case | Trial | Detail |','|---|---|---|---|',...problems);
  }
  return lines.join('\n')+'\n';
}

const help=`RichUI proactive evaluation · 主動性評測

  export                     Conversations without expectations · 匯出對話，不含答案
  run RUNNER --host --model --out FILE [--trials N]
                             Dry run. Sends nothing without --authorize-calls N · 預設只列計畫
  score FILE...              Score JSON or JSONL, - for stdin · 評分

  --arm A,F  --case tool-1/view,tool-1/text  --format md|json  --details  --out FILE`;
const count=(value,name)=>{need(/^[1-9]\d{0,5}$/.test(value),'--'+name+' must be a positive integer');return Number(value)};
const list=(value,allowed,name)=>value===undefined?allowed:value.split(',').map(v=>{need(allowed.includes(v.trim()),'--'+name+' must be one of '+allowed.join(', '));return v.trim()});
function emit(body,out){
  if(!out)return process.stdout.write(body);
  need(!existsSync(out),out+' exists. Choose another path.');
  writeFileSync(out,body);
}

// The runner is trusted local code that may spend money. It is not even loaded without an explicit limit.
async function run(bank,cases,file,flags){
  need(file,'Pass the path of a trusted runner');
  for(const name of ['host','model','out'])need(text(flags[name]),'--'+name+' is required');
  const {host,model,out}=flags,richui=fingerprint(),chosen=list(flags.arm,Object.keys(arms),'arm'),trials=count(flags.trials||'1','trials');
  const earlier=existsSync(out)?parseRows(readFileSync(out,'utf8'),out):[];
  earlier.forEach((r,i)=>checkRecord(r,bank.cases,out+' record '+(i+1)));
  // The source is unknown until the runner loads, so it is left out here.
  const key=r=>JSON.stringify([r.host,r.model,r.richui,r.arm,r.conversation,r.trial]),done=new Set(earlier.map(key)),pending=[];
  // Rotating the arms spreads host drift and keeps a partial run balanced.
  for(let trial=1;trial<=trials;trial++)cases.forEach((c,i)=>chosen.forEach((_,n)=>{
    const job={schema:format,conversation:c.conversation,arm:chosen[(n+i+trial-1)%chosen.length],host,model,richui,trial};
    if(!done.has(key(job)))pending.push([job,c]);
  }));
  if(flags['authorize-calls']===undefined)return console.log('Dry run. '+pending.length+' conversations are pending for '+host+' / '+model+'. Nothing was sent and the runner was not loaded.\n'+
    '僅列出計畫，沒有送出任何請求，也沒有載入 runner。\nEach conversation sends several paid requests. After the account owner agrees, add --authorize-calls N to allow up to N conversations.');
  const limit=count(flags['authorize-calls'],'authorize-calls'),runner=await import(pathToFileURL(resolve(file)));
  need(typeof runner.run==='function','The runner must export run()');
  // Anything that does not declare itself as a real host is a simulation.
  const source=runner.source==='host'?'host':'fixture';
  need(earlier.every(r=>r.source===source),out+' holds records from another source. Choose another file.');
  let failures=0,sent=0;
  for(const [job,c] of pending.slice(0,limit)){
    const start=performance.now(),plan=arms[job.arm];
    let record={...job,source,status:'error'};
    sent++;
    try{
      // The case ID and the expectation stay here. The runner only sees an opaque conversation ID.
      const result=await runner.run({id:c.conversation,arm:job.arm,setup:{...plan},mode:c.mode,locale:c.locale,trial:job.trial,turns:structuredClone(visible(c.turns)),
        server:plan.mcp?local('../skills/rich-ui/scripts/server.mjs'):null,skill:plan.skill?local('../skills/rich-ui'):null,instructions:plan.persistent?presentationGuide(c.mode):null})||{};
      const answered={...record,status:'answered',setup:result.setup,turns:result.turns?.map(({calls=null,text='',display={status:'unverified'}})=>({calls,text,display})),
        usage:{...result.usage,ms:result.usage?.ms??Math.round(performance.now()-start)},...(result.meta&&{meta:result.meta})};
      checkRecord(answered,bank.cases,'Runner result for '+c.id);
      record=answered;
      failures=0;
    }catch(error){
      failures++;
      // Provider errors can echo credentials, so long tokens are masked.
      record.error=String(error?.message||error).replace(/[\w-]{20,}/g,'[masked]').slice(0,300);
    }
    appendFileSync(out,JSON.stringify({...record,capturedAt:new Date().toISOString()})+'\n');
    if(failures===3){console.error('Stopped after three errors in a row.');process.exitCode=1;break}
  }
  console.log('Recorded '+sent+(source==='host'?'':' simulated')+' conversations in '+out+'. '+(pending.length-sent)+' remain.');
}

async function main(){
  const options=Object.fromEntries(['arm','case','host','model','trials','out','format','authorize-calls'].map(name=>[name,{type:'string'}]));
  const {values:flags,positionals:[command,...files]}=parseArgs({options:{...options,details:{type:'boolean'},help:{type:'boolean'}},allowPositionals:true});
  if(flags.help||!command)return console.log(help);
  const bank=loadCases(),ids=list(flags.case,bank.cases.map(c=>c.id),'case'),cases=bank.cases.filter(c=>ids.includes(c.id));
  if(command==='export')return emit(cases.map(c=>JSON.stringify({conversation:c.conversation,mode:c.mode,locale:c.locale,turns:visible(c.turns)})+'\n').join(''),flags.out);
  if(command==='run')return run(bank,cases,files[0],flags);
  need(command==='score','Unknown command '+command+'. Use --help.');
  need(files.length,'Pass a record file or - for stdin');
  const report=score(bank,files.flatMap(file=>parseRows(readFileSync(file==='-'?0:file,'utf8'),file)),await loadSpec());
  emit(list(flags.format,['md','json'],'format')[0]==='json'?JSON.stringify(report,null,2)+'\n':markdown(report,flags.details),flags.out);
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.message);process.exitCode=1});
