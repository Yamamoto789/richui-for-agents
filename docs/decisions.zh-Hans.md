# 决策比较与版本管理

[查询与汇入报价](comparison.zh-Hans.md)

**[将既有安装切换至自动更新](migrate.zh-Hans.md)**

## 如何比较

可开启[五种互动示范](https://yamamoto789.github.io/richui-for-agents/#zh-Hans-decision)，或离线汇入[范例 JSON](../examples/decision.zh-Hans.json)。每个决策区块支援 1 至 6 项数值指标和最多 60 个方案。标签需含单位，价格与距离用 min，评分与面积用 max。数值顺序须与指标一致。筛选包含边界值。点星号收藏至少两个方案后可展开比较表，收藏只保留在当前画面。座标显示相对位置，来源连结由使用者点选开启。

每项指标以原始候选的最小与最大值换算为 0 至 100 分，min 反向计分，再按相对权重取平均。权重预设 50，可设为 0 至 100 的整数。筛选不改变计分范围，无差异或权重为零的栏位不计，全部无效时不显示分数。平手保留输入顺序。金融范例为模拟数据，权重代表个人偏好，无法预测报酬。

饭店须核对日期、房型与取消条件，商品须核对型号、状态与送货地点。标示未含费用、时间及来源范围。币别不同或费用不明时分开比较。[独立商品与旅宿原型](../examples/compare.html) 可合并模拟的美元报价。通用决策元件会保留各笔独立方案。

## 选用数据来源

启动时加上 `--offers` 可用 `rich_ui_offers`。短效凭据透过宿主的安全环境变数提供，请勿贴入对话。查询直接送往选定供应商。目前仅用模拟回应测试，实际使用须有供应商授权和有效凭据并遵守条款。

- [eBay Browse](https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/search) 使用 RICHUI_EBAY_TOKEN 和 {"source":"ebay","query":"headphones"}。一口价不含税及运费。
- [Amadeus Hotel Search](https://developers.amadeus.com/self-service/category/hotels/api-doc/hotel-search/api-reference) 使用 RICHUI_AMADEUS_TOKEN 和 {"source":"amadeus","hotelIds":"XXXXXXXX","checkIn":"2027-03-12","checkOut":"2027-03-14"}。请换成实际饭店 ID 和日期。两名成人，美元报价，须核对税费和条款。

每次只查一个来源，没有订房、付款或下单功能。其他来源可直接提供符合规格的决策 JSON。加上 `--management` 可开启唯读的 `rich_ui_status` 和 `rich_ui_check_update`，后者会连到 npm。预设 stdio 只提供渲染工具。

## macOS / Linux / Windows 受管理安装

PATH 需有 Node 20 以上版本和 npm。执行一次 setup，在各个 stdio 客户端填入命令 `node`，将输出的 launcher 绝对路径和 `serve` 分成两个参数，选用旗标接在后面。重新启动客户端。多个宿主可共用同一入口。既有固定路径、MCPB、外挂及 Skill 副本不会自行迁移。

**Windows** · 托管更新需要位于本地 NTFS 或 ReFS 磁盘的用户目录。目录联接点无需开发人员模式。其他磁盘可用固定版本的 npx。请注册带有 `serve` 参数的启动器，以便切换版本中断后恢复。切换时避免直接读取 `current`。如果组织禁用 PowerShell 或 WMI，部分残留锁可能无法自动解除。

请先关闭 Claude Desktop。安装向导会检查普通版的漫游设置和 `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude` 下的商店版设置。若找到多份设置，请手动确认生效的位置。清理前先执行不带参数的 `prune` 检查受保护版本。

```sh
npx -y richui-for-agents@2.15.1 setup
node ~/.richui/launcher.mjs status
node ~/.richui/launcher.mjs doctor
node ~/.richui/launcher.mjs check-update
```

```json
{"mcpServers":{"rich-ui":{"command":"node","args":["/absolute/home/.richui/launcher.mjs","serve"]}}}
```

以下指令接在 `node ~/.richui/launcher.mjs` 后面。

- `channel stable` 为受管理安装的预设值。启动 serve 时最多每 24 小时背景查询一次 npm，同一主版本的更新在下次启动生效。查询会传送套件资讯请求。离线仍使用原版。
- `channel notify` 只检查并在标准错误输出提示。`channel pinned` 停止自动检查。`pin 2.0.0` 指定已发布版本。
- `update --all` 或 `update` 只更新共用安装，不改写其他宿主设定。npm 校验完整性，停用安装脚本，MCP 测试失败时不切换。`rollback` 切回前一个已安装版本并固定。旧版备份保留在本机。
- `link-skill` 在 ~/.agents/skills 的目标空缺时建立共用连结，保留既有副本。受管理的 Skill 跟随启用版本，已快取的宿主需要重新启动。
- `status` 显示受管理版本，并尝试辨识 Claude Code、macOS 和 Windows 的 Claude Desktop 及 Codex 的本机注册。`doctor` 测试受管理服务。`uninstall` 解除启动器与受管理的 Skill 连结，保留备份与设定。客户端项目需另行移除。
