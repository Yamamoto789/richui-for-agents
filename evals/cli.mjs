#!/usr/bin/env node
import {appendFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {checkBank,checkRecord,format,loadBank,loadSpec,locales,markdown,mergeReviews,modes,parseRows,promptId,quotas,recordKey,score,scoreRecord} from './lib.mjs';
import {selfTest} from './selftest.mjs';

const help=`RichUI evaluation · 評估工具

  check                      Validate the 100 cases offline · 離線檢驗題庫
  self-test                  Probe the scoring rules · 自測評分規則
  export                     Prompts without expectations · 匯出題目，不含答案
  template --host --model    Blank response records · 匯出空白回應紀錄
  score FILE...              Score JSON or JSONL, - for stdin · 評分真實回應
  review FILE...             Worksheet for a human reviewer · 產生人工核實表
  run RUNNER --host --model --out FILE
                             Dry run. Sends nothing without --authorize-calls N · 預設只列計畫

  Selection  --domain a,b  --locale zh-Hant  --case biz-01,fin-02  --per-domain N
  Records    --mode auto|rich|minimal|explicit  --components core|extended  --trial N
  Output     --format FORMAT  --out FILE  --details  --force
             export json, jsonl or md · score md or json · review md or jsonl
  Other      --reviews FILE  --key (export with answers)  --spec PATH`;

const options={};
for(const name of ['domain','locale','case','per-domain','host','model','mode','components','trial','format','out','reviews','spec','authorize-calls'])options[name]={type:'string'};
for(const name of ['key','details','force','help'])options[name]={type:'boolean'};
const stop=message=>{throw Error(message)};
const jsonl=rows=>rows.map(row=>JSON.stringify(row)+'\n').join('');
const count=(value,name)=>/^[1-9]\d{0,5}$/.test(value)?Number(value):stop('--'+name+' must be a positive integer');
const pick=(value,allowed,name)=>allowed.includes(value)?value:stop('--'+name+' must be one of '+allowed.join(', '));

function select(cases,flags){
  const list=(name,allowed)=>flags[name]?.split(',').map(v=>pick(v.trim(),allowed,name));
  const domains=list('domain',Object.keys(quotas)),languages=list('locale',locales),ids=list('case',cases.map(c=>c.id));
  const limit=flags['per-domain']?count(flags['per-domain'],'per-domain'):Infinity,used={};
  const chosen=cases.filter(c=>(!domains||domains.includes(c.domain))&&(!languages||languages.includes(c.locale))&&(!ids||ids.includes(c.id))&&
    (used[c.domain]=(used[c.domain]||0)+1)<=limit);
  return chosen.length?chosen:stop('No cases match the selection');
}
function emit(body,flags){
  if(!flags.out)return process.stdout.write(body);
  if(existsSync(flags.out)&&!flags.force)stop(flags.out+' exists. Choose another path or pass --force.');
  writeFileSync(flags.out,body);
  console.error('Wrote '+flags.out);
}
const read=file=>parseRows(readFileSync(file==='-'?0:file,'utf8'),file);
function identity(flags){
  for(const name of ['host','model'])if(!flags[name]?.trim())stop('--'+name+' is required');
  return {host:flags.host,model:flags.model,mode:pick(flags.mode||'auto',modes,'mode'),
    ...(flags.components&&{components:pick(flags.components,['core','extended'],'components')}),trial:flags.trial?count(flags.trial,'trial'):1};
}
const blank=(c,who)=>({schema:format,case:c.id,promptId:promptId(c.prompt),...who,source:'host',status:'untested',
  calls:null,text:null,display:{status:'unverified',evidence:''},tokens:null,ms:null});

function exportCases(cases,flags){
  const type=pick(flags.format||'jsonl',['json','jsonl','md'],'format');
  const rows=cases.map(({id,locale,prompt,...rest})=>({case:id,promptId:promptId(prompt),locale,prompt,...(flags.key&&rest)}));
  if(type==='jsonl')return emit(jsonl(rows),flags);
  if(type==='json')return emit(JSON.stringify(rows,null,2)+'\n',flags);
  emit(rows.map(r=>'## '+r.case+'\n\n'+r.prompt+'\n'+(flags.key?'\n核實重點 Review: '+r.review+'\n'+(r.accept?'\n可用元件 Accept: '+r.accept.join(', ')+'\n':''):'')).join('\n'),flags);
}

function review(bank,records,spec,flags){
  const byId=new Map(bank.cases.map(c=>[c.id,c]));
  records.forEach((r,i)=>checkRecord(r,byId,'record '+(i+1)));
  const pending=records.filter(r=>{
    if(r.status!=='answered')return false;
    const {state}=scoreRecord(r,byId.get(r.case),spec);
    return ['data','gaps','display'].some(name=>state[name]==='unknown');
  });
  if(pick(flags.format||'md',['md','jsonl'],'format')==='jsonl'){
    return emit(jsonl(pending.map(r=>{
      const c=byId.get(r.case),{state}=scoreRecord(r,c,spec);
      return {case:r.case,host:r.host,model:r.model,mode:r.mode,...(r.components&&{components:r.components}),trial:r.trial||1,
        ...((state.data==='unknown'||state.gaps==='unknown')&&{review:{by:'',data:null,...(c.kind==='missing'&&{gaps:null}),notes:''}}),
        ...(state.display==='unknown'&&{display:{status:'unverified',evidence:''}})};
    })),flags);
  }
  // Answers are quoted as literal text so that they cannot add headings or links to the worksheet.
  const quote=value=>String(value).split('\n').map(line=>'    '+line).join('\n');
  emit('# 人工核實 Human review\n\n提示只用來找疑點，不能代替核實。Hints point to possible problems and never replace a check.\n'+pending.map(r=>{
    const c=byId.get(r.case),row=scoreRecord(r,c,spec),h=row.hints;
    const list=(label,values)=>values?.length?'- '+label+': '+values.join(', ')+'\n':'';
    return '\n## '+[r.case,r.model,r.mode,'trial '+(r.trial||1)].join(' · ').replace(/\s+/g,' ')+'\n\n題目 Prompt\n\n'+quote(c.prompt)+'\n\n核實重點 Check: '+c.review+'\n'+(c.missing?'\n資料缺口 Gap: '+c.missing+'\n':'')+(h&&(h.missing.length||h.suspicious.length||h.notInPrompt.length)?'\n':'')+
      list('視圖中找不到 Not found in the view',h?.missing)+list('疑似填補 Possible placeholder',h?.suspicious)+list('題目沒有的數字，可能是計算結果 Not in the prompt, may be derived',h?.notInPrompt)+
      (row.view?'\n視圖 View\n\n'+quote(spec.summary?row.view.title+'\n'+spec.summary(row.view,true):JSON.stringify(row.view,null,2))+'\n':'')+(r.text?'\n文字 Answer\n\n'+quote(r.text)+'\n':'');
  }).join(''),flags);
}

// The runner is trusted local code that may spend money. It is not even loaded without an explicit call limit.
async function run(cases,file,flags,byId){
  if(!file)stop('Pass the path of a trusted runner');
  if(!flags.out)stop('--out is required so that no paid answer is lost');
  const who=identity(flags),earlier=existsSync(flags.out)?read(flags.out):[];
  earlier.forEach((r,i)=>checkRecord(r,byId,flags.out+' record '+(i+1)));
  const done=new Set(earlier.filter(r=>r.status!=='untested').map(recordKey));
  if(earlier.some(r=>r.status==='untested'))stop('--out must be a results file, not a blank template');
  const pending=cases.filter(c=>!done.has(recordKey({case:c.id,...who})));
  if(flags['authorize-calls']===undefined){
    console.log('Dry run. '+pending.length+' of '+cases.length+' cases are pending for '+who.host+' / '+who.model+'. Nothing was sent and the runner was not loaded.\n'+
      '僅列出計畫，沒有送出任何請求，也沒有載入 runner。\nEach call may cost money. After the account owner agrees, add --authorize-calls N to allow up to N calls.');
    return;
  }
  const limit=count(flags['authorize-calls'],'authorize-calls'),runner=await import(pathToFileURL(resolve(file)));
  if(typeof runner.run!=='function')stop('The runner must export run()');
  const source=runner.source==='fixture'?'fixture':'host';
  let failures=0,sent=0;
  for(const c of pending.slice(0,limit)){
    const start=performance.now();
    let record={...blank(c,who),source};
    try{
      sent++;
      const {calls,text,display,tokens,ms,meta}=await runner.run({id:c.id,prompt:c.prompt,locale:c.locale,mode:who.mode,trial:who.trial})||{};
      record={...record,status:'answered',calls:calls??null,text:text??null,display:display??record.display,tokens:tokens??null,ms:ms??Math.round(performance.now()-start),...(meta&&{meta})};
      checkRecord(record,byId,'Runner result for '+c.id);
      failures=0;
    }catch(error){
      failures++;
      // Provider errors can echo credentials, so long tokens are masked.
      record={...blank(c,who),source,status:'error',error:String(error?.message||error).replace(/[\w-]{20,}/g,'[masked]').slice(0,300)};
    }
    appendFileSync(flags.out,JSON.stringify({...record,capturedAt:new Date().toISOString()})+'\n');
    if(failures===3){console.error('Stopped after three errors in a row.');process.exitCode=1;break}
  }
  console.log('Recorded '+sent+' calls in '+flags.out+'. '+(pending.length-sent)+' cases remain untested.');
}

async function main(){
  const {values:flags,positionals:[command,...files]}=parseArgs({options,allowPositionals:true});
  if(flags.help||!command)return console.log(help);
  if(!['check','self-test','export','template','score','review','run'].includes(command))stop('Unknown command '+command+'. Use --help.');
  if(!['score','review','run'].includes(command)&&files.length)stop(command+' takes no file');
  const bank=loadBank(),byId=new Map(bank.cases.map(c=>[c.id,c]));
  if(command==='export')return exportCases(select(bank.cases,flags),flags);
  if(command==='template'){const who=identity(flags);return emit(jsonl(select(bank.cases,flags).map(c=>blank(c,who))),flags)}
  if(command==='run')return run(select(bank.cases,flags),files[0],flags,byId);
  const spec=await loadSpec(flags.spec);
  if(command==='check'){
    const report=checkBank(bank,spec),show=group=>Object.entries(group).map(([k,v])=>k+' '+v).join(', ');
    if(flags.format==='json')console.log(JSON.stringify(report,null,2));
    else console.log([(report.ok?'OK':'FAILED')+' · '+report.total+' cases · RichUI '+(spec.version||'unknown version'),'Domains   '+show(report.domains),'Languages '+show(report.locales),
      'Kinds     '+show(report.kinds),'Triggers  '+show(report.triggers),'Components without a reference: '+(report.uncovered.join(', ')||'none'),...report.errors].join('\n'));
    if(!report.ok)process.exitCode=1;
    return;
  }
  if(command==='self-test'){
    const results=selfTest(bank,spec),passed=results.filter(r=>r.ok).length;
    for(const r of results)console.log((r.ok?'ok   ':'FAIL ')+r.name+(r.detail?' · '+r.detail:''));
    console.log(passed+'/'+results.length+' probes passed. Fixture data only, not model performance.');
    if(passed!==results.length)process.exitCode=1;
    return;
  }
  if(!files.length)stop('Pass a response file or - for stdin');
  const records=files.flatMap(read);
  if(command==='review')return review(bank,records,spec,flags);
  const report=score(bank,flags.reviews?mergeReviews(records,read(flags.reviews)):records,spec);
  emit(pick(flags.format||'md',['md','json'],'format')==='json'?JSON.stringify(report,null,2)+'\n':markdown(report,flags.details),flags);
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
