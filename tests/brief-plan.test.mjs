import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
import {ventureExample} from '../examples/venture.mjs';
import {example} from '../modules/business/example.mjs';
import {strategyExample} from '../modules/business/strategy-example.mjs';
import {auditExample} from '../modules/business/audit-example.mjs';

const source=readFileSync(new URL('../modules/business/brief.js',import.meta.url),'utf8');
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+source,context);
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};
// Frozen inputs make any mutation throw. Clone out of the vm realm for strict equality.
const plan=(fields,intent)=>structuredClone(context.briefPlan(freeze({type:'brief',...(intent&&{intent}),...structuredClone(fields)})));
const without=(fields,...keys)=>Object.fromEntries(Object.entries(fields).filter(([key])=>!keys.includes(key)));
const types=r=>r.blocks.map(b=>b.type);
const route=(...args)=>{const r=plan(...args);return [types(r),r.missing]};

const costs=['price','variableCost','fixedCost'];
const model=['demand','adoption','maxStores','ordersPerStore',...costs,'opening','reserve','initial','rate','delay','periods','checks','source'];
const unit={price:3,variableCost:1,fixedCost:600};
const terms={initial:900,rate:1,period:'Month',source:'Budget',flows:[500,500]};
const linked=without(example('en').blocks[0],'type');
const strategy=without(strategyExample('en').blocks[0],'type');
const audited=without(auditExample('en').blocks[0],'type');
const checks=linked.checks;

