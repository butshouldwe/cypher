import { type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { gradientText, type GradientTextVariants } from './gradient-text.variants';

export interface GradientTextProps extends ComponentPropsWithoutRef<'span'>, GradientTextVariants {
  text: string;
  /** Seconds per pan loop when flow="pan". */
  speed?: number;
}

/*
 * GradientText — ink that catches the light: a theme-derived gradient
 * (accent-deep → accent → affirm) clipped to the glyphs. The gradient
 * image pans behind static text (cy-shimmer), so it reads as sheen, not
 * movement; reduced motion pins it centered. One real copy of the text —
 * the gradient is paint, not content.
 */
export function GradientText({
  text,
  flow,
  speed = 9,
  className,
  style,
  ...props
}: GradientTextProps) {
  return (
    <span
      className={cn(gradientText({ flow }), className)}
      style={{ '--gt-speed': `${speed}s`, ...style } as CSSProperties}
      {...props}
    >
      {text}
    </span>
  );
}
