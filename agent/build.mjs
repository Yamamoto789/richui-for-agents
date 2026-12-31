import {fulfillment} from '../examples/fulfillment.mjs';
import {researchExample} from './research.mjs';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {buildBusiness} from '../modules/business/build.mjs';
import {stressExample} from '../modules/business/stress-example.mjs';
import {challengeExample} from '../modules/business/challenge-example.mjs';
import {briefExample} from '../modules/business/brief-example.mjs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {figures} from '../examples/illustrations.mjs';
// One compiled renderer serves the entire offline demo, including optional business views.
const {validate,resolveTheme,html}=await demoRuntime();
async function demoRuntime(){
  const sample=buildBusiness(tmpdir());
  try{
    const scripts=pathToFileURL(sample+'/skills/rich-ui/scripts/');
    const {validate,resolveTheme}=await import(new URL('spec.mjs',scripts));
    const {render}=await import(new URL('render.mjs',scripts));
    return {validate,resolveTheme,html:render(undefined,{extended:true})};
  }finally{rmSync(sample,{recursive:true,force:true})}
}
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const docs={},media=[],index=new Map();
for(const lang of ['en','zh-Hant','zh-Hans']){
  const group=docs[lang]=figures(lang);
  const t=(en,tw,cn=tw)=>lang==='en'?en:lang==='zh-Hant'?tw:cn;
  const card=(id,kind,title,extra)=>({type:'action',id,kind,title,...extra});
  const boundary=t('Simulation only. No credentials. The demo host cancels this request.',
    '僅供示範，不輸入任何憑證。示範宿主會取消請求。','仅供示范，不输入任何凭据。示范宿主会取消请求。');
  for(const [key,view] of Object.entries(fulfillment(lang)))group[key]=validate(view);
  group.actions=validate({locale:lang,title:t('Report handoff','報告交付','报告交付'),
    description:t('Local simulation · Try each card separately. Nothing is sent.','本機模擬 · 可分別試用每張卡片，不會實際傳送。','本机模拟 · 可分别试用每张卡片，不会实际发送。'),
    blocks:[
      card('format','selection',t('Choose a format','選擇格式','选择格式'),{choices:['PDF','HTML','CSV']}),
      card('date','confirmation',t('Use the latest reporting period?','使用最新一期資料？','使用最新一期数据？')),
      card('review','approval',t('Approve the sample report?','核准這份示範報告？','批准这份示范报告？'),{detail:t('Simulate delivery to the project team.','模擬交付給專案團隊。','模拟交付给项目团队。')}),
      card('delivery','status',t('Delivery progress','交付進度','交付进度'),{state:'pending'}),
      card('note','input',t('Add a public note','附上公開備註','附上公开备注'),{label:t('Note to readers','給讀者的話','给读者的话')}),
      card('export','retry',t('Retry a failed export','重試匯出','重试导出'),{detail:t('The first attempt fails. Try again to recover.','第一次會失敗，再試一次即可恢復。','第一次会失败，再试一次即可恢复。')}),
      card('account','authentication',t('Sign in to the workspace','登入工作區','登录工作区'),{detail:boundary}),
      card('vault','secureInput',t('Use a private prompt','使用私密輸入','使用私密输入'),{detail:boundary})
    ]});
  group.stress=validate(stressExample(lang));
  group.challenge=validate(challengeExample(lang));
  group.review=validate(briefExample(lang));
  group.research=validate(researchExample(JSON.parse(read('../examples/research.json')),lang));
  for(const key of ['strategy','markets','products','comparison','finance','decision']){
    group[key]=validate(JSON.parse(read('../examples/'+key+'.'+lang+'.json')));
  }
  for(const doc of Object.values(group))for(const b of doc.blocks)for(const item of b.items||[]){
    if(!item.image)continue;
    if(!index.has(item.image))index.set(item.image,media.push(item.image)-1);
    item.image=index.get(item.image);
  }
}
const frame=html.replace('</style>','#rich-ui>.playground{display:none}#rich-ui>section:first-of-type{margin-top:0}.wipe{max-width:480px}#rich-ui .viewport{max-height:520px}</style>');
const code='const {docs,media,frame}='+JSON.stringify({docs,media,frame})+';\n'+resolveTheme.toString()+'\n'+read('brief.js')+'\n'+read('../skills/rich-ui/scripts/host.mjs')+'\n'+'\n'+read('app.js').replace('/* READER */',()=>read('reader.js'));
writeFileSync(new URL('../agent.html',import.meta.url),read('template.html').replace('{{VERSION}}',JSON.parse(read('../package.json')).version).replace('/* APP */',()=>code.replace(/<\/script/gi,'<\\/script')));
