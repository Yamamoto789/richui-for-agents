// Scripted stand-in that shows the runner contract. It never contacts a model and proves nothing about one.
// A real runner exports source='host', opens a fresh conversation, sends each turn in order and returns the host's own log.
export const source='fixture';
export async function run({id,setup,locale,turns}){
  return {
    setup,
    turns:turns.map(({user,tool},i)=>({
      calls:[
        ...(tool?[{tool:tool.name,arguments:{},ok:true}]:[]),
        // Scripted so that the report shows a miss in A and C, a model call in B and D, and a host fallback in E.
        ...(setup.mcp&&setup.skill&&i===turns.length-1?[{tool:'rich_ui_render',by:setup.hostCheck?'host':'model',ok:true,
          arguments:{title:'Fixture for '+id,locale,blocks:[{type:'editor',text:user}]}}]:[])
      ],
      text:'Fixture answer',
      display:{status:'unverified'}
    })),
    usage:{requests:0,inputTokens:null,outputTokens:null,usd:0}
  };
}
