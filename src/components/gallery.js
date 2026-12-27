function gallery(b,demo=false){
  const frame=box('stack illustrations'),stage=box('stack'),actions=box('row'),notes=box('stack');
  const items=b.items;
  let mode=b.mode||'steps',pos=0,cut=50;
  const names={
    steps:tr('步驟','Steps','步骤'),split:tr('並排','Side by side','并排'),
    wipe:tr('滑動對照','Swipe','滑动对照'),layers:tr('圖層','Layers','图层')
  };
  const pager=navigatorRow(d=>{pos+=d;draw()});
  notes.setAttribute('aria-live','polite');
  const tabs=box('row viewModes');
  const number=i=>String(i+1).padStart(2,'0');
  function go(i){
    if(i<0||i>=items.length)return;
    pos=i;draw();
    actions.children[i]?.focus({preventScroll:true});
  }
  function timeline(){
    actions.classList.add('timeline');
    actions.setAttribute('role','group');
    actions.setAttribute('aria-label',names.steps);
    items.forEach((a,i)=>{
      const step=button('',()=>go(i),'milestone');
      step.append(el('span','ordinal',number(i)),el('span','stepName',a.title));
      step.title=a.title;
      step.setAttribute('aria-label',names.steps+' '+(i+1)+' / '+items.length+' · '+a.title);
      if(i===pos)step.setAttribute('aria-current','step');
      step.tabIndex=i===pos?0:-1;
      actions.append(step);
    });
    // Scroll only the strip, never the host conversation.
    requestAnimationFrame(()=>{
      const step=actions.children[pos];
      if(step&&actions.classList.contains('timeline')){
        actions.scrollLeft=step.offsetLeft+(step.offsetWidth-actions.clientWidth)/2;
      }
    });
  }
  if(items.length>1)for(const [key,label] of Object.entries(names)){
    if(items.length!==2 && ['split','wipe'].includes(key))continue;
    const tab=button(label,()=>{mode=key;draw()});
    tab.dataset.mode=key;tabs.append(tab);
  }
  // Preserve the selected point, zoom and pending host response across view changes.
  const figures=new Map();
  function figure(a){
    if(figures.has(a))return figures.get(a);
    const drafts=new Map();
    let point=-1;
    const img=photo(a),plane=box('plane',img),viewport=box('viewport',plane);
    const detail=status(),follow=box('stack');
    let focus='',scale=1;
    img.addEventListener('load',()=>{viewport.style.maxWidth=Math.round(510*img.naturalWidth/img.naturalHeight)+'px'});
    const zoom=button('',()=>resize(scale===1?2:1));
    function resize(factor){
      scale=factor;plane.style.width=(scale*100)+'%';
      zoom.textContent=scale===1?tr('放大','Zoom','放大'):tr('還原','Reset','还原');
      zoom.setAttribute('aria-pressed',String(scale>1));
    }
    resize(1);
    img.addEventListener('click',e=>{
      const r=img.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      zoom.click();
      if(a.points)layout();
      viewport.scrollLeft=img.offsetLeft+img.offsetWidth*x-viewport.clientWidth/2;
      viewport.scrollTop=img.offsetTop+img.offsetHeight*y-viewport.clientHeight/2;
    });
    const labels=box('row landmarks'),pins=[];
    detail.classList.add('reading');
    detail.id='point-note-'+(++uid);
    // Image coordinates stay independent of the margin labels, including at 2x.
    const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');
    leaders.classList.add('leaders');leaders.setAttribute('aria-hidden','true');
    plane.append(leaders);
    function layout(){
      const bounds=plane.getBoundingClientRect(),w=bounds.width;
      if(!w||!img.naturalWidth||!a.points?.length)return;
      const sides=[[],[]];
      a.points.forEach((p,i)=>sides[Number(p.x>=50)].push(i));
      const rows=Math.max(...sides.map(side=>side.length));
      const rail=w<360?34:Math.min(122,w*.21,Math.max(66,...a.points.map(p=>12+Array.from(p.label).reduce((n,c)=>n+(c.charCodeAt(0)>127?16:9),0))));
      plane.style.paddingInline=rail+'px';
      plane.style.minHeight=rows*36+'px';
      const rect=img.getBoundingClientRect(),h=plane.getBoundingClientRect().height;
      const gap=Math.min(46,h/rows);
      leaders.replaceChildren();
      sides.forEach((side,right)=>{
        let previous=-gap;
        side.sort((i,j)=>a.points[i].y-a.points[j].y).forEach((i,k)=>{
          const p=a.points[i],pin=pins[i][0];
          const x=rect.left-bounds.left+rect.width*p.x/100;
          const y=rect.top-bounds.top+rect.height*p.y/100;
          const preferred=rect.top-bounds.top+rect.height*(p.labelY??p.y)/100;
          const v=Math.max(18,previous+gap,Math.min(preferred,h-18-(side.length-k-1)*gap));
          previous=v;
          pin.style.top=v+'px';
          pin.style[right?'right':'left']='0';
          pin.style.textAlign=right?'left':'right';
          pin.style.width=rail+'px';
          pin.textContent=p.label;
          if(root.hasAttribute('data-numbered')||pin.scrollWidth>pin.clientWidth||rail<45)pin.textContent=number(i);
          const end=right?w-rail:rail;
          const elbow=end+(right?-1:1)*Math.max(0,Math.abs(end-x)-Math.abs(y-v));
          const line=document.createElementNS(leaders.namespaceURI,'polyline');
          line.setAttribute('points',[x,y,elbow,v,end,v].join(' '));
          leaders.append(line);
        });
      });
    }
    for(const [i,p] of (a.points||[]).entries()){
      const select=()=>{
        point=i;
        focus=p.label;
        follow.replaceChildren(...(drafts.has(i)?[drafts.get(i)]:[]));
        detail.replaceChildren(el('span','index',number(i)),box('explanation',el('strong','',p.label),el('p','',p.detail)));
        labels.scrollLeft=label.offsetLeft+(label.offsetWidth-labels.clientWidth)/2;
        for(const [j,pair] of pins.entries())for(const n of pair)n.setAttribute('aria-pressed',String(i===j));
        viewport.scrollLeft=img.offsetLeft+img.offsetWidth*p.x/100-viewport.clientWidth/2;
        viewport.scrollTop=img.offsetTop+img.offsetHeight*p.y/100-viewport.clientHeight/2;
      };
      const pin=button(number(i),select,'pin'),label=button('',select);
      label.append(el('span','ordinal',number(i)),el('span','stepName',p.label));
      for(const control of [pin,label]){
        control.setAttribute('aria-pressed','false');
        control.setAttribute('aria-controls',detail.id);
      }
      pin.setAttribute('aria-label',p.label);
      pins.push([pin,label]);plane.append(pin);labels.append(label);
    }
    if(pins.length){
      pins[0][0].click();
      const watcher=new ResizeObserver(layout);
      plane.classList.add('annotated');
      watcher.observe(plane);watcher.observe(img);
      root.addEventListener('labels-changed',layout);
      cleanups.add(()=>{watcher.disconnect();root.removeEventListener('labels-changed',layout)});
    }
    if(pins.length===1)labels.hidden=true;
    const ask=button(tr('針對此圖追問','Ask about figure','针对此图追问'),()=>{
      const subject=[b.title,a.title,focus].filter(Boolean).join(' · ');
      const text=tr('請進一步解釋「'+subject+'」。','Explain “'+subject+'” in more detail.','请进一步解释「'+subject+'」。');
      if(!drafts.has(point))drafts.set(point,response({type:'editor',text,title:subject},demo));
      follow.replaceChildren(drafts.get(point));
      follow.querySelector('textarea').focus();
    });
    const panel=box('stack',viewport,labels,detail,caption(a,true),box('row',zoom,ask),follow);
    figures.set(a,panel);
    return panel;
  }
  function draw(){
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode));
    stage.replaceChildren();actions.replaceChildren();notes.replaceChildren();
    actions.classList.remove('timeline');
    actions.removeAttribute('role');actions.removeAttribute('aria-label');
    pager.node.hidden=items.length<2||mode!=='steps';
    if(!pager.node.hidden)timeline();
    if(mode==='split'){
      stage.append(box('twins',...items.map(figure)));
    }else if(mode==='wipe'){
      const before=photo(items[0]),after=photo(items[1]),line=box('divider');
      const plane=box('plane wipe',after,before,line),slider=el('input');
      slider.type='range';slider.min=0;slider.max=100;slider.value=cut;
      slider.setAttribute('aria-label',names.wipe);
      function move(){
        cut=Number(slider.value);
        before.style.clipPath='inset(0 '+(100-cut)+'% 0 0)';
        line.style.left=cut+'%';
        slider.setAttribute('aria-valuetext',items[0].title+' '+cut+'%');
      }
      slider.oninput=move;move();
      const drag=e=>{
        const rect=plane.getBoundingClientRect();
        slider.value=Math.round((e.clientX-rect.left)*100/rect.width);move();
      };
      plane.onpointerdown=e=>{plane.setPointerCapture(e.pointerId);drag(e)};
      plane.onpointermove=e=>{if(plane.hasPointerCapture(e.pointerId))drag(e)};
      stage.append(box('row apart',...items.map(a=>el('strong','',a.title))),plane,slider);
      notes.append(...items.map(a=>caption(a,true)));
    }else{
      if(mode==='layers')items.forEach((a,i)=>{
        const pick=button(a.title,()=>{pos=i;draw();actions.children[i].focus()});
        pick.setAttribute('aria-pressed',String(i===pos));actions.append(pick);
      });
      pager.update(pos,items.length);stage.append(figure(items[pos]));
    }
  }
  frame.addEventListener('keydown',e=>{
    if(e.target.closest('.landmarks,.plane')){
      const area=e.target.closest('.landmarks,.plane');
      const list=[...area.querySelectorAll('button')],i=list.indexOf(e.target);
      if(i>=0&&['ArrowRight','ArrowLeft'].includes(e.key)){
        e.preventDefault();
        const next=list[i+(e.key==='ArrowRight'?1:-1)];
        if(next){next.focus({preventScroll:true});next.click()}
      }
      return;
    }
    if(mode!=='steps'||e.target.matches('textarea,input,select'))return;
    if(e.target.closest('.timeline')){
      const target={ArrowRight:pos+1,ArrowLeft:pos-1,Home:0,End:items.length-1}[e.key];
      if(Number.isInteger(target)){e.preventDefault();go(target)}
      return;
    }
    if(e.key==='ArrowRight'&&pos<items.length-1){pos++;draw()}
    if(e.key==='ArrowLeft'&&pos>0){pos--;draw()}
  });
  draw();
  return append(frame,tabs,actions,stage,notes,pager.node);
}
