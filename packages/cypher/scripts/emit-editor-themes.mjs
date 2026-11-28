/*
 * Cypher tokens → editor/web skins (FABLE-REMAINING §7-8). Two outputs per
 * theme, both from the same tokens.json:
 *   themes/vscode/<id>.json  — VS Code color theme (Hermes Desktop accepts these)
 *   themes/webui/<id>.css    — [data-skin='cypher-<id>'] CSS-variable skin (hermes-webui)
 * Generated, NOT verified against a live install (webui/desktop not present
 * on this box). Regenerate: node scripts/emit-editor-themes.mjs
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  alphaHex,
  canonicalColor,
  hexToRgb,
  validateEmitterInputs,
  writeGenerated,
} from './lib/theme-emitter-output.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['core', 'cypher', 'architect', 'hermes', 'teaching'];
await validateEmitterInputs(root);
await mkdir(join(root, 'themes/vscode'), { recursive: true });
await mkdir(join(root, 'themes/webui'), { recursive: true });

const isDark = (t) => {
  const [r, g, b] = hexToRgb(t.color.surface.canvas);
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
};

for (const id of ids) {
  const t = JSON.parse(await readFile(join(root, 'themes', id, 'tokens.json'), 'utf8'));
  const c = t.color;
  const dark = isDark(t);

  // ——— VS Code color theme ———
  const vscode = {
    name: `Cypher — ${t.name}`,
    type: dark ? 'dark' : 'light',
    colors: {
      'editor.background': c.surface.canvas,
      'editor.foreground': c.ink.default,
      'editorLineNumber.foreground': c.ink.faint,
      'editorCursor.foreground': c.accent.default,
      'editor.selectionBackground': c.accent.soft.startsWith('#')
        ? c.accent.soft
        : c.surface.pressed,
      'editor.lineHighlightBackground': c.surface.paper,
      'editorWhitespace.foreground': alphaHex(c.line.grid),
      'sideBar.background': c.surface.paper,
      'sideBar.foreground': c.ink.soft,
      'activityBar.background': c.surface.pressed,
      'activityBar.foreground': c.accent.default,
      'statusBar.background': c.accent.default,
      'statusBar.foreground': c.accent.on,
      'titleBar.activeBackground': c.surface.paper,
      'titleBar.activeForeground': c.ink.default,
      'tab.activeBackground': c.surface.canvas,
      'tab.activeForeground': c.ink.default,
      'tab.inactiveBackground': c.surface.paper,
      'panel.background': c.surface.paper,
      'terminal.background': c.code.bg,
      'terminal.foreground': c.code.fg,
      'button.background': c.accent.default,
      'button.foreground': c.accent.on,
      focusBorder: c.accent.default,
      'list.activeSelectionBackground': c.surface.pressed,
      'list.hoverBackground': c.surface.paper,
    },
    tokenColors: [
      { scope: ['comment'], settings: { foreground: c.code.comment, fontStyle: 'italic' } },
      { scope: ['string'], settings: { foreground: c.code.string } },
      {
        scope: ['keyword', 'storage.type', 'storage.modifier'],
        settings: { foreground: c.code.keyword },
      },
      {
        scope: ['constant.numeric', 'constant.language'],
        settings: { foreground: c.code.constant },
      },
      { scope: ['entity.name.function', 'support.function'], settings: { foreground: c.code.fn } },
      { scope: ['variable', 'support.variable'], settings: { foreground: c.code.symbol } },
      { scope: ['entity.name.tag'], settings: { foreground: c.code.key } },
      {
        scope: ['entity.name.type', 'support.type', 'support.class'],
        settings: { foreground: c.code.keyword },
      },
    ],
  };
  await writeGenerated(join(root, 'themes/vscode', `${id}.json`), JSON.stringify(vscode, null, 2));

  // ——— hermes-webui CSS skin (data-skin) ———
  const css = `/* Cypher — ${t.name}. Generated from themes/${id}/tokens.json. */
[data-skin='cypher-${id}'] {
  color-scheme: ${dark ? 'dark' : 'light'};
  --bg: ${c.surface.canvas};
  --bg-elevated: ${c.surface.paperRaised};
  --surface: ${c.surface.paper};
  --border: ${canonicalColor(c.line.default)};
  --text: ${c.ink.default};
  --text-muted: ${c.ink.muted};
  --text-faint: ${c.ink.faint};
  --accent: ${c.accent.default};
  --accent-hover: ${c.accent.deep};
  --on-accent: ${c.accent.on};
  --ok: ${c.state.affirm};
  --warn: ${c.status.proposed};
  --error: ${c.state.flag};
  --font-sans: ${t.typography.families.body};
  --font-mono: ${t.typography.families.mono};
  --radius: ${t.radius.control};
}
`;
  await writeGenerated(join(root, 'themes/webui', `${id}.css`), css);
  console.log(`emitted vscode/${id}.json + webui/${id}.css`);
}
