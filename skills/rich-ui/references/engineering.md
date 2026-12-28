# Engineering · 工程分析

Use engineering for system diagrams and diagnostics. Show the observed state and symptoms before inferred causes. Identify the environment, period, units and version. Use a tree for dependencies with one parent, relationship for connected services, process for ordered steps and a table for traces. Keep measured latency and estimates separate. Do not infer quality or authorship from commit counts. Redact secrets.

{"title":"Pipeline","theme":"engineering","blocks":[{"type":"process","nodes":[{"label":"Build"},{"label":"Test"},{"label":"Publish"}]}]}
