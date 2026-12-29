function graph(b,demo=false){
  const node=box('stack'),graphic=box('chart'),data=box('data'),tabs=box('group'),slider=el('input','index');
  const labels=b.labels,values=b.values,count=labels.length;
  const fmt=(v)=>b.format?financeNumber(v,b.format):Number(v.toPrecision(12)).toLocaleString(lang,{maximumSignificantDigits:10});
  const axis=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:3});
  const sheet=paintTable({columnFormat:[null,b.format],columns:[tr('項目','Item','项目'),b.unit||tr('數值','Value','数值')],rows:values.map((v,i)=>[labels[i],String(v)])});
  sheet.hidden=true;
  let mode=b.type,selected=b.type==='bar'?values.indexOf(Math.max(...values)):count-1,frame=0;
  const amount=v=>fmt(v)+(b.unit||'');
  // Finance views pass their own range, which outlives this chart.
  const range=b.range||(count>1?rangePicker(b,{
    point:i=>amount(values[i]),
    describe(a,z){
      const part=values.slice(a,z+1);
      return (b.type==='line'&&z>a?amount(values[a])+' → '+amount(values[z])+' · ':'')+
        tr('最低 ','Min ')+amount(Math.min(...part))+' · '+tr('最高 ','Max ')+amount(Math.max(...part));
    },
    question:()=>b.type==='line'?tr('請分析這段區間的變化，並區分資料顯示的事實與推測。','Explain how the values change over this range. Separate what the data shows from inference.','请分析这段区间的变化，并区分数据显示的事实与推测。'):
      tr('請比較這幾項的差異，並區分資料顯示的事實與推測。','Compare these items. Separate what the data shows from inference.','请比较这几项的差异，并区分数据显示的事实与推测。')
  },demo):null);
  let drag=null;
  const plot=box('stack',graphic,slider);
  const prefix='ru-plot-'+(++uid)+'-';
  const ranks=[...new Set(values.map(Math.abs))].sort((a,b)=>b-a);
  const controls=['bar','line','table'].map((kind,i)=>{
    const btn=button([tr('長條','Bars','柱状'),tr('折線','Line','折线'),tr('明細','Data','明细')][i],()=>{mode=kind;change()});
    if(kind==='line' && count<2)btn.disabled=true;
    tabs.append(btn);return btn;
  });
  slider.type='range';slider.min='0';slider.max=String(count-1);slider.step='1';
  slider.setAttribute('aria-label',tr('選擇資料點','Select point','选择数据点'));
  slider.hidden=count===1;
  slider.addEventListener('input',()=>select(Number(slider.value)));
  const svg= () => document.createElementNS('http://www.w3.org/2000/svg','svg');
  function draw(){
    if(plot.hidden||disposed||!graphic.isConnected)return;
    const width=Math.floor(graphic.getBoundingClientRect().width);
    if(width<=0)return;
    const g=svg();
    g.setAttribute('viewBox','0 0 '+width+' 211');
    g.setAttribute('aria-hidden','true');
    function shape(tag,attrs,text){
      const q=document.createElementNS(g.namespaceURI,tag);
      for(const [key,v] of Object.entries(attrs))q.setAttribute(key,String(v));
      if(text!==undefined)q.textContent=text;
      g.append(q);
      return q;
    }
    const low=Math.min(...values),high=Math.max(...values),spread=high-low||Math.abs(high)||1;
    const start=mode==='bar'?Math.min(low,0):low-spread*.05;
    const end=mode==='bar'?Math.max(high,0):high+spread*.05;
    const target=(end-start||1)/5;
    const scale=10**Math.floor(Math.log10(target||1));
    const tick=([1,2,2.5,5,10].find(n=>scale*n>=target)||10)*scale;
    const first=Math.floor(start/tick),last=Math.max(first+1,Math.ceil(end/tick));
    const min=first*tick,max=last*tick;
    const ticks=Array.from({length:Math.min(10,last-first+1)},(_,i)=>(first+i)*tick);
    const fullAxis=root.dataset.theme==='consulting'&&Math.max(Math.abs(min),Math.abs(max))<1e6;
    const axisLabel=n=>{
      if(b.finance)return fmt(n)+(b.unit==='%'?'%':'');
      if(n!==0&&Math.abs(n)<.001)return n.toExponential(1);
      return fullAxis?fmt(n):axis.format(n);
    };
    const left=Math.max(36,...ticks.map(v=>axisLabel(v).length*8+14));
    const exhibit=root.dataset.theme==='consulting';
    const sky='var(--sky)',ink='var(--ru-hue)';
    const series=exhibit&&b.finance&&b.unit==='%'?sky:ink;
    function ramp(key,from,to,opacity=1,endOpacity=1){
      const id=prefix+key;
      const grad=shape('linearGradient',{id,x1:0,y1:0,x2:0,y2:1});
      for(const [offset,color,alpha] of [[0,from,opacity],[1,to,endOpacity]]){
        const stop=document.createElementNS(g.namespaceURI,'stop');
        stop.setAttribute('offset',offset);
        stop.style.stopColor=color;
        stop.style.stopOpacity=alpha;
        grad.append(stop);
      }
      return 'url(#'+id+')';
    }
    const right=width-15,top=exhibit?24:12,bottom=179,step=(right-left)/(mode==='bar'?count:Math.max(1,count-1));
    const x=i=>left+step*(mode==='bar'?i+.5:i);
    const y=v=>bottom-(v-min)/(max-min)*(bottom-top);
    const span=range?.bounds()?.map(i=>i-range.first);
    if(span){
      const pad=mode==='bar'?step/2:Math.min(6,step/2),[x1,x2]=[x(span[0])-pad,x(span[1])+pad];
      shape('rect',{class:'range',x:x1,y:top,width:x2-x1,height:bottom-top});
      for(const edge of [x1,x2])shape('line',{class:'edge',x1:edge,x2:edge,y1:top,y2:bottom});
    }
    for(const v of ticks){
      shape('line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:'var(--ru-line)'});
      shape('text',{x:left-8,y:y(v)+4,'text-anchor':'end'},axisLabel(v));
    }
    // On small screens, keep a label for each short category that fits its own bar.
    const chartLabels=labels.map(label=>{
      if(/^\d{2}-\d{2} \d{2}:\d{2}$/.test(label))return label.slice(-5);
      return Array.from(label).length>5?Array.from(label).slice(0,4).join('')+'…':label;
    });
    const shortBars=mode==='bar' && chartLabels.every(label=>Array.from(label).reduce((n,c)=>n+(c.charCodeAt(0)>127?12:8),0)+5<=step);
    const maxLabels=shortBars?count:Math.max(2,Math.floor((right-left)/66));
    const slots=Math.min(count,maxLabels);
    const categories=[];
    for(let j=0;j<slots;j++){
      const i=slots===1?0:Math.round(j*(count-1)/(slots-1));
      const text=chartLabels[i];
      let at=x(i),anchor='middle';
      if(!shortBars && at<left+27){at=left;anchor='start'}
      else if(!shortBars && at>right-27){at=right;anchor='end'}
      const expand=shortBars&&text.endsWith('…')&&text!==labels[i];
      const tickLabel=shape('text',{x:at,y:202,'text-anchor':anchor},expand?labels[i]:text);
      if(expand)categories.push({tickLabel,text});
    }
    if(mode==='bar'){
      const size=Math.min(64,step*.69);
      if(min<0 && max>0)shape('line',{x1:left,x2:right,y1:y(0),y2:y(0),stroke:'var(--ru-dim)'});
      // Keep the magnitude scale stable on hover. Equal values share a shade.
      values.forEach((v,i)=>{
        let fill=ink;
        if(exhibit){
          const weight=100*ranks.indexOf(Math.abs(v))/Math.max(1,ranks.length-1);
          const stops=['var(--rank1)','var(--rank2)','var(--rank3)','var(--rank4)','var(--rank5)'];
          const slot=Math.min(3,Math.floor(weight/25));
          const tone='color-mix(in srgb,'+stops[slot+1]+' '+((weight-slot*25)*4)+'%, '+stops[slot]+')';
          fill=ramp(i,tone,'color-mix(in srgb,'+tone+' 95%,var(--ru-bg))');
        }
        shape('rect',{x:x(i)-size/2,y:Math.min(y(v),y(0)),width:size,height:Math.abs(y(v)-y(0)),
          rx:Math.min(4,size/5),fill,opacity:exhibit||i===selected?1:.55});
        if(exhibit&&i===selected&&v!==0)shape('line',{class:'selectionBand',x1:x(i)-size/2,x2:x(i)+size/2,y1:y(v),y2:y(v),stroke:sky,'stroke-width':2});
      });
      if(exhibit)values.forEach((v,i)=>{
        const label=fmt(v);
        const size=Math.min(13,Math.floor((step-3)/(label.length*.6)));
        if(size>=10){
          const text=shape('text',{class:'amount',x:x(i),y:y(v)+(v<0?-5:-7),'text-anchor':'middle'},label);
          text.style.fontSize=size+'px';
        }
      });
    }else{
      const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
      if(exhibit){
        const base=y(Math.min(max,Math.max(min,0)));
        const fill=high<=0?ramp('area',series,series,0,.2):ramp('area',sky,sky,.12,0);
        shape('polygon',{points:x(0)+','+base+' '+points+' '+x(count-1)+','+base,fill});
      }
      shape('polyline',{points,fill:'none',stroke:series,'stroke-width':2.5,'stroke-linejoin':'round'});
      if(exhibit){
        // Reserve space for the end point and extremes before filling gaps.
        const occupied=[];
        const order=new Set([values.indexOf(high),values.indexOf(low),selected,0,count-1]);
        for(const i of order){
          const v=values[i];
          if(i<count-1&&v===values[i+1])continue;
          const label=b.finance&&b.unit==='%'?fmt(Number(v.toFixed(2)))+'%':fmt(v);
          const half=label.length*4+2,at=Math.min(width-half,Math.max(left+half,x(i)));
          if(at-half<left-1||occupied.some(([a,b])=>at+half+6>a&&at-half-6<b))continue;
          const trough=i<count-1&&v<values[i+1]&&(i===0||v<values[i-1]);
          const baseline=trough&&y(v)+16<bottom+8?y(v)+16:y(v)-11;
          shape('text',{class:'amount',x:at,y:baseline,'text-anchor':'middle'},label);
          occupied.push([at-half,at+half]);
        }
      }
      shape('line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:'var(--ru-dim)','stroke-dasharray':'3 4'});
      values.forEach((v,i)=>shape('circle',{cx:x(i),cy:y(v),r:i===selected?5:exhibit?2:count>18?1.5:3,fill:exhibit&&i===selected?(series===sky?ink:sky):series}));
    }
    function point(event){
      const offset=event.clientX-graphic.getBoundingClientRect().left;
      const index=Math.round((offset-left)/step-(mode==='bar' ? 0.5 : 0));
      return Math.min(count-1,Math.max(0,index));
    }
    graphic.onpointerdown=e=>{
      if(!range||e.button||!e.isPrimary)return;
      // Redrawing replaces the SVG, so the stable container owns the drag.
      graphic.setPointerCapture(e.pointerId);
      drag={start:point(e),x:e.clientX,moved:false,before:range.values()};
    };
    graphic.onpointermove=e=>{
      const i=point(e);
      if(drag&&(drag.moved||Math.abs(e.clientX-drag.x)>5&&i!==drag.start)){
        drag.moved=true;
        range.set(range.first+drag.start,range.first+i);
      }
      if(e.pointerType==='mouse'||drag?.moved)select(i);
    };
    graphic.onpointerup=()=>{
      const done=drag;
      drag=null;
      if(done?.moved)range.commit();
    };
    graphic.onpointercancel=()=>{
      const undone=drag;
      drag=null;
      if(undone?.moved)range.restore(undone.before);
    };
    graphic.onclick=e=>select(point(e));
    graphic.replaceChildren(g);
    // Read widths together after insertion so labels use the actual host font.
    const crowded=categories.filter(({tickLabel})=>tickLabel.getComputedTextLength()+6>step);
    for(const {tickLabel,text} of crowded)tickLabel.textContent=text;
  }
  function select(i){
    selected=i;slider.value=String(i);
    const value=b.finance?(b.unit==='%'?percent(values[i]):dollars.format(values[i])):amount(values[i]);
    slider.setAttribute('aria-valuetext',labels[i]+' '+value);
    data.replaceChildren(el('span','',labels[i]),el('strong','',value));
    repaint();
  }
  function repaint(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
  function change(){
    sheet.hidden=mode!=='table';plot.hidden=!sheet.hidden;data.hidden=plot.hidden;
    controls.forEach((c,i)=>c.setAttribute('aria-pressed',String(mode===['bar','line','table'][i])));
    select(selected);
  }
  const watch=new ResizeObserver(draw);
  watch.observe(graphic);
  const themeWatch=new MutationObserver(draw);
  themeWatch.observe(root,{attributes:true,attributeFilter:['data-theme']});
  node.cleanup=()=>{
    cancelAnimationFrame(frame);
    watch.disconnect();
    themeWatch.disconnect();
    cleanups.delete(node.cleanup);
  };
  cleanups.add(node.cleanup);
  append(node,box('row apart',data,tabs),plot,sheet);
  if(range){
    range.paint=repaint;
    graphic.classList.add('ranged');
    if(!b.range){
      node.append(range.node);
      if(!demo){
        const history=revisionControls(()=>({mode,span:range.values()}),state=>{
          mode=state.mode;change();range.restore(state.span);
        },()=>controls[['bar','line','table'].indexOf(mode)].textContent+' · '+(range.bounds()?.map(i=>labels[i]).join(' → ')||'—'));
        range.node.append(history.node);
        history.record();
        range.node.addEventListener('change',history.record);
        tabs.addEventListener('click',history.record);
      }
    }
  }
  change();
  return node;
}
