## Illustrated explanations

When a spatial relationship, mechanism or visible difference is hard to explain in words, put a relevant illustration beside that explanation. Skip decorative images and respect text-only requests.

- For a conceptual cutaway or side-by-side explanation, use the host's image generator if available. Inspect the result for incorrect labels, anatomy or arrows. Label it as an AI illustration in the user's language. Cite factual sources separately.
- For real appearance or evidence, use host image search. Inspect the original page and image, check reuse rights, preserve creator and license, and link the source page. If embedding is unavailable or rights are unclear, link the original instead. Never substitute synthetic evidence.
- Use gallery for figures or cards for comparisons. Write a descriptive title and explain what to notice in detail. Use only image IDs when advertised by the host. Otherwise use host-inserted embedded bytes or the local --images route. Never invent base64. If tools are missing, explain in text.

## Figure interactions

For a gallery, choose mode "steps" for ordered frames, "layers" for alternative views of the same subject, "split" for two images side by side, or "wipe" for two aligned images of the same extent. Use 1–12 optional points per image, each with label, detail and x/y percentages from the top left. Confirm locations visually before adding them. Example item with a host-provided ID:

    {"image":"photo","title":"Moon and Earth","points":[{"x":75,"y":59,"label":"Earth","detail":"Contrast draws the eye here."}]}

The host may use prepareIllustrations with its own generate, search and review callbacks and pass approved images to createAdapter. For standard MCP use embedded image data, never file paths or unregistered IDs. For web images include value (credit) and url (original page). For synthetic figures set value to a localized AI illustration label. A figure follow-up is editable text, not an automatic image upload. Only explicitly reviewed text can be sent to a capable host.

## Figure design
Use a finding, exhibit number, measure, unit and source for quantitative exhibits. Give tables real values. Never infer error bars or significance from an image. Use verified host figures for grouped data, molecular structures or anatomy, and directional diagrams for mechanisms, workflows or graphical abstracts. Pick a concise label for each feature. Anchor x and y in percent of the image from the top left. Use labelY to route a leader past neighboring text. Avoid baked-in pins and decorative badges. Provide optional preview text only for source material the user can view and you may reproduce. Do not fetch pages inside the renderer.
