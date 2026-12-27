import { tv, type VariantProps } from 'tailwind-variants';

/**
 * Shared menu surface grammar for DropdownMenu, ContextMenu and Menubar. One
 * popup skin, one item rhythm, so the whole overlay-menu family reads as a
 * single object. Elevation, radius and motion are token-driven, so every theme
 * re-pigments and re-times it: pill themes round the row highlight, sharp
 * themes crisp it, and the popover shadow carries each theme's signature ring.
 */
export const menu = tv({
  slots: {
    popup: [
      'z-10 max-h-[min(24rem,var(--available-height))] min-w-52 origin-[var(--transform-origin)] overflow-y-auto rounded-surface border border-line bg-paper-raised p-1.5 shadow-popover',
      'transition-[opacity,scale] duration-[var(--cy-dur-fast)] ease-settle',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
      'data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0',
      // Base UI flags keyboard-driven opens and menubar hops as instant: a
      // reveal the keyboard caused should never animate. Pointer opens ease in.
      'data-[instant]:duration-0 motion-reduce:transition-none',
    ],
    item: [
      'flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-2.5 rounded-plate px-3 py-2 font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink outline-none select-none',
      'data-[highlighted]:bg-accent-soft data-[highlighted]:text-ink',
      'forced-colors:data-[highlighted]:[outline:2px_solid_CanvasText] forced-colors:data-[highlighted]:-outline-offset-2',
      // Keep the row lit while its submenu is open, so the open path stays legible.
      'data-[popup-open]:bg-accent-soft data-[popup-open]:text-ink',
      'forced-colors:data-[popup-open]:[outline:2px_solid_CanvasText] forced-colors:data-[popup-open]:-outline-offset-2',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    icon: 'flex shrink-0 text-ink-muted [&_svg]:size-4',
    // Leading tick column for checkbox and radio rows; fixed width keeps labels aligned.
    indicator: 'flex size-4 shrink-0 items-center justify-center text-accent',
    shortcut: 'ml-auto',
    separator: 'my-1.5 h-px bg-line',
    groupLabel:
      'px-3 pt-2 pb-1 font-mono text-[0.62rem] font-medium tracking-[0.14em] text-ink-faint uppercase',
    submenuMark: 'ml-auto pl-4 text-[0.85rem] leading-none text-ink-faint',
  },
  variants: {},
});

export type MenuVariants = VariantProps<typeof menu>;
