# @cypher/tokens

The DTCG 2025.10 source for Cypher's 24 themes, and the Terrazzo build that writes Cypher's
theme files from it.

## Files

- `src/themes/<id>.tokens.json` holds one DTCG file per theme.
- `src/cypher.resolver.json` is the resolver. Its `theme` modifier has one context per
  theme, and its `mode` modifier has one context per mode. The `theme` modifier's
  `com.butshouldwe.cypher` extension lists each theme's modes. Every theme has one mode,
  `default`, today.
- `terrazzo.config.ts` and `plugins/` are the build.
- `scripts/convert-legacy.mjs` converts Cypher's theme files into this source. It wrote the
  first source and has been rerun each time a conversion rule changed. The round-trip test
  runs it too.
- `scripts/check-generated.mjs` is the drift check.

## Build

`pnpm -C packages/tokens build` writes two outputs:

- `packages/cypher/themes/<id>/tokens.json` from each theme's first mode. Each file keeps
  the bytes of the file it replaced. `themes/schema.md` and `check:theme-tokens` stay its
  contract.
- `dist/resolved/<id>.<mode>.json` for every theme and mode. It maps every token path to a
  plain value. An alias takes the value of the token it names. A color is `#rrggbb`, or
  `#rrggbbaa` when it is translucent. Any other token's value is its DTCG `$value` when
  that is a JSON string or number, and its CSS text otherwise. So a `number` or
  `fontWeight` is a JSON number such as `1.5`, while a `dimension`, `duration`,
  `cubicBezier` or `fontFamily` is a string such as `"16px"`.

Edit the source here, run the build, and commit the regenerated theme files. Never edit
`packages/cypher/themes/<id>/tokens.json` by hand.

`node packages/tokens/scripts/check-generated.mjs` rebuilds into a scratch folder. It exits
non-zero and names the file when a committed theme file differs from the rebuild. It is the
only authority on the bytes of those files. The repository formatter ignores them, because
its line width counts display columns where the build counts characters.

## Token shape

Each value in a Cypher theme file is one token at the same path. An array becomes a group
keyed `0`, `1`, `2` and so on.

CSS text is read as CSS tokens, with `@csstools/css-tokenizer`, the tokenizer the theme
contract checker uses, so whitespace and comments between tokens do not count. A reference
is a `var` function in any letter case that holds one name, such as `var(--cy-ink)` or
`VAR( --cy-ink )`. Text inside a CSS string is never a reference.

The Type column of `themes/schema.md`, the field path and the value decide the DTCG type.
The field path decides `fontFamily` and `fontWeight`:

- A color field holds `$type: "color"` and an sRGB color object.
- A `number` field holds `$type: "number"`. Cypher's theme file writes it as a JSON number.
- A whole reference becomes an alias such as `{color.ink.default}`. The build writes it
  back as the `var()` that Cypher's theme token map gives that path, so `var( --cy-ink )`
  comes back as `var(--cy-ink)`.
- A CSS field whose whole text is one value of a DTCG type holds that type and the
  structured `$value` DTCG defines for it. Cypher's theme file writes it back as CSS text.
  - One `px` or `rem` dimension token is a `dimension`, such as
    `{ "value": 16, "unit": "px" }`.
  - One `ms` or `s` dimension token is a `duration`, such as
    `{ "value": 120, "unit": "ms" }`.
  - A `cubic-bezier()` of four numbers is a `cubicBezier`, `[a, b, c, d]`.
  - One number token, such as `1.5`, `+1` or `1e2`, is a `number`. In a
    `typography.scale.*.weight` field it is a `fontWeight`. A signed zero is `0`.
  - A font stack in `typography.families.*`, `logo.font` or a `fontFamily` field is a
    `fontFamily`, the list of its names. Only a comma outside a string separates two names,
    and a quoted name's escapes are decoded.
- Any other CSS value has no DTCG type. That covers `clamp()`, `calc()`, shadow lists,
  gradients, percentages, `em` and `ch` lengths, and any text that holds more than one
  value. Its `$value` is its CSS text with each reference replaced by the plain value of
  the token it names. DTCG's composite types (shadow, border, transition, gradient,
  typography) are not used.
- A prose field holds its string as `$value`.

A token keeps its CSS text under `$extensions["com.butshouldwe.cypher"].css` only when that
text cannot be rebuilt exactly from its `$value`. An untyped CSS value always keeps it. The
build writes a translucent color as `rgba(r, g, b, a)`, so an `rgba()` color keeps it only
when its spacing or digits differ, as in `rgba(28,26,21,0.04)`. A font stack keeps it when
its quoting differs from the build's, which single-quotes every name except a generic
family such as `serif` and escapes a `'`, `\` or line break in a name. A length, a time, a
cubic-bezier or a numeral keeps it when its spelling differs from the build's, as in `1e2`,
`+1` or `-0px`. A hex color keeps none.

The build fails when a token's CSS text and its `$value` disagree, when that CSS text does
not tokenize without errors, or when a color's `hex` disagrees with its components.

Two `legacyJson` hints under the same extension keep the layout of Cypher's files. On the
root group, `escapeNonAscii` says whether non-ASCII characters are written as `\u` escapes.
On any other group, `inline` keeps that object on one line.

## Token count

The 24 theme files hold 3,716 token leaves.

A token leaf is one JSON string or number in a `packages/cypher/themes/<id>/tokens.json`
file. Each array element counts once. The root `$schema` and `id` do not count, because
they name the file and its theme rather than a design value.

The converter writes one token per leaf. By DTCG type:

| Type          | Tokens | Keep CSS text |
| ------------- | -----: | ------------: |
| `color`       |    888 |            21 |
| `dimension`   |    624 |             0 |
| `number`      |    314 |             0 |
| `fontWeight`  |    168 |             0 |
| `duration`    |    120 |             0 |
| `cubicBezier` |     96 |             0 |
| `fontFamily`  |     96 |            64 |
| alias         |    216 |             0 |
| no type       |  1,194 |           574 |
| **Total**     |  3,716 |           659 |

Of the 1,194 tokens with no type, 574 are CSS values with no single DTCG type, and 620 are
prose.
