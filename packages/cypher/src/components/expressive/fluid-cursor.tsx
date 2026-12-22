import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface FluidCursorProps extends ComponentPropsWithoutRef<'div'> {
  simResolution?: number;
  dyeResolution?: number;
  densityDissipation?: number;
  velocityDissipation?: number;
  pressure?: number;
  pressureIterations?: number;
  curl?: number;
  splatRadius?: number;
  splatForce?: number;
  /**
   * Where the dye color comes from. 'accent' (default) reads the theme's
   * --cy-accent and splats tinted variations of it — so the fluid is ours
   * and re-tints on a theme switch. 'spectrum' is the classic rainbow.
   */
  colorSource?: 'accent' | 'spectrum';
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

/*
 * FluidCursor — a GPU fluid simulation that follows the pointer (Navier-
 * Stokes: advection · curl+vorticity · divergence · Jacobi pressure ·
 * gradient subtract), ported to React from the canonical WebGL fluid sim.
 *
 * Ours, not theirs: the dye is drawn from --cy-accent (not random rainbow),
 * so it speaks in the active theme's voice and re-tints when the theme
 * flips. Fixed, behind content, pointer-events-none, and fully disabled
 * under prefers-reduced-motion or on a coarse (touch) pointer — an ambient
 * flourish that never fights the work. Mount once near the root of an
 * expressive surface.
 */
/** @summary Simulates fluid motion along the pointer's path. */
export function FluidCursor({
  simResolution = 128,
  dyeResolution = 1024,
  densityDissipation = 3.2,
  velocityDissipation = 2.2,
  pressure = 0.8,
  pressureIterations = 20,
  curl = 24,
  splatRadius = 0.18,
  splatForce = 5200,
  colorSource = 'accent',
  className,
  ...props
}: FluidCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    // No cursor to follow on touch. Skip entirely — never acquire a WebGL
    // context, start a rAF loop, or attach listeners — so a phone doesn't burn
    // battery simulating fluid for a pointer that will never arrive.
    if (
      typeof matchMedia !== 'undefined' &&
      !matchMedia('(hover: hover) and (pointer: fine)').matches
    )
      return;

    const config = {
      SIM_RESOLUTION: simResolution,
      DYE_RESOLUTION: dyeResolution,
      DENSITY_DISSIPATION: densityDissipation,
      VELOCITY_DISSIPATION: velocityDissipation,
      PRESSURE: pressure,
      PRESSURE_ITERATIONS: pressureIterations,
      CURL: curl,
      SPLAT_RADIUS: splatRadius,
      SPLAT_FORCE: splatForce,
    };

    // ——— theme accent → base dye color (kept fresh each frame group) ———
    const readAccent = (): ColorRGB => {
      if (colorSource === 'spectrum') return HSVtoRGB(Math.random(), 1, 1);
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--cy-accent').trim();
      const base = parseColor(raw) ?? { r: 0.14, g: 0.32, b: 0.78 };
      // jitter around the accent's hue for life, keep it recognisably the accent
      const hsv = RGBtoHSV(base);
      return HSVtoRGB(
        (hsv.h + (Math.random() - 0.5) * 0.08 + 1) % 1,
        Math.min(1, hsv.s + 0.1),
        Math.max(0.6, hsv.v),
      );
    };

    const { gl: glContext, ext } = getWebGLContext(canvasEl);
    if (!glContext) return;
    const gl: WebGLRenderingContext = glContext;
    const canvas: HTMLCanvasElement = canvasEl;

    // —————————————————————————————— shaders ——————————————————————————————
    const baseVertex = compile(
      gl,
      gl.VERTEX_SHADER,
      `
      precision highp float; attribute vec2 aPosition;
      varying vec2 vUv, vL, vR, vT, vB; uniform vec2 texelSize;
      void main () { vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.); vR = vUv + vec2(texelSize.x, 0.);
        vT = vUv + vec2(0., texelSize.y); vB = vUv - vec2(0., texelSize.y);
        gl_Position = vec4(aPosition, 0., 1.); }`,
    )!;
    const copyShader = frag(
      gl,
      `uniform sampler2D uTexture; void main(){ gl_FragColor = texture2D(uTexture, vUv); }`,
    );
    const clearShader = frag(
      gl,
      `uniform sampler2D uTexture; uniform float value; void main(){ gl_FragColor = value * texture2D(uTexture, vUv); }`,
    );
    const splatShader = frag(
      gl,
      `
      uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color;
      uniform vec2 point; uniform float radius;
      void main(){ vec2 p = vUv - point.xy; p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz; gl_FragColor = vec4(base + splat, 1.); }`,
    );
    const advectionShader = frag(
      gl,
      `
      uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texelSize;
      uniform float dt; uniform float dissipation;
      void main(){ vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
        float decay = 1.0 + dissipation * dt; gl_FragColor = result / decay; }`,
    );
    const divergenceShader = frag(
      gl,
      `
      uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
        if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
        float div = 0.5 * (R - L + T - B); gl_FragColor = vec4(div, 0., 0., 1.); }`,
    );
    const curlShader = frag(
      gl,
      `
      uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B; gl_FragColor = vec4(0.5 * vorticity, 0., 0., 1.); }`,
    );
    const vorticityShader = frag(
      gl,
      `
      uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
      void main(){ float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001; force *= curl * C; force.y *= -1.0;
        vec2 velocity = texture2D(uVelocity, vUv).xy; velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0); gl_FragColor = vec4(velocity, 0., 1.); }`,
    );
    const pressureShader = frag(
      gl,
      `
      uniform sampler2D uPressure; uniform sampler2D uDivergence;
      void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25; gl_FragColor = vec4(pressure, 0., 0., 1.); }`,
    );
    const gradientShader = frag(
      gl,
      `
      uniform sampler2D uPressure; uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy; velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0., 1.); }`,
    );
    const displayShader = frag(
      gl,
      `
      uniform sampler2D uTexture;
      void main(){ vec3 c = texture2D(uTexture, vUv).rgb;
        float a = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c, a); }`,
    );

    function frag(gl: WebGLRenderingContext, source: string) {
      return compile(
        gl,
        gl.FRAGMENT_SHADER,
        `precision highp float; precision highp sampler2D; varying highp vec2 vUv, vL, vR, vT, vB;\n${source}`,
      )!;
    }

    const programs = {
      copy: new Program(gl, baseVertex, copyShader),
      clear: new Program(gl, baseVertex, clearShader),
      splat: new Program(gl, baseVertex, splatShader),
      advection: new Program(gl, baseVertex, advectionShader),
      divergence: new Program(gl, baseVertex, divergenceShader),
      curl: new Program(gl, baseVertex, curlShader),
      vorticity: new Program(gl, baseVertex, vorticityShader),
      pressure: new Program(gl, baseVertex, pressureShader),
      gradient: new Program(gl, baseVertex, gradientShader),
      display: new Program(gl, baseVertex, displayShader),
    };

    // ——— fullscreen quad ———
    const blit = (() => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
        gl.STATIC_DRAW,
      );
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(0);
      return (target: FBO | null) => {
        if (!target) {
          gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        } else {
          gl.viewport(0, 0, target.width, target.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        }
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      };
    })();

    let dye: DoubleFBO, velocity: DoubleFBO, divergence: FBO, curlFBO: FBO, pressureFBO: DoubleFBO;

    function initFramebuffers() {
      const simRes = getResolution(config.SIM_RESOLUTION);
      const dyeRes = getResolution(config.DYE_RESOLUTION);
      const texType = ext.halfFloat;
      const rgba = ext.formatRGBA,
        rg = ext.formatRG,
        r = ext.formatR;
      const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
      dye = createDoubleFBO(
        gl,
        dyeRes.width,
        dyeRes.height,
        rgba.internalFormat,
        rgba.format,
        texType,
        filtering,
      );
      velocity = createDoubleFBO(
        gl,
        simRes.width,
        simRes.height,
        rg.internalFormat,
        rg.format,
        texType,
        filtering,
      );
      divergence = createFBO(
        gl,
        simRes.width,
        simRes.height,
        r.internalFormat,
        r.format,
        texType,
        gl.NEAREST,
      );
      curlFBO = createFBO(
        gl,
        simRes.width,
        simRes.height,
        r.internalFormat,
        r.format,
        texType,
        gl.NEAREST,
      );
      pressureFBO = createDoubleFBO(
        gl,
        simRes.width,
        simRes.height,
        r.internalFormat,
        r.format,
        texType,
        gl.NEAREST,
      );
    }

    const pointers = [newPointer()];

    function splat(x: number, y: number, dx: number, dy: number, color: ColorRGB) {
      programs.splat.bind();
      gl.uniform1i(programs.splat.uniforms['uTarget'] ?? null, velocity.read.attach(0));
      gl.uniform1f(programs.splat.uniforms['aspectRatio'] ?? null, canvas.width / canvas.height);
      gl.uniform2f(programs.splat.uniforms['point'] ?? null, x, y);
      gl.uniform3f(programs.splat.uniforms['color'] ?? null, dx, dy, 0);
      gl.uniform1f(
        programs.splat.uniforms['radius'] ?? null,
        correctRadius(config.SPLAT_RADIUS / 100),
      );
      blit(velocity.write);
      velocity.swap();
      gl.uniform1i(programs.splat.uniforms['uTarget'] ?? null, dye.read.attach(0));
      gl.uniform3f(programs.splat.uniforms['color'] ?? null, color.r, color.g, color.b);
      blit(dye.write);
      dye.swap();
    }

    function correctRadius(radius: number) {
      const aspect = canvas.width / canvas.height;
      return aspect > 1 ? radius * aspect : radius;
    }

    function step(dt: number) {
      gl.disable(gl.BLEND);
      programs.curl.bind();
      gl.uniform2f(
        programs.curl.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.curl.uniforms['uVelocity'] ?? null, velocity.read.attach(0));
      blit(curlFBO);

      programs.vorticity.bind();
      gl.uniform2f(
        programs.vorticity.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.vorticity.uniforms['uVelocity'] ?? null, velocity.read.attach(0));
      gl.uniform1i(programs.vorticity.uniforms['uCurl'] ?? null, curlFBO.attach(1));
      gl.uniform1f(programs.vorticity.uniforms['curl'] ?? null, config.CURL);
      gl.uniform1f(programs.vorticity.uniforms['dt'] ?? null, dt);
      blit(velocity.write);
      velocity.swap();

      programs.divergence.bind();
      gl.uniform2f(
        programs.divergence.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.divergence.uniforms['uVelocity'] ?? null, velocity.read.attach(0));
      blit(divergence);

      programs.clear.bind();
      gl.uniform1i(programs.clear.uniforms['uTexture'] ?? null, pressureFBO.read.attach(0));
      gl.uniform1f(programs.clear.uniforms['value'] ?? null, config.PRESSURE);
      blit(pressureFBO.write);
      pressureFBO.swap();

      programs.pressure.bind();
      gl.uniform2f(
        programs.pressure.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.pressure.uniforms['uDivergence'] ?? null, divergence.attach(0));
      for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(programs.pressure.uniforms['uPressure'] ?? null, pressureFBO.read.attach(1));
        blit(pressureFBO.write);
        pressureFBO.swap();
      }

      programs.gradient.bind();
      gl.uniform2f(
        programs.gradient.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.gradient.uniforms['uPressure'] ?? null, pressureFBO.read.attach(0));
      gl.uniform1i(programs.gradient.uniforms['uVelocity'] ?? null, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      programs.advection.bind();
      gl.uniform2f(
        programs.advection.uniforms['texelSize'] ?? null,
        velocity.texelSizeX,
        velocity.texelSizeY,
      );
      gl.uniform1i(programs.advection.uniforms['uVelocity'] ?? null, velocity.read.attach(0));
      gl.uniform1i(programs.advection.uniforms['uSource'] ?? null, velocity.read.attach(0));
      gl.uniform1f(programs.advection.uniforms['dt'] ?? null, dt);
      gl.uniform1f(programs.advection.uniforms['dissipation'] ?? null, config.VELOCITY_DISSIPATION);
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(programs.advection.uniforms['uVelocity'] ?? null, velocity.read.attach(0));
      gl.uniform1i(programs.advection.uniforms['uSource'] ?? null, dye.read.attach(1));
      gl.uniform1f(programs.advection.uniforms['dissipation'] ?? null, config.DENSITY_DISSIPATION);
      blit(dye.write);
      dye.swap();
    }

    function render() {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      programs.display.bind();
      gl.uniform1i(programs.display.uniforms['uTexture'] ?? null, dye.read.attach(0));
      blit(null);
    }

    let lastTime = Date.now();
    let raf = 0;
    function frame() {
      const now = Date.now();
      const dt = Math.min((now - lastTime) / 1000, 0.016666);
      lastTime = now;
      for (const p of pointers) {
        if (p.moved) {
          p.moved = false;
          const color = p.color;
          splat(
            p.texcoordX,
            p.texcoordY,
            p.deltaX * config.SPLAT_FORCE,
            p.deltaY * config.SPLAT_FORCE,
            color,
          );
        }
      }
      step(dt);
      render();
      raf = requestAnimationFrame(frame);
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(canvas.clientWidth * dpr);
      const h = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        initFramebuffers();
      }
    }

    function updatePointer(p: Pointer, x: number, y: number) {
      p.deltaX = (x - p.prevX) / canvas.clientWidth;
      p.deltaY = (p.prevY - y) / canvas.clientHeight;
      p.prevX = x;
      p.prevY = y;
      p.texcoordX = x / canvas.clientWidth;
      p.texcoordY = 1 - y / canvas.clientHeight;
      p.moved = Math.abs(p.deltaX) > 0 || Math.abs(p.deltaY) > 0;
      p.color = readAccent();
    }

    const onMove = (e: PointerEvent) => {
      const pointer = pointers[0];
      if (!pointer) return;
      const rect = canvas.getBoundingClientRect();
      updatePointer(pointer, e.clientX - rect.left, e.clientY - rect.top);
    };

    // Pause the loop while the tab is backgrounded (rAF already throttles, but
    // this is explicit and resets the clock so dt doesn't jump on return).
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        lastTime = Date.now();
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    initFramebuffers();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      const lose = gl.getExtension('WEBGL_lose_context');
      lose?.loseContext();
    };
  }, [
    simResolution,
    dyeResolution,
    densityDissipation,
    velocityDissipation,
    pressure,
    pressureIterations,
    curl,
    splatRadius,
    splatForce,
    colorSource,
  ]);

  return (
    <div
      className={cn('pointer-events-none fixed inset-0 -z-[1]', className)}
      aria-hidden="true"
      {...props}
    >
      <canvas ref={canvasRef} className="size-full" />
    </div>
  );
}

