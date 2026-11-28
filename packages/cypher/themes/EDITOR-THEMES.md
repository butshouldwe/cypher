# Cypher editor & web skins

Generated from `themes/<id>/tokens.json` by `scripts/emit-editor-themes.mjs`.
Five Cypher themes, two formats each.

## `vscode/<id>.json` — VS Code color themes
Full editor + syntax token colors (comments italic, strings, keywords,
functions, types — mapped from each theme's `color.code.*`). Hermes Desktop
accepts VS Code themes (per FABLE-REMAINING §7). Install one by dropping it
into a VS Code theme extension's `themes/` or importing via the desktop
theme pipeline.

## `webui/<id>.css` — hermes-webui skins
`[data-skin='cypher-<id>']` blocks of CSS variables matching the webui skin
convention (bg/surface/text/accent/ok/warn/error + fonts + radius). Add the
CSS and set `data-skin="cypher-architect"` (etc.) on the root.

## Color conversion

VS Code gets `#rrggbbaa` for emitted `rgba()` colors so the editor can
apply the original transparency. Opaque-only fields (dashboard HSL
triplets and Rich terminal colors) composite `rgba()` over the source
palette's own `color.surface.canvas` in sRGB. Fractional channels are
preserved until the final hex or HSL encoding. Existing opaque hex values
are unchanged by this conversion. Emitters tokenize standalone color
values before serialization: CSS fields that retain transparency use
canonical `rgba(R, G, B, A)` with unrounded channels and normalized alpha.
Target-specific fallback mappings such as editor selections are unchanged.

All six emitters check the token contract before rendering. Standalone
color conversions reject unparseable colors, and generated output containing
`NaN`, `Infinity`, `-Infinity`, `undefined`, or `[object` is rejected.
The Quality job runs all six emitters, applies the repository formatter,
and rejects drift from committed output.

## ⚑ Honest flag
These are **generated, not verified against a live install** — hermes-webui
and Hermes Desktop aren't present on the build box, and hermes-workspace
(github.com/outsourc-e/hermes-workspace) isn't cloned yet ("installing it
later"). The VS Code JSON is a standard, well-specified format so those
should load cleanly; the webui CSS variable names follow the documented
11-skin convention but may need remapping to the exact webui token names
once you can diff against the real skins. When you install the surfaces,
point me at one real skin file each and I'll make these exact.

TUI skins (the 5 Hermes CLI skins) shipped earlier in §1 and ARE
engine-validated — see `themes/hermes/*.yaml`.
