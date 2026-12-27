function composite(b,demo){
  const total=decimalSum(b.breakdown.map(d=>d.value)),side=box('stack');
  side.append(el('small','',tr('合計','Total','合计')+' '+total+(b.unit||'')));
  for(const d of b.breakdown){
    const bar=el('div','share'),ratio=d.value/total;
    bar.style.width=ratio*100+'%';
    side.append(box('stack',el('span','',d.name+' · '+d.value+' ('+(ratio*100).toFixed(1)+'%)'),bar));
  }
  return box('pair',graph({...b,type:'line'},demo),side);
}
