import { useId, type ReactNode } from 'react';

export interface ChartAccessibilityProps {
  /** Add a closed “View data” disclosure below the plot. Defaults to false. */
  dataTable?: boolean;
  /** Accessible name and optional table caption. Adds no visible heading or hover tooltip. */
  chartTitle?: string;
  /** A short summary of the data for screen readers. */
  description?: string;
}

interface ChartSvgProps {
  width: number;
  height: number;
  label: string;
  description: string | undefined;
  children: ReactNode;
}

export function ChartSvg({ width, height, label, description, children }: ChartSvgProps) {
  const id = useId();
  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={label}
      aria-describedby={description !== undefined ? id : undefined}
    >
      {description !== undefined && <desc id={id}>{description}</desc>}
      {children}
    </svg>
  );
}
