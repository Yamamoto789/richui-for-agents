    lines.push((b.name||b.kind)+' · '+(b.unit||b.format?.currency||b.format?.suffix||''));
    const fields=['open','high','low','values','volume','lower','upper'].filter(k=>b[k]);
    const names={values:b.open?'close':'value'};
    lines.push(['',...fields.map(k=>names[k]||k),...(b.series||[]).map(s=>s.name)].join(' | '));
    b.labels.forEach((label,i)=>lines.push([label,...fields.map(k=>b[k][i]),...(b.series||[]).map(s=>s.values[i])].join(' | ')));
    for(const e of b.events||[])lines.push([b.labels[e.index],e.label,e.detail].filter(Boolean).join(' · '));