FluidCursor.displayName = 'FluidCursor';

// —————————————————————————————— WebGL plumbing ——————————————————————————————
interface Pointer {
  prevX: number;
  prevY: number;
  texcoordX: number;
  texcoordY: number;
  deltaX: number;
  deltaY: number;
  moved: boolean;
  color: ColorRGB;
}
function newPointer(): Pointer {
  return {
    prevX: 0,
    prevY: 0,
    texcoordX: 0,
    texcoordY: 0,
    deltaX: 0,
    deltaY: 0,
    moved: false,
    color: { r: 0.15, g: 0.3, b: 0.7 },
  };
}

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}
interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

class Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation> = {};
  gl: WebGLRenderingContext;
  constructor(gl: WebGLRenderingContext, vertex: WebGLShader, fragment: WebGLShader) {
    this.gl = gl;
    this.program = gl.createProgram()!;
    gl.attachShader(this.program, vertex);
    gl.attachShader(this.program, fragment);
    gl.linkProgram(this.program);
    const count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(this.program, i)!.name;
      this.uniforms[name] = gl.getUniformLocation(this.program, name)!;
    }
  }
  bind() {
    this.gl.useProgram(this.program);
  }
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

function getWebGLContext(canvas: HTMLCanvasElement) {
  const params = {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    preserveDrawingBuffer: false,
  } as const;
  const gl = (canvas.getContext('webgl2', params) ||
    canvas.getContext('webgl', params)) as WebGLRenderingContext | null;
  if (!gl) return { gl: null, ext: null as never };
  const isWebGL2 = 'drawBuffers' in gl;
  let halfFloat: number, supportLinearFiltering: unknown;
  if (isWebGL2) {
    (gl as WebGL2RenderingContext).getExtension('EXT_color_buffer_float');
    supportLinearFiltering = (gl as WebGL2RenderingContext).getExtension(
      'OES_texture_float_linear',
    );
    halfFloat = (gl as WebGL2RenderingContext).HALF_FLOAT;
  } else {
    const hf = gl.getExtension('OES_texture_half_float');
    supportLinearFiltering = gl.getExtension('OES_texture_half_float_linear');
    halfFloat = hf ? hf.HALF_FLOAT_OES : gl.UNSIGNED_BYTE;
  }
  gl.clearColor(0, 0, 0, 1);
  const fmt = (internal: number, format: number, type: number) => ({
    internalFormat: internal,
    format,
    type,
  });
  const formatRGBA = isWebGL2
    ? fmt((gl as WebGL2RenderingContext).RGBA16F, gl.RGBA, halfFloat)
    : fmt(gl.RGBA, gl.RGBA, halfFloat);
  const formatRG = isWebGL2
    ? fmt((gl as WebGL2RenderingContext).RG16F, (gl as WebGL2RenderingContext).RG, halfFloat)
    : fmt(gl.RGBA, gl.RGBA, halfFloat);
  const formatR = isWebGL2
    ? fmt((gl as WebGL2RenderingContext).R16F, (gl as WebGL2RenderingContext).RED, halfFloat)
    : fmt(gl.RGBA, gl.RGBA, halfFloat);
  return { gl, ext: { halfFloat, supportLinearFiltering, formatRGBA, formatRG, formatR } };
}

