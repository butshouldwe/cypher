import { useArgusBaseContext } from '../internal/context';

export interface CaptionProps {
  className?: string;
}

/** Renders the active item's caption. Renders `null` when the item has none (PRD §7). */
export function Caption({ className }: CaptionProps) {
  const ctx = useArgusBaseContext('Caption');
  const caption = ctx.activeItem?.caption;
  if (caption === undefined || caption === null || caption === '') return null;

  return (
    <div className={className} data-argus-base-caption="">
      {caption}
    </div>
  );
}
