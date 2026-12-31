import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {buildCSS,tokens} from '../design/build.mjs';

const css=readFileSync(new URL('../skills/rich-ui/scripts/ui.css',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const {base,charts,presets,exhibit,density,contrast,type,space}=tokens;
const channels=hex=>[...hex.slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3').matchAll(/../g)].map(([h])=>parseInt(h,16));
const luminance=rgb=>rgb.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const [x,y]=[a,b].map(luminance).sort((p,q)=>q-p);return (x+.05)/(y+.05)};
// The pair a token falls back to when the host supplies nothing.
const pair=v=>Array.isArray(v)?v:v.match(/light-dark\(([^,]+),([^)]+)\)/)?.slice(1)??[v,v];
const shade=(v,scheme)=>channels(pair(v)[scheme]);
const canvases=[['host',base['--ru-bg']],['exhibit',exhibit['--ru-bg']]];

function atLeast(limit,colors,on){
  for(const [where,bg] of canvases)for(const scheme of [0,1])for(const [name,v] of Object.entries(colors)){
    if(on&&!on.includes(where))continue;
    const got=ratio(shade(v,scheme),shade(bg,scheme));
    assert.ok(got>=limit,[name,v,'on',where,['light','dark'][scheme],got.toFixed(2)].join(' '));
  }
}
const pick=(set,re)=>Object.fromEntries(Object.entries(set).filter(([k,v])=>re.test(k)&&pair(v).every(c=>c.startsWith('#'))));

test('ui.css is the current build and stays small',()=>{
  assert.equal(css,buildCSS(),'Run node design/build.mjs');
  assert.doesNotMatch(css,/@tokens|@contrast|undefined|\[object/);
  assert.equal(css.split('{').length,css.split('}').length);
  // 2.3.2 was 6848 bytes. The design system may add up to 2 KB.
  const baseline=gzipSync(buildCSS({actions:false,pipeline:false,capacity:false}),{level:9}).length;
  assert.ok(baseline<=6848+2048);
  // Allow up to 640 incremental compressed bytes for the eight action variants.
  const withActions=gzipSync(buildCSS({pipeline:false,capacity:false}),{level:9}).length;
  assert.ok(withActions<=baseline+640);
  // Keep the pipeline controls within a separate 640 compressed bytes.
  const withPipeline=gzipSync(buildCSS({network:false,capacity:false}),{level:9}).length;
  assert.ok(withPipeline<=withActions+640);
  const withNetwork=gzipSync(buildCSS({capacity:false}),{level:9}).length;
  assert.ok(withNetwork<=withPipeline+576);
  const withCapacity=gzipSync(buildCSS({review:false}),{level:9}).length;
  assert.ok(withCapacity<=withNetwork+1024);
  assert.ok(gzipSync(css,{level:9}).length<=withCapacity+640);
});
test('default colours stay readable in light and dark',()=>{
  const hues=Object.fromEntries(Object.entries(presets).map(([name,set])=>[name+' hue',set['--ru-hue']]));
  atLeast(4.5,{...hues,'plain hue':base['--ru-hue']},['host']);
  atLeast(4.5,pick(exhibit,/ink|dim|hue|navy/),['exhibit']);
  atLeast(4.5,pick(charts,/up|down/));
  atLeast(3,pick(charts,/tone-\d/));
  for(const scheme of [0,1]){
    const [ink,bg]=['--ru-ink','--ru-bg'].map(k=>shade(base[k],scheme));
    assert.ok(ratio(ink.map((v,i)=>v*.68+bg[i]*.32),bg)>=4.5);
  }
});
test('high contrast reaches 7:1 for text and 4.5:1 for marks',()=>{
  atLeast(7,pick(contrast,/ink|dim|hue|up|down/));
  atLeast(4.5,pick(contrast,/rank|tone-\d|sky|gain|loss|line/));
  for(const n of [1,2,3,4,5,6])for(const scheme of [0,1]){
    const label=ratio(shade(charts['--ru-on-tone'],scheme),shade(contrast['--ru-tone-'+n],scheme));
    assert.ok(label>=4.5,'label on tone '+n+' '+label);
  }
  // A colour added to a preset or chart needs a high contrast value too.
  const covered=k=>k in contrast||['--ru-on-tone','--ru-bg','--ru-fill','--ru-soft'].includes(k);
  for(const set of [...Object.values(presets),exhibit,charts])for(const name of Object.keys(pick(set,/.*/)))assert.ok(covered(name),name);
});
test('density changes known tokens in one direction',()=>{
  const normal={...type,...space},px=v=>Number(v.match(/^([\d.]+)px$/)[1]);
  for(const [key,v] of Object.entries(density.compact))assert.ok(px(v)<px(normal[key]),key);
  for(const [key,v] of Object.entries(density.comfortable))assert.ok(px(v)>px(normal[key]),key);
  assert.deepEqual(Object.keys(density.compact),Object.keys(space));
  assert.ok(px(density.compact['--ru-control'])>=24);
  assert.ok(px(type['--ru-text-xs'])>=12);
});
test('every setting has a selector and system preferences apply on their own',()=>{
  for(const part of ['[data-density=compact]','[data-compact]','[data-density=comfortable]','[data-contrast=high]','[data-interaction=minimal]','[data-interaction=rich]',
    '@media (prefers-contrast:more)','#rich-ui:not([data-contrast])','@media (prefers-reduced-motion:reduce)','@media (forced-colors:active)','@media print'])assert.ok(css.includes(part),part);
  for(const name of Object.keys(presets))assert.ok(css.includes('#rich-ui[data-theme='+name+']{--'),name);
});
