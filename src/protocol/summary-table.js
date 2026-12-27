    if(b.rows){
      lines.push(b.columns.join(' | '),...(full?b.rows:b.rows.slice(0,12)).map(row=>row.join(' | ')));
      if(!full&&b.rows.length>12) lines.push(en?'First 12 of '+b.rows.length+' rows':'顯示前 12 列，共 '+b.rows.length+' 列');
    }
