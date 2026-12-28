# Presentation evaluation

For component selection, missing data and counterexamples, use the [100-case evaluation](../evals/README.md).

Run `node eval/presentation.mjs ./runner.mjs auto` for a model and repeat with `--baseline` to measure cost and latency without RichUI. Repeat per mode and model with fresh conversations and the same generation settings. This runs 14 prompts per invocation. Only run a trusted local module with an authorized model account. The module controls any network traffic or charges.

Export an async function `run({prompt,tools,instructions})`. Send only the provided prompt and relevant tool declaration (responses, chat, claude or gemini) plus instructions to the host. Use the actual model call log to return `{called,blocks,formatOK,tokens}` where called indicates a RichUI call, blocks is an array of component names, formatOK is an independent judgment of format compliance and tokens is total measured usage. Never infer calls from prose. Compare mean tokens and milliseconds against the baseline and report the model, host and sample size. The script outputs case IDs and measurements only. Fixture tests check scoring arithmetic, not a model's behavior.
