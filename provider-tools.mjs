/** Optional integration for an application that owns its model API requests.
 * No network or credentials. The caller displays html in a sandboxed frame
 * and returns the short tool result to the model after successful rendering.
 */
import {instructions, inputSchema, summary, validate} from './skills/rich-ui/scripts/spec.mjs';
import {render} from './skills/rich-ui/scripts/render.mjs';

const name='rich_ui_render';
const base={name,description:instructions};
const fn={...base,parameters:inputSchema,strict:false};
export const tools={
  responses:[{type:'function',...fn}],
  chat:[{type:'function',function:fn}],
  claude:[{...base,input_schema:inputSchema}],
  gemini:[{functionDeclarations:[{...base,parametersJsonSchema:inputSchema}]}]
};
export function renderCall(provider,call){
  if(!Object.hasOwn(tools,provider))throw Error('Unsupported provider');
  const fn=provider==='chat'?call.function:provider==='gemini'?call.functionCall:call;
  if(fn?.name!==name)throw Error('Not a RichUI call');
  let args;
  if(provider==='claude')args=fn.input;
  else if(provider==='gemini')args=fn.args;
  else{
    try{args=JSON.parse(fn.arguments)}catch{throw Error('Invalid RichUI arguments')}
  }
  const view=validate(args);
  const html=render(view);
  const text=summary(view);
  const id=provider==='responses'?call.call_id:fn.id??call.id;
  if(provider!=='gemini' && (typeof id!=='string'||!id))throw Error('Missing tool call ID');
  const reply={
    responses:{type:'function_call_output',call_id:id,output:text},
    chat:{role:'tool',tool_call_id:id,content:text},
    claude:{type:'tool_result',tool_use_id:id,content:text},
    gemini:{functionResponse:{name,...(id?{id}:{}),response:{output:text}}}
  }[provider];
  return {html,reply};
}
