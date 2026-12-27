# Cypher theme token contract

Each `themes/<id>/tokens.json` is one theme. All 25 themes follow this contract.
Objects allow only their listed keys. Required keys apply wherever their
containing object appears. Counts below describe the original 24-theme
snapshot, not the current inventory.

## Density-scaled spacing

Use a single finite, non-negative length in `px`, `rem`, or `em` for
`space.stackTight`, `space.stack`, and `space.stackLoose`. `space.sectionBlock`
also accepts `clamp()` with exactly three arguments: a length in `px`, `rem`,
or `em`, a length in `vw`, and another length in `px`, `rem`, or `em`. Each
argument must be finite and non-negative, for example `clamp(48px, 7vw, 88px)`.
Other functions and bare numbers are not allowed in these tokens. Write `0px`
instead of `0`: multiplying a unitless number by the density factor still
produces a number, which CSS properties such as `gap` cannot use as a length.

## Color and references

The Fields table marks CSS-bearing strings as `CSS string`, `color`,
`color with rgba`, `color or reference`, `CSS string with embedded references`, or
`font family or reference`. Outside the composites described below, the
checker parses these as CSS component values, discards whitespace and comment
nodes, and uses decoded function and identifier names. Function names are
ASCII case-insensitive in those fields;
custom-property names are case-sensitive. It does not rewrite the input.
Other strings are not CSS: the checker does not interpret CSS syntax in
prose or metadata, but still rejects a backslash (`\`) or CSS comment
markers (`/*` or `*/`) in them.

Across 3,000 CSS strings in the 24 themes, the **nine observed function names**
(occurrences) are `clamp` (96), `color-mix` (14), `cubic-bezier` (96),
`linear-gradient` (10), `radial-gradient` (21), `repeating-linear-gradient`
(9), `repeating-radial-gradient` (2), `rgba` (487), and `var` (298).
The **nine observed non-trivia token types** (occurrences) are:

- `function-token` and `)-token`: 1,033 each, paired as function nodes.
- `comma-token`: 2,636; `dimension-token`: 2,049; `hash-token`: 762;
  `ident-token`: 617; `number-token`: 3,407; `percentage-token`: 87;
  `string-token`: 236.

Other functions and token types fail unless explicitly allowed below. An
unmatched function closer, non-function block, or CSS parse error also fails.
Outside the shadow and image fields below, the allowlists do not check the
complete grammar of every CSS property.

A **color** is a JSON string containing only literal lowercase `#rrggbb`,
with no surrounding trivia because emitters read the string directly. All
762 CSS hash tokens in the 24 themes use this spelling. The same spelling
is required for any hex token nested inside a CSS value, not for quoted
text or prose. The notes contain five lowercase six-digit mentions and 26
uppercase or eight-digit mentions; none is a CSS hash token.

**Color with rgba** also accepts comma-separated `rgba(r, g, b, a)` with
numeric channels. Only these six standalone slots have that type: `rgba()`
occurs in `color.line.grid` (24/24), `color.line.default` (19/24),
`color.line.strong` (19/24), `color.accent.soft` (16/24),
`interaction.stateHover` (24/24) and `interaction.statePress` (24/24).
Composite values may still contain `rgba()`; it occurs in `shadow.card`,
`shadow.cardHover`, `shadow.overlay`, `shadow.popover`, `shadow.raised`,
`shadow.rest` and `shadow.toast` (24/24 each) and `texture.image` (13/24).
This contract does not accept `rgb()`, `hsl()`/`hsla()`, or `oklch()`.
Whether to admit them remains an open decision.

### Composite values

Shadow layers and `texture.image` use the closed grammar below, not the full
CSS property grammars. They allow lowercase spellings only, with no escapes,
comments, math functions, vendor keywords, or other unlisted syntax.

- **Color:** lowercase `#rrggbb`, lowercase CSS Color 4 named colors,
  `transparent`, `currentcolor`, comma-separated `rgba(r, g, b, a)`, or
  `color-mix(in srgb, color, color)`. RGB channels are all numbers or all
  percentages; alpha can be either. A mix can nest colors and give each color
  an optional trailing weight from `0%` to `100%`. Both weights cannot be
  zero. A quoted name is not a color.
