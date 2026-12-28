      lines.push([b.perspective,b.framework||b.frameworkId,b.why,b.center].filter(Boolean).join(' · '));
      if(b.axes)lines.push(b.axes.join(' / ')+' · '+b.cuts.join(' / ')+' · '+b.zones.join(' / '));
      for(const a of [b.grid,b.headings,b.drivers])if(a)lines.push([b.formula,...a].filter(Boolean).join(' / '));
      for(const n of b.nodes){
        const fields=Object.entries(n).filter(([k])=>k!=='label').map(([k,v])=>k+' = '+(Array.isArray(v)?v.join(' / '):v));
        lines.push(n.label+' · '+fields.join(' · ')+(b.unit?' '+b.unit:''));
      }
