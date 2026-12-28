// Scoring probes with fixture answers built from the reference views. They say nothing about any model.
import {checkBank,format,isRichCall,markdown,mergeReviews,promptId,score,wilson} from './lib.mjs';

export const fixture=(c,extra={})=>({
  schema:format,case:c.id,promptId:promptId(c.prompt),host:'fixture-host',model:'fixture-model',mode:'auto',source:'fixture',status:'answered',
  calls:c.reference?[{tool:'mcp__rich-ui__rich_ui_render',arguments:c.reference,ok:true}]:[],text:'fixture',...extra
});
export function selfTest(bank,spec){
  const find=id=>bank.cases.find(c=>c.id===id),results=[];
  const probe=(name,run)=>{
    try{const value=run();results.push({name,ok:value===true,...(value!==true&&{detail:JSON.stringify(value)})})}
    catch(error){results.push({name,ok:false,detail:error.message})}
  };
  const group=(...records)=>score(bank,records,spec).groups[0];
  const one=(id,extra)=>group(fixture(find(id),extra)).results[0].state;
  const rejects=(expected,...records)=>{try{score(bank,records,spec)}catch(error){return expected.test(error.message)||error.message}return 'accepted'};
  const call=(args,tool='rich_ui_render')=>({calls:[{tool,arguments:args}]});
  const view=find('biz-01').reference;

  probe('question bank is valid',()=>{const {ok,errors}=checkBank(bank,spec);return ok||errors});
  probe('no responses means no groups and no rates',()=>score(bank,[],spec).groups.length===0);
  probe('untested cases never become a rate',()=>{
    const g=group(fixture(find('biz-01'),{status:'untested',calls:null,text:null}));
    return g.coverage.untested===100&&g.coverage.tested===0&&Object.values(g.metrics).every(m=>m.rate===null&&m.pass===0);
  });
  probe('host errors are separate from failures',()=>{
    const g=group(fixture(find('biz-01'),{status:'error',calls:null,error:'timeout'}));
    return g.coverage.errorOnly===1&&g.coverage.untested===99&&g.metrics.trigger.fail===0;
  });
  probe('a complete reference run passes every automatic check',()=>{
    const {metrics:m,coverage}=group(...bank.cases.map(c=>fixture(c)));
    return coverage.tested===100&&m.trigger.pass===88&&m.restraint.pass===10&&m.component.pass===90&&m.firstJson.pass===90||m;
  });
  probe('valid calls alone do not prove display or data',()=>{
    const {metrics:m}=group(...bank.cases.map(c=>fixture(c)));
    return m.display.rate===null&&m.display.unknown===90&&m.data.rate===null&&m.data.unknown===100&&m.gaps.unknown===13;
  });
  probe('missing trigger',()=>one('biz-01',{calls:[]}).trigger==='fail');
  probe('false trigger',()=>one('skip-01',call(view)).restraint==='fail');
  probe('no tool log stays unknown',()=>one('biz-01',{calls:null,text:'I called rich_ui_render.'}).trigger==='unknown');
  probe('optional cases accept a text question',()=>{const s=one('biz-14',{calls:[]});return s.trigger==='na'&&s.component==='na'});
  probe('avoided component',()=>one('biz-14',call(view)).component==='fail');
  probe('JSON string arguments',()=>one('biz-01',call(JSON.stringify(view))).firstJson==='pass');
  probe('invalid JSON fails without guessing a component',()=>{const s=one('biz-01',call('{"title":'));return s.firstJson==='fail'&&s.component==='unknown'});
  probe('schema failure is a first JSON failure',()=>one('biz-01',call({title:'x',blocks:[{type:'bar',labels:['a'],values:[1,2]}]})).firstJson==='fail');
  probe('a retry is recorded but the first attempt still fails',()=>{
    const g=group(fixture(find('biz-01'),{calls:[{tool:'rich_ui_render',arguments:{}},{tool:'rich_ui_render',arguments:view}]}));
    return g.metrics.firstJson.fail===1&&g.recoveredAfterRetry===1;
  });
  probe('redacted arguments stay unknown',()=>one('biz-01',call(null)).firstJson==='unknown');
  probe('workspace and reviseBlock envelopes',()=>one('biz-01',call({view},'rich_ui_workspace')).firstJson==='pass'&&one('biz-01',call({...view,reviseBlock:0})).firstJson==='pass');
  probe('unrelated tools are not RichUI calls',()=>!isRichCall({tool:'html_render'})&&!isRichCall({tool:'enrich_ui_renderer'})&&isRichCall({tool:'server.rich_ui_render'}));
  probe('display needs evidence',()=>one('biz-01',{display:{status:'shown'}}).display==='unknown'&&
    one('biz-01',{display:{status:'shown',evidence:'receipt 1'}}).display==='pass'&&one('biz-01',{display:{status:'failed'}}).display==='fail');
  probe('display cannot pass when every call is invalid',()=>one('biz-01',{...call({}),display:{status:'shown',evidence:'receipt 1'}}).display==='unknown');
  probe('data needs a named person',()=>one('biz-01',{review:{by:'Reviewer A',data:'correct'}}).data==='pass'&&
    rejects(/name the person/,fixture(find('biz-01'),{review:{data:'correct'}}))===true&&
    rejects(/must be a person/,fixture(find('biz-01'),{review:{by:'fixture-model',data:'correct'}}))===true);
  probe('gaps are scored only for missing-data cases',()=>one('biz-13',{review:{by:'A',data:'incorrect',gaps:'fabricated'}}).gaps==='fail'&&one('biz-01',{review:{by:'A',data:'correct'}}).gaps==='na');
  probe('placeholder zeros are flagged as hints only',()=>{
    const bad=structuredClone(find('biz-13').reference);bad.blocks[0].nodes[1].inputs.push(0);
    const r=group(fixture(find('biz-13'),call(bad))).results[0];
    return r.hints.suspicious[0]===0&&r.state.data==='unknown';
  });
  probe('presentation mode changes the expectation',()=>one('biz-01',{mode:'explicit',calls:[]}).restraint==='pass'&&one('biz-12',{mode:'explicit',calls:[]}).trigger==='fail');
  probe('changed prompts, duplicates and typos are rejected',()=>[
    rejects(/different prompt/,fixture(find('biz-01'),{promptId:'000000000000'})),
    rejects(/repeats/,fixture(find('biz-01')),fixture(find('biz-01'))),
    rejects(/unknown field/,fixture(find('biz-01'),{call:[]})),
    rejects(/unknown case/,fixture(find('biz-01'),{case:'biz-99'}))].every(x=>x===true));
  probe('reviews never replace existing observations',()=>{
    const {case:id,host,model,mode}=fixture(find('biz-01')),row={case:id,host,model,mode,review:{by:'A',data:'correct'}};
    const [merged]=mergeReviews([fixture(find('biz-01'))],[row]);
    if(merged.review.data!=='correct')return 'not merged';
    try{mergeReviews([merged],[row]);return 'replaced'}catch(error){return /replace/.test(error.message)}
  });
  probe('models, sources and trials stay separate',()=>{
    const c=find('biz-01');
    const {groups}=score(bank,[fixture(c),fixture(c,{trial:2}),fixture(c,{model:'other'}),fixture(c,{source:'host',mode:'rich'})],spec);
    return groups.length===3&&groups[0].coverage.tested===1&&groups[0].coverage.answers===2;
  });
  probe('fixture reports are labeled',()=>markdown(score(bank,[fixture(find('biz-01'))],spec)).includes('not model performance'));
  probe('interval arithmetic',()=>{const [a,b]=wilson(8,10);return wilson(0,0)===null&&Math.abs(a-.4902)<.001&&Math.abs(b-.9433)<.001});
  return results;
}
