// Build-only definitions. The runtime gets only the fields each surface uses.
// Samples are compiled into the playground and exercised against the validator.
const strategy=(fields=[],extra=[])=>({
  summary:['strategy'],renderer:'strategyView',required:['nodes',...fields],
  optional:['frameworkId','framework','why','perspective',...extra]
});
export const components={
    bar: {
      summary:['values'], renderer:'graph', required:['labels', 'values'], optional:['format','unit'],
      hint:"Match labels to numeric values. Use bars for categories and rankings.",
      sample:({tr,labels,values,orders,images,series})=>[tr('長條圖','Bar chart','条形图'),{type:'bar',labels,values},tr('用長條圖比較週一至週三的訂單數 12、17、14。','Compare Mon–Wed orders (12, 17, 14) in a bar chart.','用条形图比较周一至周三的订单数 12、17、14。')]
    },
    line: {
      summary:['values'], renderer:'graph', required:['labels', 'values'], optional:['format','unit', 'equity'],
      hint:"Match labels to numeric values. Use lines for ordered trends.",
      sample:({tr,labels,values,orders,images,series})=>[tr('折線圖','Line chart','折线图'),{type:'line',labels,values},tr('用折線圖顯示三天的訂單趨勢 12、17、14。','Plot the three-day order trend (12, 17, 14) as a line.','用折线图显示三天的订单趋势 12、17、14。')]
    },
    table: {
      summary:['table'], renderer:'paintTable', required:['columns', 'rows'], optional:['formats','columnFormat'],
      hint:"Use strings for table cells. Use sortable rows for work records and dated milestones.",
      sample:({tr,labels,values,orders,images,series})=>[tr('表格','Table','表格'),{type:'table',columns:[tr('日期','Day'),orders],rows:labels.map((day,i)=>[day,String(values[i])])},tr('將週一至週三的訂單數 12、17、14 做成可排序表格。','Make a sortable table of Mon–Wed orders (12, 17, 14).','将周一至周三的订单数 12、17、14 做成可排序表格。')]
    },
    cards: {
      summary:['items'], renderer:'cards', required:['items'], optional:[],
      hint:"Highlight key metrics.",
      sample:({tr,labels,values,orders,images,series})=>[tr('資訊卡','Cards','信息卡'),{type:'cards',items:labels.map((title,i)=>({title,value:String(values[i]),detail:orders}))},tr('用三張卡片顯示週一至週三的訂單數 12、17、14。','Show Mon–Wed orders (12, 17, 14) on three cards.','用三张卡片显示周一至周三的订单数 12、17、14。')]
    },
    gallery: {
      summary:['items'], renderer:'gallery', required:['items'], optional:['mode'],
      hint:"Use embedded images. Gallery: use host illustration tools for concepts or verified photos with credit and source links. Mark AI illustrations. Use steps, layers, split or wipe (last two require two images). Optional points: x,y percentages from top left, label, detail.",
      sample:({tr,labels,values,orders,images,series})=>[tr('圖片輪播','Gallery','图片轮播'),{type:'gallery',items:images},tr('把我附上的兩張產品圖片做成輪播。','Build a gallery from my two attached product images.','把我附上的两张产品图片做成轮播。')]
    },
    sources: {
      summary:['items'], renderer:'sources', required:['items'], optional:[],
      hint:"Cite original sources.",
      sample:({tr,labels,values,orders,images,series})=>[tr('來源','Sources','来源'),{type:'sources',items:[{title:'RichUI',url:'https://github.com/Yamamoto789/richui-for-agents'},{title:'MCP',url:'https://modelcontextprotocol.io'}]},tr('用來源清單列出 RichUI 專案和 MCP 官網。','List the RichUI repository and MCP website as sources.','用来源清单列出 RichUI 项目和 MCP 官网。')]
    },
    map: {
      summary:['items'], renderer:'coordinates', required:['items'], optional:[],
      hint:"Include lat and lon for each location.",
      sample:({tr,labels,values,orders,images,series})=>[tr('位置圖','Locations','位置图'),{type:'map',items:[{title:'A',lat:-33.86,lon:151.21},{title:'B',lat:-33.88,lon:151.23}]},tr('標出 A (-33.86,151.21) 和 B (-33.88,151.23) 的相對位置。','Plot A (-33.86,151.21) and B (-33.88,151.23).','标出 A (-33.86,151.21) 和 B (-33.88,151.23) 的相对位置。')]
    },
    form: {
      summary:['form'], renderer:'response', required:['fields'], optional:[],
      hint:"Collect structured input.",
      sample:({tr,labels,values,orders,images,series})=>[tr('表單','Form','表单'),{type:'form',fields:[{type:'choice',label:tr('交貨日','Delivery day','交货日'),options:labels,required:true},{type:'text',label:tr('備註','Notes','备注')}]},tr('做一個交貨表單，可選週一至週三並填寫備註。','Make a delivery form with Mon–Wed choices and notes.','做一个交货表单，可选周一至周三并填写备注。')]
    },
    action: {
      summary:['action'],renderer:'actionView',required:['id','kind','title'],optional:['detail','choices','label','url','state'],
      hint:'Use a unique id. Selection needs choices, input needs label, status needs state. Only authentication allows a public HTTPS URL. Never request secrets as text. Host receipts alone confirm execution.',
      sample:({tr})=>[tr('互動請求','Action','交互请求'),{type:'action',id:'format',kind:'selection',title:tr('報告格式','Report format','报告格式'),choices:['HTML','PDF']},tr('讓我選擇報告格式。','Let me choose a report format.','让我选择报告格式。')]
    },
    editor: {
      summary:['editor'], renderer:'response', required:['text'], optional:[],
      hint:"Revise a draft.",
      sample:({tr,labels,values,orders,images,series})=>[tr('草稿','Draft'),{type:'editor',text:tr('週二有 17 筆訂單，是這三天最多的一天。','Tuesday led the three days with 17 orders.','周二有 17 笔订单，是这三天最多的一天。')},tr('把「週二有 17 筆訂單」放入可編輯草稿。','Create an editable draft saying Tuesday had 17 orders.','把「周二有 17 笔订单」放入可编辑草稿。')]
    },
    waterfall: {
      summary:['values', 'waterfall'], renderer:'exhibit', required:['labels', 'values'], optional:['format','unit'],
      hint:"Waterfall starts with an opening value then signed changes. Total is automatic.",
      sample:({tr,labels,values,orders,images,series})=>[tr('瀑布','Waterfall'),{type:'waterfall',labels,values:[12,5,-3]}]
    },
    stacked: {
      summary:['series'], renderer:'exhibit', required:['labels', 'series'], optional:['format','unit'],
      hint:"Show additive parts.",
      sample:({tr,labels,values,orders,images,series})=>[tr('堆疊','Stacked','堆叠'),{type:'stacked',labels,series}]
    },
    multiline: {
      summary:['series'], renderer:'exhibit', required:['labels', 'series'], optional:['format','unit'],
      hint:"Compare aligned series.",
      sample:({tr,labels,values,orders,images,series})=>[tr('多線','Lines','多线'),{type:'multiline',labels,series}]
    },
    multiples: {
      summary:['series'], renderer:'exhibit', required:['labels', 'series'], optional:['format','unit'],
      hint:"Use small multiples for separate trends.",
      sample:({tr,labels,values,orders,images,series})=>[tr('分面','Panels'),{type:'multiples',labels,series}]
    },
    forecast: {
      summary:['values'], renderer:'exhibit', required:['labels', 'values', 'lower', 'upper', 'actualCount'], optional:['format','unit'],
      hint:"Forecast actualCount counts historical points. Include aligned lower and upper arrays for all points. State assumptions.",
      sample:({tr,labels,values,orders,images,series})=>[tr('預測','Forecast','预测'),{type:'forecast',labels,values,lower:[12,17,9],upper:[12,17,19],actualCount:2}]
    },
    scatter: {
      summary:['values'], renderer:'exhibit', required:['labels', 'values', 'xValues'], optional:['format','sizes', 'xUnit', 'unit'],
      hint:"Scatter values are y. Optional sizes encode area.",
      sample:({tr,labels,values,orders,images,series})=>[tr('散點','Scatter','散点'),{type:'scatter',labels,values,xValues:[1,3,4],sizes:[3,6,9]}]
    },
    matrix: {
      summary:['series', 'matrix'], renderer:'scenarioGrid', required:['labels', 'series', 'baseline'], optional:['format','unit'],
      hint:"Matrix labels are columns, series are rows, baseline is a numeric reference. Supply precomputed scenarios.",
      sample:({tr,labels,values,orders,images,series})=>[tr('情境','Matrix'),{type:'matrix',labels,series,baseline:14}]
    },
    composite: {
      summary:['values', 'composite'], renderer:'composite', required:['labels', 'values', 'breakdown'], optional:['format','unit'],
      hint:"Composite pairs a trend with a nonnegative breakdown in the same unit.",
      sample:({tr,labels,values,orders,images,series})=>[tr('組合','Composite','组合'),{type:'composite',labels,values,breakdown:[{name:'A',value:30},{name:'B',value:13}]}]
    },
    market: {
      summary:['market'], renderer:'exhibit', required:['kind','labels','values'],
      optional:['name','unit','format','open','high','low','volume','lower','upper','series','events','sync'],
      hint:'Market: 2–240 ordered points. Candlestick uses open/high/low and values as close. Valuation needs lower/upper. Supply drawdown and rolling volatility. Match labels and sync for linked charts. Events use zero-based index. Set layout to columns for pairs.',
      sample:({tr,labels,values})=>[tr('價量','Candles','价量'),{type:'market',kind:'candlestick',unit:' USD',labels,values,open:[11,12,16],high:[14,18,17],low:[10,11,13],volume:[60,90,55],events:[{index:1,label:tr('財報','Results','财报')}]}]
    },
    correlation: {
      summary:['series'], renderer:'scenarioGrid', required:['labels','series'], optional:[],
      hint:'Correlation needs a symmetric 2–6 asset matrix in label order, with unit diagonal.',
      sample:({tr})=>[tr('相關性','Correlation','相关性'),{type:'correlation',labels:['A','B','C'],series:[{name:'A',values:[1,-.6,.3]},{name:'B',values:[-.6,1,.1]},{name:'C',values:[.3,.1,1]}]}]
    },
    quadrant: {
      ...strategy(['axes','cuts','zones'],['reverseX','unit']),
      hint:'Quadrant: axes [x,y], cuts [x,y], zones [top left,top right,bottom left,bottom right]. Nodes need x,y and optional size. For BCG x is own share %, rival is largest competitor %, y is market growth %, cuts [1,growth threshold].',
      sample:({tr})=>[tr('四象限','Quadrant'),{type:'quadrant',framework:'BCG',axes:['×','%'],cuts:[1,10],zones:['★','?','Cash','Low'],nodes:[{label:'A',x:36,rival:20,y:16,size:340},{label:'B',x:12,rival:24,y:21,size:180},{label:'C',x:32,rival:16,y:4,size:480}]}]
    },
    canvas: {
      ...strategy([],['grid']),
      hint:'Canvas: nodes in reading order. Optional grid [left,right,top,bottom] labels for four cells. Use SWOT, Ansoff or business model canvas.',
      sample:({tr})=>[tr('畫布','Canvas','画布'),{type:'canvas',framework:'SWOT',nodes:['S','W','O','T'].map((label,i)=>({label,detail:['Brand','Capacity','Exports','Substitutes'][i]}))}]
    },
    relationship: {
      ...strategy(['center']),
      hint:'Relationship: name a center and surrounding forces (Five Forces, 7S). Supply the effect of each on the center in detail.',
      sample:({tr})=>[tr('關係圖','Relationships','关系图'),{type:'relationship',center:'SaaS',nodes:['Suppliers','Buyers','Rivalry','Entrants','Substitutes'].map(label=>({label}))}]
    },
    tree: {
      ...strategy(),
      hint:'Tree: one root, then each node names its earlier parent. Use for OKRs, causes and drivers.',
      sample:({tr})=>[tr('分解樹','Tree','分解树'),{type:'tree',nodes:[{label:'Sales'},{label:'Volume',parent:'Sales'},{label:'Price',parent:'Sales'}]}]
    },
    funnel: {
      ...strategy([],['unit']),
      hint:'Funnel: non-increasing node value counts from the same cohort, in stage order.',
      sample:({tr})=>[tr('漏斗','Funnel'),{type:'funnel',nodes:[{label:'Visits',value:120},{label:'Trial',value:60},{label:'Paid',value:20}]}]
    },
    scorecard: {
      ...strategy(['headings']),
      hint:'Scorecard: headings and matching string cells on each node. Use for VRIO, RACI. Mark unknowns explicitly.',
      sample:({tr})=>[tr('評估矩陣','Scorecard','评估矩阵'),{type:'scorecard',framework:'RACI',headings:['PM','Dev','QA'],nodes:[{label:'Build',cells:['A','R','C']},{label:'Test',cells:['A','C','R']}]}]
    },
    process: {
      ...strategy([],['edges']),
      hint:'Process: ordered nodes, optional bottleneck. Use via on ordered steps OR edges [{from,to,label?}] between exact node labels for forks, joins and decisions. Group internals in modules [{label,detail,parts?}].',
      sample:({tr})=>[tr('流程','Process'),{type:'process',nodes:[{label:tr('製作','Build','制作')},{label:tr('審核','Review','审核'),bottleneck:true},{label:tr('發布','Ship','发布')}]},tr('以流程圖呈現製作、審核與發布，標出審核瓶頸。','Show Build, Review and Ship as a process with Review as the bottleneck.','以流程图呈现制作、审核与发布，标出审核瓶颈。')]
    },
    venture: {
      renderer:'ventureView',summary:['venture'],required:['checks'],optional:['why','perspective'],
      hint:'Venture: selected evidence checks. Cite source for supported or blocked. State next test in action. See richui://guide/business.',
      sample:({tr})=>[tr('機會審查','Venture review','机会审查'),{type:'venture',checks:[{method:'five-anchors',label:tr('付費意願','Willingness to pay','付费意愿'),status:'unknown',detail:tr('只有試用','Trial only','仅有试用'),action:tr('測試付費續約','Test paid renewal','测试付费续约')}]}]
    },
    investment: {
      renderer:'investmentView',summary:['investment'],required:['initial','rate','period','source'],optional:['flows','operating','currency','assumption','why','perspective'],
      hint:'Investment: positive initial outlay, discount rate in percent per period, signed period-end flows OR operating forecast. Label assumptions. No terminal value added.',
      sample:({tr})=>[tr('投資試算','Investment','投资测算'),{type:'investment',initial:1000,rate:10,period:tr('年','Year'),flows:[300,450,650],source:tr('模擬','Synthetic','模拟')}]
    },
    capacity: {
      summary:['capacity'],renderer:'capacityView',required:['fixedCost','price','variableCost'],
      optional:['ordersPerStore','currentStores','demand','cash','currency','source','assumption','perspective'],
      hint:'Capacity: link break-even orders to stores needed. Use fixedCost and ordersPerStore for one period, price and variableCost per order, up to four decimals. Currency defaults to USD. Omit unknown counts. Optional demand chains conditional store percentages. Optional cash uses monthly orders and a collection delay in months. See richui://guide/business.',
      sample:({tr})=>[tr('門市損平','Store break-even','门店盈亏平衡'),{type:'capacity',fixedCost:480,price:2,variableCost:0.8,ordersPerStore:100,currentStores:4,currency:'USD'}]
    },
    scenario: {
      ...strategy(['formula','drivers'],['unit']),
      hint:'Scenario: name drivers and supply node inputs in order, omit missing trailing values. difference A-B, ratio A/B, breakEven fixed/(price-variable), profit (price-variable)*volume-fixed, roi (gain-cost)/cost in %, product A*B. No executable expressions.',
      sample:({tr})=>[tr('情境試算','Scenario','情景试算'),{type:'scenario',formula:'difference',drivers:[tr('營收','Sales','营收'),tr('成本','Cost')],unit:' USD',nodes:[{label:'A',inputs:[340,90]},{label:'B',inputs:[480]}]}]
    },
    comparison: {
      summary:['comparison'], renderer:'comparison', extension:true, required:['kind', 'quotes'], optional:['origin'],
      hint:"Compare quotes on matching terms.",
      sample:({tr,labels,values,orders,images,series})=>[tr('比價','Offers','比价'),{type:'comparison',kind:'product',quotes:['A','B'].map((source,i)=>({source,title:'Wave X1',id:'X1',variant:'Blue',condition:'New',policy:'30 days',destination:'US',currency:'USD',price:[189,185][i],fees:0,shipping:[0,8][i],tax:12}))},tr('比較同款商品的含稅到手價。','Compare final prices for identical products.','比较同款商品的含税到手价。')]
    },
    decision: {
      summary:['decision'], renderer:'decision', extension:true, required:['criteria', 'options'], optional:[],
      hint:"Evaluate weighted criteria.",
      sample:({tr,labels,values,orders,images,series})=>[tr('決策','Decision','决策'),{type:'decision',criteria:[{label:'USD',direction:'min'},{label:'km',direction:'min'},{label:'★',direction:'max'}],options:[{title:'Harbour',metrics:[280,1.8,8.7]},{title:'Central',metrics:[326,0.2,8.9]},{title:'Garden',metrics:[304,0.7,9.2]}]},tr('比較三間飯店的含稅總價、距離與評分。','Compare three hotels by USD total, distance and rating.','比较三家酒店的含税总价、距离与评分。')]
    },
  };;
