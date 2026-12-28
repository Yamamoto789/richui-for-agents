// Chart values remain in the caller's units. Cache only formats owned by the view.
const financialFormatters=new WeakMap();
function financeNumber(value,format){
  if(!format)return Number(value).toLocaleString(lang,{maximumSignificantDigits:12});
  let formatter=financialFormatters.get(format);
  if(!formatter){
    const {digits=2,currency,sign}=format;
    const nf=new Intl.NumberFormat(lang,{
      ...(currency?{style:'currency',currency}:{}),
      minimumFractionDigits:digits,maximumFractionDigits:digits,
      signDisplay:sign==='always'?'exceptZero':'auto'
    });
    formatter=v=>{
      if(Math.abs(v)<.5*10**-digits)v=0;
      const accounting=sign==='accounting'&&v<0;
      const result=nf.format(accounting?-v:v)+(format.suffix||'');
      return accounting?'('+result+')':result;
    };
    financialFormatters.set(format,formatter);
  }
  return formatter(value);
}
