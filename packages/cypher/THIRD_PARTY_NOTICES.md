# Material Symbols Rounded

The icon paths in `@butshouldwe/cypher/icons` are by Google, licensed under the
[Apache License 2.0](./LICENSE-Material-Symbols.txt). The rest of Cypher retains
its MIT license.

Source: [google/material-design-icons at 10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7](https://github.com/google/material-design-icons/tree/10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7/symbols/web).
The generator keeps only the unmodified `d` attribute of each default 24 px
Rounded SVG. It converts names to camel case and exports `delete` as `trash`.
Cypher supplies the SVG wrapper, size, accessibility attributes and fill.

From the repository root, run `pnpm -C packages/cypher generate:icons` with
network access. Review the generated `src/icons.ts` and license in this package.
The regular build and consumers use the checked-in paths and need no icon service.
