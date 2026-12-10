<!-- butshouldwe PR review notes — every PR carries this so review (especially mobile) is fast. -->

## What & why
<!-- 2-4 sentences: what changed, key decisions, what reviewers should focus on. -->

## Evidence
<!-- Storybook/Chromatic links, screenshots (375px + desktop), before/after. No claims without evidence. -->

## AI assistance
<!-- Check the box if you used AI assistance. -->
- [ ] I used AI assistance for this pull request.

---
## Reviewer checklist

### 📱 Mobile (iPhone) — test first
- [ ] Renders at **375px**, no horizontal scroll
- [ ] Tap targets **≥44px**; comfortable thumb spacing
- [ ] **No hover-only** behaviour — everything works by tap
- [ ] Gestures feel native (swipe / scroll / pinch where relevant); momentum + overscroll OK
- [ ] **Safe-area** insets respected (notch / home indicator) on full-bleed surfaces
- [ ] Text legible without zoom; nothing clipped or overlapping
- [ ] **Reduced Motion** (iOS Accessibility) honored

### ♿ Accessibility
- [ ] Keyboard operable; visible focus; Esc + return-focus on overlays
- [ ] Roles / aria / name-role-value correct; axe clean
- [ ] Contrast AA; decorative canvas/media aria-hidden or labelled

### 🎨 Themes & tokens
- [ ] Works across themes (spot-check light + dark worlds)
- [ ] Tokens only — no hardcoded colors / sizes / fonts

### 🧩 Conventions & CI
- [ ] Split-file complete (.tsx / .variants.ts / .stories.tsx / .test.tsx)
- [ ] Stories cover states + reduced-motion; real content (no lorem)
- [ ] No em-dashes in user-facing copy
- [ ] Build + tests + Chromatic green
