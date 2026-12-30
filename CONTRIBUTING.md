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
npm ci --prefix tests/browser --ignore-scripts
# Without CHROMIUM_PATH, install the Playwright browser first
(cd tests/browser && npx --no-install playwright install --only-shell chromium)
node tests/reader.cjs
node tests/reliability.cjs
node tests/appearance.cjs
node tests/markets.cjs
node tests/strategy.cjs
```

[Browser tests](docs/agents.en.md#verify-locally) · [瀏覽器測試](docs/agents.zh-Hant.md#本機驗證) · [浏览器测试](docs/agents.zh-Hans.md#本机验证)

## Releases · 發布 · 发布

The eight original checks keep their names. `ci-ok` checks every matrix, macOS upgrade and Chromium result, including cancellations and skipped jobs. Enable it as a required check after its first green PR. The seven browser suites use synthetic data. Failed runs retain screenshots and logs for seven days. Use `BROWSER_ARTIFACTS` to capture them locally.

Run **Release RichUI** from the tested tip of main with the exact package tag (vX.Y.Z). Finish a release before merging unrelated changes to main. Use Node 24, npm 11.15.0 or later and a clean checkout for local checks. The publisher needs Git, tar, zip and unzip. Update all manifests, lockfile, UI, CLI and translations together. Use `npm ci --ignore-scripts` followed by `node integrations/release.mjs --rehearse` to build without a tag. Only use the newly printed directory, never the contents of dist as a whole.

1. **rehearse** rebuilds, tests, validates the packed SDK and uploads an isolated artifact. It cannot publish.
2. **prepare** builds once, checks the npm OIDC exchange in an isolated dry run, creates a draft targeting this commit, compares the downloaded checksums and uses npm OIDC to stage exactly that tarball. Configure the [trusted publisher](https://docs.npmjs.com/trusted-publishers/) for Yamamoto789/richui-for-agents and `release.yml` with stage permission only. No publish token is needed. Review the draft and add translated notes before publication.
   If OIDC is unavailable and there is no draft, explicitly choose **manual-draft**. This verifies the build, creates a draft and compares its downloaded checksums. It cannot stage on npm or publish. Continue with the manual staging instructions below. If a draft already exists, reuse it.

3. **stage** retries the npm step from an existing draft. Check for an existing stage first. If OIDC is unavailable, verify the downloaded draft against SHA256SUMS and stage its tarball with `npm stage publish ./richui-for-agents-X.Y.Z.tgz --ignore-scripts --access public`. Review it in [Staged Packages](https://docs.npmjs.com/staged-publishing/) and approve with 2FA.
4. **publish** requires matching npm latest and SHA-512. It publishes the draft, calls the Registry workflow explicitly and deploys only index.html, viewer.html and compare.html via GitHub Pages Actions. If interrupted after publication, retry publish for the same commit. The Registry accepts an identical active entry on retry. Never replace files on a published release. Bump the version for changed bytes.
5. **pages** redeploys the latest public release from tested main without publishing packages. Set the Pages source to GitHub Actions and allow only main in the github-pages environment. This restores the HTML from the public tag after a demo update.
6. **demo** deploys only the rebuilt agent and viewer from tested main alongside the released comparison page. The latest tag and npm bytes must still match. It verifies the live demo without replacing release assets or publishing a package.
7. **verify** checks the new release format against the public tarball integrity, MCPB digest, Registry and demo. Use it after CDN propagation. Older releases made before this workflow lack agent.html and use different metadata.

**繁體中文**　只更新示範頁時選 `demo`，使用測試通過的 main。選 `pages` 可還原正式發行的網頁。

**繁體中文**　主線測試通過後，從 main 執行 Release RichUI 並輸入套件標籤。先用 rehearse 演練。OIDC 不可用且尚無草稿時，可選 manual-draft，核對下載的草稿後由維護者手動暫存，仍須 2FA。prepare 先驗證 npm OIDC 身分交換，再建立草稿並以 OIDC 暫存 npm 套件。核對摘要和多語說明後，在 npm 用 2FA 核准，再執行 publish 同步 GitHub、Registry 與 Pages，最後用 verify 回讀。可用 pages 從 main 單獨重新部署最新公開版的三份展示頁。只需重試暫存時用 stage。發布期間請保留相同主線提交，已發布附件有誤請改發新版。

**简体中文**　仅更新演示页时选择 `demo`，使用测试通过的 main。选择 `pages` 可还原正式发布的网页。

**简体中文**　主线测试通过后，从 main 执行 Release RichUI 并输入包标签。先用 rehearse 演练。OIDC 不可用且尚无草稿时，可选 manual-draft，核对下载的草稿后由维护者手动暂存，仍需 2FA。prepare 先验证 npm OIDC 身份交换，再创建草稿并以 OIDC 暂存 npm 包。核对摘要和多语言说明后，在 npm 用 2FA 批准，再执行 publish 同步 GitHub、Registry 与 Pages，最后用 verify 回读。可用 pages 从 main 单独重新部署最新公开版的三个演示页面。只需重试暂存时用 stage。发布期间请保留相同主线提交，已发布附件有误请改发新版。

### npm authentication · npm 身分驗證 · npm 身份验证

Use `npm trust list richui-for-agents` as a maintainer to check the exact repository and workflow above. Leave the environment empty. Only staging needs permission. A local npm login cannot authenticate a GitHub runner. The preflight requires the pinned CLI's positive OIDC exchange message because a dry run may return success without authentication. Verify that marker when upgrading npm. A successful exchange alone does not prove stage permission. If a stage is interrupted, use `npm stage list richui-for-agents` before retrying.

**繁體中文**　維護者請用上方指令核對倉庫與 `release.yml`，環境留空，只授予暫存權限。本機登入只供管理使用。演練可能在未登入時成功，因此預檢還會確認身分交換。實際暫存仍須 npm 授權。中斷時先查暫存清單再重試。

**简体中文**　维护者请用上方命令核对仓库与 `release.yml`，环境留空，只授予暂存权限。本机登录只供管理使用。演练可能在未登录时成功，因此预检还会确认身份交换。实际暂存仍需 npm 授权。中断时先查暂存列表再重试。

### Approval and recovery · 核准與復原 · 批准与恢复

Run **check-trust** before the first release or after any change to the npm identity. It exercises the pinned CLI in dry-run mode with a disposable manifest. It does not create a draft or upload anything. A successful exchange establishes identity. Only a real staging receipt proves upload permission.

For **prepare** or **stage**, select **finish** to wait up to 20 minutes for the exact version and integrity to appear on npm. Review the draft and approve once in [npm Staged Packages](https://www.npmjs.com/settings/yamamoto789/staged-packages). Delivery then continues automatically. The default leaves publication manual. If the wait expires, finish approval and run **publish** on the same tested main commit. Publication checks the downloaded tarball and main again.

| Last confirmed step | Recovery |
| --- | --- |
| Unexpected interruption while staging | Check the npm list first. A stage ID is a receipt even if the CLI exits late. Never submit a second copy. A GitHub re-run blocks staging. If the package is absent, dispatch **stage** as a fresh run against the same draft. |
| npm approved, GitHub still a draft | Use **publish**. Keep the original commit on main until publication succeeds. |
| A public release is missing one destination | Dispatch **registry** or **pages** independently, then **verify**. Recovery checks the latest public tag, its original commit, current assets and public npm bytes. |
| Only verification failed | Inspect the destination and retry **verify** after propagation. |

Pages uploads use the run ID and attempt. The deploy step waits for a single nonexpired artifact matching the upload ID. Only metadata reads are retried. The workflow summary lists results and recovery steps. Before upgrading npm, run `RICHUI_STAGE_CLI=/path/to/temp node --test tests/stage-npm-log.test.mjs` with the CLI installed under `/path/to/temp/cli/node_modules`. Node 24 CI runs that test against a loopback fixture and checks a real Pages upload without deployment rights.

**繁體中文**　初次設定或變更信任後先執行 `check-trust`。它只驗證身分交換，實際暫存權限須由 npm 暫存編號確認。`prepare` 或 `stage` 可勾選 `finish`，在上方 npm 頁面核准一次，系統最多等候 20 分鐘並核對公開套件後接續發布。預設仍需手動執行 `publish`。若超時，核准後從同一個 main 提交執行 `publish`。暫存中斷先查 npm 清單，取得編號就不要重送。重跑舊工作會阻擋暫存，確認沒有套件才另開一次 `stage`。公開後可單獨執行 `registry` 或 `pages`，再用 `verify` 核對。每次部署只接受本次上傳編號唯一相符的產物。

**简体中文**　首次设置或更改信任后先运行 `check-trust`。它只验证身份交换，实际暂存权限由 npm 暂存编号确认。`prepare` 或 `stage` 可勾选 `finish`，在上方 npm 页面批准一次，系统最多等待 20 分钟并核对公开软件包后继续发布。默认仍需手动执行 `publish`。若超时，批准后从同一个 main 提交执行 `publish`。暂存中断先查 npm 列表，拿到编号就不要重复提交。重跑旧任务会阻止暂存，确认没有软件包才新建一次 `stage`。公开后可单独执行 `registry` 或 `pages`，再用 `verify` 核对。每次部署只接受本次上传编号唯一匹配的产物。

## Component development · 元件開發

Edit [the registry](src/components.mjs) and the source modules under `src/`. Run `npm run build` before testing. The builder projects required and optional fields into host schemas, validates component choices at runtime and emits [the field reference](docs/components.md). Mixed component schemas expose common requirements and leave per-type constraints to the validator. Add renderer and text fallback tests for every new type. Chart plot functions share the local drawing primitives in `src/charts/analytics.js`. The build places them inside the draw scope. Keep optional views in `src/extensions/`.

請在 `src/components.mjs` 登記欄位、範例、提示、渲染函式和文字摘要，再到 `src/` 修改對應模組。執行 `npm run build` 後再測試及提交產物。多元件共用的 Schema 只宣告共同必填欄位，各類型另由驗證器檢查。繪圖函式在建置時共用繪圖環境，選配檢視放在 `src/extensions/`。

Do not hand-edit generated `spec.mjs`, `ui.js` or `extensions/views.js`. They stay in the Skill so a user can run the checked-out files without build tools. CI rebuilds them and checks for drift.

## Delivery · 宿主交付

`hostCapabilities(host)` in `provider-tools.mjs` reports the inline route and whether a file can be saved. Supply callbacks on the trusted host only. Set `host.capabilities` to restrict `inlineHtml`, `javascript`, `viewportHeightUnits` or `supportsFollowUp`, or to request a light or dark `theme`. Only an explicit receipt confirms display. After an uncertain inline attempt the adapter tries a standalone file or text without displaying another copy.

宿主用 `host.capabilities` 限制內嵌 HTML、JavaScript、視窗高度單位或追問工具，也可指定亮暗色。只有收到顯示回執才回報成功。未能確認時，改為獨立檔案或文字，避免重複顯示。檔案保留原始回答的偏好。

### Automatic Live Demo updates · 展示頁自動更新 · 演示页自动更新

Releases deploy the three verified HTML files. For a same-version push to main that changes agent.html or viewer.html, the Test RichUI workflow waits for ci-ok, checks the current main commit and latest public tag, then uses the shared Pages workflow. It rebuilds both pages and retains the released comparison. The CI probe and deployment use distinct artifact names. Receipt checks retry reads up to seven times and require one matching, unexpired, nonempty upload. The workflow verifies all three live files after deployment. A new package version waits for publication.

**繁體中文**　正式發布時同步三個已驗證的展示頁。同版本的首頁或檢視器變更合併到 main 並通過測試後，會自動重建及部署，保留正式版比較頁。部署前再次核對主線提交、公開標籤與唯一有效的上傳回執。部署後逐一比對線上檔案。尚未發布的新版本不會提前上線。

**简体中文**　正式发布时同步三个已验证的演示页。同版本的首页或查看器变更合并到 main 并通过测试后，会自动重建和部署，保留正式版比较页。部署前再次核对主线提交、公开标签和唯一有效的上传回执。部署后逐一比对线上文件。尚未发布的新版本不会提前上线。