- **Shadow:** `none`, or a comma-separated list of layers. A layer has optional
  leading `inset`, then two offsets, optional nonnegative blur and optional
  spread, then one explicit color. There is no layer count limit.
- **Texture image:** `none`, or a comma-separated list of `linear-gradient`,
  `radial-gradient`, `repeating-linear-gradient` or `repeating-radial-gradient`
  calls. A linear prelude is optional: use a `deg` angle or `to` with one side
  or a horizontal and vertical side. A radial prelude is optional: use
  `circle` with an optional nonnegative radius, `ellipse` with an optional
  pair of nonnegative radii, or an implicit ellipse with that pair. These
  forms may be followed by `at` and a position; `at` also works without a
  shape or size. A position uses one or two coordinates: length-percentages
  or `left`, `right`, `top`, `bottom`, `center` on compatible axes. Each
  gradient has at least two color stops. A stop can have up to two trailing
  length-percentages, and adjacent stops can have one length-percentage hint
  between them.
- **Numbers and lengths:** numbers must be finite. Lengths are zero or use
  `px`, `rem`, or `em`. Length-percentages also allow `%`; only ellipse radii
  may use `%` in the radial size. Angles use `deg`.

Embedded `var(--cy-*)` references are checked in place against their same-theme
values, without rewriting authored values. In a composite, a reference can
supply a color, a length, channel components, or a shadow layer where those
components fit the grammar. The `shadow.color` channel list itself takes
three comma-separated numbers or three comma-separated percentages, not a
standalone color.

A **color or reference** also accepts a whole `var(--cy-*)` pointing at another
CSS token emitted from a field in the same theme. The reference-capable color
fields are listed separately below. Five of the diagram colors have their own
CSS properties; the export background is metadata. All seven slots use a
reference in 24/24 themes.

A **CSS string with embedded references** can use `var(--cy-*)` as part of
its value, not in place of the whole value. `shadow.focusRing` uses embedded
references in 24/24 themes and `texture.image` in 11/24. A **font family or
reference** is a font stack string or a whole `var(--cy-*)`; both diagram font
family slots use references in 24/24 themes. References must name another token
emitted from the same theme's fields. A reference takes exactly one identifier
beginning `--cy-` and no fallback.
A whole reference is a `var()` call with no other significant component.
`CSS string` fields do not allow `var()` at any depth.

## Compact text

`typography.scale.compact` is dense prose in the body face and soft ink.
Use static sizes in `rem` or `px` for `annotation`, `compact` and `body`.
The check compares them at a 16px root, as the contrast tests do. Compact
must be larger than annotation and smaller than body. If both sizes are
equal, use that same size for compact to preserve the theme's reading floor.
The original snapshot predates compact, so its observed counts are zero.

## Control typography

`typography.control` is optional and every field in it is optional. It lets a
theme set the type of four controls: Button, Badge, ToggleGroup and Label. The
emitter writes `--cy-control-font`, `--cy-control-weight`,
`--cy-control-weight-pressed`, `--cy-control-tracking` and `--cy-control-case`
in every theme block. An omitted field resets to `initial`, so a nested theme
does not inherit another theme's settings. Each control falls back to its
own typography: the mono family, its own weight and letter spacing, uppercase
where it uses it, and the heavier pressed weight of a ToggleGroup item.
`weightPressed` applies only to a pressed ToggleGroup item; without it a
pressed item keeps its own pressed weight even when `weight` is set. Size and
line height stay with each control. `case` must be `none`, `uppercase`,
`lowercase` or `capitalize`. `weight` and `weightPressed` must be a number
from 1 to 1000, `normal` or `bold`. `tracking` accepts `normal`, unitless zero,
or a signed length in `px`, `rem`, or `em`. `family` accepts a comma-separated
font stack or a whole `var(--cy-*)` reference to a font stack in the same theme.
No shipped theme sets these fields.

## Fields

This single unindented GFM table is the machine-readable source for field
paths, presence and types. `check:theme-tokens` parses it as a table and
requires five well-formed cells per row. It rejects piped paragraphs and
additional GFM tables rather than silently dropping displaced rows. Raw HTML
is not allowed anywhere in this document, including in the Fields table.
Use inline or fenced code for literal HTML examples. Dot notation
names an object key; `[]` names an array element. A count for an array
element or its properties counts elements, not files. All 24 themes use five
chart series colors. Two themes have one web font and 22 have two. Of those
46 font entries, 12 have one style and 34 have two.

