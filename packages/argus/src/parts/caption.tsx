import { useRender, type UseRenderParameters } from '@base-ui/react/use-render';
import { useArgusContext } from '../internal/context';

export interface ArgusCaptionProps {
  className?: string;
  render?: UseRenderParameters<Record<string, never>, HTMLDivElement, true>['render'];
}

/** null when the active item has no caption. */
export const Caption = ({ className, render }: ArgusCaptionProps) => {
  const { activeItem } = useArgusContext('Caption');

  const element = useRender({
    defaultTagName: 'div',
    render,
    props: { 'data-argus-caption': '', className, children: activeItem?.caption },
    state: {},
  });

  return activeItem?.caption ? element : null;
};
