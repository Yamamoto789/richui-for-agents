# Migrate existing agents to automatic updates

Use this guide for existing local stdio installations on macOS / Linux / Windows with Node 20+ and npm. Save your existing RichUI entry and back up any custom Skill first. Keep backups private. Imported MCPB bundles, plugins and fixed npx commands have separate update paths.

## 1. Set up one shared installation

```sh
npx -y richui-for-agents@latest setup
node "$HOME/.richui/launcher.mjs" channel stable
node "$HOME/.richui/launcher.mjs" update --all
node "$HOME/.richui/launcher.mjs" doctor
```

Check the printed launcher path and version. The npm tag is consulted during setup. The shared launcher checks for same-major stable updates in the background on startup, at most once per 24 hours. Running sessions keep their loaded version until restarted. A major release requires a deliberate upgrade. Automatic updates run new code from the public npm package. Use `channel notify` for manual review or `channel pinned` to stop checks.

## 2. Change only the existing RichUI entry in each host

Replace the placeholder below with the absolute launcher path from setup. Use the JSON entry in clients supporting mcpServers and the TOML entry in Codex. In T3 Code edit the existing MCP server through its settings and enter the command and each argument separately. In Claude Code use its MCP configuration at the original scope. In Claude Desktop edit the existing stdio entry, avoiding a duplicate bundle registration. Preserve client-specific settings, flags and other servers. Do not paste the whole example over an existing configuration.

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

The optional `--management` flag adds read-only status and npm version checks. Keep `--market` or `--offers` only if already wanted. Desktop clients may need the absolute Node executable and a PATH containing both node and npm. Check with `command -v node` and `command -v npm`. Use absolute paths in host configuration. Shell expansion of ~ or $HOME is not universal.

## 3. Share the Skill and verify

If ~/.agents/skills/rich-ui contains a previous snapshot, move it to a private backup outside the Skills directory after checking for edits. Run `node ~/.richui/launcher.mjs link-skill` only with an empty destination. Existing aliases to that location will follow the managed version. An existing MCP entry pointing straight at the linked Skill's scripts/server.mjs follows version switches but does not trigger checks itself. Prefer the launcher where supported.

Reconnect each host and confirm `rich_ui_render`. With management enabled, call `rich_ui_status` to verify the running version. Use `node ~/.richui/launcher.mjs status` for local configuration hints and `doctor` to test the shared server. A working server does not guarantee inline UI support. If a previous managed version exists, `rollback` restores and pins it. For a first migration, restore the saved entries and Skill instead.

## Optional daily check on macOS

If no client starts the shared launcher regularly, a user LaunchAgent can run the following background check. This is optional and setup does not create it. It observes the same 24-hour limit and update channel. It does not keep a server running. Remove the job before uninstalling the launcher.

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

To disable this job and preserve its file, run the following.

```sh
label=io.github.Yamamoto789.richui.update
plist="$HOME/Library/LaunchAgents/$label.plist"
launchctl bootout "gui/$(id -u)/$label" && mv -i "$plist" "$HOME/.richui/$label.plist.disabled"
```

## 2.1.1 checkout · managed upgrades

The commands above target the public npm release. For an isolated preview use `node integrations/install.mjs` directly in the checkout. Running `node integrations/install.mjs setup` instead changes the shared installation. Preview snapshots must stay separate from public releases. The managed installer accepts stable x.y.z versions only.

Run setup from the new package to migrate a recognized old launcher. It backs up the previous launcher under `~/.richui/backups` and refuses unknown changes. The old launcher alone cannot upgrade its own code. Use `doctor` to check integrity and `rollback` to switch back to the previous snapshot. Restart managed hosts after a change. A direct Skill installation protects conflicting files. Back up and move your own copy before linking a managed Skill.

Use `node ~/.richui/launcher.mjs channel offline` to stop network access by the updater. This does not disable network tools you explicitly enable or npm downloads. Use `channel stable` to resume automatic updates. A first launch on stable can download a same-major update.

Run `node ~/.richui/launcher.mjs prune` to preview unused snapshots. Only after review use `prune <id>` with an exact listed ID. `prune --all` targets verified unused copies. Keep unverified backups and preserve `~/.richui/library`. Removing RichUI does not erase shared npm caches.

The 2.1.1 CLI reuses a versioned Antigravity source under `~/.local/share/richui-for-agents/antigravity/`. Keep it while the plugin is installed. Changed files are preserved.

After 2.1.1 is published, users of the 2.0.0 launcher must run `npx -y richui-for-agents@2.15.2 setup` once. Check `status` for build ID, file integrity and launcher state. If an ID contains `+`, switch back to a plain version with `rollback` before manually restoring a legacy launcher. Restart every agent before pruning. An open session may still depend on older files. Check custom host paths yourself. With HTTPS_PROXY set, the managed updater uses npm for registry metadata. The offline channel permits local pins only. Windows uses fixed npx installations.
