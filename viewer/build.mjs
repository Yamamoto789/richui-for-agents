import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {runtime} from '../skills/rich-ui/scripts/render.mjs';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const scripts='../skills/rich-ui/scripts/';

// Bundle all inputs into a single file that works offline, even on file://.
export function buildViewer(){
  const data={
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
  return read('template.html')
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
