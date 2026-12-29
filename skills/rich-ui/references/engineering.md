# Engineering · 工程分析

Use engineering for system diagrams and diagnostics. Show the observed state and symptoms before inferred causes. Identify the environment, period, units and version. Use a tree for dependencies with one parent, relationship for connected services, process for ordered steps and a table for traces. Keep measured latency and estimates separate. Do not infer quality or authorship from commit counts. Redact secrets.

{"title":"Pipeline","theme":"engineering","blocks":[{"type":"process","nodes":[{"label":"Build"},{"label":"Test"},{"label":"Publish"}]}]}

### Interactive data flows · 互動資料流 · 交互数据流

For data paths, message pipelines and architecture walkthroughs, use a single process block. Put the main stages in order. Give a receiving node `via` for its incoming connection, never on the first node. Use `modules` for up to 16 named parts inside one stage, each with a unique label and an optional detail. Modules are peers. Never infer their execution order or invent measurements. The first group opens automatically. Keep actual branches in a tree or relationship view.

資料流以 `process` 表示。接收端的 `via` 標示上游連線，節點內的 `modules` 列出並列模組，不代表執行順序。

数据流用 `process` 展示，在接收端填写 `via`，用 `modules` 列出内部模块。

```json
{"title":"Data flow","blocks":[{"type":"process","nodes":[{"label":"Sensor"},{"label":"Processor","via":"MQTT","modules":[{"label":"Validation","detail":"Check sensor fields."},{"label":"Storage","detail":"Save readings."}]},{"label":"Dashboard","via":"HTTPS"}]}]}
```
