import {researchExample} from './research.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {figures} from '../examples/illustrations.mjs';
import {validate,resolveTheme} from '../skills/rich-ui/scripts/spec.mjs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const docs={},media=[],index=new Map();
for(const lang of ['en','zh-Hant','zh-Hans']){
  const group=docs[lang]=figures(lang);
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
const frame=render(undefined,{extended:true}).replace('</style>','#rich-ui>.playground{display:none}#rich-ui>section:first-of-type{margin-top:0}.wipe{max-width:480px}#rich-ui .viewport{max-height:520px}</style>');
const code='const {docs,media,frame}='+JSON.stringify({docs,media,frame})+';\n'+resolveTheme.toString()+'\n'+read('brief.js')+'\n'+read('../skills/rich-ui/scripts/host.mjs')+'\n'+'\n'+read('app.js').replace('/* READER */',()=>read('reader.js'));
writeFileSync(new URL('../agent.html',import.meta.url),read('template.html').replace('/* APP */',()=>code.replace(/<\/script/gi,'<\\/script')));
