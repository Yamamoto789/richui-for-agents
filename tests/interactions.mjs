/** Local, deterministic control tests. Print the document into an HTML preview. */
import {render} from '../skills/rich-ui/scripts/render.mjs';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const view={title:'Control tests',locale:'en',blocks:[
  {type:'cards',items:[{title:'A',value:'10'},{title:'B',value:'2'}]},
  {type:'bar',labels:['First','Second','Third'],values:[-1,2,0]},
  {type:'table',columns:['Name','Quantity'],rows:Array.from({length:12},(_,i)=>['Item '+(i+1),String(12-i)])},
  {type:'map',items:[{title:'Point A',lat:2,lon:-1},{title:'Point B',lat:0,lon:2}]},
  {type:'gallery',items:[{title:'Slide A',image},{title:'Slide B',image}]},
  {type:'sources',items:[{title:'Source',url:'https://modelcontextprotocol.io/'}]},
  {type:'editor',text:'Editable text <b>literal</b>'},
  {type:'form',fields:[{type:'date',label:'Date',required:true},{type:'checkbox',label:'Yes'}]}
]};
const test=`<script>
const sections=[...document.querySelectorAll('section')];
const [cards,chart,table,map,gallery,sources,editor,form]=sections;
let count=0;
function check(condition,label){
  if(!condition){console.error('FAIL '+label);throw Error(label)}
  count++;
}
function change(node,value){
  node.value=value;
  node.dispatchEvent(new Event('input',{bubbles:true}));
}
requestAnimationFrame(()=>{
  check(cards.querySelectorAll('.tile').length===2,'cards');
  check(chart.querySelectorAll('rect').length===3,'bars');
  change(chart.querySelector('input[type=range]'),'0');
  check(chart.querySelector('strong').textContent==='-1','negative values');
  const tabs=chart.querySelectorAll('.group button');
  tabs[1].click();
  requestAnimationFrame(()=>{
    check(chart.querySelector('polyline'),'switch to line');
    tabs[2].click();
    check(chart.querySelector('table').offsetWidth>0,'switch to data');
    tabs[0].click();
    table.querySelector('th:last-child button').click();
    check(table.querySelector('td:last-child').textContent==='1','numeric sort');
    table.querySelector('.pager button:last-child').click();
    check(table.querySelectorAll('tbody tr').length===4,'next page');
    change(table.querySelector('input'),'Item 12');
    check(table.querySelectorAll('tbody tr').length===1,'filter resets pagination');
    change(table.querySelector('input'),'absent');
    check(table.innerText.includes('No matches'),'zero results');
    map.querySelector('.pin:last-child').click();
    check(map.querySelector('select').value==='1' && map.querySelector('a').href.includes('mlat=0&mlon=2'),'map');
    const steps=()=>gallery.querySelectorAll('.milestone');
    check(steps().length===2 && steps()[0].getAttribute('aria-current')==='step','step timeline');
    steps()[0].dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}));
    check(steps()[1].getAttribute('aria-current')==='step','keyboard step selection');
    steps()[0].click();
    gallery.querySelector('.pager button:last-child').click();
    check(gallery.querySelector('img').alt==='Slide B','gallery');
    gallery.querySelector('[data-mode=split]').click();
    check(gallery.querySelectorAll('.twins img').length===2,'split view');
    gallery.querySelector('[data-mode=wipe]').click();
    change(gallery.querySelector('input[type=range]'),'28');
    check(gallery.querySelector('.divider').style.left==='28%','swipe divider');
    gallery.querySelector('[data-mode=layers]').click();
    gallery.querySelector('.illustrations>.row:nth-child(2) button').click();
    check(gallery.querySelector('img').alt==='Slide A','layer change');
    check(sources.querySelector('a').rel.includes('noreferrer'),'source');
    check(editor.querySelector('textarea').value.endsWith('<b>literal</b>'),'text');
    change(editor.querySelector('textarea'),'New text');
    editor.querySelector('form').requestSubmit();
    check(editor.querySelector('output').textContent==='New text','editor');
    check(!form.querySelector('form').checkValidity(),'required date');
    change(form.querySelector('input[type=date]'),'2026-09-03');
    form.querySelector('[type=checkbox]').click();
    form.querySelector('form').requestSubmit();
    check(form.querySelector('output').textContent.includes('2026-09-03'),'form');
    check(form.querySelector('button[type=button].primary').hidden,'offline send unavailable');
    const toggle=document.querySelector('.readingBar button');
    toggle.click();
    check(editor.hidden && document.querySelector('.readingText').textContent.includes('Editable text'),'original text');
    const excerpt=document.querySelector('.readingText p');
    getSelection().selectAllChildren(excerpt);
    excerpt.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
    document.querySelector('.quoteAction').click();
    const draft=document.querySelector('.quoteDraft form');
    check(draft.querySelector('textarea').value.includes('> '+excerpt.textContent),'quoted text');
    draft.requestSubmit();
    check(draft.querySelector('button.primary[type=button]').hidden,'offline follow-up');
    toggle.click();
    check(!editor.hidden && editor.querySelector('textarea').value==='New text','preserve edits');
    check(document.documentElement.scrollWidth<=document.documentElement.clientWidth,'no horizontal overflow');
    console.log('PASS '+count+' offline UI checks');
  });
});
</script>`;
console.log(render(view).replace('</body>',()=>test+'</body>'));
