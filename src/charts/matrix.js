function scenarioGrid(b){
  const correlation=b.type==='correlation',base=correlation?0:b.baseline;
  const format=correlation?{digits:2,sign:'always'}:b.format;
  const fmt=v=>format?financeNumber(v,format):String(v);
  const out=el('output'),table=el('table'),unit=b.unit||'';
  const head=el('tr'),body=el('tbody');
  head.append(el('th','',correlation?'ρ':unit),...b.labels.map(l=>el('th','',l)));
  table.append(append(el('thead'),head),body);
  const distance=correlation?1:Math.max(...b.series.flatMap(s=>s.values.map(v=>Math.abs(v-base))))||1;
  let active;
  for(const s of b.series){
    const row=el('tr');
    row.append(el('th','',s.name));
    s.values.forEach((n,i)=>{
      const diff=decimalSum([n,-base]),caption=s.name+' · '+b.labels[i]+' · '+fmt(n)+unit;
      const cell=button(fmt(n),()=>{
        active?.setAttribute('aria-pressed','false');
        active=cell;cell.setAttribute('aria-pressed','true');
        out.textContent=correlation?caption:caption+'　Δ '+(diff>0&&format?.sign!=='always'?'+':'')+fmt(diff)+unit;
      });
      cell.setAttribute('aria-label',caption);
      cell.setAttribute('aria-pressed','false');
      cell.style.background='color-mix(in srgb, '+(diff<0?'var(--loss)':'var(--gain)')+' '+(Math.abs(diff)/distance*27)+'%, transparent)';
      row.append(append(el('td'),cell));
    });
    body.append(row);
  }
  return box('stack',el('small','',correlation?tr('相關係數　−1 反向 · 0 · +1 同向','Correlation　−1 inverse · 0 · +1 positive','相关系数　−1 反向 · 0 · +1 同向'):tr('基準','Baseline','基准')+' '+fmt(base)+unit+' · '+tr('選取格子查看差額','Select a cell for its difference','选取格子查看差额')),box('matrix',table),out);
}
