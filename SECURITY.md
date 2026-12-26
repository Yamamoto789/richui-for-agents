# Security boundaries

Report suspected security issues privately through GitHub's **Report a vulnerability** option if available. Otherwise ask for a private contact in an issue without disclosing sensitive details. Include the version, installation method, host and a redacted sample. Never send credentials or private reports.

## What runs where

- The default stdio server exposes the renderer. The model supplies structured data. Presentation modes change guidance only. Keep optional network, filesystem and market extensions disabled unless needed. Managed updates and first-time npm downloads require network access.
- MCP Apps declare empty connection and resource domain lists. The host must enforce sandboxing and tool permissions. A Node process inherits its user's permissions. Use a dedicated account or sandbox for sensitive workloads.
- Exported reports embed their data and inline JavaScript. Their content policy blocks network fetches, remote images and form submissions. It allows inline code and styles. A user can still open external links. Review the data before sharing. Only open HTML from trusted sources.
- The npm CLI executes shipped JavaScript directly. The MCPB provides a separate installation route. The SDK and Ajv are development tools. Optional Yahoo Finance support requires Python and yfinance.

## Reproduce the checks

In a fresh checkout with Node 24, npm, tar, zip and unzip, run:

```sh
npm run bundle
npm test
npm ci --ignore-scripts
node integrations/check-package.mjs
```

The archive check compares file lists and license copies, rejects bundled or declared runtime packages, exercises the unpacked CLI, and launches Skill and bundle servers with an empty PATH. These checks cover distribution and behavior. They do not constitute an independent security audit.
