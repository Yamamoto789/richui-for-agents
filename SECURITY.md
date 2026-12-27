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

## Extension processes · 擴充程序

The stdio server checks enabled tools before dispatch. Calls with network or library access run in a short-lived child process, with one operation per invocation, a 40-second time limit and a 2 MiB output limit. Only selected provider credentials reach that process. Python inherits the market worker's environment. The default renderer starts no worker. Pure comparison and local status stay in process. Existing route pacing remains in the parent.

This separates failures and reduces incidental access to environment variables. It does not restrict OS file permissions or network destinations like an OS sandbox. Run untrusted sessions under a restricted account or a host sandbox. Leave optional flags off unless the user needs them. The host should still require consent before sending locations or writing local data.

標準輸入輸出伺服器先核對已啟用的工具。連網和資料庫檔案操作各用短期子程序，限制為 40 秒及 2 MiB 輸出，只傳入所選供應商的憑證。預設渲染不啟動子程序。本機純計算與狀態查詢維持在原程序。子程序仍有執行帳號的作業系統權限，需要更嚴格限制時請使用宿主沙箱。傳送位置或寫入資料前仍須取得同意。
