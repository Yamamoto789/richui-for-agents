function exhibit(b,demo=false){
  const node=box('stack',b.type==='market'?market(b,demo):analytics(b)),more=el('details');
  const columns=[tr('項目','Item','项目')],rows=b.labels.map(label=>[label]);
  const columnFormat=[null];
  function add(name,values,format=b.format){
    columnFormat.push(format);
    columns.push(name);
    rows.forEach((row,i)=>row.push(String(values[i])));
  }
  if(b.xValues)add('X '+(b.xUnit||''),b.xValues,null);
  if(b.open){
    add(tr('開','Open','开'),b.open);
    add(tr('高','High'),b.high);
    add(tr('低','Low'),b.low);
  }
  if(b.volume)add(tr('成交量','Volume'),b.volume,null);
  if(b.values)add(b.open?tr('收','Close'):b.name||(b.xValues?'Y ':'')+(b.unit||tr('數值','Value','数值')),b.values);
  if(b.sizes)add(tr('面積','Area','面积'),b.sizes,null);
  if(b.series)for(const s of b.series)add(s.name,s.values);
  if(b.lower){
    add(tr('下限','Low'),b.lower);add(tr('上限','High'),b.upper);
    if(b.type==='forecast')add(tr('類別','Period','类别'),b.labels.map((_,i)=>i<b.actualCount?tr('實際','Actual','实际'):tr('預測','Forecast','预测')),null);
  }
  if(b.type==='waterfall')rows.push([tr('合計','Total','合计'),decimalSum(b.values)]);
  more.append(el('summary','',tr('資料明細','Data','数据明细')),paintTable({columns,rows,columnFormat},true));
  return append(node,more);
}
