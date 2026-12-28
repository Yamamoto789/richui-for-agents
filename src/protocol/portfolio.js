// Shared by the schema validator and the embedded renderer.
function isBCG(block){
  if(block.frameworkId)return block.frameworkId==='bcg';
  const name=block.framework?.normalize('NFKC').trim()||'';
  return /^bcg$/i.test(name)||block.type==='quadrant'&&
    /\bbcg\b|波士[頓顿].*矩[陣阵]|\bboston(?: consulting group)?(?: growth[-– ]share)? matrix\b/i.test(name);
}
