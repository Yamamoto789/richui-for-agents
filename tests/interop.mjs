import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
const Ajv=require('ajv');
const server=process.argv[2]||fileURLToPath(new URL('../skills/rich-ui/scripts/server.mjs',import.meta.url));
const testDoc=JSON.parse(readFileSync(new URL('../examples/report.json',import.meta.url)));
for(const app of [false,true]){
  const client=new Client({name:'rich-ui-test',version:'1.0.0'}, {capabilities:app?{extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}}:{}});
  const transport=new StdioClientTransport({command:process.execPath,args:[server],cwd:'/'});
  try{
    await client.connect(transport);
    await client.ping();
    const {tools:[tool]}=await client.listTools();
    assert.equal(tool.name,'rich_ui_render');
    assert.equal(client.getInstructions(),tool.description);
    assert.match(tool.description,/^RichUI presentation: (auto|rich|minimal|explicit)\./);
    const accepts=new Ajv({strict:true}).compile(tool.inputSchema);
    const chart={type:'line',labels:['A','B'],values:[0,-1]};
    const sample={title:'Check',blocks:[chart]};
    for(const [expected,docs] of [
      [true,[testDoc,JSON.parse(readFileSync(new URL('../examples/network.json',import.meta.url))),JSON.parse(readFileSync(new URL('../examples/pipeline.json',import.meta.url))),JSON.parse(readFileSync(new URL('../examples/strategy.en.json',import.meta.url))),JSON.parse(readFileSync(new URL('../examples/markets.en.json',import.meta.url))),JSON.parse(readFileSync(new URL('../examples/research.json',import.meta.url))),sample,{...sample,blocks:[{type:'editor',text:'Draft'}]}]],
      [false,[{...testDoc,code:'test'},{...sample,title:''},{...sample,blocks:[]},
        {...sample,blocks:[{...chart,values:['0','1']}]},{...sample,blocks:[{type:'unknown'}]}]]
    ])for(const doc of docs){
      assert.equal(accepts(doc),expected,JSON.stringify(accepts.errors));
      const response=await client.callTool({name:tool.name,arguments:doc});
      assert.equal(!response.isError,expected,JSON.stringify(doc));
    }
    const {resources:[r,...guides]}=await client.listResources();
    assert.equal(guides.length,7);
    for(const guide of guides){
      const {contents:[doc]}=await client.readResource({uri:guide.uri});
      assert.equal(doc.mimeType,guide.mimeType);
      assert(doc.text.length>100,guide.uri);
    }
    await assert.rejects(client.readResource({uri:'richui://guide/not-listed'}));
    assert.equal(r.uri,tool._meta.ui.resourceUri);
    const {contents:[page]}=await client.readResource({uri:r.uri});
    assert.equal(page.mimeType,'text/html;profile=mcp-app');
    assert.match(page.text,/ui\/notifications\/initialized/);
    assert.deepEqual((await client.listResourceTemplates()).resourceTemplates,[]);
    const [good,bad]=await Promise.all([testDoc,{title:'Bad input',blocks:[{type:'bar',labels:['A'],values:[1,2]}]}].map(args=>client.callTool({name:tool.name,arguments:args})));
    assert.deepEqual(good.structuredContent.view,testDoc);
    assert.ok(good.content[0].text.includes('亞麻襯衫'));
    // Cross-field constraints are intentionally stricter at runtime.
    assert.ok(accepts({title:'Bad input',blocks:[{type:'bar',labels:['A'],values:[1,2]}]}));
    assert.equal(bad.isError,true);
    await assert.rejects(client.readResource({uri:'ui://rich-ui/missing.html'}));
    console.log('MCP SDK client passed',app?'apps':'text',client.getServerVersion());
  }finally{await client.close()}
}
