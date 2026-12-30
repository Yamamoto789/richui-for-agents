import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdapter,scanAnswer} from '../provider-tools.mjs';

const fence=(text,info='text')=>'```'+info+'\n'+text+'\n```';
const flow=(...names)=>names.join('\n   ↓\n');
const process=(title,...labels)=>({title,blocks:[{type:'process',nodes:labels.map(label=>({label}))}]});
const facts={hasReliableData:true};
const found=markdown=>scanAnswer(markdown).flatMap(s=>s.diagrams);
const boxes=`┌────────┐      ┌────────┐
│ Client │ ───▶ │  API   │
└────────┘      └───┬────┘
                    │
                    ▼
                ┌────────┐
                │   DB   │
                └────────┘`;

// The reported v2.14 answer: one table, then four drawings in text fences.
const drawings=[boxes,flow('Plan','Build','Ship'),'使用者 → 閘道 → 服務 → 資料庫',
`+--------+     +--------+
| Source | --> | Queue  |
+--------+     +--------+`];
const report='Summary first.\n\n'+drawings.map((d,i)=>`## Part ${i+1}\n\nIntro ${i+1}.\n\n${fence(d)}\n\nClosing ${i+1}.\n`).join('\n');
const replacements=requests=>Object.fromEntries(requests.map((r,i)=>[r.id,process('View '+r.id,'A'+i,'B'+i)]));
function screen(extra={}){
  const views=[],requests=[];
  return {views,requests,
    requestViews:(items,info)=>{requests.push({items,...info});return replacements(items)},
    showView:view=>{views.push(view);return {displayed:true}},...extra};
}

test('finds fenced and bare drawings per section with exact offsets',()=>{
  const sections=scanAnswer(report);
  assert.deepEqual(sections.map(s=>[s.heading,s.diagrams.length]),[[null,0],['Part 1',1],['Part 2',1],['Part 3',1],['Part 4',1]]);
  for(const [i,s] of sections.slice(1).entries())assert.equal(report.slice(s.diagrams[0].start,s.diagrams[0].end),fence(drawings[i])+'\n');
  const layers='┌──────┐\n│ UI   │\n├──────┤\n│ API  │\n├──────┤\n│ DB   │\n└──────┘';
  const sequence='Client ──> API: request\nAPI ──> DB: query';
  const goals='成長目標\n├── 營收成長 20%\n├── 留存率 90%\n└── 客單價提升';
  for(const text of [layers,sequence,goals])assert.equal(found(fence(text,'')).length,1,text);
  const crlf=found('A:\r\n\r\n'+fence(boxes).replaceAll('\n','\r\n'));
  assert.equal(crlf.length,1);
  for(const [text,drawing] of [
    ['The path is:\n\n'+boxes+'\n\nIt scales.',boxes],
    ['The path is:\n'+boxes+'\nIt scales.',boxes],
    ['Steps:\n\nUser\n\n↓\n\nAPI\n(auth)\n\n↓\n\nStore\n\nDone.','User\n\n↓\n\nAPI\n(auth)\n\n↓\n\nStore'],
    ['1. Collect\n↓\n2. Clean\n↓\n3. Train','1. Collect\n↓\n2. Clean\n↓\n3. Train']
  ]){
    const [d,...rest]=found(text);
    assert.equal(rest.length,0);
    assert.equal(d.text,drawing);
    assert.equal(d.fenced,false);
    assert.equal(text.slice(d.start,d.end).trim(),drawing);
  }
});

