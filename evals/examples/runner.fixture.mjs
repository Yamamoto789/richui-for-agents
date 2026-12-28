// Offline stand-in that shows the runner contract. Replace run() with a call to your own authorized host.
// Return the host's actual tool log. Leave calls undefined if the host does not expose one.
export const source='fixture';
export async function run({id,prompt,locale,mode,trial}){
  return {
    calls:[{tool:'rich_ui_render',arguments:{title:'Fixture for '+id,locale,blocks:[{type:'editor',text:prompt}]},ok:true}],
    text:'Fixture answer, '+mode+' mode, trial '+trial,
    display:{status:'unverified',evidence:''},
    tokens:0
  };
}
