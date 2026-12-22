// TODO(token): allow #000 — component-specific geometry or concrete data has no semantic token equivalent.
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

/*
 * ShaderCanvas — the runtime every Cypher ambient shader draws on.
 *
 * Fragment contract (GLSL ES 1.00, prepended automatically):
 *   precision highp float;
 *   uniform float u_time;        // seconds, frozen under reduced motion
 *   uniform vec2  u_resolution;  // drawing-buffer pixels
 *   uniform vec3  u_c0..u_c4;    // theme colors (see colorTokens), 0..1 rgb
 * Authors write `void main()` against gl_FragColor and should compose a
 * presentable frame at u_time == 0 (that exact frame is the reduced-motion
 * still).
 *
 * Discipline built in: DPR capped at 2, rAF stops when the tab hides or the
 * canvas leaves the viewport, prefers-reduced-motion renders a single still
 * frame (live to OS changes), context loss re-initializes, colors re-read
 * when data-theme flips. No WebGL → the `fallback` node renders instead.
 * Slow GL (software rasterizers) degrades adaptively: sustained slow frames
 * halve render resolution up to twice; still not ambient-grade → fallback.
 */

export interface ShaderCanvasProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Fragment shader body (GLSL ES 1.00, `void main()`); preamble is provided. */
  fragment: string;
  /** Extra uniforms by name: number → float, [x,y] → vec2, [x,y,z] → vec3. */
  uniforms?: Record<string, number | [number, number] | [number, number, number]>;
  /** Theme tokens surfaced as u_c0..u_c4. */
  colorTokens?: string[];
  /** Render-resolution multiplier (over CSS px; DPR cap still applies). */
  quality?: number;
  /** Rendered instead of the canvas when WebGL is unavailable or too slow. */
  fallback?: ReactNode;
  /** Accessible name; omit for purely decorative (aria-hidden). */
  label?: string;
}

const DEFAULT_TOKENS = [
  '--cy-accent',
  '--cy-chart-series-1',
  '--cy-chart-series-2',
  '--cy-chart-series-3',
  '--cy-surface-canvas',
];

const PREAMBLE = `precision highp float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform vec3 u_c4;
`;

const VERTEX = `attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`;

/** Any CSS color → linear-ish 0..1 rgb triple. Pure parsers first, engine last. */
export function cssColorToVec3(value: string): [number, number, number] {
  const color = value.trim();
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, (ch) => ch + ch) : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number,
    ];
  }
  const rgb = color.match(/^rgba?\(\s*(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)/i);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  const srgb = color.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (srgb) return [Number(srgb[1]), Number(srgb[2]), Number(srgb[3])];
  // Let the engine resolve anything else (named colors, color-mix results).
  if (typeof document !== 'undefined') {
    const scratch = document.createElement('div');
    scratch.style.color = color;
    document.body.appendChild(scratch);
    const resolved = getComputedStyle(scratch).color;
    scratch.remove();
    if (resolved && resolved !== color) return cssColorToVec3(resolved);
  }
  return [0, 0, 0];
}

