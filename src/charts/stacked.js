    function drawStacked(){
      const s=scale(0,Math.max(...sums)),y=v=>s.map(v,bottom,top);
      left=Math.min(s.room,W*.35);
      const step=(right-left)/n,thick=Math.min(60,step*.68),x=i=>left+(i+.5)*step;
      rect(x(selected)-step/2,top-20,step,bottom-top+20,soft);
      rules(s,y,left,right);
      sums.forEach((sum,i)=>{
        let base=0;
        series.forEach((item,k)=>{
          const v=item.values[i],y1=y(base+=v),h=y(base-v)-y1,label=fmt(v);
          if(!v)return;
          rect(x(i)-thick/2,y1,thick,Math.max(.5,h-1.5),tone(k));
          if(h>18&&size(label)+4<=thick)word(x(i),y1+h/2+3.5,label,'middle',{fill:k===1||k===3||k>5?'var(--ru-on-tone-alt)':'var(--ru-on-tone)',fontWeight:600});
        });
        if(size(fmt(sum))<=step-2)word(x(i),y(sum)-6,fmt(sum),'middle',strong);
      });
      below(x,step);
      pick=x=>Math.floor((x-left)/step);
    }
