import type { Meta, StoryObj } from '@storybook/react';
import { ShaderCanvas } from './shader-canvas';

/*
 * ShaderCanvas — the ambient-shader runtime. Animated GPU canvases:
 * never snapshot. The demo fragment is a domain-warped fbm field dressed
 * entirely in the live theme's tokens (u_c0 accent, u_c4 canvas).
 */
const meta = {
  title: 'Expressive/Ambient/Shader Canvas',
  component: ShaderCanvas,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof ShaderCanvas>;
export default meta;
type Story = StoryObj<typeof meta>;

const FLOW_FIELD = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = uv * vec2(u_resolution.x / u_resolution.y, 1.0) * 3.0;
  float t = u_time * 0.06;
  float field = fbm(p + fbm(p + vec2(t, -t)));
  vec3 col = mix(u_c4, u_c0, smoothstep(0.35, 0.85, field));
  col = mix(col, u_c1, smoothstep(0.7, 0.95, fbm(p * 1.7 - t)) * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`;

/** The runtime demo: theme-dressed flowing ink. Switch themes; it re-dyes. */
export const FlowField: Story = {
  args: { fragment: FLOW_FIELD },
  render: (args) => (
    <div className="bg-canvas p-8">
      <ShaderCanvas {...args} className="h-[24rem] w-full rounded-surface border border-line" />
    </div>
  ),
};

/** No WebGL (or a compile failure) degrades to the fallback, never a crash. */
export const FallbackPath: Story = {
  args: {
    fragment: 'this is not valid glsl',
    fallback: (
      <div className="flex h-full items-center justify-center bg-paper-raised font-mono text-[0.7rem] tracking-[0.1em] text-ink-faint uppercase">
        shader unavailable · static fallback
      </div>
    ),
  },
  render: (args) => (
    <div className="bg-canvas p-8">
      <ShaderCanvas {...args} className="h-40 w-full rounded-surface border border-line" />
    </div>
  ),
};