test('The plan embeds as one standalone function',()=>{
  assert.deepEqual(Object.keys(context),['briefPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b/m);
});

test('Review picks the strongest complete model and shows it once',()=>{
  for(const [fields,type] of [[linked,'linked'],[strategy,'strategy'],[audited,'strategy']]){
    // The routed block is the whole original case, including alternatives, factors and audit.
    assert.deepEqual(plan(fields),{intent:'review',primary:type,blocks:[{type,...fields}],missing:[]});
  }
});

test('Standalone views combine in a fixed order and pass core validation',()=>{
  const [review,funds]=ventureExample('en').blocks;
  const capacity=JSON.parse(readFileSync(new URL('../examples/capacity.en.json',import.meta.url),'utf8')).blocks[0];
  const fields={...review,...funds,...capacity,perspective:'All',title:'Sample'};
  const r=plan(without(fields,'type'));
  assert.deepEqual([r.primary,types(r),r.missing],['capacity',['capacity','investment','venture'],[]]);
  for(const b of r.blocks)assert(!('perspective' in b)&&!('title' in b));
  // Capacity has no reason field. The others keep it.
  assert.deepEqual(r.blocks.map(b=>'why' in b),[false,true,true]);
  assert.doesNotThrow(()=>validate({title:'Sample',blocks:r.blocks}));
  assert.deepEqual(r.blocks[2].checks,review.checks);
});

test('A simple review only asks for what its own inputs started',()=>{
  const start=['checks',...costs];
  for(const fields of [{},{source:'Ledger',currency:'USD',why:'Expansion'},{checks:[],price:null,source:' '}]){
    assert.deepEqual(plan(fields),{intent:'review',primary:null,blocks:[],missing:start});
  }
  assert.deepEqual(route({checks}),[['venture'],[]]);
  assert.deepEqual(route(unit),[['capacity'],[]]);
  assert.deepEqual(route(terms),[['investment'],[]]);
  assert.deepEqual(route({price:3}),[[],['variableCost','fixedCost']]);
  assert.deepEqual(route({checks,ordersPerStore:100}),[['venture'],costs]);
  assert.deepEqual(route({checks,initial:900}),[['venture'],['rate','period','source','projection']]);
  assert.deepEqual(route({...unit,initial:900,rate:1}),[['capacity'],['period','source','projection']]);
});

test('Zero is a supplied value',()=>{
  const zero={adoption:0,maxStores:0,price:0,variableCost:0,fixedCost:0,opening:0,reserve:0,rate:0,delay:0};
  const r=plan({...linked,...zero});
  assert.deepEqual([types(r),r.missing],[['linked'],[]]);
  for(const key of Object.keys(zero))assert.equal(r.blocks[0][key],0,key);
  assert.deepEqual(plan({price:0,variableCost:0,fixedCost:0,currentStores:0}).blocks,
    [{type:'capacity',price:0,variableCost:0,fixedCost:0,currentStores:0}]);
  assert.deepEqual(route({...terms,rate:0,flows:[0]}),[['investment'],[]]);
  // A single zero from the integrated model still shows it was intended.
  assert.deepEqual(route({...unit,delay:0}),[['capacity'],model.filter(key=>!costs.includes(key)&&key!=='delay')]);
});

test('Every missing model input is named, never filled in',()=>{
  for(const key of model){
    const r=plan(without(linked,key));
    assert.deepEqual(r.missing,[key]);
    assert(!types(r).includes('linked')&&r.blocks.every(b=>!(key in b)),key);
    assert.deepEqual(route(without(strategy,key),'strategy'),[[],[key]]);
  }
  assert.deepEqual(route(without(linked,'reserve')),[['capacity','venture'],['reserve']]);
  assert.deepEqual(route({factors:strategy.factors}),[[],model]);
  assert.deepEqual(route({audit:audited.audit}),[[],[...model,'factors']]);
});

test('Unknown demand rates stay open without hiding the view',()=>{
  const steps=[{label:'Reach',rate:0,source:'Map'},{label:'Switch'}],demand={base:100,steps};
  for(const [fields,intent,type] of [[linked,'review','linked'],[strategy,'strategy','strategy'],[unit,'economics','capacity']]){
    const r=plan({...fields,demand},intent);
    assert.deepEqual([types(r),r.missing,r.blocks[0].demand],[[type],['stepRates'],demand]);
  }
  assert.deepEqual(route({...unit,demand:{base:100,steps:steps.slice(0,1)}}),[['capacity'],[]]);
  // Demand plays no part in these answers.
  assert.deepEqual(route({...terms,demand},'investment'),[['investment'],[]]);
  assert.deepEqual(route({checks,demand},'evidence'),[['venture'],[]]);
});

test('Explicit intents stay in scope',()=>{
  const all={...strategy,...unit};
  assert.deepEqual(route(all,'economics'),[['capacity'],[]]);
  assert.deepEqual(route({checks},'economics'),[[],costs]);
  assert.deepEqual(route({...linked,price:null},'economics'),[[],['price']]);

  assert.deepEqual(route({...unit,checks,...terms},'investment'),[['investment'],[]]);
  assert.deepEqual(route(linked,'investment'),[['linked'],[]]);
  assert.deepEqual(route(strategy,'investment'),[['strategy'],[]]);
  assert.deepEqual(route({...unit,checks},'investment'),[[],['initial','rate','period','source','projection']]);
  assert.deepEqual(route(without(linked,'opening'),'investment'),[[],['opening']]);

  assert.deepEqual(route({...unit,checks,...terms},'operations'),[['capacity'],[]]);
  assert.deepEqual(route(linked,'operations'),[['linked'],[]]);
  assert.deepEqual(route(without(linked,'delay'),'operations'),[['capacity'],['delay']]);
  assert.deepEqual(route({},'operations'),[[],costs]);

  assert.deepEqual(route(strategy,'strategy'),[['strategy'],[]]);
  assert.deepEqual(route(linked,'strategy'),[[],['factors']]);
  assert.deepEqual(route({...unit,checks},'strategy'),[[],[...model.filter(key=>!(key in unit)&&key!=='checks'),'factors']]);

  assert.deepEqual(route(audited,'evidence'),[['strategy'],[]]);
  assert.deepEqual(route({...unit,checks},'evidence'),[['venture'],[]]);
  assert.deepEqual(route(linked,'evidence'),[['venture'],['factors']]);
  assert.deepEqual(route({},'evidence'),[[],['checks']]);
});

test('A direct investment needs exactly one projection',()=>{
  const operating={revenue:1000,growth:0,margin:50,overhead:0,periods:2};
  const forecast={...without(terms,'flows'),operating};
  assert.deepEqual(plan(forecast,'investment').blocks,[{type:'investment',...forecast}]);
  assert.deepEqual(route(without(terms,'flows'),'investment'),[[],['projection']]);
  assert.deepEqual(route({...terms,operating},'investment'),[[],['projection']]);
  assert.deepEqual(route({...forecast,flows:[]}),[['investment'],[]]);
});

test('Without its audit, support is unconfirmed and blockers stay',()=>{
  const mixed=audited.checks.map((c,i)=>i===2?{...c,status:'blocked',critical:true}:c);
  const claims={...audited,checks:mixed};
  for(const [fields,intent,type,missing] of [[without(claims,'factors'),'evidence','venture',['factors']],
    [without(claims,'opening'),'review','venture',['opening']],[without(claims,'factors'),'review','linked',['factors']]]){
    const r=plan(fields,intent),b=r.blocks.find(x=>x.type===type);
    assert.deepEqual(r.missing,missing);
    assert(!types(r).includes('strategy')&&!('audit' in b)&&!('factors' in b));
    assert.deepEqual(b.checks.map(c=>c.status),mixed.map((c,i)=>i===2?'blocked':'unknown'));
    assert.equal(b.checks[2].critical,true);
    assert.deepEqual(b.checks.map(c=>c.source),mixed.map(c=>c.source));
    // Only the integrated model can trace a changed input to a check.
    assert.equal(b.checks.some(c=>'dependsOn' in c),type==='linked');
    if(type==='venture')assert.doesNotThrow(()=>validate({title:'Evidence',blocks:[b]}));
  }
  assert.deepEqual(plan(claims,'evidence').blocks[0].checks,mixed);
  // Without an audit, supplied verdicts pass through.
  assert.deepEqual(plan({checks},'evidence').blocks[0].checks,checks.map(c=>without(c,'dependsOn')));
});

test('Inputs are never changed and an unlisted intent is reported as a review',()=>{
  const fields=freeze(structuredClone({type:'brief',...without(audited,'factors')})),before=JSON.stringify(fields);
  for(const intent of [undefined,'review','economics','investment','operations','strategy','evidence']){
    assert.equal(plan(fields,intent).intent,intent??'review');
    context.briefPlan(fields);
  }
  assert.equal(JSON.stringify(fields),before);
  assert.equal(plan({checks},'other').intent,'review');
});
