    if(b.fields) for(const f of b.fields) lines.push(f.label+(f.required?' *':'')+(f.options?' ('+f.options.join(' / ')+')':''));
