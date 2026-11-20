/*
 * Pretext-backed text measurement (PRD §5.2). prepare() runs once per
 * text+font after the webfont is ready; layout() re-runs on container
 * resize — pure arithmetic, no DOM reflow.
 *
 * Cypher has two deliberate truncation interfaces: single-line labels use
 * TruncationTooltip's prop-for-that `truncated` signal over CSS
 * `text-overflow: ellipsis`; multi-line text uses this Pretext hook for
 * line-aware measurement and clamp height. Callers never synchronize either
 * path with a second, hand-written font description.
 */
import { useEffect, useMemo, useState, type RefObject } from 'react';
import { prepare, layout, type PreparedText } from '@chenglou/pretext';

export interface TextMetricsOptions {
  text: string;
  /** Lines shown before the text is considered truncated. */
  maxLines: number;
}

export interface TextMetrics {
  /** False until the font is loaded and the container is measured. */
  ready: boolean;
  lineCount: number;
  /** Natural height of the full text at the current width, px. */
  height: number;
  /** Height of the visible clamp window, px. */
  clampHeight: number;
  truncated: boolean;
}

const FALLBACK: TextMetrics = {
  ready: false,
  lineCount: 0,
  height: 0,
  clampHeight: 0,
  truncated: false,
};

interface ElementTextStyle {
  font: string;
  lineHeight: number;
  width: number;
}

interface ExplicitTextMetricsOptions extends TextMetricsOptions {
  font: string | null;
  lineHeight: number;
  width: number;
}

function readElementTextStyle(element: HTMLElement, width: number): ElementTextStyle | null {
  const style = getComputedStyle(element);
  const fontSize = Number.parseFloat(style.fontSize);
  const computedLineHeight = Number.parseFloat(style.lineHeight);
  const lineHeight = Number.isFinite(computedLineHeight) ? computedLineHeight : fontSize * 1.4;

  if (!Number.isFinite(lineHeight)) return null;

  return {
    font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    lineHeight,
    width,
  };
}

function useExplicitTextMetrics({
  text,
  font,
  lineHeight,
  width,
  maxLines,
}: ExplicitTextMetricsOptions): TextMetrics {
  const [loadedFont, setLoadedFont] = useState<{ font: string; text: string } | null>(null);

  useEffect(() => {
    if (!font || !('fonts' in document)) return;
    let cancelled = false;
    document.fonts
      .load(font, text)
      .catch(() => [])
      .then(() => {
        if (!cancelled) setLoadedFont({ font, text });
      });
    return () => {
      cancelled = true;
    };
  }, [font, text]);

  const prepared = useMemo<PreparedText | null>(() => {
    if (!font || loadedFont?.font !== font || loadedFont.text !== text) return null;
    try {
      return prepare(text, font);
    } catch {
      // No canvas text measurement in this runtime (e.g. jsdom) —
      // callers keep their CSS clamp fallback.
      return null;
    }
  }, [loadedFont, text, font]);

  return useMemo(() => {
    if (prepared === null || width <= 0) return FALLBACK;
    const { height, lineCount } = layout(prepared, width, lineHeight);
    const visibleLines = Math.min(lineCount, maxLines);
    return {
      ready: true,
      lineCount,
      height,
      clampHeight: Math.max(1, visibleLines) * lineHeight,
      truncated: lineCount > maxLines,
    };
  }, [prepared, width, lineHeight, maxLines]);
}

export function useTextMetrics(
  containerRef: RefObject<HTMLElement | null>,
  { text, maxLines }: TextMetricsOptions,
): TextMetrics {
  const [elementStyle, setElementStyle] = useState<ElementTextStyle | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    let measuredWidth = element.getBoundingClientRect().width;
    const update = (observedWidth?: number) => {
      measuredWidth = observedWidth ?? measuredWidth;
      const next = readElementTextStyle(element, measuredWidth);
      setElementStyle((current) =>
        current?.font === next?.font &&
        current?.lineHeight === next?.lineHeight &&
        current?.width === next?.width
          ? current
          : next,
      );
    };

    update();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      update(entry?.contentBoxSize?.[0]?.inlineSize ?? entry?.contentRect.width);
    });
    resizeObserver.observe(element);

    const styleObserver =
      typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => update());
    if (styleObserver) {
      for (
        let ancestor: HTMLElement | null = element;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        styleObserver.observe(ancestor, {
          attributes: true,
          attributeFilter: ['class', 'style', 'data-theme'],
        });
      }
    }

    return () => {
      resizeObserver.disconnect();
      styleObserver?.disconnect();
    };
  }, [containerRef, text]);

  return useExplicitTextMetrics({
    text,
    font: elementStyle?.font ?? null,
    lineHeight: elementStyle?.lineHeight ?? 0,
    width: elementStyle?.width ?? 0,
    maxLines,
  });
}
