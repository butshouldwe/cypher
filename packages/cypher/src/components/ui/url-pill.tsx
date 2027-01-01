import { useState, type ReactNode } from 'react';
import { urlPill, type UrlPillVariants } from './url-pill.variants';
import { Link } from './link';

export interface UrlPillProps extends UrlPillVariants {
  /** Absolute, public web address. Other schemes render as text. */
  href: string;
  /** Context before the site name, never a replacement for it. */
  label?: string;
  /** A local, decorative mark. Do not pass a remote image or a control. */
  icon?: ReactNode;
}

function webAddress(href: string): URL | null {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

// A word break adds a wrapping opportunity without adding a character to copied text.
function breakAfterDots(text: string) {
  return text
    .split('.')
    .flatMap((part, index) => (index === 0 ? [part] : ['.', <wbr key={index} />, part]));
}

/**
 * Use when the destination itself matters, such as a source in a sentence or table.
 * Choose Link for prose navigation, Badge for status or CitationCard for a title
 * and excerpt. The address is public, including any user info and query string.
 * @summary Links to a web address while keeping its complete site name visible.
 */
export function UrlPill({ href, label, icon, variant = 'path' }: UrlPillProps) {
  const [expanded, setExpanded] = useState(false);
  const url = webAddress(href);
  if (!url) return <bdi className="wrap-anywhere">{href}</bdi>;
  const styles = urlPill({ variant });
  return (
    <span dir="ltr" className={styles.root()}>
      <Link
        className={styles.link()}
        href={url.href}
        aria-label={label ? `${label} ${url.href}` : url.href}
      >
        {icon && (
          <span aria-hidden="true" className="me-1.5 size-4 shrink-0 self-center [&>svg]:size-full">
            {icon}
          </span>
        )}
        {label && <bdi className={styles.label()}>{label}</bdi>}
        <span className="flex min-w-0 items-baseline">
          <bdi dir="ltr" className={styles.host()}>
            {breakAfterDots(url.host)}
          </bdi>
          {variant === 'path' && url.pathname !== '/' && (
            <span className={styles.path()}>{url.pathname}</span>
          )}
        </span>
      </Link>
      {/* Compare serialized URLs so even an empty ? or # stays discoverable. */}
      {url.href !== `https://${url.host}/` && (
        <>
          <button
            type="button"
            className={styles.toggle()}
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Hide' : 'Show'} full address for ${url.host}`}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '−' : <span className="relative -top-0.5">…</span>}
          </button>
          {expanded && (
            <bdi dir="ltr" className={styles.address()}>
              {breakAfterDots(url.href)}
            </bdi>
          )}
        </>
      )}
    </span>
  );
}
