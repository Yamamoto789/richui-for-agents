import {fulfillment} from '../examples/fulfillment.mjs';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {runtime} from '../skills/rich-ui/scripts/render.mjs';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const scripts='../skills/rich-ui/scripts/';

// Translate node labels and their edge references together.
function architecture(lang){
  const names={
    'How sensor readings reach the dashboard':['感測資料如何送到儀表板','传感器数据如何到达仪表盘'],
    Devices:['裝置','设备'],Gateway:['閘道器','网关'],Processor:['處理器','处理器'],
    Alerts:['警示','告警'],Trends:['趨勢','趋势'],History:['歷史紀錄','历史记录'],
    Dashboard:['儀表板','仪表盘'],Display:['螢幕','屏幕'],
    'Outside limits':['超出範圍','超出范围'],Valid:['有效','有效'],All:['全部','全部'],
    'Quality checks':['品質檢查','质量检查'],'Check units':['核對單位','核对单位'],
    'Validate time':['驗證時間','验证时间'],Routing:['資料分流','数据分流'],
    'Check the observation before routing.':['分流前先驗證讀值。','分流前先验证读数。'],
    'Select the matching destinations.':['依條件選擇接收端。','按条件选择接收端。']
  };
  const doc=JSON.parse(read('../examples/network.json'),(_,value)=>
    lang!=='en'&&typeof value==='string'&&Object.hasOwn(names,value)?names[value][lang==='zh-Hant'?0:1]:value);
  return validate({...doc,locale:lang});
}

// Bundle all inputs into a single file that works offline, even on file://.
export function buildViewer(){
  const flow={},timing={},network={};
  for(const lang of ['zh-Hant','zh-Hans','en']){
    network[lang]=architecture(lang);
    const docs=fulfillment(lang);
    flow[lang]=validate(docs.flow);timing[lang]=validate(docs.timing);
  }
  const data={flow,timing,network,
    css:read(scripts+'ui.css'), script:runtime(true),
    prompts:{'zh-Hans':read('prompt.zh-Hans.txt').trim(),'zh-Hant':read('prompt.txt').trim(),en:read('prompt.en.txt').trim()},
    comparison:Object.fromEntries(['zh-Hant','zh-Hans','en'].map(lang=>[
      lang,validate(JSON.parse(read('../examples/comparison.'+lang+'.json')))
    ])),
    strategy:Object.fromEntries(['zh-Hant','zh-Hans','en'].map(lang=>[
      lang,validate(JSON.parse(read('../examples/strategy.'+lang+'.json')))
    ])),
    decision:Object.fromEntries(['zh-Hant','zh-Hans','en'].map(lang=>[
      lang,validate(JSON.parse(read('../examples/decision.'+lang+'.json')))
    ])),
    finance:Object.fromEntries(['zh-Hant','zh-Hans','en'].map(lang=>[
      lang,validate(JSON.parse(read('../examples/finance.'+lang+'.json')))
    ])),
    samples:Object.fromEntries(['zh-Hant','zh-Hans','en'].map(lang=>[
      lang,validate(JSON.parse(read('../examples/products.'+lang+'.json')))
    ]))
  };
  const module=[read(scripts+'spec.mjs'),'const assets='+JSON.stringify(data)+';',read('logic.js')].join('\n');
  const inline=module.replace(/<\/script/gi,'<\\/script');
  const license=read('../LICENSE');
  if(/[<>]/.test(license)||license.includes('--')) throw Error('License must be safe in HTML comments and template text');
  return read('template.html').replace('{{VERSION}}',JSON.parse(read('../package.json')).version)
    .replace('<!-- LICENSE -->',()=>license.replaceAll('&','&amp;'))
    .replace('/* VIEWER_MODULE */',()=>inline);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const target=fileURLToPath(new URL('../viewer.html',import.meta.url));
  writeFileSync(target,buildViewer(),'utf8');
  // A standalone Skill install needs a local copy of the repository license.
  copyFileSync(new URL('../LICENSE',import.meta.url),new URL('../skills/rich-ui/LICENSE',import.meta.url));
  console.log(target);
}
