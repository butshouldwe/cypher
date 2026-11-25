// TODO(token): allow 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { themeIds } from '@/tokens/tokens.gen';
import { Prose } from './prose';

const meta = {
  title: 'Content/Prose',
  component: Prose,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Prose>;
export default meta;
type Story = StoryObj<typeof meta>;

/*
 * A full essay exercising every block Prose styles: the fluid heading scale,
 * body measure, both list kinds (with nesting), inline code, a scrolling code
 * plate, a ledger table with a caption, a framed figure, a rule, links, and
 * annotation. The copy is the butshouldwe house voice: read the evidence
 * before you count it.
 */
const ARTICLE = `
  <h6>Evaluation notes</h6>
  <h1>But should we ship it?</h1>
  <p>Every team can tell you how fast their model answers and what a thousand tokens cost. Far fewer can tell you who is accountable when the answer is wrong. That second question is the one worth arguing about, and it is the one this note is about.</p>

  <h2>Benchmarks describe someone else's traffic</h2>
  <p>A public benchmark is a photograph of a distribution you do not serve. It is useful for ruling models out, and almost useless for ruling one in. The <em>only</em> test set that counts is the one drawn from your own users and labeled by people who will live with the outcome.</p>
  <p>So we start with a small, honest sample and read it closely before we read any aggregate. Reviewers annotate each case with a verdict and a reason:</p>
  <ul>
    <li>Correct, and for the right reason</li>
    <li>Correct, but for a reason that will not generalize
      <ul><li>Often a giveaway sitting in the prompt</li><li>Sometimes plain luck</li></ul>
    </li>
    <li>Wrong, and cheap to catch</li>
    <li>Wrong, and expensive to catch</li>
  </ul>

  <h3>The protocol, in order</h3>
  <ol>
    <li>Draw a sample from real traffic</li>
    <li>Read every case before counting any</li>
    <li>Record a verdict and a reason</li>
    <li>Ship the guardrail in shadow mode</li>
  </ol>

  <h3>From reading to counting</h3>
  <p>Only once the cases are understood do we let ourselves count them. The reason matters more than the tally: two systems can share an accuracy number and fail in completely different places. We record the split as a table so the shape of the failure is visible at a glance.</p>
  <table>
    <caption>Fig. 1: verdicts across a 200-case review sample</caption>
    <thead><tr><th>Verdict</th><th>Count</th><th>Share</th><th>Action</th></tr></thead>
    <tbody>
      <tr><td>Right, right reason</td><td>146</td><td>73%</td><td>Ship</td></tr>
      <tr><td>Right, fragile reason</td><td>28</td><td>14%</td><td>Harden</td></tr>
      <tr><td>Wrong, cheap to catch</td><td>18</td><td>9%</td><td>Guardrail</td></tr>
      <tr><td>Wrong, expensive to catch</td><td>8</td><td>4%</td><td>Hold</td></tr>
    </tbody>
  </table>

  <p>The guardrail comes before the feature. We wrap the model call in a check that can veto a response, and we ship the check first in shadow mode, where it logs what it <em>would</em> have blocked without blocking anything. The relevant line is small:</p>
  <pre><code>const verdict = review(sample); if (verdict.expensiveMisses &gt; budget) hold(); else ship(); // read before you count</code></pre>
  <p>Notice the <code>// read before you count</code> comment. Reading precedes counting, in the code and in the meeting.</p>

  <figure>
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='300'%3E%3Cpolyline points='0,270 200,208 400,132 600,84 800,66 1000,58 1200,55' fill='none' stroke='%23888' stroke-width='5'/%3E%3C/svg%3E" alt="A line that rises quickly, then flattens: review confidence plotted against sample size." />
    <figcaption>Fig. 2: confidence rises fastest while the sample is still small enough to read by hand.</figcaption>
  </figure>

  <hr />

  <h2>The decision, stated plainly</h2>
  <p>We ship when the expensive misses are rare enough to insure against, the guardrail catches the rest, and a named person owns whatever still slips through. If any of those three is missing, the honest answer to the title is <strong>not yet</strong>. For the full protocol, see the <a href="#playbook">evaluation playbook</a>.</p>
  <p>Everything else is <mark>latency and cost</mark>: real, measurable, and not the argument.</p>
`;

// A compact slice for the ten-theme proof: enough surface to judge each world's
// heading, body, link, list, code, rule, and annotation without a wall of text.
const THEME_SAMPLE = `
  <h6 role="presentation">Evaluation notes</h6>
  <h2>But should we ship it?</h2>
  <p>A benchmark photographs a distribution you do not serve. The <a href="#">only test set</a> that counts is drawn from your own traffic and <strong>read by hand</strong> before it is counted.</p>
  <ul><li>Correct, for the right reason</li><li>Wrong, and expensive to catch</li></ul>
  <p>Ship the <code>guardrail</code> first, in shadow mode.</p>
  <hr />
  <p>Everything else is <mark>latency and cost</mark>.</p>
`;

/** The full editorial surface, at a comfortable reading column. */
export const Article: Story = {
  render: () => (
    <div className="w-full max-w-[42rem] px-4">
      <Prose dangerouslySetInnerHTML={{ __html: ARTICLE }} />
    </div>
  ),
};

/*
 * Every element markdown/MDX/CMS can emit, at a phone-narrow width. The stress
 * case for un-authored content: pre and table must scroll (not overflow), the
 * image stays fluid, long links and code spans wrap, and h1 to h6 all render
 * with hierarchy.
 */
export const KitchenSink: Story = {
  render: () => (
    <div className="w-[375px] border border-line p-4">
      <Prose
        dangerouslySetInnerHTML={{
          __html: `
            <h1>Should we ship it?</h1>
            <p>Rendered from arbitrary markup, with <a href="https://example.com/a/deliberately/long/unbroken/url/that/tests/wrapping">a very long link</a> and <code>an_inline_code_span_long_enough_to_test_wrapping</code>.</p>
            <h2>Heading two</h2>
            <h3>Heading three</h3>
            <h4>Heading four</h4>
            <h5>Heading five</h5>
            <h6>Heading six</h6>
            <ul><li>First point<ul><li>Nested point</li></ul></li><li>Second point</li></ul>
            <ol><li>Step one</li><li>Step two</li></ol>
            <blockquote>Evidence beats vibes.</blockquote>
            <pre><code>const verdict = shouldWe(evidence) ? "ship" : "hold"; // wide enough to scroll on a phone</code></pre>
            <table>
              <caption>Fig. 1: a wide ledger</caption>
              <thead><tr><th>Signal</th><th>Weight</th><th>Confidence</th></tr></thead>
              <tbody>
                <tr><td>Latency</td><td>Low</td><td>High</td></tr>
                <tr><td>Accountability</td><td>High</td><td>Medium</td></tr>
              </tbody>
            </table>
            <figure>
              <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='240'%3E%3Crect width='1200' height='240' fill='%23888'/%3E%3C/svg%3E" alt="an oversized figure that must not overflow" />
              <figcaption>Fig. 2: an oversized figure stays inside the column.</figcaption>
            </figure>
            <hr />
            <p>Ship the <code>guardrail</code> before the feature.</p>
          `,
        }}
      />
    </div>
  ),
};

/** Representative article. The single-look proof of the reading system. */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="w-[42rem] max-w-full">
      <Prose dangerouslySetInnerHTML={{ __html: ARTICLE }} />
    </div>
  ),
};

