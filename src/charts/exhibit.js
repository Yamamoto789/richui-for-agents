function exhibit(b){
  const node=box('stack',analytics(b)),more=el('details');
  const columns=[tr('項目','Item','项目')],rows=b.labels.map(label=>[label]);
  function add(name,values){
    columns.push(name);
    rows.forEach((row,i)=>row.push(String(values[i])));
  }
  if(b.xValues)add('X '+(b.xUnit||''),b.xValues);
  if(b.values)add((b.xValues?'Y ':'')+(b.unit||tr('數值','Value','数值')),b.values);
  if(b.sizes)add(tr('面積','Area','面积'),b.sizes);
  if(b.series)for(const s of b.series)add(s.name,s.values);
  if(b.lower){
    add(tr('下限','Low'),b.lower);add(tr('上限','High'),b.upper);
    add(tr('類別','Period','类别'),b.labels.map((_,i)=>i<b.actualCount?tr('實際','Actual','实际'):tr('預測','Forecast','预测')));
  }
  if(b.type==='waterfall')rows.push([tr('合計','Total','合计'),decimalSum(b.values)]);
  more.append(el('summary','',tr('資料明細','Data','数据明细')),paintTable({columns,rows},true));
  return append(node,more);
}
