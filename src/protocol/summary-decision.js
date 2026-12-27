    if(b.criteria)lines.push(b.criteria.map(c=>c.label).join(' | '),...b.options.map(o=>[o.title,...o.metrics,o.source,o.detail,o.url].filter(x=>x!==undefined).join(' | ')));
