// Exercise the market renderer with the real runtime helpers on a minimal DOM. Layout is checked in the browser suites.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decimalSum} from '../skills/rich-ui/scripts/spec.mjs';

const read=file=>readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8');
class Node{
  constructor(tag){Object.assign(this,{tag,children:[],attrs:{},style:{},dataset:{},on:{},text:'',className:'',value:'',hidden:false,clientWidth:600,offsetHeight:30,parentElement:null})}
  get namespaceURI(){return 'svg'}
  get firstElementChild(){return this.children[0]||null}
  get options(){return this.children}
  get isConnected(){return this.tag==='root'||!!this.parentElement?.isConnected}
  get textContent(){return this.text+this.children.map(c=>c.textContent).join('')}
  set textContent(v){this.children=[];this.text=String(v)}
  append(...list){for(const c of list){const n=c instanceof Node?c:Object.assign(new Node('#text'),{text:c});n.remove();n.parentElement=this;this.children.push(n)}}
  replaceChildren(...list){for(const c of [...this.children])c.remove();this.append(...list)}
  remove(){const p=this.parentElement;if(p)p.children=p.children.filter(c=>c!==this);this.parentElement=null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(type,f){(this.on[type]??=[]).push(f)}
  dispatchEvent(e){this.fire(e.type)}
  fire(type,more={}){const e={type,target:this,preventDefault(){e.stopped=true},...more};this['on'+type]?.(e);this.on[type]?.forEach(f=>f(e));return e}
  click(){if(!this.disabled)this.fire('click')}
  focus(){}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth}}
  all(match){return this.children.flatMap(c=>[...(match(c)?[c]:[]),...c.all(match)])}
  contains(n){return n===this||this.children.some(c=>c.contains(n))}
  querySelectorAll(css){return this.all(c=>c.className.split(' ').includes(css.slice(1)))}
  querySelector(css){return this.querySelectorAll(css)[0]||null}
}
function runtime(){
  const root=new Node('root'),frames=new Map(),watchers=new Set();
  let id=0;
  const document={documentElement:new Node('html'),activeElement:null,createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t),
    getElementById:name=>name==='rich-ui'?root:{textContent:'null'}};
  class ResizeObserver{constructor(f){this.f=f}observe(){watchers.add(this)}disconnect(){watchers.delete(this)}}
  const globals={document,ResizeObserver,decimalSum,requestAnimationFrame:f=>(frames.set(++id,f),id),cancelAnimationFrame:i=>frames.delete(i)};
  const source=read('runtime/dom')+read('runtime/finance')+read('runtime/actions')+read('charts/market')+"\nlang='en';return {market,cleanups};\n})()";
  const api=new Function(...Object.keys(globals),'return '+source)(...Object.values(globals));
  const paint=()=>{for(const [i,f] of [...frames]){frames.delete(i);f()}};
  const mount=block=>{const node=api.market({type:'market',...block});root.append(node);watchers.forEach(w=>w.f());paint();return node};
  return {...api,root,frames,watchers,paint,mount};
}
const labels=['Mon','Tue','Wed','Thu','Fri'];
const candles={kind:'candlestick',labels,open:[100,104,103,108,106],high:[106,107,110,112,109],low:[98,101,102,105,100],values:[104,103,108,108,101],volume:[10,20,40,30,0],unit:'USD'};
const slider=n=>n.querySelector('.index'),hint=n=>n.querySelector('.hint').textContent;
const shapes=(n,tag,test=()=>true)=>n.querySelector('.chart').all(c=>c.tag===tag&&test(c.attrs,c));
const numbers=d=>d.match(/-?\d+(\.\d+)?/g).map(Number);
const near=(a,b,gap=.02)=>assert.ok(Math.abs(a-b)<gap,a+' should be near '+b);
const tool=(n,name)=>n.all(c=>c.tag==='button').find(c=>c.attrs['aria-label']===name||c.textContent===name);

