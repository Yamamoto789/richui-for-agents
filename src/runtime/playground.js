let renderSpecial=()=>null,extraSamples=()=>[];
/* OPTIONAL_VIEWS */
/* PLAYGROUND */
// Keep the user's answer intact while they try a separate, local example.
// Rank the available examples locally. Never interpret source text as instructions.
function suggestedTypes(blocks){
  const used=[...new Set(blocks.map(b=>b.type))];
  const [first]=blocks;
  const alternatives={
    action:['form','process'],process:['table','cards'],cards:['table','editor'],form:['editor','table'],editor:['form','sources'],
    gallery:['cards','sources'],sources:['table','cards'],map:['table','cards'],
    bar:['table','cards'],line:['table','bar'],waterfall:['bar','table'],
    stacked:['multiples','table'],multiline:['multiples','table'],multiples:['multiline','table'],
    forecast:['line','table'],scatter:['table','correlation'],matrix:['scenario','table'],
    composite:['multiline','table'],market:['line','table'],correlation:['scatter','table'],
    quadrant:['scorecard','table'],canvas:['cards','table'],relationship:['tree','table'],
    tree:['relationship','table'],funnel:['bar','table'],scorecard:['table','cards'],
    venture:['investment','capacity'],investment:['capacity','venture'],capacity:['investment','venture'],scenario:['matrix','table'],comparison:['table','cards'],decision:['scorecard','table']
  };
  if(first.type==='table'&&used.length===1){
    const numeric=s=>/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(s.trim());
    const rows=first.rows;
    const measures=first.columns.slice(1).filter((_,j)=>rows.length>1&&rows.every(r=>numeric(r[j+1])));
    const time=rows.every(r=>/^(?:\d{4}(?:[-/]\d{1,2}(?:[-/]\d{1,2})?|[- ]?Q[1-4]|年(?:\d{1,2}月)?)?|Q[1-4]|\d{1,2}月)$/i.test(r[0].trim()));
    if(measures.length){
      if(time)return [measures.length>1?'multiline':'line','table','bar'];
      return ['bar','table','cards'];
    }
    alternatives.table=['cards','editor'];
  }
  if(first.type==='cards'&&first.items.length>1&&first.items.every(item=>/^[+-]?[0-9,.]+%?$/.test(item.value||'')))
    alternatives.cards=['bar','table'];
  return [...new Set([...used,...(alternatives[first.type]||[]),'table','cards','editor'])].slice(0,3);
}

