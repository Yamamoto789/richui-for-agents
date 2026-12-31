// Kept self-contained for both the portable renderer and its text alternative.
function strategyLabel(key,locale){
  const labels={
    forces:['波特五力','Porter’s Five Forces','波特五力'],chain:['價值鏈','Value chain','价值链'],
    canvas:['商業模式畫布','Business Model Canvas','商业模式画布'],
    moat:['競爭壁壘','Competitive advantage','竞争壁垒'],organization:['組織能力','Organizational capability','组织能力'],
    execution:['策略執行','Strategy execution','战略执行'],
    rivalry:['同業競爭','Rivalry','同行竞争'],entrants:['新進入者','New entrants','新进入者'],
    substitutes:['替代方案','Substitutes'],buyers:['買方議價力','Buyer power','买方议价力'],
    suppliers:['供應商議價力','Supplier power','供应商议价力'],
    inbound:['進料物流','Inbound logistics','进货物流'],operations:['生產營運','Operations','生产运营'],
    outbound:['出貨物流','Outbound logistics','出货物流'],marketing:['行銷與銷售','Marketing and sales','营销与销售'],
    service:['售後服務','Service','售后服务'],infrastructure:['企業基礎設施','Infrastructure','企业基础设施'],
    people:['人力資源','Human resources','人力资源'],technology:['技術開發','Technology development','技术开发'],
    procurement:['採購','Procurement','采购'],segments:['客戶區隔','Customer segments','客户细分'],
    value:['價值主張','Value proposition','价值主张'],channels:['通路','Channels','渠道'],
    relationships:['客戶關係','Customer relationships','客户关系'],revenue:['收入來源','Revenue streams','收入来源'],
    resources:['關鍵資源','Key resources','关键资源'],activities:['關鍵活動','Key activities','关键活动'],
    partners:['關鍵夥伴','Key partners','关键伙伴'],costs:['成本結構','Cost structure','成本结构']
  };
  const row=labels[key];
  return row?.[locale==='en'?1:locale==='zh-Hans'?2:0]??row?.[0]??key;
}
