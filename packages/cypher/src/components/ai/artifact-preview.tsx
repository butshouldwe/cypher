import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ErrorState } from '../ui/error-state';
import { LoadingState } from '../ui/loading-state';
import { artifactPreview } from './artifact-preview.variants';

export interface ArtifactPreviewProps extends ComponentPropsWithoutRef<'figure'> {
  name: ReactNode;
  /** Type chip, e.g. "html", "svg", "chart". */
  kind?: ReactNode;
  status?: 'loading' | 'ready' | 'error' | 'empty';
  errorMessage?: ReactNode;
  /** Toolbar slot — copy/open/rerun controls. */
  actions?: ReactNode;
  /** The rendered artifact (iframe, img, component). Sandboxing is the caller's duty for foreign HTML. */
  children?: ReactNode;
}

/** Agent output on the workbench: named, typed, stateful. */
export const ArtifactPreview = forwardRef<HTMLElement, ArtifactPreviewProps>(
  ({ name, kind, status = 'ready', errorMessage, actions, className, children, ...props }, ref) => {
    const slots = artifactPreview();
    return (
      <figure ref={ref} className={cn(slots.root(), 'm-0', className)} {...props}>
        <figcaption className={slots.bar()}>
          <span className={slots.name()}>{name}</span>
          {kind && <span className={slots.kind()}>{kind}</span>}
          {actions && <span className={slots.actions()}>{actions}</span>}
        </figcaption>
        <div className={slots.stage()}>
          {status === 'loading' ? (
            <div className={slots.state()}>
              <LoadingState label="rendering…" />
            </div>
          ) : status === 'error' ? (
            <div className={slots.state()}>
              <ErrorState
                flag="artifact failed"
                title={errorMessage ?? 'The preview did not render.'}
                className="border-0 bg-transparent shadow-none"
              />
            </div>
          ) : status === 'empty' ? (
            <div className={slots.state()}>
              <p className="m-0 font-mono text-[0.72rem] tracking-[0.08em] text-ink-muted uppercase">
                nothing produced yet
              </p>
            </div>
          ) : (
            children
          )}
        </div>
      </figure>
    );
  },
);

ArtifactPreview.displayName = 'ArtifactPreview';
