// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { themeIds } from '../../tokens/tokens.gen';
import { Callout } from './callout';

const meta = {
  title: 'Content/Callout',
  component: Callout,
  args: { question: '' },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['curious', 'caution', 'affirm', 'quiet'],
    },
  },
} satisfies Meta<typeof Callout>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ButShouldWe: Story = {
  args: {
    className: 'w-[32rem]',
    question: 'But should we fine-tune at all?',
    children:
      'A retrieval layer over the base model gets 90% of the quality with none of the retraining debt. The stronger question is what the remaining 10% is worth.',
  },
};

/** The pure pause: a question with no answer offered, only asked. */
export const QuestionOnly: Story = {
  args: {
    className: 'w-[32rem]',
    question: 'We can automate the whole review. But should we?',
  },
};

/** Four registers of doubt, from the signature accent to a quiet margin note. */
export const Tones: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    // Wrapped so the four asides are section content, not page landmarks.
    <section aria-label="Callout tones" className="flex w-[34rem] max-w-full flex-col gap-6">
      <Callout tone="curious" question="But should we ship it this week?">
        The demo lands. The eval suite does not exist yet. Shipping is a claim about confidence we
        have not earned.
      </Callout>
      <Callout tone="caution" question="But should we store the raw prompts?">
        Logs make debugging easy and a breach catastrophic. The convenient default is the one you
        cannot take back.
      </Callout>
      <Callout
        tone="affirm"
        question="We shipped the smaller model and the evals held. But should we stop there?"
      >
        Good enough today is a moving line. The honest follow-up is what next quarter's bar looks
        like.
      </Callout>
      <Callout tone="quiet" question="A footnote worth a beat: but should we?" />
    </section>
  ),
};

/** The intended habitat: an interruption mid-argument, inside real prose. */
export const InEssay: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <article className="flex w-[38rem] max-w-full flex-col gap-5 font-body text-[1rem] leading-[1.7] text-ink-soft">
      <p className="m-0">
        The pitch writes itself: point the agent at the ticket queue, let it draft the fixes
        overnight, wake up to a stack of pull requests. The capability is real, and the demo is
        genuinely convincing.
      </p>
      <Callout tone="caution" question="But should we let it merge on its own?">
        Autonomy is cheap to grant and expensive to revoke. The question is not whether the model
        can, but who answers when it does the wrong thing at 3am.
      </Callout>
      <p className="m-0">
        Keep the human on the merge button and most of the speed survives. Almost none of the risk
        does.
      </p>
    </article>
  ),
};

/** Mobile-first proof: a 375px column. The marks scale, nothing overflows. */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full bg-canvas p-4">
      <Callout tone="curious" question="But should we hand the deploy keys to an autonomous agent?">
        A long question and a long answer both have to wrap cleanly at phone width, with the mark
        still reading as a flourish and no sideways scroll.
      </Callout>
    </div>
  ),
};

/** Every theme resolves the motif from its own token set. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
      {themeIds.map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} theme`}
          className="bg-canvas p-6"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <p className="mb-4 font-mono text-[0.7rem] tracking-[0.12em] text-accent uppercase">
            data-theme=&quot;{id}&quot;
          </p>
          <Callout question="But should we automate the decision?">
            The model is capable. The stakes are yours. Capability is not permission.
          </Callout>
        </section>
      ))}
    </div>
  ),
};

// The theme spread is the one deterministic guard: it proves the ? motif, the
// accent-soft surface, and the type ramp resolve in all ten themes. Resting
// state only (hover flourishes never fire in a snapshot), so it cannot lie.
export const Snapshot: Story = {
  ...Themes,
  parameters: { chromatic: { disableSnapshot: false }, layout: 'fullscreen' },
};
