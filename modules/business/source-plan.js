// Shared by the text fallback and the embedded renderer. Needs nothing else in scope.
// Compares characters and digits only. A verified quote is really on the page, not necessarily true.
function sourcePlan(b,pages){
  const text=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
  const list=v=>Array.isArray(v)?v.map(x=>x||{}):[];
  // Dates, ratios, spaced thousands such as 1 000, then plain numbers. Each is read whole or not at all.
  const digits=/\d+(?:[-\u2010-\u2013\u2212]\d+){2,}|\d[\d.,]*(?:[/:]\d[\d.,]*)+|\d{1,3}(?:\s\d{3}){0,5}\s0\d\d(?:\s\d{3}){0,5}(?!\d)(?:\.\d+)?|\.?\d[\d.,'’]*/gu;
  const plain=/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:[,'’ ]\d{3})+)?(?:\.\d+)?$/;
  // Letters and digits that would make the number part of a longer word, such as Q4 or 5k.
  const word=/[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}_]/u;
  const percentage=/^\s?(?:[%％]|percent|per cent|pct)/i;
  const scale=/^\s?(?:[百千万萬亿億兆‰]|hundred|thousand|million|billion|trillion|(?:k|mn?|bn)\b)/i;
  // 1 or -1, or 0 when the notation leaves the sign unclear.
  const signOf=(before,after)=>{
    const lead=before.match(/(.?)([-\u2010-\u2013\u2212－+＋±负負])(?:[A-Z]{0,3}[$€£¥￥]\s?|[A-Z]{3}\s?)?$/u);
    // Accounting negatives, such as (1,200).
    if(!lead)return /\((?:[A-Z]{0,3}[$€£¥￥]\s?)?$/.test(before)&&after.startsWith(')')?-1:1;
    const [,prior,mark]=lead;
    if(mark==='±')return 0;
    // In 3-5 or 3%-5% the dash is a range. In COVID-19 it is part of a name.
    if(/[\d%％百千万萬亿億元]/.test(prior))return 1;
    if(word.test(prior))return 0;
    return /[+＋]/.test(mark)?1:-1;
  };
  // True when the passage states the value as a whole number inside the quote.
  const currencies=new Set(Intl.supportedValuesOf?.('currency')||['USD','EUR','GBP','AUD','CAD','JPY','CNY','TWD','HKD']);
  const states=(passage,quote,value,unit,issues)=>Array.from(passage.matchAll(digits)).some(m=>{
    const raw=m[0].replace(/[.,'’]+$/,''),end=m.index+raw.length;
    if(!plain.test(raw)||Number(raw.replace(/[,'’ ]/g,''))!==Math.abs(value))return false;
    const at=passage.indexOf(quote,Math.max(0,end-quote.length));
    if(at<0||at>m.index)return false;
    const before=passage.slice(0,m.index),after=passage.slice(end);
    if(currencies.has(unit.toUpperCase())){
      if(/^[1-9]\d{0,2}\.\d{3}$/.test(raw))return false;
      const prefix=before.match(/\b([A-Z]{3})\s*[-+]?$/)?.[1];
      const suffix=after.match(/^\s*([A-Z]{3})\b/)?.[1];
      if([prefix,suffix].some(code=>code&&currencies.has(code)&&code.toLowerCase()!==unit)){
        issues.push('unit');
        return false;
      }
    }
    if(signOf(before,after)*value!==Math.abs(value))return false;
    // In 3-5% the percent sign covers both ends.
    const rest=after.replace(/^\s?[-\u2010-\u2013\u2212~～至到]\s?\.?\d[\d.,]*/,'');
    const next=rest.trimStart().toLowerCase(),last=before.trimEnd().toLowerCase();
    // Letters may touch the number only when they are its stated unit.
    const follows=unit!==''&&next.startsWith(unit)&&!(word.test(unit.slice(-1))&&word.test(next.charAt(unit.length)));
    const leads=unit!==''&&last.endsWith(unit)&&!word.test(last.charAt(last.length-unit.length-1));
    const percent=percentage.test(rest)||/百分之\s?$/.test(before);
    if(percent!==percentage.test(unit))return false;
    if(word.test(before.slice(-1))&&!leads)return false;
    return percent||follows||!word.test(after.charAt(0))&&!scale.test(rest);
  });

  const supplied=Array.isArray(pages),library=list(pages),origins=new Set(),blocking=['unit','page','quote','number','field'];
  const rows=list(b?.citations).map(c=>{
    const issues=[],quote=text(c.quote),origin=text(c.origin),passages=[quote];
    if(!supplied)issues.push('unverified');
    else{
      const hits=library.filter(p=>text(c.doc)&&text(p.doc)===text(c.doc)&&Number.isInteger(c.page)&&c.page>0&&p.page===c.page);
      const page=hits.length===1?text(hits[0].text):null;
      // Without one clear page there is nothing to search.
      if(page===null)issues.push('page');
      else if(!quote||!page.includes(quote))issues.push('quote');
      // The page also shows whether the quote cuts a number short, as in 5 from 50.
      else passages.push(page);
    }
    if(c.value!==undefined&&!(Number.isFinite(c.value)&&
      passages.every(passage=>states(passage,quote,c.value,text(c.unit).toLowerCase(),issues)))&&!issues.includes('unit'))issues.push('number');
    if(c.field!==undefined&&!(typeof c.field==='string'&&Object.hasOwn(b,c.field)&&
      Number.isFinite(b[c.field])&&b[c.field]===c.value))issues.push('field');
    if(origins.has(origin))issues.push('duplicate');
    if(origin)origins.add(origin);
    return {issues,verified:supplied&&!issues.some(code=>blocking.includes(code))};
  });
  // Missing pages and repeated origins are worth showing but are not a fault on their own.
  const flagged=rows.flatMap((row,i)=>row.issues.some(code=>blocking.includes(code))?[i]:[]);
  return {rows,flagged,origins:origins.size};
}
