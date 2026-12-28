import test from 'node:test';
import assert from 'node:assert/strict';
import {renderCall,tools,createAdapter} from '../provider-tools.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {inputSchema,summary} from '../skills/rich-ui/scripts/spec.mjs';
const view={title:'示範',blocks:[{type:'bar',labels:['一','二'],values:[3,4]}]};
const name='rich_ui_render',id='sample-call',args=JSON.stringify(view);
const fn={name,arguments:args};
const calls=[
 ['responses',tools.responses[0].parameters,{type:'function_call',...fn,call_id:id}],
 ['chat',tools.chat[0].function.parameters,{type:'function',id,function:fn}],
 ['claude',tools.claude[0].input_schema,{type:'tool_use',id,name,input:view}],
 ['gemini',tools.gemini[0].functionDeclarations[0].parametersJsonSchema,{functionCall:{id,name,args:view}}]
];
for(const [provider,schema,call] of calls)test(provider+' input and result envelope',()=>{
  assert.deepEqual(schema,inputSchema);
  const {html,reply}=renderCall(provider,call);
  assert.equal(html,render(view));
  assert.equal(reply.call_id??reply.tool_call_id??reply.tool_use_id??reply.functionResponse?.id,id);
  assert.equal(reply.output??reply.content??reply.functionResponse.response.output,summary(view));
});
test('unrelated function calls and malformed arguments are not rendered',()=>{
  assert.throws(()=>renderCall('chat',{id,function:{name:'other'}}),/Not a RichUI/);
  assert.throws(()=>renderCall('responses',{name,call_id:id,arguments:'{'}),/Invalid/);
  assert.throws(()=>renderCall('claude',{name,id,input:{}}),/title/);
});

test('model declarations and validation respect the same host capabilities',()=>{
  const adapter=createAdapter({components:['bar'],delivery:'structured'});
  for(const schema of [adapter.tools.responses[0].parameters,adapter.tools.chat[0].function.parameters,
    adapter.tools.claude[0].input_schema,adapter.tools.gemini[0].functionDeclarations[0].parametersJsonSchema]){
    const fields=schema.properties.blocks.items.properties;
    assert.deepEqual(fields.type.enum,['bar']);
    assert.deepEqual(Object.keys(fields),['format','type','title','unit','labels','values']);
  }
  for(const [provider,,call] of calls){
    const result=adapter.renderCall(provider,call);
    assert.deepEqual(result.view,view);
    assert.ok(result.reply && !('html' in result));
  }
  assert.throws(()=>adapter.present({...view,blocks:[{type:'editor',text:'hello'}]}));
  assert.deepEqual(createAdapter({delivery:'text'}).present(view),{text:summary(view)});
  assert.throws(()=>createAdapter({components:['bar','bar']}));
  assert.throws(()=>createAdapter({components:['decision']}));
  assert.throws(()=>createAdapter({delivery:'script'}));
});
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
test('host image IDs preserve attribution and stay out of model replies',()=>{
  const web={kind:'web',data:png,credit:'Author · CC BY',url:'https://example.org/photo'};
  const images={photo:web,diagram:{kind:'generated',data:png}};
  const adapter=createAdapter({images,delivery:'structured'});
  const doc={title:'Roots',locale:'en',blocks:[{type:'gallery',items:[
    {title:'Sketch',image:'diagram',value:'Photograph',url:'https://example.net'},
    {title:'Photo',image:'photo',url:'https://example.net'}]}]};
  const {view,reply}=adapter.renderCall('claude',{name,id,input:doc});
  assert.deepEqual(view.blocks[0].items[0],{title:'Sketch',value:'AI-generated illustration',image:png});
  assert.equal(view.blocks[0].items[1].url,web.url);
  assert.match(reply.content,/Author · CC BY/);
  assert.doesNotMatch(JSON.stringify([reply,adapter.tools]),/base64|example.net/);
  assert.equal(doc.blocks[0].items[0].image,'diagram');
  assert.throws(()=>createAdapter({images:{...images,photo:{...web,url:null}}}).present(doc));
  assert.throws(()=>createAdapter({images:{...images,photo:{...web,url:'javascript:evil'}}}).present(doc));
  doc.blocks[0].items[0].image='unknown';
  assert.throws(()=>adapter.present(doc),/image ID/);
});

import {prepareIllustrations} from '../provider-tools.mjs';
import {figures} from '../examples/illustrations.mjs';
test('illustrations use host callbacks and require review before display',async()=>{
  const requests=[{id:'a',kind:'generated',prompt:'Draw a diagram'},{id:'b',kind:'web',prompt:'Find a photo'}];
  const hooks={generate:async()=>({data:png}),search:async()=>({data:png,url:'https://example.org/photo',credit:'Author'}),review:async()=>true};
  const {images}=await prepareIllustrations(requests,hooks);
  assert.deepEqual(Object.keys(images),['a','b']);
  const skipped=await prepareIllustrations(requests,{...hooks,generate:null,review:()=>false});
  assert.deepEqual(skipped.missing,['a','b']);
  await assert.rejects(prepareIllustrations([requests[0],requests[0]],hooks));
  assert.equal(images.b.kind,'web');
});
test('four multilingual lessons fit the view budget, points and modes are validated',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const docs=figures(lang);
    assert.equal(Object.keys(docs).length,4);
    for(const doc of Object.values(docs))assert.equal(doc.locale,lang);
    const {aral}=docs,adapter=createAdapter({delivery:'text'});
    assert.match(adapter.present(aral).text,/NASA/);
    aral.blocks[0].items[0].points[0].x=101;
    assert.throws(()=>adapter.present(aral),/gallery points/);
    aral.blocks[0].items.pop();
    assert.throws(()=>adapter.present(aral),/two images/);
  }
});
