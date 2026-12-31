import {example} from './example.mjs';

// Fictional pilot records. An observed renewal rate is independent of modeled adoption.
export function strategyExample(locale='zh-Hant'){
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const doc=example(locale),b=doc.blocks[0];
  doc.title=t('第二條路線值得擴張嗎？','Should we expand route two?','第二条路线值得扩张吗？');
  doc.description=t('模擬試點。試著多接兩店，再核對回購紀錄。','Mock pilot. Add two stores and check repeat orders.','模拟试点。试试多接两店，再核对复购记录。');
  b.type='strategy';
  const sales=t('業務主管','Sales lead','销售主管'),ops=t('營運主管','Operations lead','运营主管'),
    finance=t('財務主管','Finance lead','财务主管'),buyer=t('採購主管','Buyer','采购主管');
  const next=t('下一輪試點','Next pilot','下一轮试点');
  const add=(label,detail,source,action,dependsOn)=>b.checks.push({label,detail,source,action,
    status:'supported',method:'quick-screen',dependsOn});
  add(t('報價比較','Price quotes','报价比较'),
    t('兩家既有供應商報價相近，新進者與自取方案都可替代。','Two rivals quoted similar prices. A newcomer and pickup are alternatives.','两家现有供应商报价相近，新加入者和自提方案都可替代。'),
    t('模擬訪價表','Mock quote sheet','模拟询价表'),t('更新替代方案報價','Refresh quotes','更新替代方案报价'),['price','demand']);
  add(t('進貨紀錄','Supply log','进货记录'),
    t('兩家粉商可供貨，只有一家能在清晨交付。','Two mills supply flour. Only one delivers at dawn.','两家面粉商可供货，只有一家能在清晨交付。'),
    t('模擬供貨單','Mock supply orders','模拟供货单'),t('試跑備援供應商','Test backup mill','试用备用供应商'),['variableCost','ordersPerStore']);
  add(t('試點日誌','Pilot log','试点日志'),
    t('試點以直銷接單、排程表派車，早班完成配送並處理退貨。','Direct orders, a dispatch sheet, morning deliveries and returns were tested.','试点以直销接单、排班表派车，早班完成配送并处理退货。'),
    t('模擬作業紀錄','Mock activity log','模拟作业记录'),t('追蹤延誤與退貨','Track delays and returns','追踪延误与退货'),['maxStores','ordersPerStore']);
  add(t('次月續訂','Repeat orders','次月续订'),
    t('4 家原價試訂門市只有 2 家在次月續訂。','Only two of four pilot stores reordered the next month.','4 家原价试订门店只有 2 家在次月续订。'),
    t('模擬續訂帳本','Mock renewal ledger','模拟续订账本'),t('訪談未續訂的兩家門市','Interview both lost stores','访谈未续订的两家门店'),['price','adoption']);
  add(t('成本核對','Cost review','成本核对'),
    t('每單變動成本 1 美元，每月固定成本 600 美元，含早班。','USD 1 per order plus USD 600 monthly including the morning shift.','每单变动成本 1 美元，每月固定成本 600 美元，含早班。'),
    t('模擬成本表','Mock cost sheet','模拟成本表'),t('核對加班費','Check overtime','核对加班费'),['variableCost','fixedCost','ordersPerStore']);
  b.factors=[];
  function factor(axis,ids,owner,label,claim,action,extra={}){
    b.factors.push({axis,label,claim,action,owner,refs:ids.map(i=>b.checks[i].label),...extra});
  }
  factor('rivalry',[3],sales,t('價格差異','Price spread','价格差异'),t('同業報價接近。','Rivals quote similar prices.','同行报价接近。'),t('比較履約成本','Compare fulfillment costs','比较履约成本'));
  factor('entrants',[3],sales,t('新供應商','New bidder','新供应商'),t('新業者已能報價。','A newcomer can bid.','新商家已能报价。'),t('查核可交付量','Check available volume','核对可交付量'));
  factor('substitutes',[3],sales,t('門市自取','Store pickup','门店自提'),t('門市可改為自取。','Stores can switch to pickup.','门店可改为自提。'),t('比較自取工時','Compare pickup time','比较自提工时'));
  factor('buyers',[2],finance,t('付款條件','Payment terms','付款条件'),t('試點限當月付款。','Pilot invoices settled in-month.','试点限当月付款。'),t('確認可接受帳期','Confirm credit terms','确认可接受账期'),{critical:true});
  factor('suppliers',[4],buyer,t('清晨到貨','Dawn delivery','清晨到货'),t('清晨配送只有一個來源。','One mill delivers at dawn.','清晨配送只有一个来源。'),t('議定第二時段','Negotiate another slot','商定第二时段'));
  factor('inbound',[4],buyer,t('收貨時段','Receiving window','收货时段'),t('早班依賴清晨進貨。','Morning shift relies on early flour.','早班依赖清晨进货。'),t('試算晚到成本','Cost a late delivery','测算晚到成本'));
  factor('operations',[1,7],ops,t('早班產能','Shift capacity','早班产能'),t('上限為每月 600 單。','Capacity is 600 orders a month.','上限为每月 600 单。'),t('記錄滿載工時','Time a full shift','记录满载工时'));
  factor('outbound',[5],ops,t('配送路線','Delivery route','配送路线'),t('試點已完成早班配送。','Morning delivery was tested.','试点已完成早班配送。'),t('量測準時率','Measure on-time delivery','测量准时率'));
  factor('marketing',[0,5],sales,t('直銷試單','Direct pilot','直销试单'),t('接觸 20 家、成交 4 家。','Four of 20 ordered.','接触 20 家、成交 4 家。'),t('追蹤下一批轉換率','Track the next cohort','跟踪下一批转化率'));
  factor('service',[5],ops,t('退貨處理','Returns','退货处理'),t('試點包含退貨作業。','The pilot covered returns.','试点包含退货流程。'),t('量測處理時間','Time each return','测量处理时间'));
  factor('infrastructure',[2,7],finance,t('現金管理','Cash controls','现金管理'),t('收付款按月核對。','Reconcile monthly receipts and costs.','收付款按月核对。'),t('檢查準備金','Check reserves','检查准备金'));
  factor('people',[1],ops,t('人員調度','Shift coverage','人员调度'),t('班表有承接上限。','The roster limits volume.','排班有承接上限。'),t('安排替班演練','Run a backup shift','安排替班演练'));
  factor('technology',[5],ops,t('派車工具','Dispatch tools','派车工具'),t('以排程表派車。','A sheet drives dispatch.','使用排班表派车。'),t('測試重複派車警示','Test duplicate alerts','测试重复派车警报'));
  factor('procurement',[4],buyer,t('備援採購','Backup purchasing','备用采购'),t('兩家廠商可供應。','Two mills can supply.','两家厂商可供应。'),t('索取備援報價','Get a backup quote','索取备用报价'));
  factor('segments',[0],sales,t('首批門市','Pilot segment','首批门店'),t('客群為可換約的門市。','Target stores can switch suppliers.','客群为可换约的门店。'),t('查核換約日期','Check contract dates','核对换约日期'));
  factor('value',[0,5],sales,t('早班送達','Morning arrival','早班送达'),t('有門市願為早班配送付費。','Stores paid for morning delivery.','有门店愿为早班配送付费。'),t('測試時段溢價','Test a slot premium','测试时段溢价'));
  factor('channels',[5],sales,t('直接接單','Direct channel','直接接单'),t('訂單來自直銷。','Sales came directly from stores.','订单来自直销。'),t('核算獲客成本','Measure acquisition cost','核算获客成本'));
  factor('relationships',[6],sales,t('回購追蹤','Repeat business','复购跟踪'),t('四家只有兩家再下單。','Two of four returned.','四家只有两家再次下单。'),t('回訪流失客戶','Contact lost buyers','回访流失客户'));
  factor('revenue',[0,2],finance,t('按單計價','Per-order billing','按单计价'),t('原價試單按月收款。','Full-price orders settled monthly.','原价试单按月收款。'),t('核對折扣與實收','Check realized price','核对折扣和实收'));
  factor('resources',[1],ops,t('可用工時','Staff hours','可用工时'),t('人力限制單量。','Staffing caps orders.','人力限制单量。'),t('查核閒置時段','Identify unused hours','核对闲置时段'));
  factor('activities',[5],ops,t('履約流程','Fulfillment','履约流程'),t('派車與退貨都要人力。','Dispatch and returns require staff.','派车和退货都要人力。'),t('拆分工時','Break down labor hours','拆分工时'));
  factor('partners',[4],buyer,t('麵粉供應','Flour partners','面粉供应'),t('供應商的到貨時間不同。','Delivery windows vary by mill.','供应商的到货时间不同。'),t('議定備援條款','Agree backup terms','商定备用条款'));
  factor('costs',[7],finance,t('單位成本','Unit economics','单位成本'),t('固定成本與單量分開核算。','Track fixed costs separately.','固定成本和单量分开核算。'),t('核對邊際成本','Check marginal costs','核对边际成本'));
  factor('moat',[6,3],sales,t('客戶留存','Retention','客户留存'),t('現有回購紀錄不足以證明轉換成本。','Repeat purchases do not establish switching costs.','现有复购记录不足以证明转换成本。'),
    t('訪談兩家未續訂門市','Interview the two lost stores','访谈两家未续订门店'),{critical:true,due:next,
      metric:{label:t('次月續訂率','Renewal rate','次月续订率'),unit:'%',current:50,target:75,direction:'at-least',source:b.checks[6].source}});
  factor('organization',[1,5],ops,t('滿載人力','Peak staffing','满载人力'),t('排班測試達到目標。','Roster test met the target.','排班测试达到目标。'),
    t('測試缺勤情境','Test an absence','测试缺勤情境'),{due:next,
      metric:{label:t('實測月產能','Tested capacity','实测月产能'),unit:t('單','orders','单'),current:600,target:600,direction:'at-least',source:b.checks[1].source}});
  factor('execution',[2,6],sales,t('續訂里程碑','Renewal milestone','续订里程碑'),t('下輪目標為四家至少留住三家。','Aim to retain three of four stores.','下轮目标为四家至少留住三家。'),
    t('取得下一輪續訂單','Collect next-cycle orders','取得下一轮续订单'),{due:next,
      metric:{label:t('流失門市','Lost stores','流失门店'),unit:t('家','stores'),current:2,target:1,direction:'at-most',source:b.checks[6].source}});
  return doc;
}