test('candles, wicks and volume follow the supplied figures',()=>{
  const {mount}=runtime(),node=mount(candles);
  const body=shapes(node,'path',a=>a['stroke-width']==='1.4'),wicks=c=>shapes(node,'path',a=>a.stroke===c&&!a['stroke-width']&&/V/.test(a.d)&&!/h/.test(a.d))[0];
  assert.equal(body.length,3,'rise, fall and unchanged');
  assert.equal(body[0].attrs.fill,'var(--ru-bg)','rising bodies are hollow');
  // Monday: open 100, close 104, high 106, low 98.
  const [,open,,close]=numbers(body[0].attrs.d),[,high,low]=numbers(wicks('var(--ru-up)').attrs.d);
  assert.ok(high<close&&close<open&&open<low);
  near((open-close)/(low-high),4/8);
  const bars=shapes(node,'path',a=>a.opacity==='0.5').flatMap(p=>p.attrs.d.split('M').slice(1).map(numbers)).sort((a,b)=>a[0]-b[0]);
  const heights=bars.map(([,top,,base])=>base-top);
  assert.equal(new Set(bars.map(b=>b[3])).size,1,'one volume baseline');
  near(heights[0]/heights[2],.25);assert.equal(heights[4],0);
  near(bars[0][0]+bars[0][2]/2,numbers(wicks('var(--ru-up)').attrs.d)[0],.11);
  assert.match(slider(node).attrs['aria-valuetext'],/Fri · 101 USD · Change -7 USD \(-6\.48%\) · Open 106 USD · High 109 USD · Low 100 USD · Volume 0/);
});

test('every kind stays finite with flat, two-point and full-length data',()=>{
  for(const kind of ['candlestick','drawdown','volatility','yieldCurve','valuation','price'])for(const n of [2,240]){
    const {mount}=runtime(),v=kind==='drawdown'?0:5,flat=Array(n).fill(v),block={kind,labels:flat.map((_,i)=>'L'+i),values:flat};
    if(kind==='candlestick')Object.assign(block,{open:flat,high:flat,low:flat,volume:flat.map(()=>0)});
    else block.series=[{name:'Peer',values:flat}];
    if(kind==='valuation')Object.assign(block,{lower:flat,upper:flat});
    const all=JSON.stringify(shapes(mount(block),'path').concat(shapes(mount(block),'text')).map(c=>c.attrs));
    assert.doesNotMatch(all,/NaN|Infinity|undefined|null/,kind+' '+n);
  }
});

test('drawdown hangs from zero, valuation shades its band and percentages differ in points',()=>{
  const {mount}=runtime();
  const under=mount({kind:'drawdown',labels,values:[0,-5,-10,-4,-2],unit:'%'}),area=numbers(shapes(under,'path',a=>a.opacity==='0.16')[0].attrs.d);
  assert.equal(area[1],Math.min(...area.filter((_,i)=>i%2)),'zero is the top of the plot');
  near((area[3]-area[1])/(area[5]-area[1]),.5);
  assert.match(slider(under).attrs['aria-valuetext'],/-2% · Change \+2 pp$/);
  const value=mount({kind:'valuation',labels,values:[10,12,14,16,20],lower:[8,9,10,11,12],upper:[14,15,16,17,18],unit:'x'});
  assert.equal(numbers(shapes(value,'path',a=>a.opacity==='0.2')[0].attrs.d).length,20);
  assert.match(slider(value).attrs['aria-valuetext'],/Valuation band 12 x – 18 x · above/);
  const curve=mount({kind:'yieldCurve',labels:['3M','2Y','10Y'],values:[4.3,3.7,4.15],unit:'%',series:[{name:'Last year',values:[5.3,4.5,4.25]}]});
  slider(curve).value='1';slider(curve).fire('input');
  slider(curve).fire('keydown',{key:'ArrowRight',shiftKey:true});
  assert.match(hint(curve),/^2Y → 10Y · 3\.7% → 4\.15% · Spread \+45 bp/);
});

