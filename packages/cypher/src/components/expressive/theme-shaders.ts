/*
 * The signature shader per world — one fragment per theme, all on
 * the ShaderCanvas contract (u_time, u_resolution, u_c0 accent, u_c1..u_c3
 * series, u_c4 canvas). Shared helpers keep each main() small and bespoke.
 * Every fragment composes a presentable frame at u_time == 0: that exact
 * frame is the reduced-motion still.
 *
 * Register of metaphors: each shader speaks its theme's own language from
 * the token notes (the forge smolders, the cloister sings, the proof runs
 * overnight) — not a palette swap of one effect.
 */
import type { ThemeId } from '../../tokens/tokens.gen';

const HELPERS = `
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
vec2 aspectUv() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.x *= u_resolution.x / u_resolution.y;
  return uv;
}
`;

export interface ThemeShaderEntry {
  fragment: string;
  /** One line: the metaphor this shader performs. */
  note: string;
}

const entry = (note: string, main: string): ThemeShaderEntry => ({
  note,
  fragment: HELPERS + main,
});

export const themeShaders: Record<ThemeId, ThemeShaderEntry> = {
  'masque-of-knives': entry(
    'the masks begin their private dance',
    `void main() {
  vec2 uv = aspectUv();
  vec2 center = vec2(0.5 * u_resolution.x / u_resolution.y, 0.5);
  vec2 p = uv - center;
  float r = length(p);
  float a = atan(p.y, p.x);
  float marble = fbm(uv * 5.2) * 0.12;
  float ring = exp(-abs(r - 0.32) * 120.0);
  float silkA = exp(-abs(r - (0.24 + 0.035 * sin(a * 3.0 + u_time * 0.16))) * 110.0);
  float silkB = exp(-abs(r - (0.39 + 0.028 * cos(a * 4.0 - u_time * 0.12))) * 130.0);
  float candle = pow(max(0.0, cos(a * 5.0 + 0.4)), 18.0) * exp(-abs(r - 0.46) * 8.0);
  float dagger = exp(-length(p - vec2(0.0, -0.02)) * 52.0);
  vec3 col = u_c4 * 0.78 - marble;
  col += u_c1 * ring * 0.18;
  col += u_c0 * silkA * 0.52;
  col += u_c2 * silkB * 0.38;
  col += u_c1 * candle * (0.22 + 0.04 * sin(u_time * 6.0));
  col += u_c3 * dagger * 0.62;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),
  'blood-cathedral': entry(
    'the cathedral begins its midnight office',
    `void main() {
  vec2 uv = aspectUv();
  vec2 center = vec2(0.5 * u_resolution.x / u_resolution.y, 0.48);
  vec2 p = uv - center;
  float angle = atan(p.y, p.x);
  float radius = length(p);
  float rose = abs(sin(angle * 6.0 + u_time * 0.035));
  float lead = smoothstep(0.08, 0.0, min(abs(fract(radius * 8.0) - 0.5), rose * 0.12));
  float glass = smoothstep(0.78, 0.08, radius) * (0.45 + 0.55 * rose);
  float emberField = noise(vec2(uv.x * 46.0, uv.y * 12.0 - u_time * 0.16));
  float embers = smoothstep(0.965, 1.0, emberField) * smoothstep(1.0, 0.2, uv.y);
  float candle = exp(-length(p - vec2(0.0, -0.22)) * 7.0) *
    (0.84 + 0.16 * sin(u_time * 7.0 + noise(uv * 20.0) * 5.0));
  vec3 col = u_c4 * 0.62;
  col = mix(col, mix(u_c4, u_c0, 0.72), glass * 0.52);
  col += u_c1 * lead * 0.2;
  col += u_c0 * candle * 0.34;
  col += u_c1 * embers * 0.72;
  col *= 0.92 + noise(uv * 260.0) * 0.08;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),
  'warchiefs-table': entry(
    'the war room keeps watch over the map',
    `void main() {
  vec2 uv = aspectUv();
  float grain = noise(vec2(uv.x * 5.0, uv.y * 95.0)) * 0.16;
  float relief = fbm(uv * 4.4 + vec2(0.0, u_time * 0.012));
  float contour = smoothstep(0.025, 0.0, abs(fract(relief * 8.0) - 0.5));
  vec2 a = vec2(0.28, 0.34);
  vec2 b = vec2(0.86, 0.68);
  vec2 pa = uv - a;
  vec2 ba = b - a;
  float route = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  float cord = exp(-route * 180.0) * (0.58 + 0.42 * sin(u_time * 1.2 - route * 42.0));
  float watch = exp(-length(uv - vec2(0.56, 0.5)) * 4.2);
  vec3 col = mix(u_c4 * 0.82, u_c1 * 0.2 + u_c4 * 0.8, relief * 0.42);
  col -= grain * 0.15;
  col += u_c1 * contour * 0.12;
  col += u_c0 * cord * 0.72;
  col += u_c2 * watch * 0.16;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  core: entry(
    'ink settles into the paper grain',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.03;
  float pool = fbm(uv * 2.2 + vec2(t, -t * 0.6) + fbm(uv * 3.1 - t));
  float grain = noise(uv * 240.0) * 0.05;
  vec3 col = mix(u_c4, mix(u_c4, u_c0, 0.35), smoothstep(0.45, 0.9, pool) * (0.4 + uv.y * 0.3));
  float glint = pow(fbm(uv * 5.0 + t * 2.0), 8.0);
  col += u_c0 * glint * 0.35;
  gl_FragColor = vec4(col - grain, 1.0);
}`,
  ),

  cypher: entry(
    'the beat keeps the stage warm',
    `void main() {
  vec2 uv = aspectUv();
  float beat = pow(0.5 + 0.5 * sin(u_time * 5.44), 4.0);
  vec3 col = u_c4 * 0.9;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float y = 0.28 + fi * 0.15;
    float wave = sin(uv.x * (7.0 + fi * 3.0) + u_time * (0.6 + fi * 0.2) + fi * 9.0)
               * (0.012 + 0.02 * beat);
    float d = abs(uv.y - y - wave);
    col += u_c0 * exp(-d * 220.0) * (0.25 + beat * 0.5) / (1.0 + fi);
    col += u_c1 * exp(-d * 60.0) * 0.05;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  architect: entry(
    'the night shift keeps drafting',
    `void main() {
  vec2 uv = aspectUv();
  vec3 col = u_c4;
  vec2 g = fract(uv * 14.0);
  float grid = max(smoothstep(0.97, 1.0, g.x), smoothstep(0.97, 1.0, g.y));
  col = mix(col, u_c1, grid * 0.22);
  float head = fract(u_time * 0.04);
  float plot = exp(-abs(uv.y - head) * 90.0);
  col += u_c0 * plot * 0.3;
  float trace = smoothstep(0.015, 0.0, abs(fbm(vec2(uv.x * 2.0, head * 3.0)) * 0.5 + 0.25 - uv.y));
  col += u_c0 * trace * smoothstep(head, head - 0.35, uv.y) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  hud: entry(
    'a level horizon between fixed reticles',
    `void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;
  float px = 1.0 / u_resolution.y;
  vec2 corner = abs(p) - vec2(0.30, 0.18);
  float edge = max(corner.x, corner.y);
  float frame = (1.0 - smoothstep(px, 2.0 * px, abs(edge))) * step(-0.04, min(corner.x, corner.y));
  float level = abs(p.y - 0.04 * sin(u_time * 0.3));
  float horizon = (1.0 - smoothstep(0.0, 2.0 * px, level)) * (1.0 - smoothstep(0.2, 0.28, abs(p.x)));
  gl_FragColor = vec4(mix(u_c4, u_c0, 0.45 * frame + 0.65 * horizon), 1.0);
}`,
  ),
  hermes: entry(
    'the carrier hum under the message',
    `void main() {
  vec2 uv = aspectUv();
  vec3 col = u_c4 * 0.94;
  float carrier = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.5 + sin(uv.x * (3.0 + fi * 2.0) - u_time * (0.25 + fi * 0.12) + fi * 4.0)
      * (0.1 - fi * 0.02);
    carrier += exp(-abs(uv.y - y) * (100.0 + fi * 60.0)) * (0.5 - fi * 0.12);
  }
  col += u_c0 * carrier * 0.55;
  col += u_c2 * fbm(uv * 3.0 + u_time * 0.02) * 0.05;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  teaching: entry(
    'morning light through the classroom window',
    `void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * 0.02;
  vec3 col = mix(u_c4, mix(u_c4, u_c0, 0.16), uv.y);
  float angle = uv.x * 0.7 + uv.y * 0.9;
  float rays = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    rays += smoothstep(0.02, 0.0, abs(fract(angle * 3.0 + fi * 0.33 + t) - 0.5) - 0.18)
      * (0.05 - fi * 0.012);
  }
  col += u_c0 * rays * (0.6 + 0.4 * sin(u_time * 0.2));
  float dust = pow(noise(uv * 40.0 + t * 8.0), 9.0);
  col += u_c1 * dust * 0.4;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'creation-engine': entry(
    'heat shimmer off the forge floor',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.1;
  vec2 warp = uv + vec2(0.0, fbm(uv * 4.0 + vec2(0.0, -t * 2.0)) * 0.12);
  float heat = pow(1.0 - warp.y, 2.2);
  float coals = fbm(warp * vec2(6.0, 3.0) + vec2(0.0, -t));
  vec3 col = u_c4 * 0.85;
  col += u_c0 * heat * (0.4 + coals * 0.6);
  col += u_c1 * pow(coals * heat, 3.0) * 1.2;
  float spark = pow(noise(uv * 60.0 + vec2(0.0, -t * 30.0)), 14.0);
  col += u_c1 * spark * heat * 3.0;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'crt-rain': entry(
    'phosphor drizzle on the glass',
    `void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float col_i = floor(uv.x * 48.0);
  float speed = 0.05 + hash(vec2(col_i, 7.0)) * 0.2;
  float phase = fract(uv.y + u_time * speed + hash(vec2(col_i, 3.0)));
  float drop = pow(phase, 6.0) * step(hash(vec2(col_i, 11.0)), 0.7);
  vec3 col = u_c4 * 0.9;
  col += u_c1 * drop * 0.5;
  col += u_c0 * pow(phase, 30.0) * 0.6;
  float scan = 0.92 + 0.08 * sin(gl_FragCoord.y * 3.14159);
  gl_FragColor = vec4(col * scan, 1.0);
}`,
  ),

  'marble-circuit': entry(
    'current runs the marble veins',
    `void main() {
  vec2 uv = aspectUv();
  float vein = fbm(uv * 3.0 + fbm(uv * 6.0) * 0.8);
  float line = smoothstep(0.02, 0.0, abs(vein - 0.5));
  vec3 col = mix(u_c4, u_c4 * 1.05, fbm(uv * 8.0) * 0.5);
  float pulse = fract(vein * 4.0 - u_time * 0.15);
  float current = line * pow(1.0 - pulse, 6.0);
  col = mix(col, u_c2 * 0.4 + u_c4 * 0.6, line * 0.5);
  col += u_c0 * current * 0.9;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  bubblegum: entry(
    'candy gloss catching the light',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.06;
  vec3 col = u_c4;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 c = vec2(0.35 + fi * 0.32 + sin(t + fi * 2.1) * 0.08,
                  0.45 + cos(t * 0.8 + fi * 1.7) * 0.12);
    float d = length(uv - c);
    float blob = smoothstep(0.3, 0.05, d);
    vec3 candy = fi < 0.5 ? u_c0 : (fi < 1.5 ? u_c1 : u_c2);
    col = mix(col, mix(col, candy, 0.5), blob);
    float gloss = smoothstep(0.05, 0.0, length(uv - c + vec2(0.06, 0.07)));
    col += vec3(1.0) * gloss * blob * 0.35;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  daydream: entry(
    'clouds cross the study window',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.015;
  float near = fbm(uv * 2.0 + vec2(t * 2.0, 0.0) + fbm(uv * 3.0 + t));
  float far = fbm(uv * 1.2 + vec2(t, 0.02));
  vec3 col = mix(u_c4, mix(u_c4, u_c1, 0.25), smoothstep(0.4, 0.8, far));
  col = mix(col, mix(u_c4, vec3(1.0), 0.5), smoothstep(0.55, 0.95, near) * 0.5);
  col += u_c0 * smoothstep(0.75, 0.95, near) * 0.08;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'argument-transit': entry(
    'night service: beacons along the routes',
    `void main() {
  vec2 uv = aspectUv();
  vec3 col = u_c4 * 0.92;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.25 + fi * 0.25;
    float route = exp(-abs(uv.y - y - sin(uv.x * 2.0 + fi) * 0.04) * 130.0);
    col += u_c1 * route * 0.25;
    float stop_x = fract(uv.x * (3.0 + fi));
    float beacon = smoothstep(0.05, 0.0, abs(stop_x - 0.5))
      * route * pow(0.5 + 0.5 * sin(u_time * (0.8 + fi * 0.3) + fi * 2.0), 6.0);
    col += u_c0 * beacon * 2.2;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'audit-planetarium': entry(
    'the long exposure keeps collecting light',
    `void main() {
  vec2 uv = aspectUv();
  vec3 col = u_c4 * 0.9;
  vec2 cell = floor(uv * 40.0);
  vec2 f = fract(uv * 40.0);
  vec2 r = vec2(hash(cell), hash(cell + 61.0));
  float star = pow(r.x, 14.0) * exp(-length(f - r) * 18.0);
  col += mix(u_c1, vec3(1.0), r.y) * star * 2.5;
  vec2 c = vec2(0.8, 0.5);
  float rad = length((uv - c) * vec2(1.0, 1.6));
  float orbit = smoothstep(0.006, 0.0, abs(rad - 0.3));
  float sweep = fract(atan(uv.y - c.y, uv.x - c.x) / 6.28318 - u_time * 0.02);
  col += u_c0 * orbit * pow(1.0 - sweep, 3.0) * 0.8;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'deco-pixel-engine': entry(
    'marquee bulbs chase the arch',
    `void main() {
  vec2 uv = aspectUv();
  vec2 cell = floor(uv * 26.0);
  vec2 f = fract(uv * 26.0) - 0.5;
  float bulb = smoothstep(0.32, 0.2, length(f));
  float arch = abs(length(cell * vec2(1.0, 1.4) - vec2(11.0, 4.0)) - 8.0);
  float on_arch = smoothstep(1.2, 0.4, arch);
  float chase = pow(0.5 + 0.5 * sin(cell.x * 0.8 + cell.y * 0.5 - u_time * 2.2), 5.0);
  vec3 col = u_c4 * 0.92;
  col += u_c1 * bulb * 0.06;
  col += u_c0 * bulb * on_arch * (0.15 + chase * 0.85);
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'field-systems': entry(
    'weather moves over the survey site',
    `void main() {
  vec2 uv = aspectUv();
  float elev = fbm(uv * 2.6);
  float bands = fract(elev * 9.0);
  float contour = smoothstep(0.08, 0.0, min(bands, 1.0 - bands));
  vec3 col = mix(u_c4, u_c4 * 0.96, elev);
  col = mix(col, u_c1 * 0.5 + u_c4 * 0.5, contour * 0.6);
  float front = fbm(uv * 1.5 + vec2(u_time * 0.03, 0.0));
  float weather = smoothstep(0.45, 0.75, front);
  col = mix(col, col * 0.88, weather);
  col += u_c0 * contour * weather * 0.25;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'frequency-cloister': entry(
    'the cloister sings a standing wave',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.15;
  float a = sin(uv.x * 9.0 + t) * sin(uv.y * 7.0 - t * 0.7);
  float b = sin(uv.x * 5.0 - t * 0.5) * sin(uv.y * 11.0 + t * 0.4);
  float plate = a + b;
  float nodal = smoothstep(0.06, 0.0, abs(plate));
  vec3 col = u_c4 * 0.92;
  col += u_c0 * nodal * 0.55;
  col += u_c1 * smoothstep(1.4, 1.9, abs(plate)) * 0.12;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'living-protocol': entry(
    'the culture keeps growing in the dish',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.05;
  vec2 p = uv * 5.0;
  float d = 1.0;
  for (int i = 0; i < 9; i++) {
    vec2 offs = vec2(mod(float(i), 3.0), floor(float(i) / 3.0)) - 1.0;
    vec2 cell = floor(p) + offs;
    vec2 site = cell + 0.5 + 0.35 * vec2(sin(t + hash(cell) * 6.28), cos(t + hash(cell + 9.0) * 6.28));
    d = min(d, length(p - site));
  }
  float wall = smoothstep(0.05, 0.0, abs(d - 0.42));
  float body = smoothstep(0.45, 0.1, d);
  vec3 col = u_c4 * 0.93;
  col = mix(col, mix(u_c4, u_c1, 0.3), body * 0.5);
  col += u_c0 * wall * 0.4;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'pearl-protocol': entry(
    'nacre sheen over the shell',
    `void main() {
  vec2 uv = aspectUv();
  float t = u_time * 0.04;
  float film = fbm(uv * 3.0 + t) * 6.28318;
  vec3 sheen = 0.5 + 0.5 * vec3(sin(film), sin(film + 2.094), sin(film + 4.188));
  vec3 col = mix(u_c4, vec3(1.0), 0.06);
  col = mix(col, sheen * 0.5 + u_c4 * 0.5, 0.3);
  float band = pow(0.5 + 0.5 * sin(uv.x * 3.0 + uv.y * 5.0 + t * 4.0), 3.0);
  col = mix(col, u_c0 * 0.4 + sheen * 0.6, band * 0.25);
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'riso-proof': entry(
    'the overnight proof drifts out of register',
    `void main() {
  vec2 uv = aspectUv();
  float wobble = sin(u_time * 0.4) * 0.004;
  float shape = fbm(uv * 2.4);
  vec2 grid1 = fract((uv + wobble) * 60.0) - 0.5;
  vec2 grid2 = fract((uv - wobble + 0.008) * 60.0) - 0.5;
  float ink1 = step(length(grid1), shape * 0.55);
  float ink2 = step(length(grid2), (1.0 - shape) * 0.5);
  vec3 col = u_c4;
  col = mix(col, mix(col, u_c0, 0.75), ink1 * 0.5);
  // Second ink is the safety pink (u_c3): riso is blue + pink out of
  // register, not two blues (verification caught the one-ink read).
  col = mix(col, mix(col, u_c3, 0.75), ink2 * 0.4);
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'single-source': entry(
    'one candle against the dark wall',
    `void main() {
  vec2 uv = aspectUv();
  vec2 seat = vec2(0.5 * u_resolution.x / u_resolution.y, 0.28);
  float flicker = 0.86 + 0.14 * (sin(u_time * 7.3) * 0.5 + sin(u_time * 13.1) * 0.3 + sin(u_time * 3.7) * 0.2);
  float d = length(uv - seat);
  float glow = exp(-d * 3.2 / flicker);
  vec3 col = u_c4 * 0.6;
  col += u_c0 * glow * 0.85;
  col += vec3(1.0, 0.9, 0.7) * exp(-d * 18.0) * flicker * 0.5;
  col *= 0.9 + noise(uv * 300.0) * 0.1;
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'tension-press': entry(
    'the press bed travels its pass',
    `void main() {
  vec2 uv = aspectUv();
  float grain = fbm(uv * vec2(3.0, 40.0));
  vec3 col = mix(u_c4, u_c4 * 0.97, grain);
  float pass_y = fract(u_time * 0.02);
  float bed = exp(-abs(uv.y - pass_y * 1.2 + 0.1) * 26.0);
  col = mix(col, col * 0.9, bed * 0.6);
  float deboss = smoothstep(0.02, 0.0, abs(uv.y - pass_y * 1.2 + 0.1));
  col = mix(col, u_c0 * 0.3 + col * 0.7, deboss * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`,
  ),

  'tapestry-of-claims': entry(
    'the realm resumes its private weaving',
    `void main() {
  vec2 uv = aspectUv();
  float ratio = u_resolution.x / u_resolution.y;
  float t = u_time * 0.035;
  float warp = smoothstep(0.075, 0.0, abs(fract(uv.x * 38.0) - 0.5));
  float weft = smoothstep(0.065, 0.0, abs(fract(uv.y * 31.0) - 0.5));
  float wool = fbm(uv * vec2(7.0, 48.0));
  vec3 col = mix(u_c4 * 0.68, u_c4 * 0.92, wool * 0.42);
  col += mix(u_c1, u_c0, 0.35) * (warp + weft) * 0.055;

  float threadA = exp(-abs(uv.y - (0.24 + 0.08 * sin(uv.x * 4.5 + t))) * 95.0);
  float threadB = exp(-abs(uv.y - (0.48 + 0.12 * sin(uv.x * 3.2 - t * 0.8 + 1.4))) * 82.0);
  float threadC = exp(-abs(uv.y - (0.70 + 0.07 * sin(uv.x * 5.1 + t * 1.2 + 3.0))) * 105.0);
  col = mix(col, u_c0, threadA * 0.62);
  col = mix(col, u_c2, threadB * 0.52);
  col = mix(col, u_c3, threadC * 0.48);

  vec2 knotA = uv - vec2(ratio * 0.28, 0.30);
  vec2 knotB = uv - vec2(ratio * 0.68, 0.54);
  float knots = exp(-length(knotA) * 58.0) + exp(-length(knotB) * 62.0);
  col += u_c0 * knots * (0.58 + 0.16 * sin(u_time * 0.6));
  gl_FragColor = vec4(col, 1.0);
}`,
  ),
};
