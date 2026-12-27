# Contributing to RichUI

## English

**RichUI helps models present answers as interactive interfaces.** A core change should directly help a model compose an answer, a host display it or a user interact with it. Keep data retrieval, provider credentials, persistence and domain workflows in the agent, harness or opt-in extensions. Test the default tool schema and offline rendering separately from extensions.

Open an issue with a minimal, synthetic JSON example, expected and observed behavior, client and version, operating system and display route (MCP Apps, text, native HTML or viewer). Indicate separately whether the tool was discovered, invoked, displayed and able to return a reviewed form. Remove tokens, private URLs, real orders and personal details.

For a change, branch from main and run the checks below from the repository root. Include a regression test and update all three READMEs for user-facing behavior. Commit regenerated files. For UI changes, test the browser pages on a narrow screen and desktop in both themes. Include screenshots and the exact steps. Keep runtime dependencies at zero. Read [MITNC-1.0](LICENSE) before submitting and include only material you can share under these terms.

## 繁體中文

**讓模型把回答呈現成互動介面。** 核心變更應直接幫助模型組合回答、宿主顯示回答或使用者操作介面。資料取得、供應商憑證、持久儲存與特定領域流程交給 Agent、執行環境或選用模組。請分開測試預設工具規格、離線渲染與擴充功能。

請在 Issue 提供最小的虛構 JSON 範例、預期與實際行為、客戶端版本、作業系統及顯示方式。請分開記錄能否找到工具、呼叫、顯示介面和送回預覽過的表單。移除金鑰、私人網址、真實訂單和個人資料。

從 main 建立分支，在專案根目錄執行下方檢查。請加入回歸測試，使用者可見的變動要同步三份 README 與重新產生的檔案。介面修改請測試窄螢幕與桌面、深淺色模式，附上截圖和操作步驟。維持執行時無額外依賴。提交前請閱讀 [MITNC-1.0](LICENSE)，僅提供有權依此條款分享的內容。

## 简体中文

**让模型把回答呈现成互动界面。** 核心变更应直接帮助模型组合回答、宿主显示回答或使用者操作界面。数据取得、供应商凭证、持久储存与特定领域流程交给 Agent、执行环境或选用模组。请分开测试默认工具规格、离线渲染与扩充功能。

请在 Issue 中提供最小的模拟 JSON 示例、预期与实际行为、客户端版本、操作系统和显示方式。请分别说明能否发现工具、调用、显示界面和发回预览过的表单。删除密钥、私有网址、真实订单和个人信息。

从 main 创建分支，在项目根目录执行以下检查。请添加回归测试，用户可见的改动需要同步三份 README 和重新生成的文件。界面改动请测试窄屏和桌面、深浅色模式，附上截图和操作步骤。保持运行时零额外依赖。提交前请阅读 [MITNC-1.0](LICENSE)，只提交有权按这些条款分享的内容。

## Checks · 檢查 · 检查

```sh
# Node.js 20+
npm run build
npm test
git diff --check

# Optional SDK / Node.js 22.12+
npm ci --ignore-scripts
npm run interop

# Optional browser suite · Playwright + Chromium (set CHROMIUM_PATH for a local binary)
node tests/reader.cjs
node tests/reliability.cjs
node tests/appearance.cjs
```

[Browser tests](docs/agents.en.md#verify-locally) · [瀏覽器測試](docs/agents.zh-Hant.md#本機驗證) · [浏览器测试](docs/agents.zh-Hans.md#本机验证)

## Release verification

Update package, lockfile, server, manifests, UI, CLI examples and guides together. Run `npm ci --ignore-scripts`, then `npm run build` and review generated changes. Packaging needs Git, tar, zip and unzip. Run the optional Python adapter tests with Python 3.10+. For an untagged check run `npm run bundle && node integrations/check-package.mjs`. Review the 200,000-byte budget and exact manifest in `integrations/npm-files.json`. After committing and creating the matching local vX.Y.Z tag, run `node integrations/release.mjs` on the clean release commit. This builds the archives, tests SDK interop against the packed npm artifact and generates the MCPB registry descriptor. Keep these exact bytes for publication.

After CI passes, attach the tarball, MCPB, plugin ZIP, registry-bundle.json, viewer and examples to the matching GitHub Release. Publication triggers the registry workflow. It verifies the publisher archive and the release bundle digest before authenticating with GitHub OIDC. Publish the same tarball with npm 2FA. Check the public version and integrity against the local pack output. Never commit credentials.
