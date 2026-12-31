function venturePlan(b){
  let gaps=0,blocked=0,stop=false;
  for(const c of b.checks){
    if(c.status!=='supported'||typeof c.source!=='string'||!c.source.trim())gaps++;
    if(c.status==='blocked'){
      blocked++;
      if(c.critical)stop=true;
    }
  }
  return {decision:stop?'stop':gaps||!b.checks.length?'verify':'ready',gaps,blocked};
}
