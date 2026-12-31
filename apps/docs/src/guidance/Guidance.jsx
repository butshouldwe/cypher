import { Prose } from '@/components/ui/prose';
import { DocsContext, Unstyled, useOf } from '@storybook/addon-docs/blocks';
import { useContext } from 'react';
import './guidance.css';

// MDX without a story canvas doesn't run the preview's theme decorator.
/** @param {import('react').PropsWithChildren} props */
export function Guidance({ children }) {
  const context = useContext(DocsContext);
  const { story } = useOf('story', ['story']);
  const { globals } = context.getStoryContext(story);
  return (
    <Unstyled>
      <main className="cy-guidance" data-theme={globals['theme']}>
        <Prose className="mx-auto">{children}</Prose>
      </main>
    </Unstyled>
  );
}
