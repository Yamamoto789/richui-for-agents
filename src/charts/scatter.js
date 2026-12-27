    function drawScatter(){
      const xs=b.xValues,peak=Math.max(...(b.sizes||[1])),R=b.sizes?small?17:24:5;
      const sx=scale(Math.min(...xs),Math.max(...xs),small?3:5),sy=scale(Math.min(...values),Math.max(...values));
      left=sy.room;top=head+4;
      const x=v=>sx.map(v,left+R,right-R),y=v=>sy.map(v,bottom-R,top+R);
      rules(sy,y,left,right);
      sx.ticks.forEach((v,i)=>{line(x(v),top,x(v),bottom);word(x(v),bottom+16,sx.text[i])});
      word(right,bottom+33,'X'+(b.xUnit?' · '+b.xUnit:''),'end');
      const at=labels.map((name,i)=>[x(xs[i]),y(values[i]),b.sizes?R*Math.sqrt(b.sizes[i]/peak):R]);
      const order=labels.map((_,i)=>i).sort((i,j)=>at[j][2]-at[i][2]);
      for(const i of order)dot(...at[i],hue,{'stroke-width':b.sizes?0:1.5,'fill-opacity':i===selected?1:.6});
      dot(at[selected][0],at[selected][1],at[selected][2]+3,'none',{stroke:ink,'stroke-width':1.5});
      // Name what fits, starting with the selection. The readout always has the rest.
      const taken=at.map(([cx,cy,r])=>[cx-r,cy-r,cx+r,cy+r]);
      for(const i of [selected,...order.filter(i=>i!==selected)]){
        const [cx,cy,r]=at[i],text=cut(labels[i],small?90:130),w=size(text),gap=r+6;
        const spots=[[cx+gap,cy-6],[cx-gap-w,cy-6],[cx-w/2,cy-gap-12],[cx-w/2,cy+gap]].filter(([a])=>a>=left&&a+w<=W);
        const spot=spots.find(([a,t])=>t>=top&&t+12<=bottom&&!taken.some((q,j)=>j!==i&&a<q[2]&&a+w>q[0]&&t<q[3]&&t+12>q[1]))||i===selected&&spots[0];
        if(!spot)continue;
        taken.push([spot[0],spot[1],spot[0]+w,spot[1]+12]);
        word(spot[0],spot[1]+10,text,'start',i===selected?strong:{...strong,fontWeight:400});
      }
      pick=(px,py)=>at.reduce((best,[cx,cy],i)=>Math.hypot(cx-px,cy-py)<Math.hypot(at[best][0]-px,at[best][1]-py)?i:best,0);
    }
