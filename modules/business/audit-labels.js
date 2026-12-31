function auditLabel(key,locale){
  const labels={
    missing:['缺少引用','No citations','缺少引用'],duplicate:['同源引用','Shared origin','同源引用'],
    conflict:['證據衝突','Conflicting evidence','证据冲突'],challenge:['僅有反證','Only contrary evidence','仅有反证'],
    future:['晚於查核日','After review date','晚于核查日'],stale:['已過期','Out of date','已过期'],
    small:['樣本不足','Small sample','样本不足'],unsampled:['樣本數未知','Sample unknown','样本量未知'],
    insufficient:['有效來源不足','Too few valid origins','有效来源不足'],
    supports:['支持','Supports'],challenges:['反駁','Challenges','反驳'],
    document:['文件','Document'],interview:['訪談','Interview','访谈'],order:['訂單','Order','订单'],
    finance:['財務','Finance','财务'],other:['其他','Other']
  };
  const row=labels[key];
  return row?.[locale==='en'?1:locale==='zh-Hans'?2:0]??row?.[0]??key;
}
