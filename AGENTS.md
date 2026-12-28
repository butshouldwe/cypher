# Cypher: instructions for coding agents

Cypher is the `@butshouldwe/cypher` React design system. It holds tokens,
themes, components, charts, diagrams and motion. This file tells a coding agent
how to work in this repository. People read `CONTRIBUTING.md` first. Agents
follow both files.

## Workspace

- `packages/cypher`: the published design system. `src/index.ts` is the
  public surface. A component that is not exported from it is not public.
- `packages/argus`: an accessible, headless lightbox primitive. Cypher
  depends on it.
- `packages/argus-base`: a zero-dependency lightbox primitive that follows
  Base UI conventions.
- `apps/docs`: the Storybook for every component. It is not published.
- `apps/*`: demos that prove the library on real surfaces. They are not
  published.
- `DESIGN.md`: the design language. Read it before you change how anything
  looks.

**Public component inventory:** 61 `components/ui` modules;
barrel families: `ai`, `brand`, `charts`, `diagrams`, `experimental`,
`expressive`, `idle`, `layout`, `media`, `stretch`, `teaching`, `ui`.
A test checks this line against `src/index.ts`. Update it when the barrel
changes.

## Commands

Run these from the repository root. CI runs the same ones, and every one must
pass before you push.

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm -C packages/cypher size
pnpm publish:check
```

Token and theme output is generated. Edit the source, then run
`pnpm -C packages/cypher generate:tokens` and commit the result. Never edit a
`*.gen.*` file by hand.

## Stack

- React 19, Vite, Vitest, Storybook with `@storybook/addon-mcp` and
  `addon-vitest`.
- Tailwind CSS v4 and `tailwind-variants`. Base UI for behavior.
- `prop-for-that` for runtime CSS state. `@chenglou/pretext` for text
  measurement.
- CSS-first motion. Use `motion` only for orchestration that CSS cannot do.
- `visx` for chart primitives.
- WCAG 2.2 AA is the floor. The test suite includes an axe audit of the whole
  package.

Each UI component is a set of files side by side: `name.tsx`,
`name.variants.ts` when it has variants, `name.stories.tsx` and
`name.test.tsx`. Follow that pattern for new components.

## See the change before you push

Never claim a visual result you have not seen. Check every change to rendered
output in a local Storybook before you push.

1. Start Storybook: `pnpm -C apps/docs dev`. It serves on port 6006.
2. Connect to its MCP server at `http://localhost:6006/mcp`. This repo's
   `.mcp.json` names it `cypher-storybook`.
3. Before you use a component property, look it up with `docs-list` and
   `docs-show`. Use only documented properties. Never guess one.
4. Before you write or change a story, run
   `pnpm -C apps/docs exec storybook skills write-stories --mcp`.
5. Open the stories you changed with `stories-preview` and look at them.
   Without an MCP client, see `pnpm -C apps/docs exec storybook tools --help`.
6. Run `pnpm test` for behavior and the axe audit. It needs no browser. To run a
   story in Chromium, call the MCP `test-run` tool with its file, for example
   `{"files":["ui/hover-card.stories.tsx"]}`. Install the browser once with
   `pnpm -C apps/docs exec playwright install --only-shell chromium`.

Before every automated push, run `pnpm visual:check --base <sha>` from the clean
worktree being pushed. Use the PR base commit. Do not push on a non-zero exit;
inspect the report and resolve the difference or bring it to the maintainer.
This check owns port 6106 and will not use another checkout's server. Run it
separately from the contributor preview on port 6006. See
[Local visual check](docs/VISUAL-CHECK.md) for setup, scope and artifacts.

Chromatic runs the visual tests in CI. Only a maintainer accepts, denies or
quarantines a visual change in Chromatic. An agent lists the visual changes in
the pull request and never accepts them.

## Conduct

1. **Think before coding.** State your assumptions. When a request has two
   readings, name them and ask. Do not pick one silently.
2. **Keep it simple.** Write the least code that solves the problem. Add no
   features, options or abstractions that nobody asked for.
3. **Change only what you must.** Do not reformat or refactor nearby code.
   Match the existing style. Mention unrelated problems; do not fix them in the
   same change.
4. **Define done, then prove it.** Turn the request into a check that can
   fail, such as a test or a story, and make it pass. Put the commands you ran
   and what they printed in the pull request.
5. **Prove that a check can fail.** Run a new check against a broken version of
   what it protects, and keep that case as a test.
6. **Use a real parser.** When a check reads Markdown, CSS or another format,
   do not match it with a homemade pattern.
7. **Recheck what used to pass.** When you make a check stricter, rerun it on
   inputs the old version accepted. Treat each new rejection as a regression
   unless it is the point of the change.
8. **Interrupt gestures.** Test a second pointer, `pointercancel`, lost capture
   and a move outside the element, as well as one clean drag.
9. **Check contrast everywhere.** Cover every theme and every state the
   component can show. A color the check cannot read is a failure.
10. **Keep internal names out.** Do not put internal agent or tool names in
    commits, receipts, fixtures or pull requests. Deleting them later does not
    remove them from history.

## Pull requests

- One concern per pull request. Branch from `main`.
- Use conventional commit prefixes: `feat:`, `fix:`, `docs:`, `ci:`,
  `chore:`, `refactor:`.
- The PR body says what changed, why, how you verified it, and which visual
  changes Chromatic will show.
- A Privacy scan checks every commit and all pull request text. Do not write
  credentials, local machine paths or private hostnames anywhere in the repo,
  a commit message or a PR.
