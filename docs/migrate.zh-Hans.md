# 让已安装的 Agent 自动更新

适用于 macOS / Linux / Windows 上已安装的本机 stdio 服务，需有 Node 20 以上版本和 npm。先备份各宿主的 RichUI 注册项目及自订 Skill，备份仅限本人读取。独立汇入的 MCPB、外挂及固定版本 npx 指令各自管理更新。

## 1. 建立一份共用安装

```sh
npx -y richui-for-agents@latest setup
node "$HOME/.richui/launcher.mjs" channel stable
node "$HOME/.richui/launcher.mjs" update --all
node "$HOME/.richui/launcher.mjs" doctor
```

核对输出的 launcher 路径与版本。安装时使用 npm 最新标签。共用启动器在启动时背景检查同主版本的稳定更新，最多每 24 小时一次。已执行的连线在重启前仍使用旧版。跨主版本需另行升级。自动更新会执行 npm 公开套件的新程序。如需手动审查可改用 `channel notify`，或用 `channel pinned` 停止检查。

## 2. 各宿主只修改原有的 RichUI 项目

把下方范例路径换成 setup 输出的绝对路径。使用 mcpServers 的宿主参考 JSON，Codex 参考 TOML。T3 Code 在 MCP 设置中编辑原有服务，将命令及每个参数分别填入。Claude Code 保留原注册范围。Claude Desktop 编辑既有 stdio 项目，避免与独立安装包重复注册。保留宿主原有选项、旗标及其他服务。请勿以整段范例覆盖原设置。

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

选用的 `--management` 开启唯读状态及 npm 版本查询。按需要保留 `--market` 或 `--offers`。桌面程序可能需要 Node 的绝对路径及能找到 node 和 npm 的 PATH。可用 `command -v node` 和 `command -v npm` 查询。宿主设置应填绝对路径，部分程序不会展开 ~ 或 $HOME。

## 3. 共用 Skill 并验证

若 ~/.agents/skills/rich-ui 已有旧副本，先检查个人修改并移至 Skills 目录外的私人备份。目标空缺后再执行 `node ~/.richui/launcher.mjs link-skill`。原本指向此处的连结也会跟随受管理版本。直接指向这份 Skill 的 scripts/server.mjs 的 MCP 项目能跟随版本切换，但本身不触发检查。宿主支援时优先使用启动器。

逐一重新连线，确认有 `rich_ui_render`，若已开启管理工具可呼叫 `rich_ui_status` 确认执行版本。`node ~/.richui/launcher.mjs status` 协助辨识本机设置，`doctor` 测试共用服务。服务连通与对话内显示须分开验证。若已有前一个受管理版本，`rollback` 可切回并固定。首次迁移要还原则使用先前备份的注册与 Skill。

## macOS 选用每日检查

若平时很少启动共用启动器，可以透过目前使用者的 LaunchAgent 执行下列背景检查。setup 不会自行建立此排程。它与启动器共用 24 小时限制及更新模式，不会常驻执行服务。解除安装前先移除此排程。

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

若要停用这个排程并保留原档，执行以下指令。

```sh
label=io.github.Yamamoto789.richui.update
plist="$HOME/Library/LaunchAgents/$label.plist"
launchctl bootout "gui/$(id -u)/$label" && mv -i "$plist" "$HOME/.richui/$label.plist.disabled"
```

## 2.1.1 源码版的受管理升级

上方命令使用 npm 公开版。预览时从源码目录直接执行 `node integrations/install.mjs`。加上 `setup` 会改动共享安装。预览应与正式安装分开，受管理安装只接受 x.y.z 稳定版号。

请从新版包执行 setup，让安装器识别旧启动器并先备份至 `~/.richui/backups`。遇到未知修改会停止。旧启动器无法自行取得这项修正。用 `doctor` 核对完整性，必要时用 `rollback` 切回上一份快照，然后重启受管理的宿主。独立 Skill 遇到冲突会保留旧文件，切换链接前请先备份并移开自定义副本。

使用 `node ~/.richui/launcher.mjs channel offline` 关闭更新器联网。另行启用的网络工具与 npm 下载不受影响。用 `channel stable` 恢复自动更新，首次启动就可能下载同主版本更新。

用 `node ~/.richui/launcher.mjs prune` 预览闲置快照。核对后才用 `prune <id>` 指定清单中的完整 ID。`prune --all` 只处理可验证的闲置副本。请保留无法验证的备份与 `~/.richui/library`。卸载不会清空共享 npm 缓存。

2.1.1 CLI 会复用 `~/.local/share/richui-for-agents/antigravity/` 中的版本化插件来源。使用插件期间请保留该目录。已修改的文件不会被覆盖。

2.1.1 发布后，使用 2.0.0 启动器的用户须执行一次 `npx -y richui-for-agents@2.15.2 setup`。用 `status` 查看快照 ID、文件完整性和启动器状态。若 ID 含 `+`，手动还原旧启动器前须先用 `rollback` 切回普通版本号。清理前请先重启所有 Agent，旧连接可能仍在使用先前的文件，并请核对自定义宿主路径。设置 HTTPS_PROXY 时，受管理更新器通过 npm 获取版本信息。离线模式只可固定已安装版本。Windows 请使用固定版本 npx。