function readThemeColors(host: HTMLElement, tokens: string[]): [number, number, number][] {
  const styles = getComputedStyle(host);
  return tokens.map((token) => cssColorToVec3(styles.getPropertyValue(token) || '#000'));
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    // A broken shader must degrade to nothing, never crash the page.
    console.error('ShaderCanvas compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** @summary Renders a fragment shader on a canvas. */
export const ShaderCanvas = forwardRef<HTMLDivElement, ShaderCanvasProps>(
  (
    {
      fragment,
      uniforms,
      colorTokens = DEFAULT_TOKENS,
      quality = 1,
      fallback,
      label,
      className,
      ...props
    },
    ref,
  ) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [supported, setSupported] = useState(true);
    const uniformsRef = useRef(uniforms);
    uniformsRef.current = uniforms;

    useEffect(() => {
      const host = hostRef.current;
      const canvas = canvasRef.current;
      if (!host || !canvas) return;

      let gl: WebGLRenderingContext | null = null;
      try {
        gl = canvas.getContext('webgl', {
          antialias: false,
          alpha: true,
          depth: false,
          stencil: false,
        });
      } catch {
        gl = null;
      }
      if (!gl) {
        setSupported(false);
        return;
      }

      let program: WebGLProgram | null = null;
      const shaders: WebGLShader[] = [];
      const programs: WebGLProgram[] = [];
      const buffers: WebGLBuffer[] = [];
      let locations: Record<string, WebGLUniformLocation | null> = {};
      let colors: [number, number, number][] = [];
      let frame = 0;
      let elapsed = 0;
      let last = 0;
      let visible = true;
      let inView = true;
      // Adaptive degradation for software/underpowered GL.
      let qualityScale = 1;
      let slowFrames = 0;
      let terminated = false;
      let teardown = () => {};
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;

      const releaseGl = () => {
        if (!gl) return;
        buffers.forEach((buffer) => gl!.deleteBuffer(buffer));
        programs.forEach((ownedProgram) => gl!.deleteProgram(ownedProgram));
        shaders.forEach((shader) => gl!.deleteShader(shader));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        gl = null;
      };

      const setup = (): boolean => {
        if (!gl) return false;
        const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        const frag = compile(gl, gl.FRAGMENT_SHADER, PREAMBLE + fragment);
        if (vertex) shaders.push(vertex);
        if (frag) shaders.push(frag);
        if (!vertex || !frag) return false;
        program = gl.createProgram();
        if (!program) return false;
        programs.push(program);
        gl.attachShader(program, vertex);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        if (buffer) buffers.push(buffer);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        // One triangle covering clip space — no quad seam, no index buffer.
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        locations = {};
        for (const name of ['u_time', 'u_resolution', 'u_c0', 'u_c1', 'u_c2', 'u_c3', 'u_c4']) {
          locations[name] = gl.getUniformLocation(program, name);
        }
        return true;
      };

      const resize = () => {
        if (!gl) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality * qualityScale;
        canvas.width = Math.max(1, Math.round(host.clientWidth * dpr));
        canvas.height = Math.max(1, Math.round(host.clientHeight * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };

      const draw = () => {
        if (!gl || !program) return;
        // draw() only runs once program is set, which only happens after the
        // uniform loop above has populated both u_time and u_resolution.
        gl.uniform1f(locations['u_time']!, elapsed);
        gl.uniform2f(locations['u_resolution']!, canvas.width, canvas.height);
        colors.forEach((rgb, index) => {
          const location = locations[`u_c${index}`];
          if (location) gl!.uniform3f(location, rgb[0], rgb[1], rgb[2]);
        });
        const extra = uniformsRef.current;
        if (extra) {
          for (const [name, value] of Object.entries(extra)) {
            const location = gl.getUniformLocation(program, name);
            if (!location) continue;
            if (typeof value === 'number') gl.uniform1f(location, value);
            else if (value.length === 2) gl.uniform2f(location, value[0], value[1]);
            else gl.uniform3f(location, value[0], value[1], value[2]);
          }
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      const loop = (now: number) => {
        frame = 0;
        const frameDt = now - last;
        elapsed += Math.min(frameDt / 1000, 0.1);
        last = now;
        // Perf watch: ignore resume gaps; sustained <12.5fps steps render
        // resolution down (halved, twice); past the floor, concede to the
        // fallback — an ambient that janks the page is worse than none.
        if (frameDt < 500) {
          if (frameDt > 80) slowFrames++;
          else slowFrames = Math.max(0, slowFrames - 2);
          if (slowFrames >= 12) {
            slowFrames = 0;
            if (qualityScale > 0.26) {
              qualityScale *= 0.5;
              resize();
            } else {
              teardown();
              setSupported(false);
              return;
            }
          }
        }
        draw();
        schedule();
      };
      const schedule = () => {
        if (terminated || frame || !visible || !inView || reduceMotion?.matches) return;
        last = performance.now();
        frame = requestAnimationFrame(loop);
      };
      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
      };
      const still = () => {
        // The reduced-motion contract: one composed frame, no clock.
        stop();
        draw();
      };

      if (!setup()) {
        releaseGl();
        setSupported(false);
        return;
      }
      colors = readThemeColors(host, colorTokens);
      resize();
      if (reduceMotion?.matches) still();
      else schedule();

      const observer = new ResizeObserver(() => {
        resize();
        if (reduceMotion?.matches) draw();
      });
      observer.observe(host);

      const themeObserver = new MutationObserver(() => {
        colors = readThemeColors(host, colorTokens);
        if (reduceMotion?.matches) draw();
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
        subtree: true,
      });

      const io =
        typeof IntersectionObserver === 'undefined'
          ? null
          : new IntersectionObserver((entries) => {
              inView = entries[0]?.isIntersecting ?? true;
              if (inView) schedule();
              else stop();
            });
      io?.observe(host);

      const onVisibility = () => {
        visible = document.visibilityState !== 'hidden';
        if (visible) schedule();
        else stop();
      };
      const onReduceChange = () => {
        if (reduceMotion?.matches) still();
        else schedule();
      };
      const onLost = (event: Event) => {
        event.preventDefault();
        stop();
      };
      const onRestored = () => {
        if (setup()) {
          resize();
          if (reduceMotion?.matches) still();
          else schedule();
        }
      };
      document.addEventListener('visibilitychange', onVisibility);
      reduceMotion?.addEventListener?.('change', onReduceChange);
      canvas.addEventListener('webglcontextlost', onLost);
      canvas.addEventListener('webglcontextrestored', onRestored);

      teardown = () => {
        if (terminated) return;
        terminated = true;
        stop();
        observer.disconnect();
        themeObserver.disconnect();
        io?.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        reduceMotion?.removeEventListener?.('change', onReduceChange);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
        releaseGl();
      };
      return teardown;
      // fragment/quality/colorTokens changes rebuild the whole rig
      // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [fragment, quality, colorTokens.join(' ')]);

    return (
      <div
        ref={(node) => {
          hostRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={cn('relative overflow-hidden', className)}
        {...props}
      >
        {supported ? (
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        ) : (
          (fallback ?? null)
        )}
      </div>
    );
  },
);

ShaderCanvas.displayName = 'ShaderCanvas';
