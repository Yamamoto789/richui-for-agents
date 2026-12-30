// Shared, synthetic examples for the conversation and the offline JSON editor.
export function fulfillment(locale){
  const t=(en,tw,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const sample=t('Simulated warehouse data','倉庫模擬資料','仓库模拟数据');
  const order=t('Paid order','訂單已付款','订单已付款'),stock=t('Check stock','查庫存','查库存');
  const local=t('Reserve','預留商品','预留商品'),transfer=t('Transfer','跨倉調貨','跨仓调货');
  const ready=t('Stock ready','備貨完成','备货完成'),pick=t('Pick items','揀貨','拣货');
  const label=t('Print label','印出託運單','打印运单'),ship=t('Pack & ship','包裝出貨','包装发货');
  const node=(label,detail)=>({label,detail});
  const link=(from,to,label)=>label?{from,to,label}:{from,to};
  const jobs=[
    node(pick,t('Collect the reserved items and scan each barcode.','取出預留的商品，逐一掃描條碼。','取出预留的商品，逐一扫描条码。')),
    node(label,t('Print the shipping label using the confirmed address.','依確認過的地址印出託運單。','按确认过的地址打印运单。')),
    node(ship,t('Match the items and label to the same order before sealing the parcel.','確認商品與託運單屬於同一筆訂單，再封箱出貨。','确认商品与运单属于同一笔订单，再封箱发货。'))
  ];
  const parallel=[link(ready,pick),link(ready,label),link(pick,ship),link(label,ship)];
  const flow={locale,theme:'engineering',title:t('From payment to dispatch','從付款到出貨','从付款到发货'),
    description:t('Select a stage to trace its connections. Try the two checks inside “Check stock”.','點選節點追蹤上下游。先試試「查庫存」裡的兩項檢查。','点击节点追踪上下游。先试试「查库存」里的两项检查。'),
    blocks:[{type:'process',nodes:[
      node(order,t('Payment is confirmed. Send the order to the warehouse.','付款成功，將訂單送往倉庫。','付款成功，将订单发往仓库。')),
      {label:stock,modules:[
        node(t('Available units','可用數量','可用数量'),t('12 on hand minus 9 reserved leaves 3 units.','現有 12 件，扣掉已預留的 9 件，還能賣 3 件。','现有 12 件，扣掉已预留的 9 件，还能卖 3 件。')),
        node(t('Routing rule','調貨條件','调货条件'),t('Reserve up to 3 units locally. For larger orders, transfer the shortfall.','訂購 3 件以內可直接預留。超過 3 件就從其他倉庫補足差額。','订购 3 件以内可直接预留。超过 3 件就从其他仓库补足差额。'))
      ]},
      node(local,t('Set the entire order aside at this warehouse.','從本倉預留整筆訂單所需的數量。','从本仓预留整笔订单所需的数量。')),
      node(transfer,t('Reserve local units and wait for the missing items to arrive.','先預留本倉商品，等其他倉庫補齊缺貨數量。','先预留本仓商品，等其他仓库补齐缺货数量。')),
      node(ready,t('All units are available. Picking and printing can start together.','商品已到齊，可以同時揀貨和印單。','商品已到齐，可以同时拣货和打单。')),
      ...jobs
    ],edges:[link(order,stock),link(stock,local,t('In stock','足夠','充足')),link(stock,transfer,t('Short','不足')),
      link(local,ready),link(transfer,ready),...parallel]}],footnote:sample};

  const check=t('Verify order','核對訂單','核对订单');
  const steps=[check,pick,label,ship],minutes=[2,8,3,4];
  const serial=minutes.reduce((sum,n)=>sum+n,0);
  const overlap=minutes[0]+Math.max(minutes[1],minutes[2])+minutes[3];
  const timing={locale,theme:'learning',title:t('Can we ship in 15 minutes?','15 分鐘內能出貨嗎？','15 分钟内能发货吗？'),
    description:t('One in-stock order, two workers, no queue. Times are in minutes.','一筆有現貨的訂單，兩人分工，無須排隊。時間單位為分鐘。','一笔有现货的订单，两人分工，无需排队。时间单位为分钟。'),
    blocks:[
      {type:'table',title:t('Which step takes longest?','哪一步最花時間？','哪一步最花时间？'),
        columns:[t('Task','工作','任务'),t('Minutes','分鐘','分钟'),t('Waits for','開始條件','开始条件')],
        rows:steps.map((s,i)=>[s,String(minutes[i]),[t('Paid','已付款'),check,check,t('Items and label','商品與託運單齊備','商品与运单齐备')][i]])},
      {type:'process',title:t('Start picking and printing together','核對後，揀貨和印單可以同時進行','核对后，拣货和打单可以同时进行'),
        nodes:[node(check,t('Confirm the items and address in 2 minutes.','花 2 分鐘確認品項與地址。','花 2 分钟确认商品与地址。')),...jobs],
        edges:[link(check,pick),link(check,label),...parallel.slice(2)]},
      {type:'bar',title:t('Elapsed time falls by 3 minutes','出貨時間縮短 3 分鐘','发货时间缩短 3 分钟'),
        labels:[t('One at a time','依序處理','依次处理'),t('In parallel','兩人分工','两人分工')],values:[serial,overlap],unit:t(' min',' 分鐘',' 分钟')}
    ],footnote:t('The longer task sets the pace. 2 + max(8, 3) + 4 = 14 minutes.','兩項工作都完成才能封箱，所以取較長的 8 分鐘。2 + 8 + 4 = 14 分鐘。','两项工作都完成才能封箱，所以取较长的 8 分钟。2 + 8 + 4 = 14 分钟。')};
  return {flow,timing};
}