test('leaves code, logs, trees, tables, quotes and requested text alone',()=>{
  const plain={
    code:'const load = async () => {\n  const a = b.map(x => x.id);\n  return a;\n}',
    signature:'compose :: (b -> c) -> (a -> b) -> a -> c',
    commented:'// Client\n//   ↓\n// Server\nstart();\nstop();',
    prompt:'$ git push origin main\nTo github.com:a/b.git\n   315c09e..6bdbfdb  main -> main',
    graph:'* 315c09e Merge\n|\\\n| * 6bdbfdb Fix\n|/\n* 2704847 Bump',
    compiler:'error[E0308]: mismatched types\n --> src/main.rs:4:5\n  |\n4 |     x\n  |     ^ expected ()',
    caret:'let x = 1 +\n           ^\nUnexpected end\n           ^',
    log:'2026-12-30 10:00:01 INFO a --> b\n2026-12-30 10:00:02 INFO b --> c\n2026-12-30 10:00:03 INFO done',
    directory:'src/\n├── api/\n│   └── index.js   ← entry\n├── ui.css\n└── README.md',
    bare:'repo\n├── api\n├── ui\n└── lib',
    ascii:'.\n|-- a.txt\n|-- b.txt\n`-- c.txt',
    packages:'app@1.0.0\n├── ajv@8.20.0\n└─┬ sdk v1.32.3\n  └── zod 3.25.1',
    sql:'+----+-------+\n| id | name  |\n+----+-------+\n|  1 | Ada   |\n+----+-------+\n1 row in set',
    grid:'┌────┬──────┐\n│ id │ name │\n├────┼──────┤\n│ 1  │ → A  │\n└────┴──────┘',
    captioned:'Benchmark\n┌────┬──────┐\n│ id │ name │\n├────┼──────┤\n│ 1  │ Ada  │\n└────┴──────┘',
    renames:'a.js -> b.js\nc.js -> d.js\ne.js -> f.js\ng.js -> h.js',
    menu:'Settings → Privacy → Location',
    note:'┌──────────┐\n│ Reminder │\n│          │\n└──────────┘',
    metrics:'Revenue\n↓ 12%\nCost\n↑ 3%\n↓ 5%'
  };
  for(const [name,text] of Object.entries(plain)){
    assert.equal(found(fence(text,'')).length,0,name);
    assert.equal(found('Before.\n\n'+text+'\n\nAfter.').length,0,name+' bare');
  }
  for(const info of ['js','mermaid','svg','markdown','console','text literal'])assert.equal(found(fence(boxes,info)).length,0,info);
  for(const text of ['Here is the ASCII version:\n\n'+fence(boxes),'純文字版：\n\n'+fence(boxes),'ASCII:\n\n'+boxes,
    '````markdown\n'+fence(boxes)+'\n````',boxes.replace(/^/gm,'> '),'```text\n'+boxes,
    '| A | B |\n|---|---|\n| x → y | z → w |','We moved A → B → C → D this year.','- A → B\n- B → C\n- C → D'])assert.equal(found(text).length,0,text);
  assert.throws(()=>scanAnswer(null));
  // Pathological lines stay linear.
  const started=performance.now();
  for(const text of ['-'.repeat(50000),'\n'.repeat(20000),fence(('├'+'─'.repeat(30000)+'\n').repeat(3))])assert.equal(found(text).length,0);
  assert(performance.now()-started<2000);
});

test('one request replaces four distinct drawings after an earlier table',async()=>{
  const table={title:'Costs',blocks:[{type:'table',columns:['A'],rows:[['1']]}]};
  const host=screen({displayed:true});
  const run=createAdapter({presentation:'rich'}).createAnswerPresenter(host,{shown:[table]});
  const context={...facts,alreadyCalled:true,alreadyPresented:true};
  const result=await run(report,context);
  assert.equal(host.requests.length,1);
  assert.equal(host.requests[0].items[1].heading,'Part 2');
  assert.equal(host.requests[0].items[1].text,drawings[1]);
  assert.match(host.requests[0].items[1].context,/Intro 2[^]*Closing 2/);
  assert.deepEqual(host.views.map(v=>v.title),[1,2,3,4].map(n=>'View diagram-'+n));
  assert.deepEqual(result.sections.map(s=>s.status),['clear',...Array(4).fill('displayed')]);
  assert.equal(result.body,'Summary first.\n\n'+[1,2,3,4].map(i=>`## Part ${i}\n\nIntro ${i}.\n\nClosing ${i}.\n`).join('\n'));
  for(const [i,s] of result.sections.slice(1).entries())assert(result.body.slice(s.diagrams[0].offset).startsWith('Closing '+(i+1)));
  // Finalizing twice, even concurrently, never shows a second copy.
  const again=await Promise.all([run(report,context),run(report,context)]);
  for(const r of again){
    assert.equal(r.body,result.body);
    assert.equal(r.sections[1].status,'duplicate');
  }
  assert.equal(host.views.length,4);
  assert.equal(host.requests.length,1);
});

