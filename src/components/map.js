function coordinates(b){
  const boxMap=box('geo'),select=el('select'),note=box('stack');
  select.setAttribute('aria-label',tr('切換地點','Choose place','切换地点'));
  const lng=b.items.map(p=>p.lon),lat=b.items.map(p=>p.lat);
  const project=(vs,v)=>{const min=Math.min(...vs),max=Math.max(...vs);return min===max ? 0.5 : (v-min)/(max-min)};
  boxMap.append(el('small','','↑ N'));
  const pins=b.items.map((a,i)=>{
    const btn=button(i+1,()=>show(i),'pin');
    btn.style.left=(10+80*project(lng,a.lon))+'%';
    btn.style.top=(87-74*project(lat,a.lat))+'%';
    btn.setAttribute('aria-label',a.title);
    const opt=el('option','',(i+1)+' · '+a.title);opt.value=String(i);select.append(opt);
    boxMap.append(btn);return btn;
  });
  function show(i){
    select.value=String(i);
    pins.forEach((p,j)=>p.setAttribute('aria-pressed',String(i===j)));
    const a=b.items[i];
    const url='https://www.openstreetmap.org/?mlat='+a.lat+'&mlon='+a.lon;
    note.replaceChildren(el('small','',a.lat+', '+a.lon),external(url,tr('在 OpenStreetMap 開啟','Open in OpenStreetMap','在 OpenStreetMap 打开')));
    if(a.detail) note.prepend(el('p','',a.detail));
    if(a.url)note.append(external(a.url,new URL(a.url).hostname));
  }
  select.onchange=()=>show(Number(select.value));show(0);
  return box('stack',el('p','hint',tr('相對位置示意，非等比例地圖','Relative positions, not to scale','相对位置示意，非等比例地图')),boxMap,select,note);
}