function createFBO(
  gl: WebGLRenderingContext,
  w: number,
  h: number,
  internalFormat: number,
  format: number,
  type: number,
  param: number,
): FBO {
  gl.activeTexture(gl.TEXTURE0);
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const texelSizeX = 1 / w,
    texelSizeY = 1 / h;
  return {
    texture,
    fbo,
    width: w,
    height: h,
    texelSizeX,
    texelSizeY,
    attach(id: number) {
      gl.activeTexture(gl.TEXTURE0 + id);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      return id;
    },
  };
}

function createDoubleFBO(
  gl: WebGLRenderingContext,
  w: number,
  h: number,
  internalFormat: number,
  format: number,
  type: number,
  param: number,
): DoubleFBO {
  let fbo1 = createFBO(gl, w, h, internalFormat, format, type, param);
  let fbo2 = createFBO(gl, w, h, internalFormat, format, type, param);
  return {
    width: w,
    height: h,
    texelSizeX: fbo1.texelSizeX,
    texelSizeY: fbo1.texelSizeY,
    get read() {
      return fbo1;
    },
    set read(v) {
      fbo1 = v;
    },
    get write() {
      return fbo2;
    },
    set write(v) {
      fbo2 = v;
    },
    swap() {
      const t = fbo1;
      fbo1 = fbo2;
      fbo2 = t;
    },
  };
}

