export function validate(doc,schema=extendedSchema){
  inspect(doc,schema,'view');
  check(new TextEncoder().encode(JSON.stringify(doc)).length<=maxDocumentBytes,'View exceeds 640 KB. Reduce rows, resize images or split the view.');
  const lenses=doc.blocks.filter(b=>b.perspective).map(b=>b.perspective.trim());
  check(new Set(lenses).size===lenses.length,'Use distinct perspective labels');
  const groups=new Map(),actions=new Set();
  doc.blocks.forEach((b,i)=>{
    const p='blocks['+i+']';
    const allowed=properties[b.type];
    for(const key of Object.keys(b)){
      check(['type','title',...allowed].includes(key),p+'.'+key+' does not apply to '+b.type);
    }
    for(const k of required[b.type])check(Object.hasOwn(b,k),p+'.'+k+' is required');
    if(b.labels&&b.type!=='market')check(b.labels.length<=60,p+' supports up to 60 labels');
    if(b.type==='comparison')check(quoteFields.kind.enum.includes(b.kind),p+' invalid comparison kind');
    if(b.format||b.columnFormat){
      for(const f of b.columnFormat||[b.format]){
        if(f.currency)check(/^[A-Z]{3}$/.test(f.currency),p+' expected a three-letter currency');
        check(!(f.currency&&f.suffix),p+' choose currency or suffix');
      }
      if(b.columnFormat){
        check(!b.formats&&b.columnFormat.length===b.columns.length,p+' provide one columnFormat per column and omit formats');
        for(const row of b.rows)b.columnFormat.forEach((f,j)=>{
          if(Object.keys(f).length)check(/^[+-]?\d+(?:\.\d+)?$/.test(row[j])&&Math.abs(Number(row[j]))<=1e18,p+' requires plain decimals');
        });
      }
    }
/* MODULE_VALIDATE */    if(b.type==='venture'){
      check(new Set(b.checks.map(c=>c.label.trim())).size===b.checks.length,p+' use distinct check labels');
      for(const c of b.checks)check(c.status==='unknown'||c.source,p+' evidence requires a source');
    }
    if(b.type==='investment'){
      check(!!b.flows!==!!b.operating,p+' supply either flows or operating');
      check(appraise(b),p+' invalid investment terms, use cents, percentages and bounded flows');
    }
    if(b.currency)check(/^[A-Z]{3}$/.test(b.currency),p+' expected a three-letter currency');
    if(b.type==='capacity'){
      for(const rows of [b.demand?.steps,b.cash?.months])if(rows)
        check(new Set(rows.map(m=>m.label.trim())).size===rows.length,p+' use distinct stage and month labels');
      for(const {rate} of b.demand?.steps||[])if(rate!==undefined)
        check(rate>=0&&rate<=100&&Math.round(rate*100)/100===rate,p+' expected conditional percentages from 0 to 100 with at most two decimals');
      if(b.cash)check(projectionPlan(b).cash,p+' cash requires nonnegative amounts up to 1e6 with at most four decimals, including costs and price');
      check(capacityPlan(b).issue!=='costs',p+' expected nonnegative costs and price up to 1e9 with at most four decimals');
    }
    if(b.nodes)validateStrategy(b,p);
    if(b.type==='market')validateMarket(b,p,groups);
    if(b.series){
      check(new Set(b.series.map(s=>s.name)).size===b.series.length,p+' duplicate series name');
      for(const s of b.series){
        check(s.values.length===b.labels.length,p+' align series with labels');
        if(b.type==='stacked')check(s.values.every(n=>n>=0),p+' stacks require nonnegative values');
      }
    }
    if(b.type==='correlation'){
      check(b.labels.length>=2&&b.labels.length===b.series.length,p+' expected a square matrix');
      for(const [j,s] of b.series.entries()){
        check(s.name===b.labels[j]&&s.values[j]===1,p+' align labels and use 1 on diagonal');
        check(s.values.every((v,k)=>Math.abs(v)<=1&&b.series[k].values[j]===v),p+' require symmetric coefficients in [-1,1]');
      }
    }
    if(['waterfall','multiline','multiples','composite'].includes(b.type))check(b.labels.length>1,p+' needs two or more points');
    if(b.breakdown)check(b.breakdown.every(d=>d.value>=0)&&b.breakdown.some(d=>d.value>0),p+' invalid breakdown');
    if(b.xValues)check(b.xValues.length===b.labels.length&&(!b.sizes||b.sizes.length===b.labels.length&&b.sizes.every(n=>n>0)),p+' align X and positive sizes');
    if(b.type==='forecast'){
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
    if(b.type==='action'){
      check(actionKinds.includes(b.kind),p+' unknown action kind');
      check(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(b.id)&&!actions.has(b.id),p+' needs a unique action id');
      actions.add(b.id);
      for(const [kind,field] of [['selection','choices'],['input','label'],['status','state']])
        check((b.kind===kind)===Object.hasOwn(b,field),p+' '+field+' is required only for '+kind);
      if(b.choices)check(new Set(b.choices.map(v=>v.trim())).size===b.choices.length,p+' duplicate choice');
      if(b.url)check(b.kind==='authentication'&&publicLink(b.url)&&!/[?#]/.test(b.url),p+' use a public HTTPS sign-in page without query or fragment');
    }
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

function validateMarket(b,p,groups){
  const n=b.labels.length,candle=b.kind==='candlestick',band=b.kind==='valuation';
  check(marketKinds.includes(b.kind)&&n>=2,p+' choose a market kind and 2–240 points');
  for(const key of ['open','high','low','volume','lower','upper']){
    const allowed=['lower','upper'].includes(key)?band:candle;
    if(allowed&&key!=='volume')check(b[key],p+' requires '+key);
    if(b[key])check(allowed&&b[key].length===n,p+' invalid or misaligned '+key);
  }
  if(b.series)check(b.series.length<=5&&!b.series.some(s=>s.name===b.name),p+' use up to five distinct comparison series');
  if(candle){
    check(!b.series&&b.values.every((v,j)=>b.low[j]<=Math.min(v,b.open[j])&&Math.max(v,b.open[j])<=b.high[j]),p+' invalid candles');
    if(b.volume)check(b.volume.every(v=>v>=0),p+' negative volume');
  }
  if(band)check(b.lower.every((v,j)=>v<=b.upper[j]),p+' inverted valuation band');
  for(const values of [b.values,...(b.series||[]).map(s=>s.values)]){
    if(b.kind==='drawdown')check(values.every(v=>v<=0),p+' drawdown must be nonpositive');
    if(b.kind==='volatility')check(values.every(v=>v>=0),p+' volatility must be nonnegative');
  }
  if(b.events)check(b.events.every(e=>e.index<n),p+' event outside series');
  if(b.sync){
    const labels=JSON.stringify(b.labels);
    check(!groups.has(b.sync)||groups.get(b.sync)===labels,p+' linked charts need identical labels');
    groups.set(b.sync,labels);
  }
}

// Keep business interpretation with the agent. Reject ambiguous or incomplete chart data.
function validateStrategy(b,p){
  const t=b.type,nodes=b.nodes,seen=new Set();
  const attrs={quadrant:['x','y','size','rival'],tree:['parent'],scorecard:['cells'],funnel:['value'],process:['bottleneck','via','modules'],scenario:['inputs']};
  const allowed=['label','detail','source','assumption','action',...(attrs[t]||[])];
  if(b.frameworkId){
    check(frameworkTypes[b.frameworkId]===t,p+' incompatible frameworkId and component');
    const count={'seven-domains':7,'five-anchors':5,timmons:3,'value-net':4,pestel:6}[b.frameworkId];
    if(count)check(nodes.length===count,p+' '+b.frameworkId+' requires '+count+' named dimensions');
    if(b.frameworkId==='vrin')check(b.headings.length===4,p+' VRIN needs four criteria');
    if(b.frameworkId==='break-even')check(b.formula==='breakEven',p+' break-even needs breakEven');
    if(b.frameworkId==='ltv-cac')check(b.formula==='ratio',p+' ltv-cac needs ratio');
  }
  if(b.edges){
    const labels=new Set(nodes.map(n=>n.label)),links=new Set();
    check(nodes.every(n=>!n.via),p+' use edge labels instead of via with edges');
    for(const {from,to,label} of b.edges){
      check(labels.has(from)&&labels.has(to),p+' edge must reference exact node labels');
      check(from!==to,p+' self link');
      const id=JSON.stringify([from,to,label]);
      check(!links.has(id),p+' duplicate edge');
      links.add(id);
    }
  }
  const bcg=isBCG(b);
  if(bcg)check(t==='quadrant'&&b.cuts[0]===1&&b.reverseX!==false,p+' BCG needs a relative share cut of 1, high on the left');
  if(b.grid)check(nodes.length===4,p+' a labeled grid needs four cells');
  if(t==='relationship')check(nodes.length<=12,p+' use at most twelve relationships');
  if(t==='funnel')check(nodes.length>=2,p+' needs two or more stages');
  if(t==='scenario'){
    const arity={breakEven:3,profit:4}[b.formula]||2;
    check(b.drivers.length===arity,p+' check the number of drivers');
  }
  for(const a of [b.headings,b.drivers,b.zones])if(a)check(new Set(a.map(s=>s.trim())).size===a.length,p+' use distinct labels');
  nodes.forEach((n,j)=>{
    const q=p+'.nodes['+j+']';
    for(const key of Object.keys(n))check(allowed.includes(key),q+'.'+key+' does not apply to '+t);
    check(!seen.has(n.label.trim()),q+' duplicate node label');
    if(n.via)check(j>0,q+' first step has no incoming connection');
    if(n.modules)check(new Set(n.modules.map(m=>m.label.trim())).size===n.modules.length,q+' duplicate module label');
    if(t==='quadrant'){
      check(n.x!==undefined&&n.y!==undefined,q+' requires x and y');
      if(bcg)check(n.x>=0&&n.x<=100&&n.rival>0&&n.rival<=100&&n.x+n.rival<=100+1e-9&&Number.isFinite(n.x/n.rival)&&n.y>=-100,q+' BCG needs own share, positive rival share and market growth in percent');
      else check(n.rival===undefined,q+' rival requires BCG');
      check((n.size===undefined)===(nodes[0].size===undefined)&&(!Object.hasOwn(n,'size')||n.size>0),q+' supply all positive sizes or none');
    }
    if(t==='tree')check(j===0?n.parent===undefined:nodes.slice(0,j).some(row=>row.label===n.parent),q+' use one root and reference an earlier parent');
    if(t==='scorecard')check(n.cells?.length===b.headings.length,q+' align cells and criteria');
    if(t==='funnel')check(n.value>=0&&(!j||n.value<=nodes[j-1].value),q+' expected nonnegative, non-increasing counts');
    if(t==='scenario')check(n.inputs&&n.inputs.length<=b.drivers.length,q+' supply inputs in driver order, omitting missing trailing values');
    seen.add(n.label.trim());
  });
}
