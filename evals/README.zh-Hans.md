# 跨模型评估

[English](README.md) · [繁體中文](README.zh-Hant.md) · [用量和延迟测量](../eval/README.md) · [多轮主动性评测](README.proactive.md)

需要 Node 20 或更高版本。题库覆盖商业、金融、科学、工程、消费和团队协作，包含 10 道应直接用文字回答的问题。共 100 道合成题，含 13 道缺少数据的题目和 13 道反例。示例结果只用于测试评分逻辑。

```sh
node evals/cli.mjs check
node evals/cli.mjs self-test
node evals/cli.mjs score evals/examples/responses.fixture.jsonl --details
node evals/cli.mjs export --format md --out prompts.md
node evals/cli.mjs template --host claude-code --model MODEL --mode auto --out answers.jsonl
```

用同样的设置逐题开启新会话，记录实际工具调用和返回的结构化内容，填写 answers.jsonl 后执行 `node evals/cli.mjs score answers.jsonl --details`。请保留缺失、失败和跳过的记录。比较时报告版本、样本量和人工复核结果。

离线评分无需密钥。外部 runner 可能访问网络并产生费用，请先阅读[完整说明](README.zh-Hant.md)并审核代码。仅在明确授权后使用 `--authorize-calls`。
