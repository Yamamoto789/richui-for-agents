    function drawSeries(){
      const lines=fan?[{values}]:series,ahead=labels.map((_,i)=>i).slice(known);
      const all=lines.flatMap(s=>s.values).concat(fan?ahead.flatMap(i=>[bound(b.lower,i),bound(b.upper,i)]):[]);
      const s=scale(Math.min(...all),Math.max(...all),grid?2:4);
      left=Math.min(s.room,W*.35);
      if(grid){
        // One shared scale. Grey lines keep the other series as context.
        const count=lines.length,gap=18,ph=136;
        let cols=Math.min(count,Math.max(1,Math.floor((W-left)/(small?125:180))));
        if(cols>2&&count%cols===1)cols--;
        const pw=(W-left-gap*(cols-1)-6)/cols,step=pw/Math.max(1,n-1);
        H=head+Math.ceil(count/cols)*ph;
        lines.forEach((item,k)=>{
          const x0=left+k%cols*(pw+gap),t=head+Math.floor(k/cols)*ph+28,bot=t+76;
          const x=i=>n>1?x0+i*step:x0+pw/2,y=v=>s.map(v,bot,t),trace=q=>q.values.map((v,i)=>x(i)+','+y(v));
          const value=fmt(item.values[selected]);
          rules(s,y,x0,x0+pw,!(k%cols));
          lines.forEach(q=>q!==item&&path(trace(q),dim,{'stroke-width':1,opacity:.3}));
          line(x(selected),t,x(selected),bot,dim);
          path(trace(item),hue);
          dot(x(selected),y(item.values[selected]),4.5,hue);
          word(x0,t-11,cut(item.name,pw-size(value)-10),'start',strong);
          word(x0+pw,t-11,value,'end',strong);
          word(x0,bot+16,cut(labels[0],pw/2-5),'start');
          if(n>1)word(x0+pw,bot+16,cut(labels[n-1],pw/2-5),'end');
        });
        pick=x=>Math.round((x-left)%(pw+gap)/step);
      }else{
        const room=fan?0:Math.min(W*.27,Math.max(...lines.map(q=>size(q.name)))+18);
        right-=room;
        if(!fan)top=head+8;
        const step=(right-left)/Math.max(1,n-1),x=i=>n>1?left+i*step:(left+right)/2,y=v=>s.map(v,bottom,top);
        rules(s,y,left,right);
        if(ahead.length){
          const pivot=known-1,edge=(list,i)=>x(i)+','+y(i<known?values[i]:bound(list,i)),zone=[pivot,...ahead];
          put('polygon',{points:[...zone.map(i=>edge(b.upper,i)),...zone.reverse().map(i=>edge(b.lower,i))].join(' '),fill:tones[1],opacity:.2});
          line(x(pivot),top-16,x(pivot),bottom,dim);
          const a=tr('實際','Actual','实际'),f=tr('預測','Forecast','预测');
          const split=Math.max(size(a)+10,Math.min(W-size(f)-10,x(pivot)));
          word(split-6,top-7,a,'end');
          word(split+6,top-7,f,'start');
        }
        line(x(selected),top,x(selected),bottom,dim);
        lines.forEach((item,k)=>{
          const points=item.values.map((v,i)=>x(i)+','+y(v)),color=fan?hue:tone(k);
          path(points.slice(0,known),color);
          if(ahead.length)path(points.slice(known-1),color,{'stroke-dasharray':'5 5'});
          dot(x(selected),y(item.values[selected]),5,color);
        });
        if(fan)word(x(n-1)-9,y(values[n-1])-9,fmt(values[n-1]),'end',strong);
        else{
          // Spread end labels apart, then tie each one back to its line.
          const ends=lines.map((q,k)=>({k,name:q.name,from:y(q.values[n-1])})).sort((p,q)=>p.from-q.from);
          let last=-99;
          for(const e of ends)last=e.at=Math.max(last+15,e.from);
          last=bottom+15;
          for(const e of ends.reverse())last=e.at=Math.min(last-15,e.at);
          for(const e of ends){
            line(x(n-1)+4,e.from,x(n-1)+14,e.at,tone(e.k));
            word(x(n-1)+18,e.at+4,cut(e.name,room-14),'start',{fill:ink});
          }
        }
        below(x,step);
        pick=x=>Math.round((x-left)/step);
      }
    }
