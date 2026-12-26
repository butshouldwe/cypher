import { Graticule, Mercator } from '@visx/geo';
import { useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import * as topojson from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world from 'world-atlas/land-110m.json' with { type: 'json' };
import { cn } from '@/lib/cn';
import { ChartContainer } from '../charts/chart-container';
import { ChartTooltip } from '../charts/chart-tooltip';

export interface MapMarker {
  id: string;
  longitude: number;
  latitude: number;
  label: ReactNode;
  detail?: ReactNode;
}

export interface CypherMapProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  markers?: MapMarker[];
  height?: number;
  /** Cluster markers closer than this many pixels. */
  clusterRadius?: number;
  center?: [number, number];
  zoom?: number;
}

function clusterId(items: MapMarker[]): string {
  const [first] = items;
  if (items.length === 1 && first) return first.id;
  return items.map((m) => m.id).join('+');
}

const land = topojson.feature(
  world as unknown as Topology,
  (world as unknown as { objects: { land: GeometryCollection } }).objects.land,
);

/*
 * The printed atlas — projection-rendered SVG (visx geo over vendored
 * world topology), not network tiles: offline, themeable, and honest
 * about being a diagram. Markers cluster by pixel distance.
 */
export function CypherMap({
  markers = [],
  height = 340,
  clusterRadius = 26,
  center = [10, 20],
  zoom = 1,
  className,
  ...props
}: CypherMapProps) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <ChartContainer
      height={height}
      className={cn('overflow-hidden rounded-surface border border-line bg-paper', className)}
      {...props}
    >
      {({ width, height: h }) => (
        <MapInner
          width={width}
          height={h}
          markers={markers}
          clusterRadius={clusterRadius}
          center={center}
          zoom={zoom}
          active={active}
          onActivate={setActive}
        />
      )}
    </ChartContainer>
  );
}

type Point = { x: number; y: number };

// Shift the invisible square inward at the map edges, not the ink.
const offset = (position: number, extent: number) =>
  `clamp(var(--cy-target-min) - ${extent - position}px, var(--cy-target-min) / 2, ${position}px)`;

// Cut the target at each perpendicular bisector. A later button in paint
// order must not steal taps on the near side of an earlier marker.
function markerStyle(
  pin: Point,
  pins: Point[],
  width: number,
  height: number,
): CSSProperties & { [key: `--pin-${string}`]: string } {
  const position = { left: pin.x, top: pin.y };
  if (pin.x < 0 || pin.x > width || pin.y < 0 || pin.y > height) return position;
  let cell = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  for (const other of pins) {
    if (other === pin) continue;
    const dx = other.x - pin.x;
    const dy = other.y - pin.y;
    const side = (p: Point) => (p.x - pin.x - dx / 2) * dx + (p.y - pin.y - dy / 2) * dy;
    const next: Point[] = [];
    for (const [i, a] of cell.entries()) {
      const b = cell[(i + 1) % cell.length]!;
      const start = side(a);
      const end = side(b);
      const inside = start <= 0;
      if (inside) next.push(a);
      const nextInside = end <= 0;
      if (inside !== nextInside) {
        const t = start / (start - end);
        next.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
      }
    }
    cell = next;
  }

  const vertices = cell.map(
    ({ x, y }) => `calc(var(--pin-x) + ${x - pin.x}px) calc(var(--pin-y) + ${y - pin.y}px)`,
  );
  return {
    ...position,
    '--pin-x': offset(pin.x, width),
    '--pin-y': offset(pin.y, height),
    '--pin-cell': vertices.length ? `polygon(${vertices.join(',')})` : 'inset(50%)',
  };
}

function MapInner({
  width,
  height,
  markers,
  clusterRadius,
  center,
  zoom,
  active,
  onActivate,
}: {
  width: number;
  height: number;
  markers: MapMarker[];
  clusterRadius: number;
  center: [number, number];
  zoom: number;
  active: string | null;
  onActivate: (id: string | null) => void;
}) {
  const scale = (width / 630) * 100 * zoom;

  return (
    <div className="relative isolate size-full">
      <Mercator data={[land]} scale={scale} translate={[width / 2, height / 2]} center={center}>
        {(mercator) => {
          const projected = markers
            .map((marker) => {
              const point = mercator.projection([marker.longitude, marker.latitude]);
              return point ? { marker, x: point[0], y: point[1] } : null;
            })
            .filter((p): p is NonNullable<typeof p> => p !== null);

          const clusters: { x: number; y: number; items: MapMarker[] }[] = [];
          for (const point of projected) {
            const near = clusters.find(
              (cluster) => Math.hypot(cluster.x - point.x, cluster.y - point.y) < clusterRadius,
            );
            if (near) {
              near.items.push(point.marker);
              near.x = (near.x * (near.items.length - 1) + point.x) / near.items.length;
              near.y = (near.y * (near.items.length - 1) + point.y) / near.items.length;
            } else {
              clusters.push({ x: point.x, y: point.y, items: [point.marker] });
            }
          }

          return (
            <>
              <svg width={width} height={height} role="img" aria-label="Map">
                <Graticule
                  graticule={(g) => mercator.path(g) ?? ''}
                  stroke="var(--cy-line)"
                  strokeOpacity={0.5}
                />
                {mercator.features.map(({ path }, index) => (
                  <path
                    key={index}
                    d={path ?? ''}
                    fill="var(--cy-surface-pressed)"
                    stroke="var(--cy-line-strong)"
                    strokeWidth={0.6}
                  />
                ))}
              </svg>
              {clusters.map((cluster) => {
                const single = cluster.items.length === 1;
                const id = clusterId(cluster.items);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={single ? `Marker: ${id}` : `Cluster of ${cluster.items.length}`}
                    onClick={() => onActivate(active === id ? null : id)}
                    style={markerStyle(cluster, clusters, width, height)}
                    className={cn(
                      'absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-[var(--cy-border-strong)] border-accent',
                      'transition-transform duration-[var(--cy-dur-fast)] ease-cy hover:scale-110 motion-reduce:transition-none',
                      'cy-map-pin pointer-coarse:hover:scale-100',
                      single
                        ? 'size-3 bg-accent'
                        : 'grid size-6 place-items-center bg-accent-soft font-mono text-[0.6rem] font-medium text-accent tabular-nums',
                    )}
                  >
                    {!single && cluster.items.length}
                  </button>
                );
              })}
              {clusters.map((cluster) => {
                const id = clusterId(cluster.items);
                if (active !== id) return null;
                return (
                  <ChartTooltip
                    key={`tip-${id}`}
                    className="absolute z-10 -translate-x-1/2"
                    style={{ left: cluster.x, top: cluster.y + 12 }}
                    rows={cluster.items.map((item) => ({
                      name: item.label,
                      value: item.detail ?? '',
                    }))}
                  />
                );
              })}
            </>
          );
        }}
      </Mercator>
    </div>
  );
}

CypherMap.displayName = 'CypherMap';
