// This is a local example host. It only routes to the bundled conversations.
const $=id=>document.getElementById(id);
const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const paths={
 stress:'M3 3v18h18M5 12l5-5 5 10 6-8',
 challenge:'M3 4h8v15H3z M15 4h6v7h-6z M14 17l3 3 5-6',
 review:'M4 3h16v18H4z M8 8h8M8 12h5M8 16h6',
 flow:'M12 2v4m0 0L5 12l7 6 7-6-7-6M5 12H2v9h20v-9h-3M12 18v3',
 timing:'M3 4h18v4H3z M3 12h7v8H3z M14 20v-4m4 4v-8m4 8v-6',
 actions:'M5 3h14v18H5z M8 8h8 M8 12l3 3 5-5',
 strategy:'M3 3h18v18H3z M12 3v18 M3 12h18',
 logo:'M3 7l9-5 9 5-9 5z M3 12l9 5 9-5 M3 17l9 5 9-5',
 aral:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
 photo:'M3 5h18v14H3z M3 16l5-5 4 4 4-6 5 7 M8 8h.1',
 roots:'M4 20L16 8 M8 16Q1 6 21 3Q19 23 8 16Z',
 network:'M8 2h8v6H8z M12 8v5 M5 16v-3h14v3 M2 16h6v5H2z M16 16h6v5h-6z',
 markets:'M5 3v18 M2 7h6v9H2z M13 2v18 M10 5h6v6h-6z M21 6v16 M18 9h5v9h-5z',
 research:'M3 3v18h18 M6 14l4-5 4 3 6-8 M16 4h4v4',
 products:'M4 20V9h3v11z M11 20V3h3v17z M18 20V6h3v14z',
 finance:'M2 17l7-7 4 4 9-9 M15 5h7v7',
 decision:'M4 6l2 2 4-5 M13 6h8 M4 16l2 2 4-5 M13 16h8',
 comparison:'M4 7h16l-4-4 M20 17H4l4 4',new:'M12 5v14 M5 12h14',
 export:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',send:'M12 20V4m-7 7 7-7 7 7',
 lab:'M7 6l-5 6 5 6 M17 6l5 6-5 6 M14 3l-4 18',prompts:'M3 3h18v14H9l-6 4z M8 8h8 M8 12h5'
};
function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('stroke-linecap','round');
 path.setAttribute('d',paths[key]);svg.append(path);return svg;
}
const readRoute=()=>location.hash.slice(1).match(/^(zh-Hant|zh-Hans|en)(?:-([a-z]+))?(?:~(\d{1,4})~([a-z]+))?$/);
let lang=readRoute()?.[1]||(navigator.language.startsWith('zh')?'zh-Hant':'en'),current=null,stories;
const t=(en,tw,cn=tw)=>lang==='en'?en:lang==='zh-Hans'?cn:tw;
const thread=$('thread'),prompt=$('prompt'),frames=new Map();
/* READER */
function storybook(){
 return {
 strategy:[
   t('Product strategy','產品策略','产品战略'),
   t('Which product deserves investment?','該投哪條產品線？','该投哪条产品线？'),
   t('Start with market position. Switch to growth paths or supply costs to compare gross profit.','先看市場位置，再切換成長路徑，或補上銷售成本比較毛利。','先看市场位置，再切换增长路径，或补上销售成本比较毛利。'),
   t('Why not rank by revenue?','為什麼不能只看營收？','为什么不能只看营收？'),
   t('Revenue omits costs. Market growth also differs from product growth.','營收沒有扣除成本。市場整體成長也不等於個別產品成長。','营收没有扣除成本。市场整体增长也不等于单个产品增长。'),
   /BCG|Ansoff|product strategy|product line|產品策略|产品战略|產品線|产品线|安索夫/i],
 stress:[
   t('Cash stress test','現金壓力測試','现金压力测试'),
   t('What happens if customers pay two months late?','客戶晚兩個月付款，現金撐得住嗎？','客户晚两个月付款，现金撑得住吗？'),
   t('The combined shock turns cash negative in month 2. Change the lag or inspect the drivers.','收款延遲、成本與流失率一起上升時，第 2 個月現金轉負。試著調整帳期或查看敏感度。','收款延迟、成本与流失率一起上升时，第 2 个月现金转负。试着调整账期或查看敏感度。'),
   t('Why can profit be positive while cash is negative?','為什麼有利潤卻沒有現金？','为什么有利润却没有现金？'),
   t('Revenue is booked at delivery. Costs are paid now, while receipts may arrive later.','出貨時認列營收，成本當月支付，貨款可能數月後才收到。','出货时确认营收，成本当月支付，货款可能数月后才收到。'),
   /cash stress|runway|churn|壓力測試|压力测试|流失率/i],
 challenge:[
   t('Check the evidence','跨文件核對','跨文档核对'),
   t('Did the bakery sell 180 or 210 orders?','烘焙坊實收 180 單還是 210 單？','烘焙坊实收 180 单还是 210 单？'),
   t('The ledger and slides disagree. Open Cross-check and targets to inspect both records.','帳本和簡報有出入。選「交叉核對與目標逆推」對照兩份紀錄。','账本和简报有出入。选「交叉核对与目标反推」对照两份记录。'),
   t('Which price is supported?','單價有依據嗎？','单价有依据吗？'),
   t('Both records report USD 12 per order. The order count still needs reconciliation.','兩份紀錄的單價都是 USD 12，訂單數仍須對帳。','两份记录的单价都是 USD 12，订单数仍须对账。'),
   /cross.check|evidence|跨文件|跨文档|核對|核对/i],
 review:[
   t('Business plan review','商業計畫審查','商业计划审查'),
   t('What should we verify before expanding?','擴張前該先查證什麼？','扩张前该先查证什么？'),
   t('Inspect the baseline, then test a scenario. Return to the overview to check the original figures.','先看基準，再選情境試算。回到總覽即可對照原始數據。','先看基准，再选情景测算。回到总览即可对照原始数据。'),
   t('Does a positive NPV settle the decision?','淨現值為正就能擴張嗎？','净现值为正就能扩张吗？'),
   t('Review cash timing and the evidence supporting demand first.','還要核對收款時間和需求依據。','还要核对收款时间和需求依据。'),
   /business plan|商業計畫|商业计划|BP審查|BP审查/i],
 flow:[
   t('Order flow','訂單流程','订单流程'),
   t('How does an order reach dispatch if the warehouse runs short?','倉庫現貨不夠，一筆訂單要怎麼走到出貨？','仓库现货不够，一笔订单要怎么走到发货？'),
   t('A shortfall adds a transfer. Both routes meet when stock is ready, then two people can pick items and print the label in parallel.','缺貨時要先跨倉調貨。兩條路徑會在「備貨完成」匯合，接著就能分頭揀貨和印單。','缺货时要先跨仓调货。两条路径会在「备货完成」汇合，接着就能分头拣货和打单。'),
   t('What if I order five units?','如果我訂 5 件呢？','如果我订 5 件呢？'),
   t('Only 3 units are free. Reserve those 3, transfer 2 more, then release all 5 for picking.','本倉可以預留 3 件，還要調 2 件。等 5 件都到齊，倉庫就能開始揀貨。','本仓可以预留 3 件，还要调 2 件。等 5 件都到齐，仓库就能开始拣货。'),
   /order flow|fulfillment|stock check|流程|調貨|调货/i],
 timing:[
   t('Dispatch time','出貨時間分析','发货时间分析'),
   t('We have two workers. Can we ship an in-stock order within 15 minutes?','倉庫有兩個人，現貨訂單能在 15 分鐘內出貨嗎？','仓库有两个人，现货订单能在 15 分钟内发货吗？'),
   t('Yes, with a minute to spare. Print the label while the other person picks the items. The order takes 14 minutes instead of 17.','可以，還有 1 分鐘餘裕。一人揀貨時，另一人就能印單，整筆訂單從 17 分鐘縮短到 14 分鐘。','可以，还剩 1 分钟。一人拣货时，另一人就能打单，整笔订单从 17 分钟缩短到 14 分钟。'),
   t('Would a faster printer help?','換更快的印表機有用嗎？','换更快的打印机有用吗？'),
   t('Printing already finishes 5 minutes before picking. Saving a minute on picking would bring dispatch down to 13 minutes.','印單本來就比揀貨早 5 分鐘完成。若能把揀貨時間縮短 1 分鐘，才可以在 13 分鐘內出貨。','打单本来就比拣货早 5 分钟完成。若能把拣货时间缩短 1 分钟，就可以在 13 分钟内发货。'),
   /dispatch time|15 min|出貨時間|发货时间|15 分鐘|15 分钟/i],
 actions:[
   t('Action cards','互動請求','交互请求'),
   t('Can I review a report before it goes out?','報告交付前可以先讓我審閱嗎？','报告交付前可以先让我审阅吗？'),
   t('Try approving a draft. Watch the delivery status change when the simulated host responds.','試著核准草稿，觀察示範宿主回覆後的交付狀態。','试着批准草稿，观察示范宿主回复后的交付状态。'),
   t('Does approval mean delivery?','核准就代表已交付嗎？','批准就代表已交付吗？'),
   t('Approval records your decision. Delivery needs its own receipt.','核准會記錄你的決定，實際交付仍須另外確認。','批准会记录你的决定，实际交付仍须另外确认。'),
   /action cards|approval|互動請求|交互请求|核准|審批|审批/i],
 research:[
   t('Sales research','銷售研究','销售研究'),
   t('Why did profit grow more slowly than sales in Q4?','第四季營收成長，為什麼毛利沒跟上？','第四季度营收增长，为什么毛利没跟上？'),
   t('Marketplace sales rose $42,000 but gross profit fell $14,700. Use the waterfall to trace the change, then select a margin in the scenario grid.','電商平台多賣了 4.2 萬美元，毛利卻少了 1.47 萬美元。先看瀑布圖拆解變化，再點選矩陣試算不同毛利率。','电商平台多卖了 4.2 万美元，毛利却少了 1.47 万美元。先看瀑布图拆解变化，再点击矩阵测算不同毛利率。'),
   t('What margin would recover Q3 gross profit?','平台毛利率要回升多少才能追平第三季毛利？','平台毛利率要回升多少才能追平第三季度毛利？'),
   t('At $252,000 in sales, $52,500 ÷ $252,000 gives a break-even margin of about 20.83%, up 5.83 percentage points from 15%.','固定營收 25.2 萬美元，第三季毛利 5.25 萬美元除以 25.2 萬，約為 20.83%。因此毛利率要從 15% 回升約 5.83 個百分點。','固定营收 25.2 万美元，第三季度毛利 5.25 万美元除以 25.2 万，约为 20.83%。因此毛利率要从 15% 回升约 5.83 个百分点。'),
   /research|margin|waterfall|研報|研报|研究|毛利|瀑布/i],
 markets:[
   t('Market risk','市場風險','市场风险'),
   t('What happened between the peak and the rebound?','股價從高點下跌再回升，期間發生了什麼？','股价从高点下跌再回升，期间发生了什么？'),
   t('The close fell from $109 to $98. Compare the event markers with volume and volatility. Timing alone cannot establish a cause.','收盤價從 109 美元跌到 98 美元。對照事件、成交量與波動率，留意時間相近無法證明因果。','收盘价从 109 美元跌到 98 美元。对照事件、成交量与波动率，留意时间相近无法证明因果。'),
   t('When did it regain the peak?','何時收復前高？','何时收复前高？'),
   t('D18 matched $109, and D19 closed above it at $111.','D18 回到 109 美元，D19 以 111 美元突破。','D18 回到 109 美元，D19 以 111 美元突破。'),
   /candlestick|yield curve|volatility|市場風險|市场风险|回撤|K線|K线/i],
 aral:[t('The vanishing lake','消失的湖泊'),t('How much of the Aral Sea disappeared? Show me the same place years apart.','鹹海到底縮小了多少？可以給我看同一個地方不同年份的照片嗎？','咸海到底缩小了多少？可以给我看同一个地方不同年份的照片吗？'),t('Watch the water east of the long island. Drag the divider between 2000 and 2014. The dry basin is visible, but measuring area would require calibrated maps.','請看長島東側。拖動分隔線，比較 2000 和 2014 年的衛星影像。可以看出湖盆乾涸的範圍，但要算出面積，還需要校準過的地圖。','请看长岛东侧。拖动分隔线，比较 2000 和 2014 年的卫星影像。可以看出湖盆干涸的范围，但要算出面积，还需要校准过的地图。'),t('Why did it shrink?','為什麼會萎縮？','为什么会萎缩？'),t('Diversion of river water for irrigation reduced inflow. NASA also describes reduced snow and rainfall before the 2014 observation. The two images alone cannot establish the causes.','灌溉引水減少了入湖水量。NASA 也提到 2014 年觀測前，上游降雪與降雨減少。單看這兩張照片無法判定原因。','灌溉引水减少了入湖水量。NASA 也提到 2014 年观测前，上游降雪与降雨减少。单看这两张照片无法判定原因。'),/aral|湖|鹹海|咸海|衛星|卫星/i],
 network:[t('Request paths','網路請求路徑','网络请求路径'),t('Can you draw what happens when a request hits the cache?','可以畫給我看，快取命中時請求會走哪條路嗎？','可以画给我看，缓存命中时请求会走哪条路吗？'),t('Switch between the network, the green cached path and the blue bypass path. This simplified diagram shows outbound traffic.','先看實體連線，再切換綠色的快取命中與藍色的略過快取。這張簡圖只畫請求的去程。','先看物理连接，再切换绿色的缓存命中与蓝色的绕过缓存。这张简图只画请求的去程。'),t('What work does a hit save?','命中時省掉了什麼？','命中时省掉了什么？'),t('Here the cache returns the result directly. The request skips the origin and database.','這個例子中快取直接提供結果，省去來源伺服器和資料庫的查詢。','这个例子中缓存直接提供结果，省去源服务器和数据库的查询。'),/network|cache|router|網路|网络|快取|缓存|路由/i],
 photo:[t('Earthrise composition','《地出》的構圖','《地出》的构图'),t('Why is the Earth so noticeable in this photo?','這張照片裡的地球很小，為什麼那麼醒目？','这张照片里的地球很小，为什么那么醒目？'),t('Select the numbered points to study foreground, negative space and contrast.','點選三個標註，依序觀察前景、留白和明暗對比。','点选三个标注，依次观察前景、留白和明暗对比。'),t('What if we crop the dark space?','裁掉留白會怎樣？','裁掉留白会怎样？'),t('Earth would fill more of the frame, but the sense of distance between the two bodies would diminish.','地球在畫面中的比例會變大，兩個天體之間的距離感也會減弱。','地球在画面中的比例会变大，两个天体之间的距离感也会减弱。'),/earthrise|photo|composition|地出|地球|攝影|摄影|構圖|构图/i],
 roots:[t('Grafting vs. air layering','嫁接與高壓繁殖','嫁接与高压繁殖'),t('Where do the roots come from in each technique?','嫁接跟高壓繁殖，根分別是從哪裡來的？','嫁接和高压繁殖，根分别是从哪里来的？'),t('Compare the union on the left with the roots inside the bundle on the right. This is an AI illustration.','看左邊的接合處，再看右邊水苔裡的白根。這是 AI 生成的原理示意圖。','看左边的接合处，再看右边水苔里的白根。这是 AI 生成的原理示意图。'),t('When does the branch separate?','枝條何時離開母樹？','枝条何时离开母树？'),t('For air layering the branch stays attached until it develops its own roots.','高壓繁殖時，枝條先連在母樹上，等自身根系發育後才分離。','高压繁殖时，枝条先连在母树上，等自身根系发育后才分离。'),/graft|layering|root|植物|嫁接|高壓|高压|繁殖/i],
 products:[t('Sales performance','銷售表現','销售表现'),t('What sold best in this sample?','這批訂單哪一款賣得最好？','这批订单哪一款卖得最好？'),t('The shirt leads on revenue. Sort the table by orders for a different winner.','以營收來看，襯衫第一。試試依訂單數排序，看看冠軍有沒有變。','以营收来看，衬衫第一。试试按订单数排序，看看冠军有没有变。'),t('Who leads by order count?','訂單數最多的是？','订单数最多的是？'),t('The canvas tote leads with 41 orders.','帆布袋以 41 筆訂單居首。','帆布袋以 41 笔订单居首。'),/sales|orders|product|訂單|订单|銷售|销售/i],
 finance:[t('Portfolio review','投資組合','投资组合'),t('Show drawdowns in my sample portfolio.','看看這個模擬投資組合的回撤。','看看这个模拟投资组合的回撤。'),t('Switch between equity and drawdown, then change the time window.','切換淨值和回撤，再調整觀測區間。','切换净值和回撤，再调整观测区间。'),t('Why does the peak change?','高點為什麼會變？','高点为什么会变？'),t('The running peak starts at the first observation of each selected window.','每個區間都從第一筆觀測重新計算歷史高點。','每个区间都从第一笔观测重新计算历史高点。'),/drawdown|portfolio|finance|投資|投资|回撤/i],
 comparison:[t('Compare offers','跨平台比價','跨平台比价'),t('Compare these sample offers by total price.','幫我比較這些模擬報價的實付總額。','帮我比较这些模拟报价的实付总额。'),t('Try a budget filter or sort stays by distance.','試著設定預算，或依距離排列住宿。','试着设置预算，或按距离排列住宿。'),t('What about unknown fees?','費用不完整怎麼辦？','费用不完整怎么办？'),t('Offers with unknown totals cannot reliably meet a budget. They are omitted when you filter by budget.','總額未知的報價無法確認是否符合預算，因此設定上限後會排除。','总额未知的报价无法确认是否符合预算，因此设置上限后会排除。'),/offer|hotel|price|比價|比价|酒店|飯店|饭店/i],
 decision:[t('Weighted choices','方案評估','方案评估'),t('Help me weigh these options.','幫我比較這幾個方案。','帮我比较这几个方案。'),t('Change a weight to see the ranking update.','調整條件權重，觀察排名變化。','调整条件权重，观察排名变化。'),t('How should I choose weights?','怎麼設定權重？','怎么设置权重？'),t('Start with equal weights, raise one priority and check if the winner changes.','先把權重設成相同，再提高最重要的一項，觀察第一名是否改變。','先把权重设成相同，再提高最重要的一项，观察第一名是否改变。'),/options|choice|decision|weight|方案|決策|决策|權重|权重/i]
 };
}
function agent(text){
 const wrap=el('article'),id=el('div','identity'),mark=el('span','mark'),reply=el('div','reply');
 mark.append(icon('logo'));id.append(mark,'RichUI',el('small','',t('Demo agent','示範助理','演示助手')));
 reply.append(el('p','',text));wrap.append(id,reply);thread.append(wrap);return reply;
}
function action(label,fn){const n=el('button','',label);n.onclick=fn;return n}
function scroll(){requestAnimationFrame(()=>$('stream').scrollTo(0,thread.scrollHeight))}
function choices(target){
 const row=el('div','next');
 for(const [key,[name]] of Object.entries(stories))row.append(action(name,()=>start(key)));
 target.append(row);
}
function reset(){
 for(const f of frames.values())f.actions?.dispose();
 frames.clear();thread.replaceChildren();prompt.value='';prompt.oninput();document.body.classList.remove('open');
}
function start(key,question,existing,route=null){
 const initial=!sessions.length;
 cancelEdit();
 if(active)active.draft=prompt.value;
 active=null;restore=null;
 reset();current=key;translate();$('stream').scrollTo(0,0);
 if(!key){
   if(location.protocol!=='about:')history[route?'replaceState':'pushState'](null,'','#'+lang);
   thread.append(el('h2','',t('What would you like to explore?','想探索什麼？','想探索什么？')));choices(thread);prompt.focus();return;
 }
 const [,query,intro,follow]=stories[key];
 const view=structuredClone(docs[lang][key]);
 for(const b of view.blocks)for(const a of b.items||[])if(Number.isInteger(a.image))a.image=media[a.image];
 editTurn(question||query,-1);
 const reply=agent(intro),panel=el('div','panel'),app=el('iframe');

 app.title=view.title;app.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox');
 if(key==='network')view.blocks[0].mode='steps';
 const report=brief(key,view);
 if(report){
   view.eyebrow=report.caption;view.footnote=report.source;
   panel.classList.add('report');
 }
 const business=['stress','challenge','review'].includes(key);
 if(business||key==='research'||key==='markets'||key==='flow'||key==='timing')panel.classList.add('report');
 view.theme=key==='research'||key==='markets'?'research':key==='network'||key==='flow'?'engineering':report||business||key==='strategy'?'consulting':'learning';
 const prefs=preference();
 const chosen=styles.includes(route?.[4])?route[4]:prefs.style;
 active=existing||{key,query:question||query,intro,locale:lang,defaultStyle:view.theme,style:styles.includes(chosen)?chosen:view.theme,turns:[],summary:view.title};
 if(!existing)sessions.push(active);
 else Object.assign(active,{intro,locale:lang,summary:view.title,query:question||query});
 if(styles.includes(route?.[4]))active.style=chosen;
 if(location.protocol!=='about:'){
   const hash='#'+lang+'-'+key+(route?.[3]&&styles.includes(route[4])?'~'+route[3]+'~'+route[4]:'');
   const method=initial||route||location.hash===hash?'replaceState':'pushState';
   history[method]({branch:sessions.indexOf(active)},'',hash);
 }
 prompt.value=active.draft||'';prompt.oninput();
 view.theme=active.style;
 if(route?.[3])restore=Math.min(1000,+route[3]);
 else if(prefs.resume)try{restore=Number(localStorage.getItem(prefsKey+lang+key))||0}catch{}
 const page=frame;
 const preview=withDecisions(page).replace(/<\/script>(?=<\/body>)/,()=>`
 document.addEventListener('decision-change',e=>parent.postMessage({jsonrpc:'2.0',method:'demo/decision',params:e.detail},'*'));
 addEventListener('message',event=>{
   if(event.source!==parent)return;
   if(event.data?.type==='jump-perspective'){
     const tabs=document.querySelector('.lenses');
     if(tabs?.hidden)document.querySelector('.readingBar button')?.click();
     const tab=tabs?.querySelectorAll('button')[event.data.index];
     tab?.click();
     tab?.scrollIntoView({block:'start'});
     return;
   }
   if(event.data?.type==='jump-exhibit'){
     const section=document.querySelectorAll('#rich-ui>section')[event.data.index];
     if(section){
       const fold=section.querySelector('.fold');
       if(fold?.getAttribute('aria-expanded')==='false')fold.click();
       fold?.focus({preventScroll:true});
       section.scrollIntoView({block:'start'});
     }
     return;
   }
   if(event.data?.type==='reading-options'){
     const root=document.getElementById('rich-ui'),prefs=event.data.prefs;
     for(const key of ['compact','numbered','monochrome'])root.toggleAttribute('data-'+key,!!prefs[key]);
     root.dispatchEvent(new Event('labels-changed'));
     for(const range of root.querySelectorAll('details.context'))range.open=!!prefs.ranges;
     const focus=root.querySelector('.focusReading');
     if(focus&&focus.getAttribute('aria-pressed')!==String(!!prefs.focus))focus.click();
     return;
   }
   if(event.data?.type!=='preview-theme')return;
   const value=event.data.theme;
   if(!['auto','learning','consulting','engineering','plain','research'].includes(value))return;
   document.getElementById('rich-ui').dataset.theme=value==='auto'?${JSON.stringify(resolveTheme({...view,theme:'auto'}))}:value;
 });
 </script>`);
 const picker=el('select');
 picker.setAttribute('aria-label',t('Answer style','回答風格','回答风格'));
 const choicesByStyle={research:t('Research','研究報告','研究报告'),auto:t('Automatic','自動','自动'),learning:t('Learning','教學圖解','教学图解'),consulting:t('Consulting','顧問簡報','顾问简报'),engineering:t('Engineering','工程工作台','工程工作台'),plain:t('Plain','原始樣式','原始样式')};
 for(const [value,label] of Object.entries(choicesByStyle))picker.add(new Option(label,value));
 picker.value=view.theme;
 picker.onchange=()=>{
   active.style=view.theme=picker.value;
   app.contentWindow.postMessage({type:'preview-theme',theme:picker.value},'*');
 };
 const styleRow=el('label','styles',t('Answer style','回答風格','回答风格'));
 styleRow.append(picker);panel.append(styleRow);
 if(key==='research'||key==='timing'){
   const jump=el('div','next exhibits');
   const names=key==='timing'
     ?t(['Tasks','Workflow','Time saved'],['工時','分工','成效'],['工时','分工','成效'])
     :t(['Mix','Waterfall','Scenarios','Stacks','Lines','Panels','Bubbles','Forecast'],['構成','瀑布','情境','堆疊','多線','分面','氣泡','預測'],['构成','瀑布','情景','堆叠','多线','分面','气泡','预测']);
   names.forEach((name,index)=>{
     const btn=action((index+1)+' '+name,()=>app.contentWindow.postMessage({type:'jump-exhibit',index},'*'));
     btn.title=view.blocks[index].title;jump.append(btn);
   });
   panel.append(jump);
 }
 if(key==='flow'||key==='timing'){
   const edit=el('a','editSample',t('Edit JSON ↗','編輯 JSON ↗','编辑 JSON ↗'));
   edit.href=$('lab').href;edit.target='_blank';edit.rel='noopener noreferrer';
   const tools=el('div','sampleTools');
   styleRow.before(tools);tools.append(edit,styleRow);
 }
 panel.append(app);
 reply.append(panel);
 const next=el('div','next');next.append(action(follow,()=>answer(follow)),action(t('Show other examples','其他範例','其他示例'),()=>{choices(reply);next.remove();scroll()}));reply.append(next);
 if(key==='products'){
   const update=action(t('Compare order counts instead','改看訂單數量','改看订单数量'),()=>{
     const index=view.blocks.findIndex(b=>b.type==='bar');
     const table=view.blocks.find(b=>b.type==='table');
     const chart=view.blocks[index];
     const rows=table.rows.slice().sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,5);
     Object.assign(chart,{title:t('Top five by orders','訂單數前五名','订单数前五名'),unit:'',labels:rows.map(row=>row[0]),values:rows.map(row=>Number(row[1]))});
     app.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{structuredContent:{view,reviseBlock:index}}},'*');
     update.disabled=true;
   });
   update.className='reviseChart';next.prepend(update);
 }
 let actions;
 if(key==='actions'){
   let tries=0;
   const handlers={};
   for(const b of view.blocks)if(b.kind!=='status')handlers[b.id]={kind:b.kind,async run({running,signal}){
     running();
     if(b.id==='review')actions.report('delivery','running');
     await new Promise(resolve=>setTimeout(resolve,650));
     if(signal.aborted||['secureInput','authentication'].includes(b.kind))return 'cancelled';
     if(b.id==='review')actions.report('delivery','succeeded');
     return b.kind==='retry'&&++tries===1?'failed':'succeeded';
   }};
   actions=createActionHost(app,view,handlers,{origin:'null'});
 }
 frames.set(app,{view,key,page,actions});app.srcdoc=preview;
 for(const [index,turn] of active.turns.entries()){editTurn(turn.text,index);agent(turn.reply)}
}
function exactStory(text){
 return Object.keys(stories).find(k=>[k,stories[k][0],stories[k][1],k==='products'?'sales':null].some(name=>name?.toLowerCase()===text.trim().toLowerCase()));
}
function answer(text,fromFigure=false){
 if(!text.trim())return;
 const match=Object.keys(stories).find(k=>stories[k][5].test(text));
 const view=[...frames.values()][0]?.view;
 const known=current&&stories[current];
 const exact=exactStory(text);
 if(!active&&exact){start(exact,text);return}
 if(active)editTurn(text,active.turns.length);else thread.append(el('div','mine',text));
 let reply=known&&text===known[3]?known[4]:null;
 if(current==='strategy'&&!reply&&!fromFigure){
   const query=text.trim().replace(/[?？。]+$/,'').toLowerCase();
   const prompts=[/^(bcg|where to invest|該投哪條產品線|该投哪条产品线|投哪個產品|投哪个产品)$/,/^(ansoff|安索夫|如何成長|如何增长|怎麼擴張|怎么扩张|how to grow|how can we grow)$/,/^(gross profit|compare gross profit|比較毛利|比较毛利|誰的毛利最高|谁的毛利最高)$/];
   const index=prompts.findIndex((re,i)=>re.test(query)||view.blocks[i].perspective.replace(/[?？。]+$/,'').toLowerCase()===query);
   if(index>=0){
     for(const frame of frames.keys())frame.contentWindow.postMessage({type:'jump-perspective',index},'*');
     reply=view.blocks[index].why;
   }
 }
 for(const block of view?.blocks||[])for(const item of block.items||[]){
   for(const point of item.points||[]){
     const subject=[block.title,item.title,point.label].filter(Boolean).join(' · ');
     if(text===point.label||fromFigure&&text===t('Explain “'+subject+'” in more detail.','請進一步解釋「'+subject+'」。','请进一步解释「'+subject+'」。'))reply=point.detail;
   }
 }
 if(reply)agent(reply);
 else{
   const hint=agent(t('This offline demo has no scripted answer for that question. Ask a connected agent for a live answer.','離線示範沒有這題的預設回覆。請將問題交給已連線的 Agent。','离线演示没有这道题的预设回复。请将问题交给已连接的 Agent。'));
   if(match&&match!==current){
     const row=el('div','next');
     row.append(action(t('Open example · ','開啟範例 · ','打开示例 · ')+stories[match][0],()=>start(match)));
     hint.append(row);
   }else choices(hint);
 }
 if(active)active.turns.push({text,reply:thread.lastElementChild.querySelector('.reply p')?.textContent||''});
 scroll();
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',event=>{
 for(const app of frames.keys())app.contentWindow.postMessage({
   jsonrpc:'2.0',method:'ui/notifications/host-context-changed',params:{theme:event.matches?'dark':'light'}
 },'*');
});
window.addEventListener('message',event=>{
 const pair=[...frames].find(([f])=>event.source===f.contentWindow);
 if(!pair||event.data?.jsonrpc!=='2.0')return;
 const [app,{view,actions}]=pair,{method,id,params}=event.data;
 if(method==='demo/decision'&&active&&Number.isInteger(params?.index)&&view.blocks[params.index]?.type==='decision'){
   (active.decisions??={})[params.index]=params.state;
   return;
 }
 const post=m=>app.contentWindow.postMessage({jsonrpc:'2.0',...m},'*');
 if(method==='richui/action'){actions?.accept(event);return}
 if(method==='ui/initialize')post({id,result:{protocolVersion:params.protocolVersion,hostCapabilities:{experimental:actions?.experimental,message:{text:{}},openLinks:{}},hostContext:{displayMode:'fullscreen',theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}}});
 else if(method==='ui/notifications/initialized'){
   post({method:'ui/notifications/tool-result',params:{structuredContent:{view}}});
   app.contentWindow.postMessage({type:'reading-options',prefs:preference()},'*');
 }
 else if(method==='ui/notifications/size-changed'&&Number.isFinite(params.height)){
   app.style.height=Math.max(80,Math.min(20000,params.height+4))+'px';
   if(restore!==null){
     clearTimeout(app.restoreTimer);
     app.restoreTimer=setTimeout(()=>{
       if(!frames.has(app)||restore===null)return;
       stream.scrollTop=restore/1000*(stream.scrollHeight-stream.clientHeight);restore=null;
     },200);
   }
 }
 else if(method==='ui/open-link'){
   const url=params?.url;
   const allowed=view.blocks.some(b=>b.items?.some(a=>a.url&&new URL(a.url).href===url));
   if(allowed){
     const link=el('a','',new URL(url).hostname+' ↗');
     link.href=url;link.target='_blank';link.rel='noopener noreferrer';
     app.parentNode.querySelector('.sourceLink')?.remove();link.className='sourceLink';
     app.after(link);link.focus();
   }
   post({id,result:{isError:!allowed}});
 }
 else if(method==='ui/message'){
   acceptReply(event,app,text=>answer(text,true));
 }else if(id!==undefined)post({id,error:{code:-32601,message:'Unavailable'}});
});
function translate(){
 stories=storybook();document.documentElement.lang=lang;$('locale').value=lang;
 const nav=document.querySelector('nav');nav.replaceChildren();
 for(const [key,[name]] of Object.entries(stories)){
   if(key==='strategy')nav.append(el('small','',document.querySelector('meta[name="generator"]').content.toUpperCase()));
   if(key==='aral'||key==='products')nav.append(el('small','',key==='aral'?t('VISUAL EXPLANATIONS','圖解對話','图解对话'):t('DATA & DECISIONS','資料與決策','数据与决策')));
   const tab=action(name,()=>start(key));tab.dataset.key=key;tab.prepend(icon(key));tab.setAttribute('aria-current',String(key===current));nav.append(tab);
 }
 $('readerOpen').textContent=t('History & reading','歷史與閱讀','历史与阅读');
 $('cancelEdit').textContent=t('Cancel edit','取消編輯','取消编辑');
 $('topic').textContent=stories[current]?.[0]||'RichUI';
 const labels={new:t('New chat','新對話','新对话'),lab:t('JSON playground','JSON 編輯器','JSON 编辑器'),export:t('Save answer','儲存回答','保存回答'),prompts:t('Examples','範例','示例')};
 for(const [key,name] of Object.entries(labels))$(key).replaceChildren(icon(key),el('span','',name));
 $('export').hidden=!current;$('export').style.display=current?'':'none';
 $('export').setAttribute('aria-label',labels.export);
 $('badge').textContent=t('Local demo','本機示範','本地演示');
 $('note').textContent=t('Scripted examples · No live model · Messages stay on this device','範例對話 · 未連接即時模型 · 文字留在本機','示例对话 · 未连接实时模型 · 文字留在本机');
 prompt.placeholder=t('Try “network” or choose an example…','試著輸入「網路」或選擇範例…','试着输入「网络」或选择示例…');
 prompt.setAttribute('aria-label',prompt.placeholder);
 $('send').setAttribute('aria-label',t('Send','送出','发送'));$('menu').setAttribute('aria-label',t('Open menu','選單','菜单'));
 $('lab').href='viewer.html#'+lang+(['flow','timing'].includes(current)?'-'+current:'');

}
function withDecisions(page){
 if(!active?.decisions)return page;
 const state=JSON.stringify(active.decisions).replaceAll('<','\\u003c');
 return page.replace('<body>',()=>'<body><script type="application/json" id="decision-state">'+state+'</script>');
}
$('export').onclick=()=>{
 const {view,page}=[...frames.values()][0]||{};if(!view)return;
 const json=JSON.stringify(view).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 const output=withDecisions(page).replace('id="rich-data">null',()=> 'id="rich-data">'+json).replace('#rich-ui>.playground{display:none}','');
 const a=el('a');a.download='RichUI-'+current+'.html';a.href=URL.createObjectURL(new Blob([output],{type:'text/html'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('new').onclick=()=>start(null);
$('prompts').onclick=()=>{choices(thread);scroll()};
$('locale').onchange=e=>{
 const query=active?.query===stories[current]?.[1]?undefined:active?.query;
 const pos=position(),draft=prompt.value;
 lang=e.target.value;stories=storybook();
 start(current,query,active,[null,lang,current,String(pos),active?.style]);
 if(!active){prompt.value=draft;prompt.oninput()}
};
$('menu').onclick=()=>document.body.classList.add('open');
$('shade').onclick=$('close').onclick=()=>document.body.classList.remove('open');
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('close').click()});
prompt.oninput=()=>{$('send').disabled=!prompt.value.trim();prompt.style.height='auto';prompt.style.height=prompt.scrollHeight+'px'};
prompt.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();prompt.form.requestSubmit()}};
prompt.form.onsubmit=e=>{e.preventDefault();const text=prompt.value.trim();prompt.value='';prompt.oninput();submitTurn(text)};
$('send').append(icon('send'));document.querySelector('.brand .mark').append(icon('logo'));
function navigate(){
 const route=readRoute();
 lang=route?.[1]||lang;stories=storybook();
 const key=route&&!route[2]?null:Object.hasOwn(stories,route?.[2])?route[2]:'research';
 const saved=sessions[history.state?.branch];
 const existing=saved&&saved.key===key&&saved.locale===lang?saved:undefined;
 start(key,existing?.query,existing,route);
}
window.addEventListener('popstate',navigate);
window.addEventListener('hashchange',()=>{
 if(!history.state&&location.hash!=='#'+lang)navigate();
});
navigate();
