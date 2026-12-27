    if(b.series)lines.push(b.labels.join(' | '),...b.series.map(s=>s.name+' · '+s.values.join(' | ')+(b.unit||'')));
