import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { Link } from '../ui/link';

export interface PDFViewerProps extends ComponentPropsWithoutRef<'figure'> {
  src: string;
  title: string;
  height?: number;
}

/*
 * The document on the desk: native browser PDF rendering in an <object>
 * embed under filing chrome. Page thumbnails/zoom via pdf.js is a
 * deliberate non-goal until a surface needs it — the dependency is heavy
 * and the native viewer already paginates and zooms.
 */
export const PDFViewer = forwardRef<HTMLElement, PDFViewerProps>(
  ({ src, title, height = 560, className, ...props }, ref) => (
    <figure
      ref={ref}
      className={cn(
        'm-0 w-full overflow-hidden rounded-surface border border-line bg-paper-raised shadow-card',
        className,
      )}
      {...props}
    >
      <figcaption className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-2.5">
        <span className="truncate font-mono text-[0.72rem] font-medium text-ink">{title}</span>
        <Link href={src} tone="mono" external>
          open the file
        </Link>
      </figcaption>
      <object
        data={src}
        type="application/pdf"
        aria-label={title}
        className="block w-full"
        style={{ height }}
      >
        <div className="grid place-items-center px-4 py-16 text-center sm:px-8">
          <p className="m-0 max-w-[40ch] font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,1.6)] text-ink-soft">
            This browser won’t embed PDFs.{' '}
            <Link
              href={src}
              external
              className="pointer-coarse:text-[length:max(0.95rem,1em)] pointer-coarse:leading-[1.6]"
            >
              Open the document directly
            </Link>
            .
          </p>
        </div>
      </object>
    </figure>
  ),
);

PDFViewer.displayName = 'PDFViewer';
