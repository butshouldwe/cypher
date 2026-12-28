# Argus

Argus is internal to Cypher. Use `LightboxV2` from `@butshouldwe/cypher`
in your app. Cypher bundles Argus, so there is nothing else to install.
Existing versions of `@butshouldwe/argus` stay available on npm for apps
that depend on them.

## Working on Argus

Argus handles focus, keyboard navigation and accessible state. Its `Root`
shares state with the unstyled parts. `LightboxV2` supplies the styles.
See `apps/argus-demo` for examples that use the parts directly.

## License

MIT
