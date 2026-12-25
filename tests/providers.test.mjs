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
    assert.deepEqual(Object.keys(fields),['type','title','unit','labels','values']);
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
