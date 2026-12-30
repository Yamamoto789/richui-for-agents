import {targetCSS} from './targets.mjs';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {basename,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {viewHtml, inputSchema, kmBetween, normalizeQuotes} from './spec.mjs';

const asset=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const css=asset('ui.css'), script=asset('ui.js'), license=asset('../LICENSE');
export function runtime(extended){
  if(!extended)return script;
  const views=[kmBetween.toString(),normalizeQuotes.toString(),asset('extensions/views.js')].join('\n');
  return script.replace('/* OPTIONAL_VIEWS */',()=>views);
}
// Standalone files can explicitly request legacy views through their data.
export function render(view,{target='standalone',scheme,extended=view?.blocks?.some?.(b=>b&&
  (['comparison','decision'].includes(b.type)||b.equity||b.formats))}={}){
  const override=scheme==='light'||scheme==='dark'?'@media screen{:root,#rich-ui{color-scheme:'+scheme+'!important}}':'';
  // Inline T3 hides the playground. Keep invisible samples out of the HTML budget.
  let code=runtime(extended);
  if(target==='t3'&&view)code=code
    .replace(/\/\* SAMPLES \*\/[^]*?\/\* END_SAMPLES \*\//,'')
    .replace(/\/\* PLAYGROUND \*\/[^]*?\/\* END_PLAYGROUND \*\//,
      "function playground(){const p=el('div','playground');p.hidden=true;p.refresh=()=>{};return p}");
  const html=viewHtml(view,css+targetCSS(target)+override,code,license);
  return target==='t3'&&view?html.replace('<main id="rich-ui">','<main id="rich-ui" data-full-tables data-fixed-frame>'):html;
}

// Local CLI only. MCP requests can never select files or pass a directory.
function attach(doc,dir){
  const base=realpathSync(dir);
  for(const b of doc.blocks) for(const item of b.items||[]){
    const file=item.image;
    if(!file || file.startsWith('data:')) continue;
    const match=/\.(png|jpe?g|webp)$/i.exec(file);
    if(!match || file!==basename(file) || file.startsWith('.')) throw Error('Use an image filename under --images');
    const target=realpathSync(resolve(base,file));
    if(dirname(target)!==base) throw Error('Image must be inside the selected directory');
    const stat=statSync(target);
    if(!stat.isFile() || stat.size>374000) throw Error('Use a PNG, WebP or JPEG thumbnail of at most 374 KB');
    const type=match[1].toLowerCase().replace(/^jpg$/,'jpeg');
    item.image='data:image/'+type+';base64,'+readFileSync(target).toString('base64');
  }
}
export function renderCLI(args){
  try{
    args=[...args];
    const target=args.includes('--t3')?'t3':'standalone';
    if(target==='t3')args.splice(args.indexOf('--t3'),1);
    const [mode,dir]=args;
    if(args.length>2||mode==='--schema'&&dir!==undefined)throw Error('Unexpected renderer arguments');
    if(mode==='--schema') console.log(JSON.stringify(inputSchema,null,2));
    else{
      if(mode && (!dir || mode!=='--images')) throw Error('Usage: node render.mjs [--t3] [--images DIRECTORY] < view.json > view.html');
      const view=JSON.parse(readFileSync(0,'utf8'));
      if(!view) throw Error('Expected a view');
      if(dir) attach(view,dir);
      process.stdout.write(render(view,{target}));
    }
  }catch(err){console.error(err instanceof SyntaxError?'Invalid JSON':err.message);process.exitCode=1}
}

if(process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  renderCLI(process.argv.slice(2));
}
