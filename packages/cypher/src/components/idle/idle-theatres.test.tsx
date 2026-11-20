import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { themeIds } from '../../tokens/tokens.gen';
import { IdleTheatre, idleTheatres } from './idle-theatres';
import { makeDust, stepDust } from './theatres/deco-pixel-theatre';
import { makeEmbers, stepEmbers } from './theatres/creation-engine-theatre';
import { makeRain, stepRain } from './theatres/crt-rain-theatre';
import { makeFireflies, stepFireflies } from './theatres/living-protocol-theatre';
import { makePlanetarium, stepPlanetarium } from './theatres/audit-planetarium-theatre';
import { makePulsar, stepPulsar } from './theatres/cypher-theatre';
import { makeWonderland, stepWonderland } from './theatres/bubblegum-theatre';
import {
  candleBurn,
  candleFlicker,
  makeCandle,
  stepCandle,
} from './theatres/single-source-theatre';

describe('IdleTheatre', () => {
  afterEach(() => {
    delete document.documentElement.dataset['idle'];
    delete document.documentElement.dataset['theme'];
  });

  it('mounts the theme flagship visuals at full theatre', () => {
    render(<IdleTheatre theme="crt-rain" stage="theatre" />);
    expect(document.body.querySelector('.cy-idle-stage canvas')).not.toBeNull();
  });

  it('mounts the daydream dream (CSS-only clouds) at full theatre', () => {
    render(<IdleTheatre theme="daydream" stage="theatre" />);
    expect(document.body.querySelectorAll('.cy-idle-stage .cy-daydream-cloud').length).toBe(4);
  });

  it('mounts the core workshop marginalia at full theatre', () => {
    render(<IdleTheatre theme="core" stage="theatre" />);
    const marks = document.body.querySelectorAll('.cy-idle-stage .cy-workshop-mark');
    expect(marks.length).toBe(8);
    for (const mark of marks) {
      expect(mark.getAttribute('pathLength')).toBe('1');
    }
  });

  it('wave-3 shader theatres mount their stage (scrim even without WebGL)', () => {
    render(<IdleTheatre theme="teaching" stage="theatre" />);
    expect(document.body.querySelector('.cy-idle-stage')).not.toBeNull();
  });

  it('scopes a forced shader theatre to its own token world', () => {
    render(<IdleTheatre theme="tapestry-of-claims" stage="theatre" />);
    expect(
      document.body.querySelector('.cy-idle-stage [data-theme="tapestry-of-claims"]'),
    ).not.toBeNull();
  });

  it('scopes a forced shader theatre to its own token world (masque-of-knives)', () => {
    render(<IdleTheatre theme="masque-of-knives" stage="theatre" />);
    expect(
      document.body.querySelector('.cy-idle-stage [data-theme="masque-of-knives"]'),
    ).not.toBeNull();
  });

  it('scopes a forced shader theatre to its own token world (blood-cathedral)', () => {
    render(<IdleTheatre theme="blood-cathedral" stage="theatre" />);
    expect(
      document.body.querySelector('.cy-idle-stage [data-theme="blood-cathedral"]'),
    ).not.toBeNull();
  });

  it('scopes a forced shader theatre to its own token world (warchiefs-table)', () => {
    render(<IdleTheatre theme="warchiefs-table" stage="theatre" />);
    expect(
      document.body.querySelector('.cy-idle-stage [data-theme="warchiefs-table"]'),
    ).not.toBeNull();
  });

  it('mounts the wave-2 theatres (canvas rigs)', () => {
    for (const theme of [
      'living-protocol',
      'audit-planetarium',
      'cypher',
      'bubblegum',
      'single-source',
    ] as const) {
      const { unmount } = render(<IdleTheatre theme={theme} stage="theatre" />);
      expect(document.body.querySelector('.cy-idle-stage canvas')).not.toBeNull();
      unmount();
    }
  });

  it('follows data-theme on :root when not forced', () => {
    document.documentElement.dataset['theme'] = 'deco-pixel-engine';
    render(<IdleTheatre stage="theatre" />);
    expect(document.body.querySelector('.cy-idle-stage canvas')).not.toBeNull();
  });

  it('every world stages something: the registry covers all twenty-one themes', () => {
    expect(Object.keys(idleTheatres).sort()).toEqual([...themeIds].sort());
  });
});

