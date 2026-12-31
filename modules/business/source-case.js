// Only the offline evaluator supplies original page text. MCP inputs cannot certify themselves.
function sourceCase(b,pages){
  if(!b.citations)return {usable:b,excluded:[],review:null};
  const review=sourcePlan(b,pages),usable={...b},excluded=new Set();
  const goalUnits={revenue:b.currency||'USD',cashAvailable:b.currency||'USD',conversion:'%',capacity:'orders',
    leads:'leads',ordersPerCustomer:'orders'};
  const stressUnits={months:'months',customers:'customers',leads:'leads',capacity:'orders',cac:b.currency||'USD',
    conversion:'%',churn:'%',elasticity:'ratio'};
  if(b.stress)usable.stress={...b.stress};
  if(b.goal)usable.goal={...b.goal};
  for(const [i,c] of b.citations.entries()){
    if(c.goalField||c.stressField){
      const key=c.goalField||c.stressField,row=review.rows[i];
      const source=c.goalField?b.goal:b.stress,units=c.goalField?goalUnits:stressUnits;
      if(source[key]!==c.value)row.issues.push('field');
      if(units[key]!==c.unit)row.issues.push('unit');
      if(key==='revenue'?c.basis!=='target':!['assumption','observed'].includes(c.basis))row.issues.push('goal');
      if(row.issues.some(k=>k!=='unverified'&&k!=='duplicate')){
        row.verified=false;
        if(!review.flagged.includes(i))review.flagged.push(i);
      }
    }
    if(!c.field)continue;
    const money=['price','variableCost','fixedCost','initial','opening','reserve'].includes(c.field);
    const unit=money?(b.currency||'USD'):['adoption','rate'].includes(c.field)?'%':
      ['periods','delay'].includes(c.field)?'months':['currentStores','maxStores'].includes(c.field)?'stores':'orders';
    const row=review.rows[i];
    if(c.unit!==unit)row.issues.push('unit');
    if(c.basis==='target'||c.basis==='unknown')row.issues.push('basis');
    if(row.issues.includes('unit')||row.issues.includes('basis')){
      if(!review.flagged.includes(i))review.flagged.push(i);
      row.verified=false;
    }
    if(review.flagged.includes(i)){
      excluded.add(c.field);
      delete usable[c.field];
    }
  }
  const cross=b.citations.some(c=>c.metric)?crossPlan(b,review):null;
  if(cross){
    for(const i of cross.conflicts){
      review.rows[i].issues.push('conflict');
      review.rows[i].verified=false;
      if(!review.flagged.includes(i))review.flagged.push(i);
    }
    for(const key of cross.blocked){
      excluded.add(key);
      delete usable[key];
    }
  }
  for(const i of review.flagged){
    const {stressField,goalField:key}=b.citations[i];
    if(stressField){
      excluded.add('stress.'+stressField);
      delete usable.stress[stressField];
    }
    if(key){
      excluded.add('goal.'+key);
      delete usable.goal[key];
    }
  }
  if(excluded.has('goal.revenue'))delete usable.goal;
  review.flagged.sort((a,b)=>a-b);
  return {usable,review,cross,excluded:[...excluded]};
}