function getResolution(resolution: number) {
  const aspect = 1;
  const max = Math.round(resolution * Math.max(aspect, 1));
  const min = Math.round(resolution);
  return { width: max, height: min };
}

// —————————————————————————————— color helpers ——————————————————————————————
function HSVtoRGB(h: number, s: number, v: number): ColorRGB {
  const i = Math.floor(h * 6),
    f = h * 6 - i;
  const p = v * (1 - s),
    q = v * (1 - f * s),
    t = v * (1 - (1 - f) * s);
  const swatches: [number, number, number][] = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ];
  // i % 6 is always 0-5, within swatches' fixed 6-entry bounds
  const [r, g, b] = swatches[i % 6]!;
  return { r: r * 0.18, g: g * 0.18, b: b * 0.18 };
}
function RGBtoHSV({ r, g, b }: ColorRGB) {
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
function parseColor(raw: string): ColorRGB | null {
  const hex = raw.replace('#', '');
  if (/^[0-9a-f]{6}$/i.test(hex))
    return {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
    };
  const m = raw.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const captured = m[1];
    if (captured === undefined) return null;
    const [r, g, b] = captured.split(',').map((n) => parseFloat(n) / 255);
    if (r === undefined || g === undefined || b === undefined) return null;
    return { r, g, b };
  }
  return null;
}