describe('firefly simulation (pure, seeded)', () => {
  it('fills the glasshouse toward the cap and stays in bounds', () => {
    const size = { w: 1280, h: 800 };
    const state = makeFireflies();
    for (let i = 0; i < 600; i++) stepFireflies(state, size, 1 / 30, i / 30);
    expect(state.flies.length).toBeGreaterThan(10);
    expect(state.flies.length).toBeLessThanOrEqual(56);
    for (const fly of state.flies) {
      expect(fly.x).toBeGreaterThanOrEqual(-40);
      expect(fly.x).toBeLessThanOrEqual(size.w + 40);
      expect(fly.y).toBeGreaterThanOrEqual(-40);
      expect(fly.y).toBeLessThanOrEqual(size.h + 40);
    }
  });

  it('is deterministic for a seed', () => {
    const size = { w: 900, h: 600 };
    const a = makeFireflies(5);
    const b = makeFireflies(5);
    for (let i = 0; i < 120; i++) {
      stepFireflies(a, size, 1 / 60, i / 60);
      stepFireflies(b, size, 1 / 60, i / 60);
    }
    expect(a.flies).toEqual(b.flies);
  });
});

describe('planetarium simulation (pure, seeded)', () => {
  it('seeds the star field to its cap and advances the exposure', () => {
    const size = { w: 1280, h: 800 };
    const state = makePlanetarium();
    const anglesBefore = state.bodies.map((body) => body.angle);
    for (let i = 0; i < 300; i++) stepPlanetarium(state, size, 1 / 60, i / 60);
    expect(state.stars.length).toBeGreaterThan(30);
    expect(state.stars.length).toBeLessThanOrEqual(220);
    state.bodies.forEach((body, index) => {
      expect(body.angle).not.toBe(anglesBefore[index]);
    });
  });

  it('streaks a meteor on schedule and recycles it', () => {
    const size = { w: 800, h: 500 };
    const state = makePlanetarium(2);
    const spawnAt = state.nextMeteorAt;
    stepPlanetarium(state, size, 1 / 60, spawnAt + 0.01);
    expect(state.meteor).not.toBeNull();
    expect(state.nextMeteorAt).toBeGreaterThan(spawnAt);
    for (let i = 0; i < 60; i++) stepPlanetarium(state, size, 1 / 30, spawnAt + 0.1 + i / 30);
    expect(state.meteor).toBeNull();
  });
});

describe('pulsar simulation (pure, seeded)', () => {
  it('keeps 52bpm: ~4 beats in five seconds, rings culled at the stage edge', () => {
    const size = { w: 1200, h: 700 };
    const state = makePulsar();
    let emitted = 0;
    let lastCount = 0;
    for (let i = 0; i < 300; i++) {
      stepPulsar(state, size, 1 / 60);
      if (state.rings.length > lastCount) emitted++;
      lastCount = state.rings.length;
    }
    expect(emitted).toBeGreaterThanOrEqual(4);
    expect(emitted).toBeLessThanOrEqual(6);
    const maxR = Math.hypot(size.w, size.h) * 0.6;
    for (const ring of state.rings) expect(ring.r).toBeLessThan(maxR);
  });

  it('the envelope hits on the beat and decays between', () => {
    const state = makePulsar();
    const size = { w: 800, h: 600 };
    stepPulsar(state, size, 0.35); // before the first beat at 0.4s
    expect(state.envelope).toBe(0);
    stepPulsar(state, size, 0.06); // crosses the beat; decays only this tick
    expect(state.envelope).toBeGreaterThan(0.85);
    stepPulsar(state, size, 0.3);
    expect(state.envelope).toBeLessThan(0.85);
    expect(state.envelope).toBeGreaterThan(0);
  });
});

describe('wonderland simulation (pure, seeded)', () => {
  it('gumdrops never sink through the candy floor', () => {
    const size = { w: 1000, h: 700 };
    const state = makeWonderland();
    for (let i = 0; i < 900; i++) stepWonderland(state, size, 1 / 30, i / 30);
    expect(state.drops.length).toBeGreaterThan(4);
    expect(state.drops.length).toBeLessThanOrEqual(14);
    for (const drop of state.drops) {
      expect(drop.y + drop.r).toBeLessThanOrEqual(size.h * 0.88 + 1);
      expect(drop.squash).toBeGreaterThan(0.5);
      expect(drop.squash).toBeLessThanOrEqual(1);
    }
  });

  it('sparkles pop on schedule and expire', () => {
    const size = { w: 800, h: 500 };
    const state = makeWonderland(3);
    stepWonderland(state, size, 1 / 60, 0.7);
    expect(state.sparkles.length).toBe(1);
    for (let i = 0; i < 90; i++) stepWonderland(state, size, 1 / 60, 0.7);
    for (const sparkle of state.sparkles) expect(sparkle.life).toBeGreaterThan(0);
  });
});

