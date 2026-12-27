function external(raw,label){
  let url;
  try{url=new URL(raw)}catch{return el('span','hint',label)}
  if(url.protocol!=='https:'||url.username||url.password)return el('span','hint',label);
  const link=el('a','',label+' ↗');
  link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
  const error=status();
  if(!embedded)link.addEventListener('click',async e=>{
    e.preventDefault();
    if(capabilities.openLinks){
      try{const r=await call('ui/open-link',{url:url.href});if(!r?.isError)return}catch{}
    }
    error.textContent=url.href;
  });
  return append(el('div'),link,error);
}
function photo(item){
  const img=el('img','photo');
  img.alt=item.title;
  if(/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(item.image)) img.src=item.image;
  img.onerror=()=>img.replaceWith(el('p','hint',tr('無法顯示圖片','Image unavailable','无法显示图片')));
  return img;
}
function caption(item,source=false){
  const card=box(source?'stack':'tile');
  if(item.emphasis)card.classList.add('emphasis');
  if(item.image && !source)card.append(photo(item));
  card.append(el('span',item.value?'hint':'',item.title));
  if(item.value)card.append(el('strong','',item.value));
  if(item.detail)card.append(el('p','hint',item.detail));
  if(item.url){
    const info=el('details','sourceInfo');
    const name=new URL(item.url).hostname;
    info.append(el('summary','',name+' ↗'),el('p','hint',item.url));
    if(item.preview){
      info.append(el('div','sourceText',item.preview));
      let pinned=false;
      info.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')info.open=true});
      info.addEventListener('pointerleave',()=>{if(!pinned&&!info.matches(':focus-within'))info.open=false});
      info.querySelector('summary').onclick=e=>{e.preventDefault();pinned=!pinned;info.open=pinned};
    }
    info.append(external(item.url,tr('開啟原文','Open original','打开原文')));
    card.append(info);
  }
  return card;
}
function cards(b){
  return box('deck',...b.items.map(item=>caption(item)));
}
function sources(b){
  return box('stack',...b.items.map((it,i)=>box('source',el('span','badge',i+1),caption(it,true))));
}
// All coordinates refer to the original image, including while zoomed.