test('cursor, selection and zoom are linked only for the same sync and labels',()=>{
  const {mount,paint}=runtime(),values=[1,2,3,4,5];
  const a=mount({kind:'price',labels,values,sync:'fund'}),b=mount({...candles,sync:'fund'});
  const others=[mount({kind:'price',labels,values,sync:'other'}),mount({kind:'price',labels:['a','b','c','d','e'],values,sync:'fund'}),mount({kind:'price',labels,values})];
  const chart=a.querySelector('.chart'),x=i=>numbers(shapes(a,'path',p=>p['stroke-width']==='2.25')[0].attrs.d)[i*2];
  const at={isPrimary:true,button:0,pointerId:1,pointerType:'mouse'},at1={...at,clientX:x(1)},at3={...at,clientX:x(3)};
  chart.fire('pointerdown',at1);chart.fire('pointermove',at3);chart.fire('pointerup',at3);paint();
  assert.deepEqual(b.market.state(),{at:3,view:[0,4],marks:['1','3']});
  assert.equal(shapes(b,'rect',r=>r.class==='range').length,1);
  assert.match(hint(b),/Low 101 USD · High 112 USD/);
  tool(b,'Zoom to selection').click();paint();
  assert.deepEqual(a.market.state().view,[1,3]);assert.equal(slider(a).max,'3');
  for(const o of others)assert.deepEqual(o.market.state(),{at:4,view:[0,4],marks:['','']});
  // A cancelled drag puts the earlier selection back everywhere.
  tool(a,'Reset').click();paint();
  chart.fire('pointerdown',at1);chart.fire('pointermove',at3);chart.fire('pointercancel');
  assert.deepEqual(b.market.state().marks,['','']);
  // A chart that joins later adopts the shared range instead of resetting it.
  tool(a,'Zoom in').click();
  const seen=a.market.state(),late=mount({kind:'price',labels,values,sync:'fund'});
  assert.deepEqual(a.market.state(),seen);assert.deepEqual(late.market.state(),seen);
});

test('keyboard selects, zooms, pans past the window and resets',()=>{
  const {mount}=runtime(),node=mount({kind:'price',labels,values:[1,2,3,4,5]}),press=(key,more)=>slider(node).fire('keydown',{key,...more});
  slider(node).value='0';slider(node).fire('input');
  press('ArrowRight',{shiftKey:true});press('ArrowRight',{shiftKey:true});
  assert.deepEqual(node.market.state().marks,['0','2']);
  assert.ok(press('Enter').stopped);assert.deepEqual(node.market.state().view,[0,2]);
  press('ArrowRight');assert.deepEqual([node.market.state().at,...node.market.state().view],[3,1,3]);
  press('Escape');assert.deepEqual(node.market.state().marks,['','']);
  press('Escape');assert.deepEqual(node.market.state().view,[0,4]);
  assert.ok(!press('ArrowLeft',{metaKey:true}).stopped);assert.ok(!press('Tab').stopped);
});

test('events are marked, readable, reachable and separated when close',()=>{
  const {mount}=runtime(),long=Array.from({length:60},(_,i)=>'D'+i);
  const node=mount({kind:'price',labels:long,values:long.map((_,i)=>i),events:[{index:30,label:'Results',detail:'Above guidance'},{index:31,label:'Split'}]});
  const badges=shapes(node,'text',(_,c)=>c.style.fontSize==='11px').map(c=>c.attrs.y);
  assert.equal(new Set(badges).size,2);
  assert.match(node.querySelector('.events').textContent,/1 · D30 · ResultsAbove guidance2 · D31 · Split/);
  const jump=tool(node,'1 · D30 · Results');jump.click();
  assert.equal(node.market.state().at,30);assert.equal(jump.attrs['aria-pressed'],'true');
  assert.match(slider(node).attrs['aria-valuetext'],/Results$/);
});

test('removal releases observers, frames and links',()=>{
  const {mount,cleanups,watchers,frames}=runtime(),block={kind:'price',labels,values:[1,2,3,4,5],sync:'s'};
  const a=mount(block),b=mount(block);
  slider(a).fire('keydown',{key:'+'});
  a.cleanup();a.remove();
  assert.equal(cleanups.size,1);assert.equal(watchers.size,1);assert.equal(frames.size,1,'only the remaining chart repaints');
  const before=a.market.state();
  slider(b).value='1';slider(b).fire('input');
  assert.deepEqual(a.market.state(),before);
});