test('active mode, requested format and data guards decide before any request',async()=>{
  const check=async(presentation,context)=>{
    const host=screen();
    const {body,sections}=await createAdapter({presentation}).createAnswerPresenter(host)(report,context);
    if(!host.requests.length)assert.equal(body,report);
    return sections[1].status;
  };
  assert.equal(await check('auto',facts),'displayed');
  assert.equal(await check('auto',{...facts,intent:'architecture'}),'displayed');
  assert.equal(await check('rich',{...facts,intent:'architecture'}),'displayed');
  assert.equal(await check('minimal',facts),'skipped');
  assert.equal(await check('minimal',{...facts,substantialInteraction:true}),'displayed');
  assert.equal(await check('explicit',facts),'skipped');
  assert.equal(await check('explicit',{...facts,requested:true}),'displayed');
  for(const context of [undefined,{},{...facts,textOnly:true,requested:true},()=>{throw Error('No context')}])assert.equal(await check('rich',context),'skipped');
  const host=screen();
  const {sections}=await createAdapter().createAnswerPresenter(host)(report,s=>({...facts,textOnly:s.heading==='Part 2'}));
  assert.deepEqual(sections.map(s=>s.status),['clear','displayed','skipped','displayed','displayed']);
});

test('each failure keeps its own drawing and the others still display',async()=>{
  const seen=[];
  const host=screen({requestViews(items,{attempt}){
    seen.push([attempt,items.map(r=>r.id),items[0].error]);
    if(attempt===2)return new Map([['diagram-2',{title:'Still bad'}],['diagram-3',process('Fixed','A','B')]]);
    return {'diagram-1':null,'diagram-2':{title:'Bad',blocks:[]},'diagram-3':{isError:true},'diagram-4':process('Fine','A','B')};
  }});
  const {body,sections}=await createAdapter().createAnswerPresenter(host)(report,facts);
  assert.deepEqual(seen.map(s=>s.slice(0,2)),[[1,['diagram-1','diagram-2','diagram-3','diagram-4']],[2,['diagram-2','diagram-3']]]);
  assert(seen[1][2]);
  assert.deepEqual(sections.slice(1).map(s=>[s.status,s.diagrams[0].reason]),[['text','declined'],['text','invalid'],['displayed',undefined],['displayed',undefined]]);
  assert.deepEqual(drawings.map(d=>body.includes(d)),[true,true,false,false]);
  for(const extra of [{requestViews(){throw Error('Offline')}},{requestViews:()=>null},{showView:()=>({})},
    {showView(){throw Error('Lost')}},{showView:undefined},{callTool:()=>({isError:true})}]){
    const r=await createAdapter().createAnswerPresenter(screen(extra))(report,facts);
    assert.equal(r.body,report);
    assert.equal(r.changed,false);
    assert(r.sections.slice(1).every(s=>s.status==='text'&&!s.diagrams[0].text));
  }
  const pending=await createAdapter().createAnswerPresenter({})(report,facts);
  assert.equal(pending.sections[1].status,'needs-view');
  const saved=await createAdapter().createAnswerPresenter(screen({showView:undefined,saveHtml:()=>({path:'/tmp/view.html'})}))(report,facts);
  assert.equal(saved.body,report);
  assert.equal(saved.sections[1].diagrams[0].path,'/tmp/view.html');
});

