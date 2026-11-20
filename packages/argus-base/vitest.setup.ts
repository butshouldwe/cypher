/*
 * jsdom 29.1.1 gap, verified directly (not assumed): HTMLDialogElement exists and its `open`
 * property correctly reflects the `open` attribute, but `showModal`/`show`/`close` are entirely
 * absent from the prototype — not partially emulated, just missing. jsdom also implements no
 * top-layer, `::backdrop`, or `inert`-on-background-siblings behavior at all; there is nothing to
 * stub for those because there is no real signal to assert against in this environment. These
 * stubs give Viewer's own call/listen contract (does it call showModal on open, close() on
 * close, does it react to the native `close` event) something to run against in unit tests. They
 * do NOT attempt to fake top-layer membership, inertness, or focus-trapping — those are asserted
 * only by real-browser/visual verification, never by this suite claiming green for them.
 */
if (!('showModal' in HTMLDialogElement.prototype)) {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
    show(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
    close(this: HTMLDialogElement, _returnValue?: string) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    },
  });
}

// jsdom also lacks matchMedia; Viewer reads it directly for data-orientation.
globalThis.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof matchMedia;
