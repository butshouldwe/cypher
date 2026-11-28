/*
 * Cypher tokens → Hermes TUI skins (FABLE-REMAINING-BUILD §1).
 * themes/<id>/tokens.json → themes/hermes/<skin>.yaml per the schema in
 * hermes_cli/skin_engine.py. Committed output; regenerate after token edits.
 *
 * TUI reality check: skins render on the user's terminal background
 * (usually dark). Light paper themes therefore invert — their paper tones
 * become the text, their accent stays the accent. Rich needs hex, so rgba
 * line colors never map directly.
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { opaqueHex, validateEmitterInputs, writeGenerated } from './lib/theme-emitter-output.mjs';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(pkgRoot, 'themes/hermes');

/** Per-skin identity: which theme feeds it, and its voice. */
const SKINS = [
  {
    skin: 'butshouldwe',
    theme: 'core',
    description: 'butshouldwe Core — warm paper, black ink, evidence-blue',
    mode: 'light',
    spinner: {
      waiting_faces: ['(?)', '(·)', '(‥)'],
      thinking_faces: ['(?)', '(!)', '(¿)', '(·)'],
      thinking_verbs: [
        'weighing evidence',
        'pressure-testing',
        'asking the question',
        'checking sources',
        'hearing the counterargument',
        'filing the entry',
      ],
      wings: [
        ['⟪?', '?⟫'],
        ['⟪·', '·⟫'],
      ],
    },
    branding: {
      agent_name: 'butshouldwe?',
      welcome: 'Technology moves fast. The question is whether it should.',
      goodbye: 'The ledger stays open. ?',
      response_label: ' ? butshouldwe ',
      prompt_symbol: '?',
      help_header: 'but should we? — Commands',
    },
    tool_prefix: '┊',
  },
  {
    skin: 'cypher',
    theme: 'cypher',
    description: 'Cypher — battle ledger, dark and disciplined',
    mode: 'dark',
    spinner: {
      waiting_faces: ['(▮)', '(▯)', '(▪)'],
      thinking_faces: ['(▮)', '(▯)', '(⌁)', '(≡)'],
      thinking_verbs: [
        'scoring the bout',
        'counting reps',
        'reading the ledger',
        'calling the round',
        'weighing in',
        'ringing the bell',
      ],
      wings: [
        ['⟪▮', '▮⟫'],
        ['⟪≡', '≡⟫'],
      ],
    },
    branding: {
      agent_name: 'Cypher',
      welcome: 'Clean reps. Evidence beats vibes.',
      goodbye: 'Bell to bell. ▮',
      response_label: ' ▮ cypher ',
      prompt_symbol: '▸',
      help_header: '▮ Cypher — Commands',
    },
    tool_prefix: '│',
  },
  {
    skin: 'hermes-agent',
    theme: 'hermes',
    description: 'Hermes Agent — mythic messenger, night-indigo and bronze',
    mode: 'dark',
    spinner: {
      waiting_faces: ['(⚕)', '(∿)', '(➳)'],
      thinking_faces: ['(⚕)', '(∿)', '(➳)', '(≋)'],
      thinking_verbs: [
        'routing',
        'dispatching',
        'crossing boundaries',
        'carrying word',
        'taking flight',
        'reading the winds',
      ],
      wings: [
        ['⟨⟜', '⟝⟩'],
        ['⟨∿', '∿⟩'],
      ],
    },
    branding: {
      agent_name: 'Hermes Agent',
      welcome: 'The messenger is at your desk. Where to?',
      goodbye: 'Swift roads. ⚕',
      response_label: ' ⚕ hermes ',
      prompt_symbol: '❯',
      help_header: '⚕ Messenger Protocol — Commands',
    },
    tool_prefix: '┊',
  },
  {
    skin: 'architect',
    theme: 'architect',
    description: 'Architect — signal hierarchy, operations-room glass',
    mode: 'dark',
    spinner: {
      waiting_faces: ['(▣)', '(◉)', '(◫)'],
      thinking_faces: ['(▣)', '(◉)', '(⌖)', '(⌗)'],
      thinking_verbs: [
        'tracing signals',
        'probing the topology',
        'reading the instruments',
        'plotting the route',
        'checking the panel',
        'earning the hue',
      ],
      wings: [
        ['⟪▣', '▣⟫'],
        ['⟪⌖', '⌖⟫'],
      ],
    },
    branding: {
      agent_name: 'Architect',
      welcome: 'Operations room live. Every hue earns its place.',
      goodbye: 'Signals quiet. ▣',
      response_label: ' ▣ architect ',
      prompt_symbol: '»',
      help_header: '▣ Signal Hierarchy — Commands',
    },
    tool_prefix: '╎',
  },
  {
    skin: 'teaching',
    theme: 'teaching',
    description: 'Teaching — clearroom, generous clarity',
    mode: 'light',
    spinner: {
      waiting_faces: ['(✎)', '(…)', '(☞)'],
      thinking_faces: ['(✎)', '(☞)', '(✓)', '(…)'],
      thinking_verbs: [
        'laying it out',
        'walking through it',
        'drawing the steps',
        'making it plain',
        'checking understanding',
        'starting from the top',
      ],
      wings: [
        ['⟪✎', '✎⟫'],
        ['⟪→', '→⟫'],
      ],
    },
    branding: {
      agent_name: 'Teaching',
      welcome: 'One step at a time. Nothing rushes the learner.',
      goodbye: 'Well learned. ✓',
      response_label: ' ✎ teaching ',
      prompt_symbol: '→',
      help_header: '✎ Clearroom — Commands',
    },
    tool_prefix: '┆',
  },
];

