# @butshouldwe/argus-base

A platform-native, zero-runtime-dependency lightbox primitive for React 19. `argus-base` follows
Base UI's conventions — compound parts, a `render` prop, `data-*` state attributes,
controlled/uncontrolled state — without taking a dependency on Base UI itself. The `Viewer` is a
native `<dialog>` element opened with `showModal()`: top-layer membership, `::backdrop`, and
background inertness come from the platform, not a library.

## Install

```sh
npm install @butshouldwe/argus-base
```

Peer dependencies: `react@^19`, `react-dom@^19`. Nothing else — zero runtime dependencies.

## Usage

```tsx
import { Root, Trigger, Viewer, Media, Caption, Previous, Next, Close } from '@butshouldwe/argus-base'

function Gallery({ items }) {
  return (
    <Root items={items}>
      {items.map((item, index) => (
        <Trigger key={item.id} itemId={item.id} render={<img src={item.thumb} alt={item.alt} />} />
      ))}
      <Viewer label="Photo viewer">
        <Media />
        <Caption />
        <Previous />
        <Next />
        <Close />
      </Viewer>
    </Root>
  )
}
```

## Parts

`Root · Trigger · Viewer · Media · Caption · Previous · Next · Close`

There is no `Portal` part — the native `<dialog>` top layer makes it moot.

## Scope

This package deliberately omits URL deep-linking (`urlParam`) — strict-to-spec, not a gap.

## License

MIT
