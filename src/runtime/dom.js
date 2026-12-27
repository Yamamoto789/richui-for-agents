(() => {
'use strict';
const root=document.getElementById('rich-ui');
const doc=document.documentElement;
const embedded=JSON.parse(document.getElementById('rich-data').textContent);
const cleanups=new Set();
let lang='zh-Hant',capabilities={},uid=0,disposed=false;
const pending=new Map();
const tr=(z,en,s=z)=>lang==='en'?en:lang==='zh-Hans'?s:z;
const el=(tag,cls='',value)=>{
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(value!=null) node.textContent=value;
  return node;
};
function append(node,...children){node.append(...children);return node}
function box(cls,...children){return append(el('div',cls),...children)}
function button(label,handler,css=''){
  const node=el('button',css,label);
  node.type='button';
  node.addEventListener('click',handler);
  return node;
}
function status(){
  const n=el('div','hint');
  n.setAttribute('role','status');
  return n;
}
function navigatorRow(change){
  const left=button('‹',()=>change(-1)),right=button('›',()=>change(1)),count=status();
  left.setAttribute('aria-label',tr('上一頁','Previous','上一页'));
  right.setAttribute('aria-label',tr('下一頁','Next','下一页'));
  return {node:box('pager',left,count,right),update(i,n){
    count.textContent=(i+1)+' / '+n;
    left.disabled=i===0;right.disabled=i>=n-1;
  }};
}
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const percent=v=>(v>0?'+':'')+v.toFixed(2)+'%';
// Each history belongs to one component. Keep editing and network actions out of replay.
