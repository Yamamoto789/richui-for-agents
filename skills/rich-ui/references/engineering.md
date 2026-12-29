# Engineering · 工程分析

Use engineering for system diagrams and diagnostics. Show the observed state and symptoms before inferred causes. Identify the environment, period, units and version. Use a tree for dependencies with one parent, relationship for connected services, process for ordered steps and a table for traces. Keep measured latency and estimates separate. Do not infer quality or authorship from commit counts. Redact secrets.

{"title":"Pipeline","theme":"engineering","blocks":[{"type":"process","nodes":[{"label":"Build"},{"label":"Test"},{"label":"Publish"}]}]}

### Interactive data flows · 互動資料流 · 交互数据流

For data paths, message pipelines and architecture walkthroughs, use a process block for each distinct flow, including sections after a table. Put the main stages in order. Give a receiving node `via` for its incoming connection, never on the first node. Use `modules` for up to 16 named parts inside one stage, each with a unique label and an optional detail. Modules are peers. Never infer their execution order or invent measurements. The first group opens automatically. For branches, replace via with an explicit edges list on the process. Each {from,to,label?} connects two distinct nodes by exact label. Include all connections, with up to 24 nodes and 72 links. Use edge labels for conditions, and modules[].parts for nested lists. Preserve real joins and loops. Do not infer any implicit link.

資料流以 `process` 表示。接收端的 `via` 標示上游連線，節點內的 `modules` 列出並列模組，不代表執行順序。

数据流用 `process` 展示，在接收端填写 `via`，用 `modules` 列出内部模块。

```json
{"title":"Data flow","blocks":[{"type":"process","nodes":[{"label":"Sensor"},{"label":"Processor","via":"MQTT","modules":[{"label":"Validation","detail":"Check sensor fields."},{"label":"Storage","detail":"Save readings."}]},{"label":"Dashboard","via":"HTTPS"}]}]}
```

分流、匯合和多對多關係請用 `edges` 取代 `via`，每條連線以節點名稱指定起點與終點。條件寫在連線的 `label`，巢狀清單用 `modules[].parts`。每段各自檢查，前面的比較表不影響後面的架構圖。

分流、合并和多对多关系用 `edges` 代替 `via`，每条连线按节点名称指定起点和终点。条件写入连线的 `label`，嵌套清单用 `modules[].parts`。逐段检查，前面的比较表不影响后面的架构图。

```json
{"title":"Review paths","blocks":[{"type":"process","nodes":[{"label":"Check"},{"label":"Approve"},{"label":"Review"},{"label":"Record"}],"edges":[{"from":"Check","to":"Approve","label":"Pass"},{"from":"Check","to":"Review","label":"Flag"},{"from":"Approve","to":"Record"},{"from":"Review","to":"Record"}]}]}
```
