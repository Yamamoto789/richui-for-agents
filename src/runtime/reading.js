/* READING_SUMMARY */
// Keep the interactive DOM alive while reading the original answer as text.
function reading(view){

  const plain=el('div','readingText');
  plain.hidden=true;
  const toggle=button('',()=>{
    const reading=plain.hidden;
    if(reading&&!plain.childElementCount){
      for(const line of summary(view,true).split('\n'))plain.append(el('p','',line));
    }
    for(const node of [...root.children]){
      if(node.matches('header,.readingBar,.readingText,.quoteDraft,.quoteAction'))continue;
      node.hidden=reading;
    }
    plain.hidden=!reading;
    toggle.textContent=reading?tr('回到互動版','Interactive view','返回交互版'):label;
    ask.hidden=true;
  });
  const label=tr('純文字','Read as text','纯文本');
  toggle.textContent=label;
  const draft=box('stack quoteDraft');
  const ask=button(tr('引用追問','Ask about selection','引用追问'),()=>{
    const title=tr('引用追問','Ask about selection','引用追问');
    const text=view.title+'\n'+quote.split('\n').map(line=>'> '+line).join('\n')+'\n\n'+tr('請解釋這一段。','Please explain this passage.','请解释这一段。');
    const entry=box('stack',response({type:'editor',title,text}));
    const origin=selected;
    entry.prepend(box('row',el('strong','',title),button(tr('關閉','Close','关闭'),()=>{
      entry.remove();
      const node=origin.startContainer;
      const anchor=node.nodeType===3?node.parentElement:node;
      if(!anchor||!root.contains(anchor)||!origin.getClientRects().length)return toggle.focus();
      if(!anchor.hasAttribute('tabindex'))anchor.tabIndex=-1;
      anchor.focus({preventScroll:true});
      const selection=getSelection();
      selection.removeAllRanges();selection.addRange(origin);
      const rect=origin.getBoundingClientRect();
      window.scrollBy(0,rect.top+rect.height/2-innerHeight/2);
    })));
    draft.append(entry);
    ask.hidden=true;
    entry.querySelector('textarea').focus();
  },'quoteAction');
  let quote='',selected;
  ask.setAttribute('aria-keyshortcuts','Control+Enter Meta+Enter');
  ask.title='Ctrl / ⌘ + Enter';
  function shortcut(e){
    if(ask.hidden||ask.disabled||e.key!=='Enter'||!(e.ctrlKey||e.metaKey)||e.target.closest?.('form,input,textarea,select,[contenteditable]'))return;
    selection(e);
    if(!ask.hidden&&!ask.disabled){e.preventDefault();ask.click()}
  }
  document.addEventListener('keydown',shortcut);
  cleanups.add(()=>document.removeEventListener('keydown',shortcut));
  ask.hidden=true;
  const bar=box('row readingBar',toggle,el('small','',tr('選取文字即可追問','Select text to ask a question','选中文字即可追问')));
  const folds=()=>[...root.querySelectorAll('section .fold')].filter(f=>!f.closest('.lensPanel')&&f.closest('section')!==root.querySelector('section'));
  if(folds().length){
    const focus=button('',()=>setFocus(focus.getAttribute('aria-pressed')!=='true'));
    focus.className='focusReading';
    function setFocus(on){
      for(const fold of folds())if(fold.getAttribute('aria-expanded')===String(on))fold.click();
      focus.setAttribute('aria-pressed',String(on));
      focus.textContent=on?tr('展開全部','Expand all','展开全部'):tr('只看重點','Key results','只看重点');
    }
    setFocus(false);bar.append(focus);
    toggle.addEventListener('click',()=>{focus.hidden=!plain.hidden});
  }
  if(view.blocks.filter(b=>['table','bar','line','market'].includes(b.type)).length>1){
    const combined=button(tr('合併選取追問','Ask across selections','合并选取追问'),()=>{
      const sources=[...root.querySelectorAll('section button')].filter(b=>b.selectionText&&!b.hidden&&!b.disabled&&!b.closest('section[hidden]'));
      const parts=sources.map(b=>b.selectionText());
      if(!parts.length){
        info.textContent=tr('請先選取圖表區間或表格列。','Select a chart range or table rows first.','请先选取图表区间或表格行。');
        return;
      }
      const text=[view.title,...parts].join('\n\n');
      if(text.length>16000){
        info.textContent=tr('請縮小選取範圍。','Reduce the selection to fit the editor.','请缩小选取范围。');return;
      }
      info.textContent='';
      const entry=box('stack',response({type:'editor',title:combined.textContent,text}));
      entry.prepend(button(tr('關閉','Close','关闭'),()=>{entry.remove();combined.focus()}));
      draft.prepend(entry);entry.querySelector('textarea').focus();
    });
    const info=status();bar.append(combined,info);
    toggle.addEventListener('click',()=>{combined.hidden=!plain.hidden});
  }
  root.firstElementChild.after(bar,draft,plain);
  root.append(ask);
  function selection(e){
    if(ask.contains(e.target)||draft.contains(e.target))return;
    ask.hidden=true;
    const s=getSelection();
    if(!s?.rangeCount||s.isCollapsed)return;
    const range=s.getRangeAt(0);
    const node=range.commonAncestorContainer;
    const block=(node.parentElement&&node.nodeType===3?node.parentElement:node).closest?.('header,section,.readingText,footer');
    if(!block||!root.contains(block)||block.closest('.playground,.quoteDraft'))return;
    if([...block.querySelectorAll('form')].some(f=>range.intersectsNode(f)))return;
    quote=s.toString().trim();
    if(!quote)return;
    selected=range.cloneRange();
    ask.hidden=false;
    ask.disabled=quote.length>4000;
    ask.textContent=ask.disabled?tr('請縮短選取範圍','Select a shorter passage','请缩短选区'):tr('引用追問','Ask about selection','引用追问');
    const rect=range.getBoundingClientRect();
    ask.style.top=(rect.bottom+window.scrollY+4)+'px';
    ask.style.left=Math.max(0,Math.min(rect.left,doc.clientWidth-ask.offsetWidth-6))+'px';
  }
  root.onpointerup=selection;
  root.onkeyup=e=>{if(e.key==='Escape')ask.hidden=true;else if(e.shiftKey||e.key==='Shift')selection(e)};
}
let reportHeight;
