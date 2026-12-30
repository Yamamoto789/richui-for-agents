function paintTable(b,demo=false){
  const node=box('stack'),wrap=box('scroll'),table=el('table'),header=el('tr'),body=el('tbody');
  // The host measures a T3 document before displaying it. Include every primary row.
  const full=!demo&&b.type==='table'&&root.hasAttribute('data-full-tables');
  const input=el('input'),report=status(),limit=full?Math.max(1,b.rows.length):8;
  const order=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
  // Missing values sort last in both directions. Do not mix amounts and percentages.
  const blank=v=>/^(?:|[-—–]|n\/a|null)$/i.test(v.trim());
  const number=v=>Number(v.trim().replace(/^\((.*)\)$/,'-$1').replace(/[$,%]/g,''));
  const numeric=b.columns.map((_,i)=>{
    const cells=b.rows.map(r=>r[i].trim()).filter(v=>!blank(v));
    return cells.length&&cells.every(v=>v.endsWith('%')===cells[0].endsWith('%')&&
      /^[+-]?\$?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i.test(v.replace(/^\((.*)\)$/,'-$1'))&&Number.isFinite(number(v)));
  });
  let sort=-1,dir=1,page=0,matches=[],visible=[];
  const pager=navigatorRow(d=>{page+=d;draw()});
  // Only standalone tables take selections. Chart data and shortlists have their own context.
  const selectable=b.type==='table',picked=new Set();
  const scope=el('select');
  scope.setAttribute('aria-label',tr('追問範圍','Follow-up scope','追问范围'));
  scope.add(new Option(tr('所有已選列','All selected','所有已选行'),'all'));
  scope.add(new Option(tr('符合篩選的已選列','Selected matches','符合筛选的已选行'),'matches'));
  scope.onchange=()=>mark();
  const all=el('input'),chosen=el('input'),picks=status();
  const display=(value,i)=>{
    const custom=b.columnFormat?.[i];
    if(custom&&Object.keys(custom).length)return financeNumber(value,custom);
    const format=b.formats?.[i],v=Number(value);
    return format==='changePct'?percent(v):format==='changeUSD'?
      (v<0?'('+dollars.format(-v)+')':(v>0?'+':'')+dollars.format(v)):
      format==='usd'?dollars.format(v):value;
  };
  const headers=b.columns.map((label,i)=>{
    const th=el('th',numeric[i]?'numeric':'');
    th.scope='col';
    const control=button(label,()=>{
      dir=i===sort?-dir:1;sort=i;page=0;draw();
    });
    control.title=tr('依此欄排序','Sort by this column','按此列排序');
    header.append(append(th,control));
    return {th,control};
  });
  input.type='search';input.placeholder=tr('搜尋表格','Search rows','搜索表格');
  input.setAttribute('aria-label',input.placeholder);input.autocomplete='off';
  input.addEventListener('input',()=>{page=0;draw()});
  function arrange(rows){
    if(sort>=0)rows.sort((a,c)=>{
      const x=a[sort],y=c[sort];
      if(blank(x)||blank(y))return blank(x)-blank(y);
      return dir*(numeric[sort]?number(x)-number(y):order.compare(x,y));
    });
    return rows;
  }
  const {ask,drafts}=followup(b,()=>{
    const query=input.value.trim().slice(0,120),plain=v=>v.replace(/\s+/g,' ').trim();
    const rows=arrange([...picked].filter(r=>scope.value==='all'||matches.includes(r))),lines=[];
    let size=0;
    // Leave room in the editor. State any omission in the draft.
    for(const row of rows){
      const line=(matches.includes(row)?'':tr('[篩選外] ','[Outside filter] ','[筛选外] '))+row.map((v,i)=>plain(display(v,i))||'—').join(' | ');
      if(lines.length&&size+line.length>12000)break;
      size+=line.length+1;lines.push(line);
    }
    const rest=rows.length-lines.length;
    return [tr('已選 '+rows.length+' 列，全表 '+b.rows.length+' 列',rows.length+' of '+b.rows.length+' rows selected','已选 '+rows.length+' 行，全表 '+b.rows.length+' 行'),
      query?tr('目前篩選 ','Current filter: ','当前筛选 ')+query:null,
      sort>=0?tr('排序 ','Sorted by ','排序 ')+b.columns[sort]+(dir>0?' ↑':' ↓'):null,'',
      b.columns.map(plain).join(' | '),...lines,
      rest?tr('另有 '+rest+' 列因篇幅未列出',rest+' more selected rows omitted for length','另有 '+rest+' 行因篇幅未列出'):null,'',
      tr('請分析這些資料列的差異與重點。','Explain the key differences between these rows.','请分析这些数据行的差异与重点。')];
  },demo);
  const clear=button(tr('清除','Clear','清除'),()=>{picked.clear();commit();input.focus()});
  // One control holds the selection across pages, sorting and filters.
  chosen.type='hidden';
  if(selectable&&!demo)chosen.dataset.context='rows';
  chosen.oninput=chosen.onchange=()=>{
    picked.clear();
    for(const i of chosen.value.split(','))if(i!==''&&b.rows[i])picked.add(b.rows[i]);
    mark();
  };
  function commit(){
    chosen.value=b.rows.flatMap((row,i)=>picked.has(row)?[i]:[]).join(',');
    chosen.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function choose(rows,on){
    for(const row of rows)if(on)picked.add(row);else picked.delete(row);
    commit();
  }
  all.type='checkbox';
  all.onchange=()=>choose(matches,all.checked);
  // Update boxes in place so keyboard focus stays on the row.
  function mark(){
    if(!selectable)return;
    for(const {row,line,check} of visible){
      check.checked=picked.has(row);line.classList.toggle('picked',check.checked);
    }
    const shown=matches.filter(row=>picked.has(row)).length,away=picked.size-shown;
    all.checked=shown>0&&shown===matches.length;
    all.indeterminate=shown>0&&!all.checked;
    all.disabled=!matches.length;
    all.setAttribute('aria-label',tr('選取符合的 '+matches.length+' 列','Select all '+matches.length+' matching rows','选取符合的 '+matches.length+' 行'));
    all.title=all.getAttribute('aria-label');
    scope.hidden=!away;
    if(!away)scope.value='all';
    ask.disabled=scope.value==='matches'&&!shown;
    ask.hidden=clear.hidden=!picked.size;
    picks.textContent=picked.size?tr('已選 '+picked.size+' 列',picked.size+' selected','已选 '+picked.size+' 行')+
      (away?tr('，其中 '+away+' 列不在篩選結果',' · '+away+' outside the filter','，其中 '+away+' 行不在筛选结果'):''):
      tr('勾選資料列即可追問','Select rows to ask about them','勾选数据行即可追问');
  }
  function draw(){
    const query=input.value.trim().toLowerCase();
    const rows=b.rows.filter(row=>row.some((c,i)=>c.toLowerCase().includes(query)||display(c,i).toLowerCase().includes(query)));
    headers.forEach(({th,control},i)=>{
      th.setAttribute('aria-sort',i!==sort?'none':dir>0?'ascending':'descending');
      control.textContent=b.columns[i]+(i!==sort?'':dir>0?' ↑':' ↓');
    });
    matches=arrange(rows);visible=[];
    const start=page*limit;
    body.replaceChildren();
    for(const row of rows.slice(start,start+limit)){
      const line=el('tr');
      if(selectable){
        const check=el('input');
        check.type='checkbox';
        check.setAttribute('aria-label',tr('選取 ','Select ','选取 ')+(row.find(v=>v.trim())||b.rows.indexOf(row)+1));
        check.onchange=()=>choose([row],check.checked);
        line.append(append(el('td','pick'),append(el('label'),check)));
        visible.push({row,line,check});
      }
      row.forEach((value,i)=>{
        const format=b.formats?.[i],v=Number(value);
        const delta=b.columnFormat?.[i]?.sign==='always'||format==='changeUSD'||format==='changePct';
        const sign=delta&&v!==0?(v>0?' gain':' loss'):'';
        line.append(el('td',(numeric[i]?'numeric':'')+sign,display(value,i)));
      });
      body.append(line);
    }
    mark();
    report.textContent=rows.length? (start+1)+'–'+Math.min(rows.length,start+limit)+' / '+rows.length :tr('找不到符合的資料','No matches','没有匹配结果');
    // A short, unfiltered table is already fully visible. Keep search feedback and paging.
    counts.hidden=(!query||full&&rows.length===b.rows.length)&&rows.length>0&&rows.length<=limit;
    pager.node.hidden=rows.length<=limit;
    pager.update(page,Math.max(1,Math.ceil(rows.length/limit)));
  }
  append(wrap,append(table,append(el('thead'),header),body));
  const counts=box('row apart',report,pager.node);
  append(node,input,wrap,counts);
  if(selectable){
    const th=el('th','pick');
    th.scope='col';
    header.prepend(append(th,append(el('label'),all)));
    append(node,box('row context',picks,scope,ask,clear,chosen),drafts);
  }
  draw();
  if(selectable&&!demo){
    const history=revisionControls(()=>({sort,dir,page,filter:input.value,rows:chosen.value}),state=>{
      ({sort,dir,page}=state);input.value=state.filter;chosen.value=state.rows;chosen.onchange();draw();
    },()=>[input.value,sort<0?'':b.columns[sort]+(dir>0?' ↑':' ↓'),report.textContent,picks.textContent,
      ...[...picked].slice(0,5).map(row=>row.join(' · '))].filter(Boolean).join('\n'),full);
    node.append(history.node);
    history.record();
    chosen.addEventListener('change',history.record);
    input.addEventListener('input',history.record);
    header.addEventListener('click',history.record);
    pager.node.addEventListener('click',history.record);
  }
  return node;
}
