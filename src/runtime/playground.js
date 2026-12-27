let renderSpecial=()=>null,extraSamples=()=>[];
/* OPTIONAL_VIEWS */
// Keep the user's answer intact while they try a separate, local example.
function playground(){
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
  const cache=new Map();
  function select(i){
    const [title,block,request]=samples[i];
    for(const [j,node] of [...menu.children].entries())node.setAttribute('aria-pressed',String(i===j));
    if(!cache.has(i))cache.set(i,kinds[block.type](block,true));
    stage.replaceChildren(cache.get(i));
    prompt.value='RichUI · '+request;
    hint.textContent='';
  }
  samples.forEach(([name],i)=>menu.append(button(name,()=>select(i))));
  panel.addEventListener('toggle',()=>{if(panel.open&&!cache.size)select(0)});
  return append(panel,el('summary','',tr('試用 '+samples.length+' 種元件','Try '+samples.length+' components','试用 '+samples.length+' 种组件')),
    box('stack',el('p','hint',tr('示範資料 · 不會修改原回答。可複製提示詞給 Agent。','Sample data · Your answer stays intact. Copy a prompt to try with your agent.','示例数据 · 不会修改原回答。可复制提示词给 Agent。')),
      menu,stage,prompt,box('row',copy,hint)));
}
