import test from 'node:test';
import assert from 'node:assert/strict';
import {renderCall,tools} from '../provider-tools.mjs';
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
