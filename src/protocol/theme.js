const themeHint='Select theme by user intent. Respect explicit preference. Use learning to explain concepts and steps, consulting for business findings and trade-offs, research for forecasts, scenarios and financial analysis, engineering for code, architectures and diagnostics, plain for simple tasks. Use auto when uncertain. Set density, contrast or interaction only on request.';
export function resolveTheme(view){
  if(view.theme && view.theme!=='auto')return view.theme;
  const blocks=view.blocks;
  if(blocks.some(b=>b.type==='process'&&(b.edges||b.nodes?.some(n=>n.modules||n.via))))return 'engineering';
  if(blocks.some(b=>b.nodes||['capacity','venture','investment'/* MODULE_THEMES */].includes(b.type)))return 'consulting';
  if(blocks.some(b=>['market','correlation','matrix','waterfall','forecast'].includes(b.type)))return 'research';
  if(blocks.some(b=>['stacked','multiples','multiline','scatter','composite'].includes(b.type)))return 'consulting';
  if(blocks.some(b=>b.type==='decision'||b.type==='comparison'||b.equity))return 'consulting';
  if(blocks.some(b=>b.type==='gallery'&&b.mode==='layers'))return 'engineering';
  if(blocks.some(b=>b.type==='gallery'))return 'learning';
  if(blocks.some(b=>['bar','line'].includes(b.type)) ||
     blocks.some(b=>b.type==='table')&&blocks.some(b=>b.type==='cards'))return 'consulting';
  return 'plain';
}
