// Developer-only evaluator. Never pass document paths or page contents to the renderer.
import {execFileSync} from 'node:child_process';
import {readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildBusiness} from '../modules/business/build.mjs';

function documentBrief(view,spec){
  spec.validate(view,spec.schemaFor({components:['brief']}));
  if(view.blocks.length!==1||!view.blocks[0].citations?.length)throw Error('Expected one cited brief');
  return view.blocks[0];
}

export function gradeDocument(view,pages,spec){
  if(!Array.isArray(pages))throw Error('Expected original pages');
  const b=documentBrief(view,spec);
  const {sources,excluded,models,decision,lens}=spec.briefReport(b,view.locale,pages);
  // A spacing hint must never turn an inexact quotation into a verified input.
  const compact=s=>s.replace(/\s+/gu,' ').trim()
    .replace(/(\p{Script=Han}) (?=\d)|(\d) (?=\p{Script=Han})/gu,'$1$2');
  const rows=sources.rows.map(({verified,issues},i)=>{
    const {doc,page,quote}=b.citations[i];
    const row={index:i+1,page,verified,issues};
    if(issues.includes('quote')&&pages.some(p=>p.doc===doc&&p.page===page&&
      typeof p.text==='string'&&compact(p.text).includes(compact(quote))))row.hint='han-number-spacing';
    return row;
  });
  const pageMatches=rows.filter(r=>!r.issues.some(k=>['page','quote','unverified'].includes(k))).length;
  return {total:rows.length,pageMatches,matched:rows.filter(r=>r.verified).length,origins:sources.origins,
    ...(lens?{comparisons:lens.groups.map(g=>({indices:g.indices.map(i=>i+1),origins:g.origins,conflict:g.conflict,
      strongest:g.strongest})),constraints:lens.goal?.constraints}:{}),
    flagged:sources.flagged.map(i=>i+1),excluded,models:models.map(m=>m.block.type),decision,rows};
}

function readPages(b,files){
  const pages=[];
  for(const {doc,page} of b.citations){
    if(pages.some(p=>p.doc===doc&&p.page===page))continue;
    if(!files.has(doc))throw Error('Missing PDF mapping');
    const n=String(page);
    const text=execFileSync('pdftotext',['-f',n,'-l',n,'-enc','UTF-8',files.get(doc),'-'],
      {encoding:'utf8',timeout:15000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']});
    pages.push({doc,page,text});
  }
  return pages;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let dir;
  try{
    const [json,...pairs]=process.argv.slice(2);
    if(!json||!pairs.length||pairs.length%2)throw Error('Expected file mappings');
    const files=new Map();
    for(let i=0;i<pairs.length;i+=2){
      if(files.has(pairs[i]))throw Error('Duplicate document');
      files.set(pairs[i],resolve(pairs[i+1]));
    }
    const view=JSON.parse(readFileSync(json,'utf8'));
    dir=buildBusiness(tmpdir());
    const spec=await import(pathToFileURL(join(dir,'skills/rich-ui/scripts/spec.mjs')));
    const pages=readPages(documentBrief(view,spec),files);
    const result=gradeDocument(view,pages,spec);
    console.log(JSON.stringify(result));
    if(result.flagged.length||result.excluded.length||result.matched!==result.total)process.exitCode=1;
  }catch{
    console.error('Usage: node evals/documents.mjs view.json "Document label" file.pdf [...]');
    console.error('Check the cited brief, page numbers, readable PDFs and pdftotext installation.');
    process.exitCode=2;
  }finally{
    if(dir)rmSync(dir,{recursive:true});
  }
}