/*
 * One article, ten physics. The reading system re-voices per data-theme: the
 * serif column of Core, the mono operations-room of Architect, the candy round
 * of Bubblegum, the phosphor terminal of CRT Rain. Captured, so a theme
 * regression is caught in one frame.
 */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: (_args, { parameters }) => (
    <>
      <h1 className="sr-only">Prose rendered across all ten themes</h1>
      <div className="grid grid-cols-1 md:grid-cols-2">
        {themeIds.slice(parameters['themeStart'], parameters['themeEnd']).map((id) => (
          <section
            key={id}
            data-theme={id}
            aria-label={`${id} theme`}
            className="bg-canvas p-6 sm:p-8"
            style={{
              backgroundImage: 'var(--cy-texture-image)',
              backgroundSize: 'var(--cy-texture-size)',
            }}
          >
            <p className="mb-4 font-mono text-[0.7rem] tracking-[0.14em] text-accent uppercase">
              data-theme=&quot;{id}&quot;
            </p>
            <Prose dangerouslySetInnerHTML={{ __html: THEME_SAMPLE }} />
          </section>
        ))}
      </div>
    </>
  ),
};

// CYPHER-LIST-STYLING list grammar: hyphen bullet + nested mid-dot, mono
// accent ordinal, and the two opt-in `cy-list-check`/`cy-list-flag` item
// classes that mirror the List component's check/flag markers.
const LIST_GRAMMAR_SAMPLE = `
  <ul>
    <li>Frame the question
      <ul><li>Map the system</li><li>Pressure test</li></ul>
    </li>
    <li>Read before you count</li>
  </ul>
  <ol>
    <li>Draw a sample from real traffic</li>
    <li>Record a verdict and a reason</li>
  </ol>
  <ul>
    <li class="cy-list-check">Sources verified</li>
    <li class="cy-list-flag">Benchmark mismatch</li>
  </ul>
`;