test('suppresses identical content only and keeps text a repeated view does not cover',async()=>{
  const same=process('Same','A','B');
  const host=screen({requestViews:items=>Object.fromEntries(items.map(r=>[r.id,structuredClone(same)]))});
  const repeated=fence(drawings[1])+'\n\nAgain:\n\n'+fence(drawings[1].replace(/ +↓/g,'↓'))+'\n\nOther:\n\n'+fence(boxes);
  const {body,sections:[s]}=await createAdapter().createAnswerPresenter(host)(repeated,facts);
  assert.equal(host.views.length,1);
  assert.equal(s.status,'mixed');
  assert.deepEqual(s.diagrams.map(d=>[d.status,d.reason,d.removed]),
    [['displayed',undefined,true],['duplicate','identical-diagram',true],['duplicate','identical-view',false]]);
  assert.equal(body,'Again:\n\nOther:\n\n'+fence(boxes));
  // Key order does not make an earlier tool result a new view.
  const early={structuredContent:{view:{blocks:same.blocks,title:same.title}}};
  const next=screen({requestViews:host.requestViews});
  const r=await createAdapter().createAnswerPresenter(next,{shown:[{isError:true},early]})(fence(boxes),facts);
  assert.equal(next.views.length,0);
  assert.equal(r.sections[0].diagrams[0].reason,'identical-view');
});

