// A rank may wrap on narrow screens. Measure actual buttons, including wrapped
// labels. Route return and cross-rank links in the margin, outside all cards.
function flowNetwork(rail,buttons,edges){
  const svg=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
  const layer=svg('svg');
  layer.setAttribute('aria-hidden','true');
  rail.classList.add('network');
  rail.append(layer);
  const ranks=[],pending=new Set(buttons.map((_,i)=>i));
  while(pending.size){
    const ready=[...pending].filter(i=>!edges.some(e=>e.to===i&&pending.has(e.from)));
    // Break cycles for placement only. All original links remain visible.
    if(!ready.length)ready.push(pending.values().next().value);
    const row=box('netRow');
    for(const i of ready){pending.delete(i);row.append(buttons[i]);ranks.push(i)}
    rail.append(row);
  }
  for(const e of edges){
    const path=svg('path');
    layer.append(path);
    e.path=path;
  }
  function draw(){
    const base=rail.getBoundingClientRect();
    if(!base.width)return;
    const positions=buttons.map(btn=>{
      const r=btn.getBoundingClientRect();
      return {x:r.left-base.left+r.width/2,y:r.top-base.top,b:r.bottom-base.top};
    });
    edges.forEach(({from,to,path},i)=>{
      const a=positions[from],b=positions[to],end=b.y-3;
      const side=(i%2?base.width-5:5)+(i%3-1)*3;
      const mid=b.y-a.b>0&&b.y-a.b<45
        ?' C'+a.x+' '+(a.b+18)+' '+b.x+' '+(end-18)+' '+b.x+' '+end
        :' v10 H'+side+' V'+(end-10)+' H'+b.x+' V'+end;
      path.setAttribute('d','M'+a.x+' '+a.b+mid+' m-3 -4 l3 4 3 -4');
    });
  }
  const observer=new ResizeObserver(draw);
  for(const item of [rail,...buttons])observer.observe(item);
  cleanups.add(()=>observer.disconnect());
  return {ranks,highlight(i){
    for(const {from,to,path} of edges){
      const active=from===i||to===i;
      path.classList.toggle('connected',active);
      if(active)layer.append(path);
    }
  }};
}
