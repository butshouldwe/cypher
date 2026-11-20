/*
 * D2's silhouette vocabulary: one function per theme shape, all returning
 * SVG path data for a w×h node. The silhouette IS the theme signature.
 */

export function nodePath(shape: string, w: number, h: number): string {
  switch (shape) {
    case 'sharp-rect':
      return `M0,0 H${w} V${h} H0 Z`;
    case 'chamfered': {
      const c = 9;
      return `M${c},0 H${w - c} L${w},${c} V${h - c} L${w - c},${h} H${c} L0,${h - c} V${c} Z`;
    }
    case 'hexagon': {
      const inset = Math.min(18, w * 0.14);
      return `M${inset},0 H${w - inset} L${w},${h / 2} L${w - inset},${h} H${inset} L0,${h / 2} Z`;
    }
    case 'pill': {
      const r = h / 2;
      return `M${r},0 H${w - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 ${r},0 Z`;
    }
    case 'diamond':
      return `M${w / 2},${-6} L${w + 10},${h / 2} L${w / 2},${h + 6} L${-10},${h / 2} Z`;
    case 'cylinder': {
      const e = Math.min(7, h * 0.16);
      return `M0,${e} A${w / 2},${e} 0 0 1 ${w},${e} V${h - e} A${w / 2},${e} 0 0 1 0,${h - e} Z M0,${e} A${w / 2},${e} 0 0 0 ${w},${e}`;
    }
    default: {
      const r = 8;
      return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
    }
  }
}
