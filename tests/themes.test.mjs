import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveTheme,validate,inputSchema,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {tools} from '../provider-tools.mjs';
const view={title:'Latency',blocks:[{type:'bar',labels:['P95'],values:[42]}]};
test('intent takes priority over structural fallback for the same content',()=>{
  for(const theme of ['engineering','plain','learning','consulting']){
    assert.equal(resolveTheme(validate({...view,theme},inputSchema)),theme);
  }
  assert.equal(resolveTheme(view),'consulting');
  assert.equal(resolveTheme({...view,theme:'auto'}),'consulting');
  assert.equal(resolveTheme({blocks:[{type:'gallery',mode:'layers'}]}),'engineering');
  assert.equal(resolveTheme({blocks:[{type:'gallery'}]}),'learning');
  assert.equal(resolveTheme({blocks:[{type:'editor'}]}),'plain');
  assert.throws(()=>validate({...view,theme:'<script>'}));
  assert.match(summary({...view,eyebrow:'Trace',footnote:'Sample'}),/^Trace[\s\S]+Sample$/);
});
test('provider tools share theme choices and guidance',()=>{
  for(const schema of [tools.responses[0].parameters,tools.chat[0].function.parameters,tools.claude[0].input_schema,tools.gemini[0].functionDeclarations[0].parametersJsonSchema]){
    assert.deepEqual(schema.properties.theme.enum,['auto','learning','consulting','engineering','plain','research']);
    assert.match(schema.properties.theme.description,/user intent/);
  }
});
test('reading mode includes every source row while MCP stays concise',()=>{
  const rows=Array.from({length:15},(_,i)=>[String(i), 'v'.repeat(440)]);
  const data={title:'Report',locale:'en',blocks:[{type:'table',columns:['ID','Value'],rows}]};
  assert.ok(summary(data,true).includes('14 | v'));
  assert.ok(!summary(data).includes('14 | v'));
  assert.ok(summary(data).length<=6000);
});

import {acceptReply} from '../skills/rich-ui/scripts/host.mjs';
import {tikzFigure} from '../skills/rich-ui/scripts/tikz.mjs';
test('host accepts only reviewed text from its own registered window',async()=>{
  const replies=[],messages=[],frame={contentWindow:{postMessage:m=>replies.push(m)}};
  const data={method:'ui/message',id:1,jsonrpc:'2.0',params:{role:'user',content:[{type:'text',text:'Follow up'}]}};
  const send=source=>acceptReply({source,data},frame,text=>messages.push(text));
  assert.equal(await send({}),false);
  await send(frame.contentWindow);
  data.params.role='assistant';
  await send(frame.contentWindow);
  assert.deepEqual(messages,['Follow up']);
  assert.equal(replies[1].error.code,-32602);
});
test('source preview and label routing use validated, literal data',()=>{
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const point={x:22,y:57,labelY:71,label:'\\input{file}',detail:'text'};
  const doc={title:'Preview',blocks:[{type:'gallery',items:[{title:'A',image,points:[point]}]}]};
  validate(doc);
  const tex=tikzFigure([point]);
  assert.ok(tex.includes('(0.22,0.43)')&&!tex.includes('\\input'));
  point.labelY=101;
  assert.throws(()=>validate(doc));assert.throws(()=>tikzFigure([point]));
  assert.throws(()=>validate({title:'x',blocks:[{type:'cards',items:[{title:'x',preview:'unknown'}]}]}));
});

test('appearance preferences are independent, optional and closed',()=>{
  for(const [key,values] of Object.entries({density:['normal','compact','comfortable'],contrast:['auto','normal','high'],interaction:['standard','minimal','rich']})){
    for(const value of values)assert.equal(validate({...view,[key]:value},inputSchema)[key],value);
    assert.throws(()=>validate({...view,[key]:'unknown'},inputSchema));
  }
});