test('native receipts, MCP calls and single-frame hosts never display twice',async()=>{
  const receipt=(view,id)=>({result:{structuredContent:{view}},t3McpApp:{tool:'rich_ui_render',attachmentId:id}});
  const native=screen({requestViews:items=>Object.fromEntries(items.map(r=>[r.id,receipt(replacements([r])[r.id],'att-'+r.id)]))});
  const shown=await createAdapter().createAnswerPresenter(native)(report,facts);
  assert.equal(native.views.length,0);
  assert.deepEqual(shown.sections.slice(1).map(s=>[s.status,s.diagrams[0].attachmentId]),[1,2,3,4].map(n=>['already-displayed','att-diagram-'+n]));
  assert(!shown.body.includes('```'));
  let calls=0;
  const mcp=screen({callTool:({arguments:view})=>receipt(view,'mcp-'+ ++calls)});
  const viaTool=await createAdapter().createAnswerPresenter(mcp)(report,facts);
  assert.equal(calls,4);
  assert.equal(mcp.views.length,0);
  assert.equal(viaTool.sections[4].diagrams[0].attachmentId,'mcp-4');
  const single=screen({capabilities:{multipleViews:false}});
  const one=await createAdapter().createAnswerPresenter(single)(report,facts);
  assert.equal(single.views.length,1);
  assert.deepEqual(one.sections.slice(1).map(s=>s.diagrams[0].reason),[undefined,...Array(3).fill('single-view')]);
  assert.deepEqual(drawings.map(d=>one.body.includes(d)),[false,true,true,true]);
  // Host callbacks keep their receiver.
  class App{
    #views=[];
    requestViews(items){return replacements(items)}
    showView(view){this.#views.push(view);return {displayed:true}}
    get size(){return this.#views.length}
  }
  const app=new App();
  await createAdapter().createAnswerPresenter(app)(report,facts);
  assert.equal(app.size,4);
});

test('short pipeline chains survive a previous table without swallowing prose',async()=>{
  for(const line of ['A → B → C','Feed -> Queue -> Screen','行情 → 指標 → 桌面']){
    for(const block of [line,fence(line)]){
      const report='Intro.\n\n'+block+'\n\nConclusion.';
      const result=await createAdapter().createAnswerPresenter(screen())(report,{...facts,intent:'process',alreadyPresented:true});
      assert.equal(result.body,'Intro.\n\nConclusion.');
    }
  }
  assert.equal(found('Settings → Privacy → Location').length,0);
});

test('unconfirmed native delivery keeps the section and does not issue a second tool call',async()=>{
  let retries=0;
  const host=screen({
    requestViews:items=>Object.fromEntries(items.map(r=>[r.id,{structuredContent:{view:replacements([r])[r.id]},
      _meta:{'io.github.yamamoto789/t3Delivery':'native'}}])),
    callTool(){retries++}
  });
  const out=await createAdapter().createAnswerPresenter(host)(report,facts);
  assert.equal(out.body,report);
  assert.equal(retries,0);
  assert.equal(host.views.length,0);
  assert(out.sections.slice(1).every(s=>s.diagrams[0].reason==='unconfirmed'));
});

// #31: different source text can resolve to the same view in one answer.
for(const receipt of ['visible','hidden','lost','attached-first','attached-last','confirmed-last']){
  test('equivalent drawings attempt native delivery once with receipt '+receipt,async()=>{
    const labels=['Plan','Build','Test','Release'];
    const same=process('Stages',...labels),other=process('Stages',...labels,'Archive');
    const markdown=[labels.join(' → '),flow(...labels),flow(...labels,'Archive')]
      .map((text,i)=>'## Part '+i+'\n\n'+fence(text)).join('\n\n');
    const wrapped=view=>({content:[{type:'text',text:'Stages'}],structuredContent:{view}});
    const calls=[];
    let html=0;
    const host={
      requestViews:items=>Object.fromEntries(items.map(({id,text},i)=>{
        const view=text.includes('Archive')?other:same;
        if((receipt==='attached-first'&&i===0)||(receipt==='attached-last'&&i===1))return [id,wrapped(view)];
        if(receipt==='confirmed-last'&&i===1)return [id,{result:wrapped(view),
          t3McpApp:{tool:'rich_ui_render',attachmentId:'existing'}}];
        return [id,i===1?{blocks:view.blocks,title:view.title}:view];
      })),
      callTool({name,arguments:view}){
        calls.push(view);
        if(receipt==='lost')throw Error('Delivery interrupted after attachment');
        const result=wrapped(view);
        return receipt==='visible'?{result,t3McpApp:{tool:name,attachmentId:'app-'+calls.length}}:result;
      },
      html_preview(){html++;return {contentHeight:300}},
      html_render(){html++;return {htmlRender:{attachmentId:'extra'}}}
    };
    const run=createAdapter({target:'t3',presentation:'rich'}).createAnswerPresenter(host);
    const [out]=await Promise.all([run(markdown,facts),run(markdown,facts)]);
    assert.deepEqual(calls,receipt.startsWith('attached-')||receipt==='confirmed-last'?[other]:[same,other]);
    assert.equal(html,0);
    if(receipt==='visible')assert.deepEqual(out.sections.map(s=>s.status),['already-displayed','duplicate','already-displayed']);
    else if(receipt==='confirmed-last')assert.deepEqual(out.sections.map(s=>s.status),['duplicate','already-displayed','text']);
    else assert.equal(out.body,markdown);
  });
}

test('a prepared HTML-only answer uses measured delivery once without a second MCP call',async()=>{
  const log=[];
  const host=screen({
    requestViews:items=>Object.fromEntries(items.map(r=>[r.id,{structuredContent:{view:replacements([r])[r.id]},
      _meta:{'io.github.yamamoto789/t3Delivery':'html'}}])),
    callTool(){log.push('MCP')},
    html_preview(){log.push('preview');return {contentHeight:780}},
    html_render(){log.push('render');return {htmlRender:{attachmentId:'one',height:780}}}
  });
  const result=await createAdapter().createAnswerPresenter(host)(fence(boxes),facts);
  assert.equal(result.sections[0].status,'displayed');
  assert.deepEqual(log,['preview','render']);
  assert.equal(host.views.length,0);
});