// CYPHER-BLOCKQUOTE-STYLING pull-quote grammar: the hanging quotation mark
// (an accent-colored ::before, not an authored element), the ruled top/bottom
// ledger frame, and the display-scale italic claim — bare <blockquote>
// reproducing the `Blockquote` component's `ledger` tone with no <Blockquote>
// import and no figcaption (the parity subset documented in styles.css).
const BLOCKQUOTE_GRAMMAR_SAMPLE = `
  <blockquote>A benchmark is a claim about someone else's distribution.</blockquote>
`;

/*
 * The delivery half of CYPHER-LIST-STYLING and CYPHER-BLOCKQUOTE-STYLING: the
 * same markup, reached two ways. Left renders through <Prose> (the React
 * path). Right is the identical HTML string wrapped in plain
 * `class="cy-prose"` and never touched by the Prose component at all — the
 * path an MDX pipeline, a CMS, or rendered Markdown reaches for when there is
 * no React in the room. Both resolve through the one `.cy-prose` selector
 * shipped in styles.css, so this pair is the visual proof that "prose you
 * don't author" gets the identical grammar — no disc bullets, no plain
 * ruled-italic blockquote, no fork to hand-port.
 */
export const CssOnly: Story = {
  render: () => (
    <div className="grid w-full max-w-[54rem] grid-cols-1 gap-8 md:grid-cols-2">
      <h1 className="sr-only">
        The .cy-prose list and blockquote contracts, React path vs. CSS-only path
      </h1>
      <div>
        <p className="mb-3 font-mono text-[0.7rem] tracking-[0.14em] text-ink-muted uppercase">
          &lt;Prose&gt; — the React path
        </p>
        <Prose dangerouslySetInnerHTML={{ __html: LIST_GRAMMAR_SAMPLE }} />
        <Prose dangerouslySetInnerHTML={{ __html: BLOCKQUOTE_GRAMMAR_SAMPLE }} />
      </div>
      <div>
        <p className="mb-3 font-mono text-[0.7rem] tracking-[0.14em] text-ink-muted uppercase">
          class=&quot;cy-prose&quot; — markup you don&apos;t author
        </p>
        <div className="cy-prose" dangerouslySetInnerHTML={{ __html: LIST_GRAMMAR_SAMPLE }} />
        <div className="cy-prose" dangerouslySetInnerHTML={{ __html: BLOCKQUOTE_GRAMMAR_SAMPLE }} />
      </div>
    </div>
  ),
};