| Key path | Presence | Type | Observed | Meaning |
| --- | --- | --- | --- | --- |
| `$schema` | Required | schema link | 24 | Relative link to this contract (`../schema.md`). |
| `id` | Required | theme ID | 24 | Machine identifier; matches the theme directory. |
| `name` | Required | string | 24 | Human-readable theme name. |
| `tier` | Optional | experimental tier | 14 | Experimental theme marker; omission means stable. |
| `physics` | Required | string | 24 | Metaphor that defines the theme's world. |
| `note` | Required | string | 24 | Design rationale and provenance. |
| `color` | Required | object | 24 | Semantic palette. |
| `color.surface` | Required | object | 24 | Surface and background roles. |
| `color.surface.canvas` | Required | color | 24 | Page background. |
| `color.surface.paper` | Required | color | 24 | Default content surface. |
| `color.surface.paperRaised` | Required | color | 24 | Raised content surface. |
| `color.surface.pressed` | Required | color | 24 | Pressed or recessed surface. |
| `color.ink` | Required | object | 24 | Text and foreground roles. |
| `color.ink.default` | Required | color | 24 | Primary ink. |
| `color.ink.soft` | Required | color | 24 | Secondary ink. |
| `color.ink.muted` | Required | color | 24 | De-emphasized ink. |
| `color.ink.faint` | Required | color | 24 | Quietest ink. |
| `color.line` | Required | object | 24 | Stroke and divider roles. |
| `color.line.default` | Required | color with rgba | 24 | Default border or divider. |
| `color.line.strong` | Required | color with rgba | 24 | Emphasized border or divider. |
| `color.line.grid` | Required | color with rgba | 24 | Subtle grid line. |
| `color.accent` | Required | object | 24 | Accent palette. |
| `color.accent.default` | Required | color | 24 | Primary accent. |
| `color.accent.deep` | Required | color | 24 | Stronger accent emphasis. |
| `color.accent.soft` | Required | color with rgba | 24 | Subtle accent wash. |
| `color.accent.on` | Required | color | 24 | Foreground on the primary accent. |
| `color.state` | Required | object | 24 | Feedback colors. |
| `color.state.flag` | Required | color | 24 | Flag or negative feedback. |
| `color.state.affirm` | Required | color | 24 | Affirmative feedback. |
| `color.status` | Required | object | 24 | Decision status colors. |
| `color.status.accepted` | Required | color | 24 | Accepted decision. |
| `color.status.proposed` | Required | color | 24 | Proposed decision. |
| `color.status.superseded` | Required | color | 24 | Superseded decision. |
| `color.status.rejected` | Required | color | 24 | Rejected decision. |
| `color.code` | Required | object | 24 | Code and syntax highlighting palette. |
| `color.code.bg` | Required | color | 24 | Code background. |
| `color.code.fg` | Required | color | 24 | Default code foreground. |
| `color.code.key` | Required | color | 24 | Property or mapping key. |
| `color.code.string` | Required | color | 24 | String literal. |
| `color.code.comment` | Required | color | 24 | Comment. |
| `color.code.keyword` | Required | color | 24 | Language keyword. |
| `color.code.symbol` | Required | color | 24 | Symbol or punctuation. |
| `color.code.constant` | Required | color | 24 | Constant. |
| `color.code.fn` | Required | color | 24 | Function name. |
| `typography` | Required | object | 24 | Font, loading, and type scale settings. |
| `typography.families` | Required | object | 24 | CSS font stacks by role. |
| `typography.families.display` | Required | CSS string | 24 | Display type font stack. |
| `typography.families.body` | Required | CSS string | 24 | Body type font stack. |
| `typography.families.mono` | Required | CSS string | 24 | Monospace font stack. |
| `typography.webFonts` | Required | array of 1 or 2 | 24 | Web font load manifest. |
| `typography.webFonts[]` | Required | object | 46 | One web font entry. |
| `typography.webFonts[].family` | Required | string | 46 | Web font family name. |
| `typography.webFonts[].styles` | Required | array of 1 or 2 | 46 | Styles to load for that family. |
| `typography.webFonts[].styles[]` | Required | string | 80 | Font style (observed `normal` or `italic`). |
| `typography.scale` | Required | object | 24 | Typographic roles and their four CSS settings. |
| `typography.scale.display` | Required | object | 24 | Type scale for hero and large display text. |
| `typography.scale.display.size` | Required | CSS string | 24 | Font size for hero and large display text. |
| `typography.scale.display.leading` | Required | CSS string | 24 | Line height for hero and large display text. |
| `typography.scale.display.tracking` | Required | CSS string | 24 | Letter spacing for hero and large display text. |
| `typography.scale.display.weight` | Required | CSS string | 24 | Font weight for hero and large display text. |
| `typography.scale.headline` | Required | object | 24 | Type scale for headings. |
| `typography.scale.headline.size` | Required | CSS string | 24 | Font size for headings. |
| `typography.scale.headline.leading` | Required | CSS string | 24 | Line height for headings. |
| `typography.scale.headline.tracking` | Required | CSS string | 24 | Letter spacing for headings. |
| `typography.scale.headline.weight` | Required | CSS string | 24 | Font weight for headings. |
| `typography.scale.title` | Required | object | 24 | Type scale for titles. |
| `typography.scale.title.size` | Required | CSS string | 24 | Font size for titles. |
| `typography.scale.title.leading` | Required | CSS string | 24 | Line height for titles. |
| `typography.scale.title.tracking` | Required | CSS string | 24 | Letter spacing for titles. |
| `typography.scale.title.weight` | Required | CSS string | 24 | Font weight for titles. |
| `typography.scale.body` | Required | object | 24 | Type scale for running text. |
| `typography.scale.body.size` | Required | CSS string | 24 | Font size for running text. |
| `typography.scale.body.leading` | Required | CSS string | 24 | Line height for running text. |
| `typography.scale.body.tracking` | Required | CSS string | 24 | Letter spacing for running text. |
| `typography.scale.body.weight` | Required | CSS string | 24 | Font weight for running text. |
| `typography.scale.compact` | Required | object | 0 | Type scale for dense prose. |
| `typography.scale.compact.size` | Required | CSS string | 0 | Font size for dense prose. |
| `typography.scale.compact.leading` | Required | CSS string | 0 | Line height for dense prose. |
| `typography.scale.compact.tracking` | Required | CSS string | 0 | Letter spacing for dense prose. |
| `typography.scale.compact.weight` | Required | CSS string | 0 | Font weight for dense prose. |
| `typography.scale.label` | Required | object | 24 | Type scale for labels. |
| `typography.scale.label.size` | Required | CSS string | 24 | Font size for labels. |
| `typography.scale.label.leading` | Required | CSS string | 24 | Line height for labels. |
| `typography.scale.label.tracking` | Required | CSS string | 24 | Letter spacing for labels. |
| `typography.scale.label.weight` | Required | CSS string | 24 | Font weight for labels. |
| `typography.scale.annotation` | Required | object | 24 | Type scale for annotations. |
| `typography.scale.annotation.size` | Required | CSS string | 24 | Font size for annotations. |
| `typography.scale.annotation.leading` | Required | CSS string | 24 | Line height for annotations. |
| `typography.scale.annotation.tracking` | Required | CSS string | 24 | Letter spacing for annotations. |
| `typography.scale.annotation.weight` | Required | CSS string | 24 | Font weight for annotations. |
| `typography.scale.meta` | Required | object | 24 | Type scale for metadata. |
| `typography.scale.meta.size` | Required | CSS string | 24 | Font size for metadata. |
| `typography.scale.meta.leading` | Required | CSS string | 24 | Line height for metadata. |
| `typography.scale.meta.tracking` | Required | CSS string | 24 | Letter spacing for metadata. |
| `typography.scale.meta.weight` | Required | CSS string | 24 | Font weight for metadata. |
| `typography.control` | Optional | object | 0 | Opt-in typography for Button, Badge, ToggleGroup and Label. |
| `typography.control.family` | Optional | font family or reference | 0 | Font stack or font token for the four controls. |
| `typography.control.weight` | Optional | CSS string | 0 | Font weight for the four controls at rest. |
| `typography.control.weightPressed` | Optional | CSS string | 0 | Font weight for a pressed ToggleGroup item. |
| `typography.control.tracking` | Optional | CSS string | 0 | Letter spacing for the four controls. |
| `typography.control.case` | Optional | CSS string | 0 | Text transform for the four controls. |
| `space` | Required | object | 24 | Layout spacing and line measures. |
| `space.pageInline` | Required | CSS string | 24 | Horizontal page gutter. |
| `space.sectionBlock` | Required | CSS string | 24 | Vertical section gutter. |
| `space.pageMax` | Required | CSS string | 24 | Maximum page width. |
| `space.measure` | Required | CSS string | 24 | Default text line measure. |
| `space.measureEssay` | Required | CSS string | 24 | Essay text line measure. |
| `space.stackTight` | Required | CSS string | 24 | Compact stack gap. |
| `space.stack` | Required | CSS string | 24 | Default stack gap. |
| `space.stackLoose` | Required | CSS string | 24 | Loose stack gap. |
| `radius` | Required | object | 24 | Corner radii. |
| `radius.surface` | Required | CSS string | 24 | Surface radius. |
| `radius.plate` | Required | CSS string | 24 | Plate radius. |
| `radius.control` | Required | CSS string | 24 | Control radius. |
| `radius.focus` | Required | CSS string | 24 | Focus indicator radius. |
| `border` | Required | object | 24 | Border widths. |
| `border.hairline` | Required | CSS string | 24 | Thin border width. |
| `border.strong` | Required | CSS string | 24 | Emphasized border width. |
| `border.heavy` | Required | CSS string | 24 | Heaviest border width. |
| `shadow` | Required | object | 24 | Shadow values and channels. |
| `shadow.card` | Required | CSS string | 24 | Card shadow. |
| `shadow.cardHover` | Required | CSS string | 24 | Card hover shadow. |
| `shadow.rest` | Required | CSS string | 24 | Resting elevation shadow. |
| `shadow.raised` | Required | CSS string | 24 | Raised elevation shadow. |
| `shadow.overlay` | Required | CSS string | 24 | Overlay shadow. |
| `shadow.popover` | Required | CSS string | 24 | Popover shadow. |
| `shadow.toast` | Required | CSS string | 24 | Toast shadow. |
| `shadow.focusRing` | Required | CSS string with embedded references | 24 | Focus-ring shadow layers, including token colors. |
| `shadow.color` | Required | CSS string | 24 | Comma-separated RGB channels for shadow tint, not a standalone color slot. |
| `texture` | Required | object | 24 | Decorative surface texture. |
| `texture.name` | Required | string | 24 | Human-readable texture name. |
| `texture.image` | Required | CSS string with embedded references | 24 | CSS background image for the pattern, which can include token colors. |
| `texture.size` | Required | CSS string | 24 | CSS background size for the pattern. |
| `motion` | Required | object | 24 | Motion character, easing, durations, and springs. |
| `motion.metaphor` | Required | string | 24 | Prose description of movement. |
| `motion.ease` | Required | CSS string | 24 | Default CSS easing. |
| `motion.easeSettle` | Required | CSS string | 24 | CSS settling easing. |
| `motion.durFast` | Required | CSS string | 24 | Fast duration. |
| `motion.durBase` | Required | CSS string | 24 | Default duration. |
| `motion.durSlow` | Required | CSS string | 24 | Slow duration. |
| `motion.easeProductive` | Required | CSS string | 24 | CSS easing for functional interactions. |
| `motion.easeExpressive` | Required | CSS string | 24 | CSS easing for expressive transitions. |
| `motion.durProductive` | Required | CSS string | 24 | Duration for functional interactions. |
| `motion.durExpressive` | Required | CSS string | 24 | Duration for expressive transitions. |
| `motion.springPop` | Required | object | 24 | Spring settings for pop motion. |
| `motion.springPop.stiffness` | Required | number | 24 | Pop spring stiffness. |
| `motion.springPop.damping` | Required | number | 24 | Pop spring damping. |
| `motion.springSettle` | Required | object | 24 | Spring settings for settling motion. |
| `motion.springSettle.stiffness` | Required | number | 24 | Settle spring stiffness. |
| `motion.springSettle.damping` | Required | number | 24 | Settle spring damping. |
| `diagram` | Required | object | 24 | Diagram grammar, presentation, and export settings. |
| `diagram.grammar` | Required | string | 24 | Prose description of node and edge visual language. |
| `diagram.nodeStroke` | Required | CSS string | 24 | Default node stroke width. |
| `diagram.edgeStroke` | Required | CSS string | 24 | Default edge stroke width. |
| `diagram.labelSize` | Required | CSS string | 24 | Default label font size. |
| `diagram.labelTracking` | Required | CSS string | 24 | Label letter spacing. |
| `diagram.node` | Required | object | 24 | Node presentation. |
| `diagram.node.shape` | Required | string | 24 | Node silhouette. |
| `diagram.node.borderWidth` | Required | CSS string | 24 | Node border width. |
| `diagram.node.borderColor` | Required | color or reference | 24 | Node border color. |
| `diagram.node.backgroundColor` | Required | color or reference | 24 | Node fill color. |
| `diagram.node.fontFamily` | Required | font family or reference | 24 | CSS font stack or font token for node text. |
| `diagram.node.fontSize` | Required | CSS string | 24 | Font size for node text. |
| `diagram.edge` | Required | object | 24 | Edge presentation. |
| `diagram.edge.style` | Required | string | 24 | Edge routing or stroke style. |
| `diagram.edge.arrowHead` | Required | string | 24 | Edge endpoint marker. |
| `diagram.edge.animation` | Required | string | 24 | Edge animation mode. |
| `diagram.edge.color` | Required | color or reference | 24 | Edge stroke color. |
| `diagram.grid` | Required | object | 24 | Diagram grid presentation. |
| `diagram.grid.show` | Required | string | 24 | Grid pattern or `none`, not a boolean. |
| `diagram.grid.size` | Required | CSS string | 24 | Grid spacing. |
| `diagram.grid.color` | Required | color or reference | 24 | Grid line color. |
| `diagram.label` | Required | object | 24 | Diagram label presentation. |
| `diagram.label.fontFamily` | Required | font family or reference | 24 | CSS font stack or font token for label text. |
| `diagram.label.padding` | Required | CSS string | 24 | Label padding. |
| `diagram.label.backgroundColor` | Required | color or reference | 24 | Label backing color. |
| `diagram.export` | Required | object | 24 | Diagram raster export settings. |
| `diagram.export.format` | Required | string | 24 | Export file format. |
| `diagram.export.resolution` | Required | string | 24 | Export scale represented as a string (for example, `2x`). |
| `diagram.export.background` | Required | color or reference | 24 | Export backing color; stored as metadata, not emitted as its own CSS property. |
| `chart` | Required | object | 24 | Chart styling and palette. |
| `chart.treatment` | Required | string | 24 | Prose description of the chart style. |
| `chart.series` | Required | array of 5 | 24 | Ordered data series palette. |
| `chart.series[]` | Required | color | 120 | Color for one series. |
| `chart.barRadius` | Required | CSS string | 24 | Bar corner radius. |
| `chart.track` | Required | color or reference | 24 | Track or trough color. |
| `interaction` | Required | object | 24 | Interaction feel and state styling. |
| `interaction.density` | Required | string | 24 | Prose description of layout density. |
| `interaction.targetMin` | Required | CSS string | 24 | Minimum target size. |
| `interaction.hoverLift` | Required | CSS string | 24 | Vertical hover offset. |
| `interaction.pressShift` | Required | CSS string | 24 | Vertical press offset. |
| `interaction.stateHover` | Required | color with rgba | 24 | Hover state overlay color. |
| `interaction.statePress` | Required | color with rgba | 24 | Pressed state overlay color. |
| `logo` | Required | object | 24 | Wordmark presentation and behavior. |
| `logo.wordmark` | Required | string | 24 | Literal wordmark text. |
| `logo.case` | Required | string | 24 | Wordmark capitalization treatment. |
| `logo.qColorRole` | Required | string | 24 | Palette role for the question mark. |
| `logo.qStyle` | Required | string | 24 | Question mark emphasis or style. |
| `logo.behavior` | Required | string | 24 | Prose description of how the wordmark behaves. |
| `logo.font` | Required | CSS string | 24 | CSS font stack for the wordmark. |
