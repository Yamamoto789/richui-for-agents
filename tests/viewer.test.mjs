import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {buildViewer} from '../viewer/build.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {viewHtml} from '../skills/rich-ui/scripts/spec.mjs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const weekly=JSON.parse(read('../examples/weekly.json'));
const doc=JSON.parse(read('../examples/products.zh-Hant.json'));
const english=JSON.parse(read('../examples/products.en.json'));
const license=read('../LICENSE');
test('the standalone Skill, viewer, example pages, CLI and MCP resource preserve the license',()=>{
  assert.equal(read('../skills/rich-ui/LICENSE'),license);
  assert.match(license,/LicenseRef-MITNC-1\.0/);
  assert.match(license,/Anthropic, PBC/);
  for(const html of [buildViewer(),read('../examples/sales.html'),read('../examples/weekly.html'),render(doc),render()]){
    assert.ok(html.includes(license));
  }
});
test('viewer and example are reproducible and contain no remote executable code',()=>{
  const page=buildViewer();
  assert.equal(page,read('../viewer.html'));
  assert.equal(render(weekly),read('../examples/weekly.html'));
  assert.equal((page.match(/<\/script>/g)||[]).length,1);
  assert.doesNotMatch(page,/<script src=|<link rel=/);
  assert.match(page,/sandbox="allow-scripts /);
});
test('offline import, validation, and export share the renderer',async()=>{
  const nodes=new Map();
  const element=id=>{
    if(!nodes.has(id)) nodes.set(id,{addEventListener(event,fn){this[event]=fn},style:{}});
    return nodes.get(id);
  };
  element('license').content={textContent:license};
  let download;
  const context={
    viewHtml,
    assets:{prompts:{'zh-Hant':'測試',en:'Test'},samples:{'zh-Hant':doc,en:english},css:read('../skills/rich-ui/scripts/ui.css'),script:read('../skills/rich-ui/scripts/ui.js')},
    document:{documentElement:{},getElementById:element,createElement:()=>({click(){},remove(){}}),body:{append(){}}},
    window:{navigator:{language:'zh-TW'},addEventListener(){}},URL:{createObjectURL(blob){download=blob;return 'blob:local'}},Blob,setTimeout(){}
  };
  runInNewContext(read('../viewer/logic.js'),context);
  const frame=element('view'),input=element('input'),show=element('show'),save=element('save');
  assert.ok(frame.srcdoc.includes(doc.title));
  assert.equal(context.document.documentElement.lang,'zh-Hant');
  element('lang').click();
  assert.deepEqual(JSON.parse(input.value),english);
  assert.ok(frame.srcdoc.includes(english.title));
  assert.equal(element('save').textContent,'Export HTML');
  element('lang').click();
  element('sample').click();
  assert.deepEqual(JSON.parse(input.value),doc);
  const custom={title:'New input',locale:'en',blocks:[{type:'editor',text:'<i>Literal</i> </script> $&'}]};
  input.value='```json\n'+JSON.stringify(custom)+'\n```';input.input();
  assert.ok(save.disabled);
  const draft=input.value;
  element('lang').click();
  assert.equal(input.value,draft);
  assert.ok(save.disabled);
  show.click();
  const userFrame=frame.srcdoc;
  element('lang').click();
  assert.equal(frame.srcdoc,userFrame);
  assert.equal(element('issue').textContent,'');
  assert.match(frame.srcdoc,/New input/);
  assert.equal(save.disabled,false);
  save.click();
  const html=await download.text();
  assert.equal(html,render(custom));
  assert.doesNotMatch(html,/richUIHeight|哪款商品賣得最好|Which product sold best|<i>Literal/);
  for(const bad of ['', '{', 'null', '{"title":"bad","blocks":[]}']){
    input.value=bad;input.input();show.click();
    assert.ok(element('issue').textContent && frame.hidden && save.disabled);
    download=null;save.click();assert.equal(download,null);
  }
  element('sample').click();show.click();
  assert.equal(frame.hidden,false);
  assert.equal(element('issue').textContent,'');
  assert.equal(save.disabled,false);
});
