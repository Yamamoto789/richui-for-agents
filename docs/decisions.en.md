# Decisions and managed updates

[Compare live or supplied offers](comparison.en.md)

**[Migrate an existing installation to automatic updates](migrate.en.md)**

## Comparing options

Open [five interactive examples](https://yamamoto789.github.io/richui-for-agents/#en-decision) or import [the sample JSON](../examples/decision.en.json) offline. Each decision block uses 1–6 numeric criteria and up to 60 options. Put units in the label. Use min for cost or distance and max for rating or area. Metrics must follow criterion order. The limits are inclusive. Save two results with ★ to open their comparison table. Saved choices last for this view only. Coordinates show relative positions. Source links open on demand.

A score of 100 corresponds to the best observed value on every active criterion. Each metric is normalized from its original minimum to maximum, reversed for min, then averaged with relative weights (default 50, allowed 0–100). Filtering preserves the original ranges. Constant criteria and zero weights do not count. With no active weight the score is absent. Ties retain input order. Data in the financial example are fictional. Weights express preferences and imply no return forecast.

For comparable results use matching dates, room and cancellation terms, or matching product variant, condition and shipping destination. Mark missing charges, timestamp and coverage. Keep different currencies and unknown costs separate. [The separate shopping and hotel prototype](../examples/compare.html) groups simulated USD quotes. The generic component keeps each option distinct.

## Optional data sources

Start the server with `--offers` to expose `rich_ui_offers`. Supply short-lived bearer tokens through your host's secret environment. Never put them in a prompt. Queries go directly to the selected provider. This integration has fixture tests only. Live access depends on approval, token validity and provider terms.

- [eBay Browse](https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/search) uses RICHUI_EBAY_TOKEN and {"source":"ebay","query":"headphones"}. Fixed prices exclude shipping and taxes.
- [Amadeus Hotel Search](https://developers.amadeus.com/self-service/category/hotels/api-doc/hotel-search/api-reference) uses RICHUI_AMADEUS_TOKEN and {"source":"amadeus","hotelIds":"XXXXXXXX","checkIn":"2027-03-12","checkOut":"2027-03-14"}. Replace the example ID and dates. Two adults, USD quotes, verify fees and terms.

These searches are separate and limited. No booking, payment or order. Other sources can supply validated decision JSON directly. Use `--management` for read-only `rich_ui_status` and `rich_ui_check_update`. The latter contacts npm. Default stdio exposes only the renderer.

## Managed installation on macOS / Linux / Windows

Node 20+ and npm must be on PATH. Run setup once. Configure a stdio client with command `node` and the absolute launcher path printed by setup followed by `serve` as two arguments. Optional flags follow serve. Restart the client. Use the same launcher in each managed host. Existing fixed commands, imported MCPB files, plugins and Skill copies are independent and will not migrate automatically.

**Windows** · Use a local NTFS or ReFS home folder for managed updates. Directory junctions require no Developer Mode. On other drives use the pinned npx server. Register the launcher with `serve` so it can recover after an interrupted switch. Avoid direct paths through `current` during an upgrade. Restricted PowerShell or WMI may prevent stale lock recovery.

Close Claude Desktop before installing. The wizard checks both the classic roaming profile and Store profiles under `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude`. If several profiles exist, choose the active one manually. Run `prune` without arguments to review protected builds first.

```sh
npx -y richui-for-agents@2.13.0 setup
node ~/.richui/launcher.mjs status
node ~/.richui/launcher.mjs doctor
node ~/.richui/launcher.mjs check-update
```

```json
{"mcpServers":{"rich-ui":{"command":"node","args":["/absolute/home/.richui/launcher.mjs","serve"]}}}
```

Use the commands below after `node ~/.richui/launcher.mjs`.

- `channel stable` is the managed default. Starting serve checks npm at most once per 24 hours in the background and stages same-major upgrades for the next start. Update checks send package metadata requests. The launcher keeps serving the installed version offline.
- `channel notify` checks and reports on stderr without installing. `channel pinned` stops automatic checks. `pin 2.0.0` selects an exact published version.
- `update --all` or `update` updates the shared installation only. No host configuration is rewritten. npm verifies integrity with lifecycle scripts disabled. A failed MCP test prevents activation. `rollback` switches to the previous installed version and pins it. Keep backups locally.
- `link-skill` creates a shared Skill link under ~/.agents/skills when the destination is free. Existing copies remain untouched. A managed Skill follows the active server. Restart clients that cache skills.
- `status` reports the managed version and best-effort local registrations for Claude Code, Claude Desktop on macOS and Windows and Codex. `doctor` tests the managed server. `uninstall` detaches the launcher and managed Skill link, keeping backups and configuration. Remove client entries separately.
