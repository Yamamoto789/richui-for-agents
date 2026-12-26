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
    assert.deepEqual(schema.properties.theme.enum,['auto','learning','consulting','engineering','plain']);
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
