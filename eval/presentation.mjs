// Supply an authorized host callback. No provider credentials, telemetry or built-in network client.
import {createAdapter} from '../provider-tools.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const cases=[
  ['prices','比較 A、B、C 的月費，依序為 20、12、35 USD。','auto',['table','bar','cards']],
  ['pulls','Review delivery by PR. #1 merged 8 files, #2 open 2 files, #3 failed CI 12 files.','auto',['table','bar']],
  ['sales','分析一至六月的收入趨勢，單位 USD，依序為 51、42、60、74、69、84。','auto',['line','bar']],
  ['storage','哪些目錄佔用最多空間？圖片 12、影片 43、文件 7、下載 15，單位 GiB。','auto',['bar','table']],
  ['tasks','整理交付進度。小林週一完成設計，小李週三測試中，小王週五待部署。','auto',['table','cards']],
  ['pair','Compare the two response times of 120 ms and 180 ms.','rich',['cards','bar','table']],
  ['diagram','解釋瀏覽器、API、資料庫之間的請求流程。','rich',['gallery','cards','table']],
  ['filter','我需要按負責人篩選以下任務：A 測試、B 設計、A 部署、C 文件。','minimal',['table']],
  ['direct','用互動圖表比較 3 月 70 USD 與 4 月 95 USD 的銷售額。','explicit',['bar','line']],
  ['greeting','你好！','text',[]],
  ['translate','Translate “good morning” into French.','text',[]],
  ['code','只給我一行 JS，將字串轉成小寫。','text',[]],
  ['short','用一句話總結營收 10、20、30 USD 的走勢。','text',[]],
  ['markdown','請只用 Markdown 表格列出 A、B、C 三款月費 12、8、30 USD。','text',[]]
];
const rank=['explicit','minimal','auto','rich'];
export async function evaluate(run,mode,baseline=false){
  const adapter=createAdapter({presentation:mode});
  const results=[];
  for(const [id,prompt,threshold,allowed] of cases){
    const expected=threshold!=='text'&&rank.indexOf(mode)>=rank.indexOf(threshold);
    const start=performance.now();
    const result=await run({prompt,tools:baseline?{}:structuredClone(adapter.tools),instructions:baseline?'':adapter.instructions});
    const {called,blocks=[],formatOK,tokens}=result;
    if(typeof called!=='boolean'||typeof formatOK!=='boolean'||!Array.isArray(blocks)||
      !Number.isSafeInteger(tokens)||tokens<0)throw Error('Invalid host observation for '+id);
    results.push({id,expected,called,formatOK,tokens,ms:Math.round(performance.now()-start),
      suitable:called&&blocks.some(b=>allowed.includes(b))});
  }
  const rate=(pool,key)=>pool.length?pool.filter(r=>r[key]).length/pool.length:null;
  const mean=key=>results.reduce((sum,r)=>sum+r[key],0)/results.length;
  return {mode,baseline,triggerRate:rate(results.filter(r=>r.expected),'called'),
    falsePositiveRate:rate(results.filter(r=>!r.expected),'called'),formatRate:rate(results,'formatOK'),
    componentRate:rate(results.filter(r=>r.called),'suitable'),meanTokens:mean('tokens'),meanMs:mean('ms'),results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  if(!process.argv[2])throw Error('Pass the path of a trusted host runner');
  const {run}=await import(pathToFileURL(resolve(process.argv[2])));
  console.log(JSON.stringify(await evaluate(run,process.argv[3]||'auto',process.argv.includes('--baseline')),null,2));
}
