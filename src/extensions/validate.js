function validateDomain(b,p){
    if(b.quotes){
      if(b.origin)check(validPoint(b.origin),p+' invalid origin');
      for(const q of b.quotes){
        const hotel=b.kind==='hotel';
        check(/^[A-Z]{3}$/.test(q.currency),p+' use three uppercase currency letters');
        for(const f of ['price','fees','tax','shipping','discount']){
          if(q[f]!==undefined)check(q[f]>=0&&q[f]<=1e9&&Math.abs(Math.round(q[f]*100)/100-q[f])<1e-8,p+' invalid amount');
        }
        if(q.inclusive)check(!['fees','tax','shipping','discount'].some(f=>q[f]!==undefined),p+' inclusive price must already include all adjustments');
        if(hotel)check(q.shipping===undefined,p+' shipping is for products');
        if(q.checkIn||q.checkOut||q.nightly)check(hotel&&isoDay(q.checkIn)&&isoDay(q.checkOut)&&q.checkIn<q.checkOut&&(Date.parse(q.checkOut)-Date.parse(q.checkIn))<=366*86400000,p+' invalid stay dates');
        if(q.guests!==undefined)check(hotel&&Number.isInteger(q.guests)&&q.guests>=1&&q.guests<=100,p+' invalid guests');
        if(q.lat!==undefined||q.lon!==undefined)check(validPoint(q),p+' invalid coordinates');
        if(q.rating!==undefined||q.scale!==undefined)check(q.rating>=0&&q.rating<=q.scale&&q.scale>0&&q.scale<=100,p+' invalid rating or scale');
        if(q.reviews!==undefined)check(Number.isInteger(q.reviews)&&q.reviews>=0&&q.reviews<=1e9&&q.rating!==undefined,p+' invalid review count');
        if(q.asOf)check(isoDay(q.asOf.slice(0,10))&&Number.isFinite(Date.parse(q.asOf))&&/T.*(Z|[+-]\d\d:\d\d)$/.test(q.asOf),p+' timestamp needs time zone');
        if(q.url)check(publicLink(q.url),p+' requires HTTPS without credentials');
      }
      for(const q of normalizeQuotes(b))check(q.total===null||q.total>=0,p+' discount exceeds charges');
    }
    if(b.criteria){
      check(new Set(b.criteria.map(c=>c.label.trim())).size===b.criteria.length,p+' needs unique criteria');
      for(const c of b.criteria)check(c.weight===undefined||Number.isInteger(c.weight)&&c.weight>=0&&c.weight<=100,p+' weight must be 0..100');
      check(b.criteria.some(c=>c.weight!==0),p+' needs a positive weight');
      for(const o of b.options){
        check(o.metrics.length===b.criteria.length,p+' needs a value per criterion');
        if(o.url)check(publicLink(o.url),p+' requires HTTPS without credentials');
        if(o.lat!==undefined||o.lon!==undefined)check(Math.abs(o.lat)<=90&&Math.abs(o.lon)<=180,p+' invalid coordinates');
      }
    }
    if(b.equity)check(b.unit?.trim()==='USD' && b.values.every(x=>x>=0.01),p+' requires positive USD equity of at least one cent');
    if(b.formats){
      check(b.formats.length===b.columns.length,p+' needs one format per column');
      for(const row of b.rows)b.formats.forEach((f,j)=>{
        if(f!=='text')check(/^[+-]?\d+(?:\.\d+)?$/.test(row[j]) && Math.abs(Number(row[j]))<=1e12,p+' needs plain decimal numbers in financial columns');
      });
    }
}
