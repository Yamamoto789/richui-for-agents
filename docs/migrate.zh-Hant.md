# 讓已安裝的 Agent 自動更新

適用於 macOS / Linux / Windows 上已安裝的本機 stdio 服務，需有 Node 20 以上版本和 npm。先備份各宿主的 RichUI 註冊項目及自訂 Skill，備份僅限本人讀取。獨立匯入的 MCPB、外掛及固定版本 npx 指令各自管理更新。

## 1. 建立一份共用安裝

```sh
npx -y richui-for-agents@latest setup
node "$HOME/.richui/launcher.mjs" channel stable
node "$HOME/.richui/launcher.mjs" update --all
node "$HOME/.richui/launcher.mjs" doctor
```

核對輸出的 launcher 路徑與版本。安裝時使用 npm 最新標籤。共用啟動器在啟動時背景檢查同主版本的穩定更新，最多每 24 小時一次。已執行的連線在重啟前仍使用舊版。跨主版本需另行升級。自動更新會執行 npm 公開套件的新程式。如需手動審查可改用 `channel notify`，或用 `channel pinned` 停止檢查。

## 2. 各宿主只修改原有的 RichUI 項目

把下方範例路徑換成 setup 輸出的絕對路徑。使用 mcpServers 的宿主參考 JSON，Codex 參考 TOML。T3 Code 在 MCP 設定中編輯原有服務，將命令及每個參數分別填入。Claude Code 保留原註冊範圍。Claude Desktop 編輯既有 stdio 項目，避免與獨立安裝包重複註冊。保留宿主原有選項、旗標及其他服務。請勿以整段範例覆蓋原設定。

```json
{
  "mcpServers": {
    "rich-ui": {
      "command": "node",
      "args": ["/absolute/home/.richui/launcher.mjs", "serve", "--management"]
    }
  }
}
```

```toml
[mcp_servers.rich-ui]
command = "node"
args = ["/absolute/home/.richui/launcher.mjs", "serve", "--management"]
```

選用的 `--management` 開啟唯讀狀態及 npm 版本查詢。按需要保留 `--market` 或 `--offers`。桌面程式可能需要 Node 的絕對路徑及能找到 node 和 npm 的 PATH。可用 `command -v node` 和 `command -v npm` 查詢。宿主設定應填絕對路徑，部分程式不會展開 ~ 或 $HOME。

## 3. 共用 Skill 並驗證

若 ~/.agents/skills/rich-ui 已有舊副本，先檢查個人修改並移至 Skills 目錄外的私人備份。目標空缺後再執行 `node ~/.richui/launcher.mjs link-skill`。原本指向此處的連結也會跟隨受管理版本。直接指向這份 Skill 的 scripts/server.mjs 的 MCP 項目能跟隨版本切換，但本身不觸發檢查。宿主支援時優先使用啟動器。

逐一重新連線，確認有 `rich_ui_render`，若已開啟管理工具可呼叫 `rich_ui_status` 確認執行版本。`node ~/.richui/launcher.mjs status` 協助辨識本機設定，`doctor` 測試共用服務。服務連通與對話內顯示須分開驗證。若已有前一個受管理版本，`rollback` 可切回並固定。首次遷移要還原則使用先前備份的註冊與 Skill。

## macOS 選用每日檢查

若平時很少啟動共用啟動器，可以透過目前使用者的 LaunchAgent 執行下列背景檢查。setup 不會自行建立此排程。它與啟動器共用 24 小時限制及更新模式，不會常駐執行服務。解除安裝前先移除此排程。

```sh
# macOS
label=io.github.Yamamoto789.richui.update
plist="$HOME/Library/LaunchAgents/$label.plist"
mkdir -p "$HOME/Library/LaunchAgents"
if [ ! -e "$plist" ] && [ -f "$HOME/.richui/launcher.mjs" ]; then
  plutil -create xml1 "$plist"
  plutil -insert Label -string "$label" "$plist"
  plutil -insert ProgramArguments -array "$plist"
  plutil -insert ProgramArguments.0 -string "$(command -v node)" "$plist"
  plutil -insert ProgramArguments.1 -string "$HOME/.richui/launcher.mjs" "$plist"
  plutil -insert ProgramArguments.2 -string background "$plist"
  plutil -insert EnvironmentVariables -dictionary "$plist"
  plutil -insert EnvironmentVariables.PATH -string "$(dirname "$(command -v node)"):$(dirname "$(command -v npm)"):/usr/bin:/bin:/usr/sbin:/sbin" "$plist"
  plutil -insert StartInterval -integer 86400 "$plist"
  plutil -lint "$plist" && launchctl bootstrap "gui/$(id -u)" "$plist"
fi
launchctl print "gui/$(id -u)/$label"
```

若要停用這個排程並保留原檔，執行以下指令。

```sh
label=io.github.Yamamoto789.richui.update
plist="$HOME/Library/LaunchAgents/$label.plist"
launchctl bootout "gui/$(id -u)/$label" && mv -i "$plist" "$HOME/.richui/$label.plist.disabled"
```

## 2.1.1 原始碼版的受管理升級

上方指令使用 npm 公開版。預覽時從原始碼目錄直接執行 `node integrations/install.mjs`。加上 `setup` 會改動共用安裝。預覽應與正式安裝分開，受管理安裝只接受 x.y.z 穩定版號。

請從新版套件執行 setup，讓安裝器辨識舊啟動器並先備份至 `~/.richui/backups`。遇到未知修改會停止。舊啟動器無法自行取得這項修正。用 `doctor` 核對完整性，必要時用 `rollback` 切回上一份快照，然後重啟受管理的宿主。獨立 Skill 遇到衝突會保留舊檔，切換連結前請先備份並移開自訂副本。

使用 `node ~/.richui/launcher.mjs channel offline` 關閉更新器連網。另行啟用的網路工具與 npm 下載不受影響。用 `channel stable` 恢復自動更新，首次啟動就可能下載同主版更新。

用 `node ~/.richui/launcher.mjs prune` 預覽閒置快照。核對後才用 `prune <id>` 指定清單中的完整 ID。`prune --all` 只處理可驗證的閒置副本。請保留無法驗證的備份與 `~/.richui/library`。解除安裝不會清空共用 npm 快取。

2.1.1 CLI 會重用 `~/.local/share/richui-for-agents/antigravity/` 中的版本化外掛來源。使用外掛期間請保留該目錄。已修改的檔案不會被覆寫。

2.1.1 發布後，使用 2.0.0 啟動器的使用者須執行一次 `npx -y richui-for-agents@2.15.3 setup`。用 `status` 查看快照 ID、檔案完整性和啟動器狀態。若 ID 含 `+`，手動還原舊啟動器前須先用 `rollback` 切回一般版號。清理前請先重啟所有 Agent，舊連線可能仍在使用先前的檔案，並請核對自訂宿主路徑。設定 HTTPS_PROXY 時，受管理更新器透過 npm 取得版本資訊。離線模式只可釘選已安裝版本。Windows 請使用固定版本 npx。
