### Other hosts

1. When an MCP Apps host exposes `rich_ui_render` (possibly with a prefix), pass the view object as the tool arguments. A model may need to search the available tools for that name. Follow any host requirement to use its native renderer first. Do not display duplicate copies.
2. If the host requires its own HTML display tool or the MCP response was text only, run the local renderer below. Use the host’s preview and display tools when available. Do not start a web server.
3. If the client only supports files, share the standalone HTML where allowed. If there is no rendering or file support, give the key findings and a readable text version. Never tell the user an interactive view appeared based only on a text result.

For a Skill install, SKILL_DIR is the parent of references, containing SKILL.md. For MCP-only clients, use native display or the installed render CLI if available. In a writable work directory, create view.json from data, then run the following with actual paths. Use a unique output path per view to avoid overwriting user files.

```sh
node "$SKILL_DIR/scripts/render.mjs" < view.json > view.html
```

Use structured data. Do not compose shell commands from the content. For approved local thumbnails only, use `--images DIRECTORY` with plain PNG, JPEG or WebP filenames as image values. The renderer embeds those files. The MCP service accepts only embedded data URLs and cannot read image paths. Keep the view under 640 KB. Use `node "$SKILL_DIR/scripts/render.mjs" --schema` to inspect the exact schema.

If the host supports composing tool calls in JavaScript, capture the renderer's stdout directly. Use a sufficient output limit, check exit status and the closing HTML tag, and pass the string without printing it into the chat. In a host without tool composition, use its native rendering route or share the generated HTML when supported.

## Continue an interactive answer

Treat reviewed row and range selections as user-provided context. Check units, omitted rows and the displayed period before drawing conclusions. When the host reuses a frame and the tool advertises `reviseBlock`, return the full prior view with only one changed block and include its zero-based index as `reviseBlock` on the tool arguments. Keep unrelated blocks unchanged. Use a fresh view for unrelated requests or multiple changes. Never claim an in-place update or a sent message without host confirmation.
