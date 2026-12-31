    if(b.type==='brief'){
      // Accept incomplete inputs, but never let a missing field mask malformed data.
      const integrated=['adoption','maxStores','periods','alternatives','factors','audit'].some(k=>Object.hasOwn(b,k))||
        !b.stress&&['opening','reserve','delay'].some(k=>Object.hasOwn(b,k));
      const explicit=b.period||b.flows||b.operating;
      check(!(b.flows&&b.operating),p+' choose flows or operating');
      check(!(integrated&&explicit),p+' separate direct investment flows from the monthly linked case');
      check(!(integrated&&(b.cash||b.currentStores!==undefined)),p+' separate independent volumes from projected store adoption');
      function bounds(value,rule,path){
        if(value===undefined)return;
        if(rule.type==='number'){
          const scale=['price','variableCost','fixedCost'].includes(path)&&!integrated||path.startsWith('cash.')?10000:100;
          check(value>=rule.minimum&&value<=rule.maximum&&(path==='rate'&&!integrated||Math.round(value*scale)/scale===value),p+' invalid '+path);
        }else if(rule.type==='array')value.forEach(v=>bounds(v,rule.items,path+'[]'));
        else if(rule.type==='object')for(const [k,v] of Object.entries(value))bounds(v,rule.properties[k],path+'.'+k);
      }
      for(const key of [...linkedKeys,'flows','operating','demand','cash','alternatives'])
        bounds(b[key],integrated&&linkedFields[key]||block.properties[key],key);
      if(integrated)for(const k of linkedKeys)if(b[k]!==undefined)
        check(b[k]<=linkedFields[k].maximum,p+' invalid '+k);
      const distinct=rows=>!rows||new Set(rows.map(x=>x.label.trim())).size===rows.length;
      check([b.checks,b.alternatives,b.demand?.steps,b.cash?.months].every(distinct),p+' use distinct labels');
      for(const c of b.checks||[]){
        check(c.status==='unknown'||c.source,p+' evidence requires a source');
        if(c.dependsOn)check(new Set(c.dependsOn).size===c.dependsOn.length,p+' repeated dependency');
      }
      if(integrated)for(const s of b.demand?.steps||[])check(s.rate===undefined||s.source||s.assumption,p+' explain each demand rate');
      if(b.goal){
        for(const key of ['revenue','cashAvailable','conversion']){
          const v=b.goal[key],rule=block.properties.goal.properties[key];
          if(v!==undefined)check(v>=rule.minimum&&v<=rule.maximum&&Math.round(v*10000)/10000===v,p+' invalid goal.'+key);
        }
      }
      if(b.stress){
        bounds(b.stress,block.properties.stress,'stress');
        for(const k of ['price','variableCost','fixedCost','opening','reserve'])
          check(b[k]===undefined||b[k]<=1e6&&Math.round(b[k]*100)/100===b[k],p+' invalid stress '+k);
        check(b.price===undefined||b.price>0,p+' stress requires a positive price');
        check(b.delay===undefined||b.delay<=6,p+' stress delay exceeds six months');
        check(distinct(b.stress.cases),p+' use distinct stress scenario labels');
        for(const c of b.stress.cases||[])check(Object.keys(c.changes).length,p+' stress scenario needs changes');
      }
      for(const c of b.citations||[]){
        check(!c.stressField||b.stress&&!c.field&&!c.goalField&&c.value!==undefined,p+' bind a single stress input');
        check(!c.metric&&!c.scope||c.metric&&c.scope&&c.value!==undefined&&c.metric===c.metric.trim()&&
          c.scope===c.scope.trim()&&c.unit===c.unit?.trim(),p+' comparison needs metric, scope, value and unit');
        check(c.doc===c.doc.trim()&&c.origin===c.origin.trim(),p+' use unpadded document and origin labels');
        check(!c.goalField||b.goal&&!c.field&&c.value!==undefined,p+' bind a single numeric goal input');
        check(!c.field||c.value!==undefined,p+' cited input requires a numeric value');
        check(c.value===undefined||Math.abs(c.value)<=1e12&&c.unit,p+' numeric citation needs units and bounded value');
      }
      const routed=briefPlan(sourceCase(b).usable);
      for(const child of routed.blocks){
        check(['linked','strategy','capacity','venture','investment'].includes(child.type),p+' unsupported analysis');
        // The router emits only fixed built-in types. Validate them even for brief-only discovery.
        validate({title:doc.title,blocks:[child]},inputSchema);
      }
    }
