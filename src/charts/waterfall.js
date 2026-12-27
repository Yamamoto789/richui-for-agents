    function drawWaterfall(){
      const text=names.map((_,i)=>i&&i<n-1?signed(values[i]):fmt(totals[i]));
      const reach=Math.max(...text.map(size))+8,flat=Math.max(need,reach)>W/n;
      const side=flat?Math.min(W*.36,Math.max(...names.map(size))+10):0,step=flat?34:W/n;
      if(flat){H=head+n*step+4;top=head}
      const lo=Math.min(0,...run),span=Math.max(0,...run)-lo||1,thick=flat?18:Math.min(96,step*.68);
      const at=v=>flat?side+(v-lo)/span*(W-side-reach):bottom-(v-lo)/span*(bottom-top);
      const mid=i=>(i+.5)*step+(flat?top:0);
      if(flat)rect(0,mid(selected)-step/2,W,step,soft);
      else rect(mid(selected)-step/2,head,step,bottom-head,soft);
      if(flat)line(at(0),top,at(0),H-4,dim);
      else line(0,at(0),W,at(0),dim);
      names.forEach((name,i)=>{
        const whole=!i||i===n-1,from=at(whole?0:run[i-1]),to=at(run[i]),c=mid(i);
        const start=Math.min(from,to),length=Math.abs(to-from),fill=whole?hue:values[i]<0?tones[2]:tones[1];
        // Fill only the shared distance to zero. A change crossing zero has no base.
        const prior=run[i-1],next=run[i];
        if(!whole&&Math.sign(prior)===Math.sign(next)&&next!==0){
          const zero=at(0),edge=Math.abs(prior)<Math.abs(next)?from:to;
          const offset=Math.min(zero,edge),extent=Math.abs(edge-zero);
          const base='color-mix(in srgb,'+hue+' 24%,'+bg+')';
          if(flat)rect(offset,c-thick/2,extent,thick,base);
          else rect(c-thick/2,offset,thick,extent,base);
          const caption=tr('累計','Total','累计'),label=caption+' '+fmt(totals[i]);
          if(size(label)+8<=(flat?extent:thick)&&(flat||extent>54)){
            word(flat?(zero+edge)/2:c,(flat?c:(zero+edge)/2)+4,label,'middle',{fill:ink,fontSize:'12px'});
          }else if(!flat&&extent>70&&Math.max(size(caption),size(fmt(totals[i])))+6<=thick){
            const center=(zero+edge)/2;
            word(c,center-4,caption,'middle',{fill:ink,fontSize:'11px'});
            word(c,center+12,fmt(totals[i]),'middle',{fill:ink,fontSize:'12px'});
          }
        }
        if(flat){
          if(length)rect(start,c-thick/2,length,thick,fill,1);
          if(i<n-1)line(to,c+thick/2,to,c+step-thick/2,dim);
          word(4,c+4,cut(name,side-10),'start',whole?strong:{});
          word(start+length+5,c+4,text[i],'start',strong);
        }else{
          if(length)rect(c-thick/2,start,thick,length,fill,1);
          if(i<n-1)line(c+thick/2,to,c+step-thick/2,to,dim);
          word(c,start-6,text[i],'middle',strong);
        }
      });
      if(!flat)below(mid,step);
      pick=(x,y)=>Math.floor((flat?y-top:x)/step);
    }
