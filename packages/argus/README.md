# Argus

A focused lightbox for seeing what the first glance hides.

> From glance to gaze.

**Status:** pre-release. APIs are not yet stable.

## Install

```sh
npm install @butshouldwe/argus
```

## What it is

Argus is a headless, unstyled lightbox primitive: it owns focus
management, keyboard navigation, and accessible state, and hands you
compound components to render however you like. No visual CSS ships
with the package — bring your own styles, or wire it into a design
system.

The API follows the Base UI compound-component convention: a `Root`
that owns state, paired with unstyled parts you compose in markup.

```tsx
import * as Argus from '@butshouldwe/argus'

function Gallery({ items }) {
  return (
    <Argus.Root items={items}>
      {/* triggers, viewport, filmstrip, captions — composed by you */}
    </Argus.Root>
  )
}
```

## License

MIT
