function ventureView(b,demo){
  const states={supported:tr('有佐證','Supported','有佐证'),unknown:tr('待確認','Unknown','待确认'),blocked:tr('受阻','Blocked')};
  const methods={'seven-domains':tr('七域機會分析','Seven Domains','七域机会分析'),
    'five-anchors':tr('五項機會篩選','Five Anchors','五项机会筛选'),timmons:tr('Timmons 創業匹配','Timmons','Timmons 创业匹配'),'quick-screen':'QuickScreen'};
  const verdict={stop:tr('暫停推進','Pause','暂停推进'),verify:tr('先補證據','Verify gaps','先补证据'),ready:tr('可進行下一項測試','Ready for next test','可进行下一项测试')};
  const checks=b.checks.map(c=>({...c})),list=box('board'),panels=box('vPanels'),select=el('select');
  const mode=el('small'),lead=el('strong'),counts=el('span'),summary=box('tile emphasis',mode,lead,counts);
  summary.setAttribute('role','status');
  if(b.why)summary.append(el('small','',b.why));
  let active=0;
  for(const key in states){
    const option=el('option','',states[key]);
    option.value=key;
    select.append(option);
  }
  const rows=b.checks.map((c,i)=>{
    const note=el('small'),btn=button(c.label,()=>draw(i),'node');
    btn.dataset.check=i;
    btn.append(note);
    list.append(btn);
    const panel=box('stack reasoning',el('small','',methods[c.method]+(c.critical?' · '+tr('關鍵','Critical','关键'):'')+
      ' · '+tr('原始狀態','Original','原始状态')+' '+states[c.status]),el('b','',c.label),el('p','',c.detail));
    panel.append(el('small','',c.source?.trim()?tr('原始來源','Original source','原始来源')+' · '+c.source:
      tr('缺少來源，仍計入缺口','No source, still a gap','缺少来源，仍计入缺口')));
    if(c.assumption)panel.append(el('small','',tr('原始假設','Original assumption','原始假设')+' · '+c.assumption));
    panel.append(el('strong','',tr('下一項測試','Next test','下一项测试')+' · '+c.action));
    panel.append(el('small','hint',tr('方法依據','Method','方法依据')+' · '+{
      'seven-domains':'Marketing Strategy 8e · Ex. 4.1',
      'five-anchors':'New Venture Creation 9e · p. 131',
      'quick-screen':'New Venture Creation 9e · pp. 166–167',
      timmons:'New Venture Creation 9e · Ex. 3.5'
    }[c.method]));
    panels.append(panel);
    return {btn,note,panel};
  });
  function draw(index){
    active=index;
    const p=venturePlan({checks});
    let changed=false;
    rows.forEach(({btn,note,panel},i)=>{
      const c=checks[i],edited=c.status!==b.checks[i].status;
      if(edited)changed=true;
      btn.setAttribute('aria-pressed',i===active);
      panel.setAttribute('aria-hidden',i!==active);
      note.textContent=(edited?'* ':'')+(c.status==='supported'&&!c.source?.trim()?tr('缺來源','No source','缺来源'):states[c.status]);
      note.dataset.status=c.status;
    });
    mode.textContent=changed?tr('* 情境試算','* Hypothetical','* 情景测算'):tr('所選問題','Selected checks','所选问题');
    lead.textContent=verdict[p.decision];
    summary.dataset.decision=p.decision;
    counts.textContent=tr('缺口','Gaps')+' '+p.gaps+' / '+checks.length+' · '+states.blocked+' '+p.blocked;
    select.value=checks[active].status;
  }
  select.onchange=()=>{checks[active].status=select.value;draw(active)};
  const reset=button(tr('全部還原','Reset all','全部还原'),()=>{
    checks.forEach((c,i)=>c.status=b.checks[i].status);
    draw(0);
  });
  reset.dataset.reset='';
  draw(0);
  return box('stack strategy venture',summary,list,panels,box('row apart',
    append(el('label'),tr('試改狀態','What-if status','试改状态'),select),reset),
    el('small','hint',tr('審查規則：關鍵項目受阻時暫停。缺少來源仍需查證。試改不會新增證據。',
      'A critical blocker pauses review. Missing sources remain gaps. Edits only simulate outcomes.',
      '审查规则：关键项目受阻时暂停。缺少来源仍需查证。试改不会新增证据。')));
}
