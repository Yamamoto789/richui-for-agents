export function validate(doc,schema=extendedSchema){
  inspect(doc,schema,'view');
  check(new TextEncoder().encode(JSON.stringify(doc)).length<=maxDocumentBytes,'View exceeds 640 KB. Reduce rows, resize images or split the view.');
  doc.blocks.forEach((b,i)=>{
    const p='blocks['+i+']';
    const allowed=properties[b.type];
    for(const key of Object.keys(b)){
      check(['type','title',...allowed].includes(key),p+'.'+key+' does not apply to '+b.type);
    }
    for(const k of required[b.type])check(Object.hasOwn(b,k),p+'.'+k+' is required');
    if(b.series){
      check(new Set(b.series.map(s=>s.name)).size===b.series.length,p+' duplicate series name');
      for(const s of b.series){
        check(s.values.length===b.labels.length,p+' align series with labels');
        if(b.type==='stacked')check(s.values.every(n=>n>=0),p+' stacks require nonnegative values');
      }
    }
    if(['waterfall','multiline','multiples','composite'].includes(b.type))check(b.labels.length>1,p+' needs two or more points');
    if(b.breakdown)check(b.breakdown.every(d=>d.value>=0)&&b.breakdown.some(d=>d.value>0),p+' invalid breakdown');
    if(b.xValues)check(b.xValues.length===b.labels.length&&(!b.sizes||b.sizes.length===b.labels.length&&b.sizes.every(n=>n>0)),p+' align X and positive sizes');
    if(b.lower){
      check(Number.isInteger(b.actualCount)&&b.actualCount>0&&b.actualCount<b.labels.length,p+' separate observations and forecast');
      check([b.lower,b.upper].every(a=>a.length===b.labels.length)&&b.values.every((n,j)=>b.lower[j]<=n&&n<=b.upper[j]),p+' check forecast bounds');
    }
    if(b.quotes||b.criteria||b.equity||b.formats)validateDomain(b,p);
    if(b.values){
      check(b.labels.length===b.values.length,p+' needs equally many labels and values');
      if(b.type==='line') check(b.values.length>1,p+' needs at least 2 points for a line');
    }
    if(b.columns) b.rows.forEach((row,j)=>check(row.length===b.columns.length,p+'.rows['+j+'] must match the columns'));
    if(['split','wipe'].includes(b.mode))check(b.items.length===2,'Use two images for split or wipe');
    b.items?.forEach((a,j)=>{
      const q=p+'.items['+j+']';
      if(a.preview)check(a.url,q+' preview needs url');
      if(a.url) check(publicLink(a.url),q+' requires HTTPS without credentials');
      if(a.image) check(raster(a.image),q+' requires an embedded PNG, JPEG or WebP');
      if(a.emphasis!==undefined)check(b.type==='cards',q+' emphasis requires cards');
      if(a.points){
        check(b.type==='gallery' && a.points.every(p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&(p.labelY===undefined||p.labelY>=0&&p.labelY<=100)),q+' needs gallery points in 0–100%');
      }
      if(b.type==='gallery') check(a.image,q+' needs image');
      if(b.type==='sources') check(a.url,q+' needs url');
      if(b.type==='map') check(Math.abs(a.lat)<=90 && Math.abs(a.lon)<=180,q+' needs valid lat and lon');
      if(b.type!=='map') check(a.lat===undefined && a.lon===undefined,q+' coordinates require map');
    });
    if(b.fields){
      check(new Set(b.fields.map(f=>f.label.trim())).size===b.fields.length,p+' requires unique field labels');
      for(const f of b.fields){
        check((f.type==='choice')===Boolean(f.options),p+' only choice fields must have options');
        if(f.options) check(new Set(f.options).size===f.options.length,p+' requires distinct choices');
      }
    }
  });
  return doc;
}
// Sum the decimal representations supplied by the host. Only SVG coordinates need binary floats.
