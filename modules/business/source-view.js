function sourceView(b,review){
  const citations=b.citations||[],view=box('brSources');
  if(!citations.length){
    view.append(el('p','',tr('未提供引文。','No citations supplied.','未提供引文。')));
    return view;
  }
  const basis={
    observed:tr('觀察紀錄','Observation','观察记录'),
    assumption:tr('假設','Assumption','假设'),
    target:tr('目標','Target','目标'),
    unknown:tr('未知','Unknown')
  };
  const messages={
    conflict:tr('同口徑的紀錄互相矛盾','Inconsistent observations for the same scope','同口径的记录互相矛盾'),
    goal:tr('請核對目標或假設的性質','Check target or assumption basis','请核对目标或假设的性质'),
    unit:tr('引用單位與基準不同','Unit differs from baseline','引用单位与基准不同'),
    basis:tr('目標或未知數不得用於基準','Targets and unknowns cannot supply a baseline','目标或未知数不得用于基准'),
    unverified:tr('未與原文件核對','Not checked against the document','未与原文件核对'),
    duplicate:tr('多筆引文共用此來源','Shared by multiple citations','多条引文共用此来源'),
    page:tr('請核對頁碼','Check the page number','请核对页码'),
    quote:tr('請核對引文','Check the excerpt','请核对引文'),
    number:tr('引文中找不到所列數值','Cited number missing from the excerpt','引文中找不到所列数值'),
    field:tr('基準欄位缺值或與引用值不符','Baseline value missing or different','基准字段缺值或与引用值不符')
  };
  const flagged=new Set(review.flagged);
  const needsReview=tr('待複查','Needs review','待复查');
  const filter=el('select','brSourceFilter'),picker=el('select','brSourcePick');
  const layers=box('brSourceLayers');
  layers.setAttribute('aria-live','polite');
  function option(key,label){
    const node=el('option','',label);
    node.value=String(key);
    return node;
  }
  function addFilter(key,label,count){
    if(count)filter.append(option(key,label+' ('+count+')'));
  }
  addFilter('all',tr('全部引文','All citations'),citations.length);
  addFilter('flagged',needsReview,flagged.size);
  for(const [key,label] of Object.entries(basis))addFilter(key,label,citations.filter(c=>c.basis===key).length);
  filter.setAttribute('aria-label',tr('篩選引文','Filter citations','筛选引文'));
  picker.setAttribute('aria-label',tr('選擇引文','Select citation','选择引文'));
  const summary=tr('不同來源','Distinct origins','不同来源')+' '+review.origins+' · '+needsReview+' '+flagged.size;
  view.append(box('brSourceSummary',el('b','',summary),el('small','',
    tr('核對僅檢查一致性，內容真實性仍須查證。','Checks cover consistency only. Verify factual claims separately.','核对仅检查一致性，内容真实性仍须查证。'))));
  if(citations.length>1)view.append(box('brSourceNav',filter,picker));
  view.append(layers);

  const number=value=>Number.isFinite(value)?String(value):tr('未提供','Not supplied','未提供');
  const page=c=>tr('第 '+c.page+' 頁','Page '+c.page,'第 '+c.page+' 页');
  const cards=citations.map((c,i)=>{
    const {issues,verified}=review.rows[i];
    const title=box('brSourceTitle',el('h4','',c.label),el('span','brSourceBasis',basis[c.basis]));
    const locator=box('brSourceLocator',el('b','',page(c)),el('span','',c.doc));
    const card=box('brSourceCard',title,locator,el('blockquote','brSourceQuote',c.quote));
    card.dataset.sourceIndex=String(i);
    card.dataset.basis=c.basis;
    card.dataset.flagged=String(flagged.has(i));
    if(c.field||c.value!=null||c.unit){
      const values=box('brSourceValues');
      if(c.stressField){
        values.append(box('brSourceField',el('small','',tr('模擬輸入','Simulation input','模拟输入')+' · '+c.stressField),
          el('b','',number(b.stress[c.stressField]))));
      }
      if(c.goalField){
        values.append(box('brSourceField',el('small','',tr('逆推輸入','Target input','反推输入')+' · '+c.goalField),
          el('b','',number(b.goal[c.goalField]))));
      }
      if(c.field){
        const base=Object.hasOwn(b,c.field)?b[c.field]:undefined;
        values.append(box('brSourceField',el('small','',tr('基準','Baseline','基准')+' · '+c.field),el('b','',number(base))));
      }
      values.append(box('brSourceValue',el('small','',tr('引用值','Cited value')),
        el('b','',number(c.value)+(c.unit?' '+c.unit:''))));
      card.append(values);
    }
    const origin=tr('來源','Origin','来源')+' · '+c.origin;
    card.append(el('span','brSourceOrigin',origin+(issues.includes('duplicate')?' · '+messages.duplicate:'')));
    const matched=verified&&!issues.includes('unverified')&&!issues.includes('page')&&!issues.includes('quote');
    const status=matched?tr('引文與原頁相符','Excerpt matches the page','引文与原页相符'):
      issues.includes('unverified')?messages.unverified:tr('引文與原頁尚未確認相符','Page match unconfirmed','引文与原页尚未确认相符');
    card.append(el('span','brSourceStatus',status));
    const problems=issues.filter(k=>k!=='duplicate'&&k!=='unverified');
    if(problems.length)card.append(el('strong','brSourceIssues',needsReview+' · '+problems.map(k=>messages[k]||k).join(' · ')));
    layers.append(card);
    return card;
  });
  function show(){
    cards.forEach((card,i)=>card.setAttribute('aria-hidden',String(i!==Number(picker.value))));
  }
  function populate(){
    const previous=picker.value,key=filter.value;
    const options=[];
    citations.forEach((c,i)=>{
      if(key==='all'||key===c.basis||key==='flagged'&&flagged.has(i)){
        options.push(option(i,(flagged.has(i)?'! ':'')+(i+1)+' · '+page(c)+' · '+c.label));
      }
    });
    picker.replaceChildren(...options);
    if(options.some(o=>o.value===previous))picker.value=previous;
    show();
  }
  filter.addEventListener('change',populate);
  picker.addEventListener('change',show);
  populate();
  return view;
}
