export function decimalSum(values){
  let sum=0n,places=0;
  for(const value of values){
    const [m,e=0]=String(value).split('e');
    const digits=BigInt(m.replace('.','')),scale=(m.split('.')[1]||'').length-e;
    if(scale>places){sum*=10n**BigInt(scale-places);places=scale}
    sum+=digits*10n**BigInt(places-scale);
  }
  const str=String(sum<0n?-sum:sum).padStart(places+1,'0');
  return (sum<0n?'-':'')+(places?(str.slice(0,-places)+'.'+str.slice(-places)).replace(/\.?0+$/,''):str);
}
export function summary(view,full=false){
  const en=view.locale==='en';
  const lines=full?[]:[view.eyebrow,view.title,view.description];
  for(const b of view.blocks){
    if(b.title) lines.push(b.title);
    /* FALLBACKS */
  }
  if(view.footnote)lines.push(view.footnote);
  const result=lines.filter(Boolean).join('\n');
  return !full&&result.length>6000?result.slice(0,5960)+(en?'\n… (summary truncated)':'\n…（摘要已截短）'):result;
}