describe('candle simulation (pure, seeded)', () => {
  it('flicker stays warm and bounded; the candle burns down to a floor', () => {
    for (let t = 0; t < 40; t += 0.13) {
      const flicker = candleFlicker(t);
      expect(flicker).toBeGreaterThan(0.7);
      expect(flicker).toBeLessThanOrEqual(1.01);
    }
    expect(candleBurn(0)).toBe(1);
    expect(candleBurn(300)).toBeCloseTo(0.83, 2);
    expect(candleBurn(1200)).toBeCloseTo(0.66, 2);
  });

  it('ember motes rise, expire, and stay sparse', () => {
    const size = { w: 900, h: 700 };
    const state = makeCandle();
    for (let i = 0; i < 600; i++) stepCandle(state, size, 1 / 30, i / 30);
    expect(state.motes.length).toBeGreaterThan(0);
    expect(state.motes.length).toBeLessThanOrEqual(24);
    for (const mote of state.motes) expect(mote.life).toBeGreaterThan(0);
  });
});

describe('rain simulation (pure, seeded)', () => {
  it('develops over time: density ramps with elapsed theatre seconds', () => {
    const size = { w: 1280, h: 800 };
    const early = makeRain();
    stepRain(early, size, 1 / 60, 0.5);
    const late = makeRain();
    stepRain(late, size, 1 / 60, 10);
    expect(late.drops.length).toBeGreaterThan(early.drops.length);
    expect(late.drops.length).toBeLessThanOrEqual(180);
  });

  it('is deterministic for a seed and quantized to the column raster', () => {
    const size = { w: 700, h: 500 };
    const a = makeRain(7);
    const b = makeRain(7);
    stepRain(a, size, 1 / 60, 8);
    stepRain(b, size, 1 / 60, 8);
    expect(a.drops).toEqual(b.drops);
    for (const drop of a.drops) {
      expect((drop.x - 4) % 14).toBe(0);
    }
  });

  it('recycles drops at the floor instead of growing without bound', () => {
    const size = { w: 280, h: 100 };
    const state = makeRain();
    for (let i = 0; i < 600; i++) stepRain(state, size, 1 / 30, i / 30);
    expect(state.drops.length).toBeLessThanOrEqual(180);
    for (const drop of state.drops) {
      expect(drop.y - drop.length).toBeLessThanOrEqual(size.h + 1);
    }
  });
});

describe('de-rez dust simulation (pure, seeded)', () => {
  it('ramps toward the hard cap and stays on the pixel raster sizes', () => {
    const size = { w: 1280, h: 800 };
    const state = makeDust();
    for (let i = 0; i < 900; i++) stepDust(state, size, 1 / 30, i / 30);
    expect(state.motes.length).toBeGreaterThan(0);
    expect(state.motes.length).toBeLessThanOrEqual(220);
    for (const mote of state.motes) {
      expect([3, 5]).toContain(mote.size);
    }
  });

  it('sheds from the chrome: young motes sit in the edge bands', () => {
    const size = { w: 1000, h: 600 };
    const state = makeDust();
    stepDust(state, size, 1 / 60, 3);
    for (const mote of state.motes) {
      const nearEdge =
        mote.y <= 81 || mote.y >= size.h - 81 || mote.x <= 81 || mote.x >= size.w - 81;
      expect(nearEdge).toBe(true);
    }
  });

  it('expires motes: life decays and dead dust is culled', () => {
    const size = { w: 400, h: 300 };
    const state = makeDust();
    stepDust(state, size, 1 / 60, 5);
    const before = state.motes.length;
    expect(before).toBeGreaterThan(0);
    // burn 20 simulated seconds with no respawn budget increase
    for (let i = 0; i < 200; i++) stepDust(state, size, 0.1, 5);
    for (const mote of state.motes) {
      expect(mote.life).toBeGreaterThan(0);
    }
  });
});

describe('ember simulation (pure, seeded)', () => {
  it('rises: embers climb and cool, density ramps to the cap', () => {
    const size = { w: 1280, h: 800 };
    const state = makeEmbers();
    stepEmbers(state, size, 1 / 60, 1);
    const early = state.embers.length;
    for (let i = 0; i < 600; i++) stepEmbers(state, size, 1 / 30, 1 + i / 30);
    expect(state.embers.length).toBeGreaterThan(early);
    expect(state.embers.length).toBeLessThanOrEqual(140);
    for (const ember of state.embers) {
      expect(ember.vy).toBeLessThan(0);
      expect(ember.heat).toBeGreaterThan(0);
    }
  });

  it('is deterministic for a seed', () => {
    const size = { w: 900, h: 600 };
    const a = makeEmbers(3);
    const b = makeEmbers(3);
    for (let i = 0; i < 90; i++) {
      stepEmbers(a, size, 1 / 60, i / 60);
      stepEmbers(b, size, 1 / 60, i / 60);
    }
    expect(a.embers).toEqual(b.embers);
  });

  it('recycles embers that leave the top or burn out', () => {
    const size = { w: 400, h: 200 };
    const state = makeEmbers();
    for (let i = 0; i < 2000; i++) stepEmbers(state, size, 1 / 30, 20);
    for (const ember of state.embers) {
      expect(ember.y).toBeGreaterThan(-11);
      expect(ember.heat).toBeGreaterThan(0.05 - 0.01);
    }
  });
});
