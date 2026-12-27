function scenarioGrid(b){
  const out=el('output'),table=el('table'),unit=b.unit||'';
  const head=el('tr'),body=el('tbody');
  head.append(el('th','',unit),...b.labels.map(l=>el('th','',l)));
  table.append(append(el('thead'),head),body);
  const distance=Math.max(...b.series.flatMap(s=>s.values.map(v=>Math.abs(v-b.baseline))))||1;
  let active;
  for(const s of b.series){
    const row=el('tr');
    row.append(el('th','',s.name));
    s.values.forEach((n,i)=>{
      const diff=decimalSum([n,-b.baseline]),caption=s.name+' · '+b.labels[i]+' · '+n+unit;
      const cell=button(String(n),()=>{
        active?.setAttribute('aria-pressed','false');
        active=cell;cell.setAttribute('aria-pressed','true');
        out.textContent=caption+'　Δ '+(diff>0?'+':'')+diff+unit;
      });
      cell.setAttribute('aria-label',caption);
      cell.setAttribute('aria-pressed','false');
      cell.style.background='color-mix(in srgb, '+(diff<0?'var(--loss)':'var(--gain)')+' '+(Math.abs(diff)/distance*27)+'%, transparent)';
      row.append(append(el('td'),cell));
    });
    body.append(row);
  }
  return box('stack',el('small','',tr('基準','Baseline','基准')+' '+b.baseline+unit+' · '+tr('選取格子查看差額','Select a cell for its difference','选取格子查看差额')),box('matrix',table),out);
}
