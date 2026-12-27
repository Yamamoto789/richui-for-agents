import test from 'node:test';
import assert from 'node:assert/strict';
import {components} from '../src/components.mjs';
import {coreComponents,schemaFor,validate,summary,describe} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const labels=['Mon','Tue','Wed'],values=[12,17,14];
const ctx={labels,values,tr:(_,en)=>en,orders:'Orders',
  images:[{title:'Mint',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='}],
  series:[{name:'A',values},{name:'B',values:[7,12,20]}]};
for(const [type,c] of Object.entries(components))test('registry contract · '+type,()=>{
  const [,block]=c.sample(ctx);
  assert.equal(block.type,type);
  assert.equal(coreComponents.includes(type),!c.extension);
  const schema=schemaFor({components:[type],extended:!!c.extension});
  assert.deepEqual(schema.properties.blocks.items.required,['type',...c.required]);
  assert.ok(describe(schema).includes(c.hint));
  const doc={title:'Registry',locale:'en',blocks:[block]};
  assert.equal(validate(doc,schema),doc);
  assert.ok(summary(doc,true).trim());
  assert.ok(render(doc).includes(type+':'+c.renderer));
  for(const key of c.required){
    const missing=structuredClone(doc);
    delete missing.blocks[0][key];
    assert.throws(()=>validate(missing,schema),/required/);
  }
});
