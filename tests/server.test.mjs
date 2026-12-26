// The stdio server while a lookup is slow. RICHUI_PYTHON points to a stand-in that waits for a file.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as fs from 'node:fs';

const server=fileURLToPath(new URL('../skills/rich-ui/scripts/server.mjs',import.meta.url));
const view=title=>({title,blocks:[{type:'table',columns:['A'],rows:[['1']]}]});
const until=async ok=>{for(let i=0;!ok();i++){assert.ok(i<500,'Timed out');await new Promise(r=>setTimeout(r,20))}};
function start(t,...flags){
  const home=fs.mkdtempSync(join(tmpdir(),'richui-server-')),log=join(home,'log'),go=join(home,'go'),slow=join(home,'slow');
  fs.writeFileSync(log,'');
  fs.writeFileSync(join(home,'view.json'),JSON.stringify(view('Slow')));
  fs.writeFileSync(slow,'#!/bin/sh\nread -r input\necho "$input" >> "'+log+'"\nwhile [ ! -e "'+go+'" ]; do sleep 0.02; done\ncat "'+join(home,'view.json')+'"\n',{mode:0o755});
  const child=spawn(process.execPath,[server,...flags],{env:{...process.env,HOME:home,USERPROFILE:home,RICHUI_PYTHON:slow}});
  t.after(()=>{fs.writeFileSync(go,'');child.kill();fs.rmSync(home,{recursive:true,force:true,maxRetries:5,retryDelay:50})});
  const replies=[],closed=new Promise(r=>child.once('close',r));
  let text='';
  child.stdout.setEncoding('utf8').on('data',d=>{
    const lines=(text+=d).split('\n');
    text=lines.pop();
    replies.push(...lines.map(JSON.parse));
  });
  const send=(...messages)=>child.stdin.write(messages.map(m=>JSON.stringify({jsonrpc:'2.0',...m})+'\n').join(''));
  return {
    child,replies,send,
    call:(id,name,args)=>send({id,method:'tools/call',params:{name,arguments:args}}),
    lookup:(...ids)=>send(...ids.map(id=>({id,method:'tools/call',params:{name:'rich_ui_prices',arguments:{source:'yfinance',symbol:'S'+id}}}))),
    cancel:requestId=>send({method:'notifications/cancelled',params:{requestId}}),
    reply:async id=>{await until(()=>replies.some(r=>r.id===id));return replies.find(r=>r.id===id)},
    started:()=>fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l).symbol),
    release:()=>fs.writeFileSync(go,''),
    end:()=>{child.stdin.end();return closed}
  };
}
const posix={skip:process.platform==='win32'};

test('ping and render answer while lookups run, with at most four at once',posix,async t=>{
  const s=start(t,'--market');
  s.lookup(1,2,3,4,5,6);
  s.send({id:'ping',method:'ping'});
  s.call('render','rich_ui_render',view('Fast'));
  assert.deepEqual((await s.reply('ping')).result,{});
  assert.equal((await s.reply('render')).result.structuredContent.view.title,'Fast');
  await until(()=>s.started().length===4);
  // A waiting call is dropped. A running one finishes without an answer. Unknown ids are ignored.
  s.cancel(5);s.cancel(2);s.cancel('2');s.cancel();
  s.send({id:'after',method:'ping'});
  await s.reply('after');
  assert.deepEqual(s.replies.map(r=>r.id),['ping','render','after']);
  assert.equal(s.started().length,4);
  s.release();
  assert.equal(await s.end(),0);
  assert.deepEqual(s.replies.slice(3).map(r=>r.id).sort(),[1,3,4,6]);
  for(const r of s.replies.slice(3))assert.equal(r.result.structuredContent.view.title,'Slow');
  assert.deepEqual(s.started().sort(),['S1','S2','S3','S4','S6']);
});

test('lookups beyond the waiting list are refused while the rest of the server works',posix,async t=>{
  const s=start(t,'--market');
  s.lookup(...Array.from({length:37},(_,i)=>i));
  const refused=await s.reply(36);
  assert.equal(refused.result.isError,true);
  assert.match(refused.result.content[0].text,/busy/);
  s.call('render','rich_ui_render',view('Fast'));
  assert.equal((await s.reply('render')).result.structuredContent.view.title,'Fast');
  for(let i=4;i<36;i++)s.cancel(i);
  s.lookup('again');
  s.release();
  assert.equal(await s.end(),0);
  assert.deepEqual(s.replies.map(r=>r.id).slice(2).sort(),[0,1,2,3,'again']);
});

test('local writes finish in input order beside a slow lookup, and large replies stay whole',posix,async t=>{
  const s=start(t,'--market','--library');
  s.lookup('slow');
  const comparison={kind:'product',quotes:[{title:'Item',source:'Shop',currency:'USD',price:1}]};
  for(const [id,args] of [['save',{action:'save',name:'A',comparison}],['list',{action:'list'}],['remove',{action:'remove',name:'A'}],['empty',{action:'list'}]])s.call(id,'rich_ui_shortlist',args);
  const big={title:'Big',blocks:[{type:'editor',text:'測'.repeat(4000)}]};
  s.child.stdout.pause();
  for(let i=0;i<60;i++)s.call('big'+i,'rich_ui_render',big);
  s.release();
  setTimeout(()=>s.child.stdout.resume(),300);
  assert.equal(await s.end(),0);
  const ids=s.replies.map(r=>r.id).filter(id=>id!=='slow');
  assert.deepEqual(ids,['save','list','remove','empty',...Array.from({length:60},(_,i)=>'big'+i)]);
  const data=id=>s.replies.find(r=>r.id===id).result.structuredContent;
  assert.deepEqual([data('list'),data('remove'),data('empty')],[{names:['A']},{removed:'A'},{names:[]}]);
  assert.deepEqual(data('big59').view,big);
  assert.equal(data('slow').view.title,'Slow');
});

test('views reopen under the URI of an earlier build and malformed ones are refused',async t=>{
  const s=start(t),read=(id,uri)=>s.send({id,method:'resources/read',params:{uri}});
  const known=['ui://rich-ui/view-v1.html','ui://rich-ui/view-0123456789abcdef.html'];
  const wrong=['ui://rich-ui/view-0123456789abcde.html','ui://rich-ui/view-0123456789abcdef0.html','ui://rich-ui/view-0123456789ABCDEF.html','ui://rich-ui/view-v2.html','xui://rich-ui/view-v1.html',[known[1]],undefined];
  [...known,...wrong].forEach((uri,id)=>read(id,uri));
  assert.equal(await s.end(),0);
  assert.deepEqual(s.replies.slice(0,2).map(r=>r.result.contents[0].uri),known);
  assert.equal(s.replies[0].result.contents[0].text,s.replies[1].result.contents[0].text);
  assert.deepEqual(s.replies.slice(2).map(r=>r.error.code),wrong.map(()=>-32002));
});