function colorsFor(tokens, mode) {
  const c = tokens.color;
  if (mode === 'dark') {
    // Dark themes map directly: their surfaces/inks are terminal-friendly.
    return {
      banner_border: c.accent.default,
      banner_title: c.ink.default,
      banner_accent: c.accent.deep,
      banner_dim: c.ink.faint,
      banner_text: c.ink.soft,
      ui_accent: c.accent.default,
      ui_label: c.accent.deep,
      ui_ok: c.state.affirm,
      ui_error: c.state.flag,
      ui_warn: c.status.proposed,
      prompt: c.ink.default,
      input_rule: c.accent.default,
      response_border: c.accent.default,
      status_bar_bg: c.surface.pressed,
      status_bar_text: c.ink.soft,
      status_bar_strong: c.accent.deep,
      status_bar_dim: c.ink.faint,
      status_bar_good: c.state.affirm,
      status_bar_warn: c.status.proposed,
      status_bar_bad: c.state.flag,
      status_bar_critical: c.state.flag,
      session_label: c.accent.deep,
      session_border: c.ink.faint,
      selection_bg: c.surface.paperRaised,
      completion_menu_bg: c.surface.pressed,
      completion_menu_current_bg: c.surface.paperRaised,
      completion_menu_meta_bg: c.surface.pressed,
      completion_menu_meta_current_bg: c.surface.paperRaised,
    };
  }
  // Light paper themes invert for the terminal: paper tones become the ink.
  const lineStrong = opaqueHex(c.line.strong, c.surface.canvas);
  return {
    banner_border: c.accent.default,
    banner_title: c.surface.paperRaised,
    banner_accent: c.accent.soft.startsWith('#') ? c.accent.soft : c.surface.paper,
    banner_dim: lineStrong,
    banner_text: c.surface.paper,
    ui_accent: c.accent.default,
    ui_label: lineStrong,
    ui_ok: c.state.affirm,
    ui_error: c.state.flag,
    ui_warn: c.status.proposed,
    prompt: c.surface.paper,
    input_rule: c.accent.default,
    response_border: c.accent.default,
    status_bar_bg: c.ink.default,
    status_bar_text: c.surface.paper,
    status_bar_strong: c.surface.paperRaised,
    status_bar_dim: lineStrong,
    status_bar_good: c.state.affirm,
    status_bar_warn: c.status.proposed,
    status_bar_bad: c.state.flag,
    status_bar_critical: c.state.flag,
    session_label: lineStrong,
    session_border: c.ink.muted,
    selection_bg: c.ink.soft,
    completion_menu_bg: c.ink.default,
    completion_menu_current_bg: c.ink.soft,
    completion_menu_meta_bg: c.ink.default,
    completion_menu_meta_current_bg: c.ink.soft,
  };
}

function toYaml(value, indent = 0) {
  const pad = '  '.repeat(indent);
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        Array.isArray(item)
          ? `${pad}- [${item.map((x) => JSON.stringify(x)).join(', ')}]`
          : `${pad}- ${JSON.stringify(item)}`,
      )
      .join('\n');
  }
  return Object.entries(value)
    .map(([key, val]) =>
      typeof val === 'object'
        ? `${pad}${key}:\n${toYaml(val, indent + 1)}`
        : `${pad}${key}: ${JSON.stringify(val)}`,
    )
    .join('\n');
}

await validateEmitterInputs(pkgRoot);
await mkdir(OUT_DIR, { recursive: true });
for (const entry of SKINS) {
  const tokens = JSON.parse(
    await readFile(join(pkgRoot, 'themes', entry.theme, 'tokens.json'), 'utf8'),
  );
  const doc = {
    name: entry.skin,
    description: entry.description,
    colors: colorsFor(tokens, entry.mode),
    spinner: entry.spinner,
    branding: entry.branding,
    tool_prefix: entry.tool_prefix,
  };
  const header = `# Generated from packages/cypher/themes/${entry.theme}/tokens.json — do not edit by hand.\n# Regenerate: node scripts/emit-hermes-skins.mjs · Install: cp themes/hermes/*.yaml ~/.hermes/skins/\n`;
  await writeGenerated(join(OUT_DIR, `${entry.skin}.yaml`), `${header}${toYaml(doc)}\n`);
  console.log(`emitted ${entry.skin}.yaml ← ${entry.theme}`);
}
