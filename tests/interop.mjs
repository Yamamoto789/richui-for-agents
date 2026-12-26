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
    assert.ok(accepts(testDoc));
    assert.ok(!accepts({...testDoc,code:'test'}));
    const {resources:[r]}=await client.listResources();
    assert.equal(r.uri,tool._meta.ui.resourceUri);
    const {contents:[page]}=await client.readResource({uri:r.uri});
    assert.equal(page.mimeType,'text/html;profile=mcp-app');
    assert.match(page.text,/ui\/notifications\/initialized/);
    assert.deepEqual((await client.listResourceTemplates()).resourceTemplates,[]);
    const [good,bad]=await Promise.all([testDoc,{title:'Bad input',blocks:[{type:'bar',labels:['A'],values:[1,2]}]}].map(args=>client.callTool({name:tool.name,arguments:args})));
    assert.deepEqual(good.structuredContent.view,testDoc);
    assert.ok(good.content[0].text.includes('亞麻襯衫'));
    assert.equal(bad.isError,true);
    await assert.rejects(client.readResource({uri:'ui://rich-ui/missing.html'}));
    console.log('MCP SDK client passed',app?'apps':'text',client.getServerVersion());
  }finally{await client.close()}
}
