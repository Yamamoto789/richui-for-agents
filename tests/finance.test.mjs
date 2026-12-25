import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const load=lang=>JSON.parse(readFileSync(new URL('../examples/finance.'+lang+'.json',import.meta.url)));
test('finance demos reconcile final equity and last-period move in each language',()=>{
  for(const lang of ['en','zh-Hant','zh-Hans']){
    const doc=validate(load(lang));
    assert.ok(render(doc).includes(doc.title));
    const [{values},{rows}]=doc.blocks;
    assert.equal(values.at(-1),rows.reduce((sum,r)=>sum+Number(r[1]),0));
    assert.equal(values.at(-1)-values.at(-2),rows.reduce((sum,r)=>sum+Number(r[2]),0));
    assert.equal(Math.min(...values.map((x,i)=>100*(x/Math.max(...values.slice(0,i+1))-1))).toFixed(2),'-10.00');
  }
});
test('reject mismatched currency, invalid equity and malformed formatted cells',()=>{
  for(const change of [b=>b[0].unit='EUR',b=>b[0].values[1]=0,b=>b[0].type='bar',
    b=>b[1].formats.pop(),b=>b[1].rows[0][1]='1,350',b=>b[1].rows[1][2]='NaN']){
    const doc=load('en');change(doc.blocks);
    assert.throws(()=>validate(doc));
  }
});
