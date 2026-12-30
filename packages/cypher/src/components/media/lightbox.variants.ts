import { tv, type VariantProps } from '../../lib/tv';

export const lightbox = tv({
  slots: {
    // The dark room: base chrome colors are --cy-lb-* vars (styles.css), so
    // themes retint the whole room with one CSS block. Backdrop and popup are
    // portal siblings — both carry a hook class that defines the vars.
    backdrop: [
      'cy-lightbox-backdrop cy-modal-backdrop fixed inset-0',
      'bg-[var(--cy-lb-scrim)] backdrop-blur-[calc(6px*var(--cy-transparency))]',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    popup: [
      'cy-lightbox fixed inset-0 flex flex-col outline-none',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    chrome:
      'flex items-center justify-between gap-4 px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]',
    counter:
      'font-mono text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-[var(--cy-lb-chrome-soft)] tabular-nums',
    close: [
      'inline-flex size-11 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lb-line)] bg-transparent',
      'font-mono text-[0.85rem] text-[var(--cy-lb-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lb-chrome)]',
    ],
    stage: [
      'relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden px-14',
      'touch-none',
    ],
    frame: 'cy-lightbox-frame relative max-h-full max-w-full will-change-transform',
    img: 'max-h-[74vh] max-w-full object-contain',
    arrow: [
      'absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lb-line)] bg-transparent',
      'font-mono text-[var(--cy-lb-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lb-chrome)] disabled:pointer-events-none disabled:opacity-35',
    ],
    // min-h reserves the caption row so paging between a captioned and an
    // uncaptioned plate never shifts the stage (and the image) vertically.
    apparatus:
      'flex min-h-[2.5rem] flex-wrap items-baseline justify-center gap-x-2 px-6 py-2 text-center',
    apparatusTitle:
      'text-[length:var(--cy-type-annotation-size)] leading-[var(--cy-type-annotation-leading)] text-[var(--cy-lb-chrome)]',
    apparatusCredit:
      'text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-[var(--cy-lb-chrome-soft)]',
    filmstrip:
      'flex items-center justify-center-safe gap-2 overflow-x-auto px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    thumb: [
      'relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-control border border-[var(--cy-lb-line)] p-0',
      'opacity-60 transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
      'aria-[current=true]:border-[var(--cy-lb-chrome)] aria-[current=true]:opacity-100',
    ],
    thumbImg: 'h-full w-full object-cover',
    preload: 'hidden',
  },
});

export type LightboxVariants = VariantProps<typeof lightbox>;