function playground(view){
  const panel=el('details','playground');
  const menu=box('choices'),stage=box('stage'),hint=status();
  const prompt=el('textarea'),copy=button(tr('複製提示詞','Copy prompt','复制提示词'),async()=>{
    const value=prompt.value;
    try{
      await navigator.clipboard.writeText(value);
      if(prompt.value===value)hint.textContent=tr('已複製','Copied','已复制');
    }catch{
      prompt.focus();prompt.select();
      hint.textContent=tr('請手動複製','Copy the selected text','请手动复制');
    }
  });
  prompt.className='sample-prompt';prompt.readOnly=true;prompt.rows=3;
  prompt.setAttribute('aria-label',tr('給 Agent 的提示詞','Agent prompt','给 Agent 的提示词'));
  const labels=[tr('週一','Mon','周一'),tr('週二','Tue','周二'),tr('週三','Wed','周三')];
  const values=[12,17,14],orders=tr('訂單','Orders','订单');
  const images=['MINT','DUSK'].map((title,i)=>({title,image:'data:image/png;base64,'+['iVBORw0KGgoAAAANSUhEUgAAAGAAAAA2CAIAAAC3LQuFAAAA7ElEQVR42u3WywkCQRBF0crC1EzArAzJpUEYgruZAUFBevrfTVX1hfsSOKsn99eTIgkEAAEEEEAAAQQQQAQQQAABBFBl2/tx1upAEZoJTOJDZ5yRuNEZZCSedLobXW5XcabTxehw+QZQ2EU1UKNOqVHQBaCEy7pAmS4rApXSrAJU5+IfqNHFLVAvF29A3V2cAI1zsf2kJ7hYBZpJoxroz2i+iwGg9gvjFkiDi0YgVS6KgHS6/ICO4ZIA+gRNAmi0lC2XGFBfKaMuWUAtUtZdyoDypdy4VAKdSflzaQVaJ4AAAggggAACCCCAKNgO7kY+V7jjP9YAAAAASUVORK5CYII=','iVBORw0KGgoAAAANSUhEUgAAAGAAAAA2CAIAAAC3LQuFAAAA6klEQVR42u3W3QkCMRBF4SnLQmzAkrYc3y1oO3AXBEXI5j9hZnLg3Aa+pyvv50aRBAKAAAIIIIAAAgggAggggAACqLb9ddnqQBGa8UziRGeYkfjRGWMkrnR6G91vD/Gm08PodPkGUNhFN1CjTqFR0AWghMu6QJkuKwKV0qwCVOfiH6jRxS1QLxdvQN1dnACNc7H9pCe4WAWaSaMb6N9ovosFoOYL4xZIg4tGIFUuioB0uvyAzuGSAPoETQJotJQtlxhQXymjLllALVLWXcqA8qXcuFQCXUn5c2kFWieAAAIIIIAAAggggCjYAYfoQ6HBfeAEAAAAAElFTkSuQmCC'][i]}));
  const series=[{name:'A',values},{name:'B',values:[7,12,20]}];
  const samples=coreSamples({tr,labels,values,orders,images,series});
  samples.splice(samples.findIndex(s=>s[1].type==='editor'),0,...extraSamples({tr,labels,values,orders,images,series}));
  for(const sample of samples)sample[2]??=tr('示範','Example','示例')+' '+JSON.stringify(sample[1]);
  const cache=new Map(),controls=[];
  const headline=el('summary'),note=el('p','hint'),more=button('',()=>{all=!all;arrange()});
  const indices=view=>suggestedTypes(view.blocks).map(type=>samples.findIndex(s=>s[1].type===type)).filter(i=>i>=0);
  let picks=indices(view),all=false,active=-1;
  function arrange(){
    const names=picks.map(i=>samples[i][0]).join(tr('、',', '));
    headline.textContent=tr('推薦試用','Suggested examples','推荐试用')+' · '+names;
    more.textContent=all?tr('只看推薦','Recommended only','只看推荐'):
      tr('全部 '+samples.length+' 種元件','All '+samples.length+' components','全部 '+samples.length+' 种组件');
    more.setAttribute('aria-expanded',String(all));
    for(const i of new Set([...picks,...controls.keys()])){
      controls[i].hidden=!all&&!picks.includes(i);
      menu.append(controls[i]);
    }
    if(panel.open)select(!all&&!picks.includes(active)?picks[0]:active<0?picks[0]:active);
    note.textContent=tr('以下為示範資料，原回答不變。','Sample data. Your answer stays unchanged.','以下为示例数据，原回答不变。');
  }
  function select(i){
    const [title,block,request]=samples[i];
    active=i;
    for(const [j,node] of controls.entries())node.setAttribute('aria-pressed',String(i===j));
    if(!cache.has(i))cache.set(i,kinds[block.type](block,true));
    stage.replaceChildren(cache.get(i));
    prompt.value='RichUI · '+(all?request:tr(
      '請用「'+title+'」重新呈現上一份回答。只用已有資料，保留來源與單位。資料不足時請說明。',
      'Show the previous answer as '+title+'. Keep sources and units. Use only existing data and flag anything missing.',
      '请用「'+title+'」重新呈现上一份回答。只用已有数据，保留来源与单位。数据不足时请说明。'));
    hint.textContent='';
  }
  samples.forEach(([name,b],i)=>{
    const option=button(name,()=>select(i));
    option.dataset.component=b.type;
    controls.push(option);
  });
  arrange();
  panel.refresh=updated=>{picks=indices(updated);arrange()};
  panel.addEventListener('toggle',()=>{if(panel.open)select(active<0||controls[active].hidden?picks[0]:active)});
  return append(panel,headline,
    box('stack',box('row',menu,more),
      note,
      stage,prompt,box('row',copy,hint)));
}
/* END_PLAYGROUND */
