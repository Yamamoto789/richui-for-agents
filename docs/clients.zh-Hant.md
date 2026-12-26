## Agent 與客戶端相容性

平台連結指向各家文件。最後一欄記錄 RichUI 實測結果，包含先前版本。工具可用、對話內顯示、表單回傳需分別驗證。純文字客戶端可改用獨立 HTML。

### Agent 開發環境（ADE）

| 客戶端 | 接入方式 | RichUI 驗證進度 |
| --- | --- | --- |
| T3 Code | Skill + MCP + HTML | 互動 HTML 與 MCP 結構化資料通過 |
| Codex Desktop | Skill + MCP | 本機預覽通過，內嵌待測 |
| [Antigravity App](https://antigravity.google/docs/mcp-apps/) | 外掛提供內嵌、側欄及全頁入口 | 安裝包驗證通過，桌面畫面待測 |
| [Conductor](https://www.conductor.build/docs/reference/mcp) | 依所選 Agent 的 MCP 設定接入 | 待實測 |
| [OpenCode Desktop](https://opencode.ai/docs/mcp-servers/) | 本機 MCP 命令陣列 | 待實測 |

### IDE 與編輯器

| 客戶端 | 接入方式 | RichUI 驗證進度 |
| --- | --- | --- |
| [VS Code Copilot](https://code.visualstudio.com/docs/agents/run/manage-mcp-servers) | mcp.json · stdio | 僅驗證註冊及 SDK 重放 |
| [Cursor](https://cursor.com/docs/context/mcp) / Windsurf | 先確認目前版本的本機 MCP 支援 | 待實測 |
| [Zed](https://zed.dev/docs/ai/mcp) | `context_servers` · stdio | 待實測 |
| [Kiro IDE](https://kiro.dev/docs/mcp/) | 本機 stdio | 待實測 |
| [Cline](https://docs.cline.bot/mcp/mcp-overview) / [Continue](https://docs.continue.dev/customize/deep-dives/mcp) | 本機 stdio | 待實測 |

**歷史平台** · [Roo Code](https://github.com/RooCodeInc/Roo-Code-Docs/blob/main/docs/sunset.md) 公告於 2026 年 5 月 15 日終止服務，已排除於現行支援目標。

### CLI 與程式開發 Agent

| 客戶端 | 接入方式 | RichUI 驗證進度 |
| --- | --- | --- |
| Claude Code | MCP / Skill | 服務連線通過 |
| Codex CLI | MCP + HTML | 工具呼叫與資源讀取通過 |
| Antigravity CLI | agy plugin | 嚴格驗證與隔離安裝通過 |
| Cline CLI / Continue CLI | stdio | 已驗證工具探索，IDE 擴充另計 |
| [Gemini CLI](https://geminicli.com/docs/tools/mcp-server/) / [OpenCode CLI](https://opencode.ai/docs/mcp-servers/) | 本機 stdio | 已驗證工具探索，內嵌介面待測 |
| [Goose](https://goose-docs.ai/docs/tutorials/custom-extensions/) | MCP 擴充功能 | 已驗證工具探索，內嵌介面待測 |

### 聊天客戶端與自架應用

| 客戶端 | 接入方式 | RichUI 驗證進度 |
| --- | --- | --- |
| Claude Desktop | MCPB / stdio | 未簽章套件的格式驗證通過，內嵌待測 |
| [Cherry Studio](https://github.com/CherryHQ/cherry-studio-docs/blob/main/i18n/english/advanced-basic/mcp/config.md) | 本機 stdio | 待實測 |
| [Chatbox](https://releases.chatboxai.app/en/guide/work-mode/configuration) | 桌面版 Work Mode · stdio | 待實測 |
| [LibreChat](https://www.librechat.ai/docs/configuration/librechat_yaml/object_structure/mcp_servers) | 在伺服器或容器內執行 npx | 待實測 |
| [Open WebUI](https://docs.openwebui.com/features/tools/mcp/) | 需另設 Streamable HTTP 轉接服務 | 待實測 |
| 自建 Agent | API + iframe | 模擬呼叫及本機 HTML 通過 |

### 模型 API 格式

| 模型系列 | 格式 | 驗證進度 |
| --- | --- | --- |
| GPT 與相容端點 | Responses 或 Chat Completions | 兩種格式皆已模擬，另有一次 T3 中的 GPT-6.3 Astra 真實工具呼叫 |
| Claude | Messages | 模擬工具區塊 |
| Gemini | Function calling | 模擬 Part |
| 其他文字模型 | 把 JSON 貼進檢視器 | 需符合格式 |

### 如何選擇顯示方式

| 方式 | 適用場景 | 限制 |
| --- | --- | --- |
| Markdown | 簡短靜態回答 | 無本機篩選 |
| RichUI | 跨客戶端重用互動回答 | 元件格式固定 |
| 客製 HTML | 連動篩選或特殊視覺設計 | 需自行維護程式與隔離環境 |

### 資料流程

```mermaid
flowchart LR
  A["Model / Agent"] --> B["MCP · API · JSON"]
  B --> C["驗證 JSON"]
  C --> D["RichUI"]
  D --> E["MCP Apps"]
  D --> F["HTML / Viewer"]
  C --> G["MCP 文字摘要"]
```
