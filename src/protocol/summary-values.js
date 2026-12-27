    if(b.values)for(const [i,n] of b.values.entries()){
      const x=b.xValues?'X '+b.xValues[i]+(b.xUnit||'')+' · Y ':'';
      const forecast=b.lower&&i>=b.actualCount?(en?'Forecast ':'預測 ')+b.lower[i]+'–'+b.upper[i]+' · ':'';
      lines.push(b.labels[i]+' · '+forecast+x+n+(b.unit||'')+(b.sizes?' · '+b.sizes[i]:''));
    }
