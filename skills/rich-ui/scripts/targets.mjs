// T3 supplies the outer gutter, background and frame height.
const t3CSS=`
html,body,#rich-ui{background:transparent;border:0;height:auto;max-height:none}
body,#rich-ui{margin:0;padding:0}
#rich-ui>.playground{display:none}
#rich-ui section[data-kind=table],#rich-ui section[data-kind=table]>.stack,#rich-ui .footnote{height:auto;max-height:none}
#rich-ui section[data-kind=table] .scroll{max-height:none}
#rich-ui .scroll,#rich-ui .matrix{max-width:100%;overflow-x:auto}
`;

// The height argument is capped at 2,000 even on hosts that auto-fit taller documents.
export const t3Limits=Object.freeze({html:512000,result:256000,minHeight:80,maxHeight:2000,previewWidth:320});
export function targetCSS(target){
  if(target==='standalone')return '';
  if(target==='t3')return t3CSS;
  throw Error('Unknown render target');
}
export const t3HTMLNotice='T3 HTML delivery only. Preview and display this view once unless already shown. Do not duplicate it in Markdown.';
export function isT3(name){
  return typeof name==='string'&&/^t3[ _-]?code\b/i.test(name);
}
// Only trusted host callbacks establish capabilities. A model cannot grant them.
export function hostCapabilities(host={},htmlOnly=false){
  const has=k=>typeof host[k]==='function';
  const inline=host.capabilities?.inlineHtml!==false&&host.capabilities?.javascript!==false;
  const route=host.displayed===true?'existing':!htmlOnly&&has('showView')?'native':
    inline&&has('html_preview')&&has('html_render')?'t3':!htmlOnly&&inline&&has('showHtml')?'html':'text';
  const prefs=host.capabilities??{};
  const theme=['light','dark'].includes(prefs.theme)?prefs.theme:null;
  return Object.freeze({route,theme,followUp:prefs.supportsFollowUp!==false,canSave:has('saveHtml'),contentHeight:route==='t3'||host.capabilities?.viewportHeightUnits===false});
}
