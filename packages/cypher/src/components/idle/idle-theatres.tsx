import { useEffect, useState, type ComponentType } from 'react';
import { hasTheme } from '../../theme/has-theme';
import type { ThemeId } from '../../tokens/tokens.gen';
import { IdleStage, type IdleStageProps } from './idle-stage';
import { CoreTheatre } from './theatres/core-theatre';
import { CreationEngineTheatre } from './theatres/creation-engine-theatre';
import { DaydreamTheatre } from './theatres/daydream-theatre';
import { CrtRainTheatre } from './theatres/crt-rain-theatre';
import { DecoPixelTheatre } from './theatres/deco-pixel-theatre';
import { AuditPlanetariumTheatre } from './theatres/audit-planetarium-theatre';
import { BubblegumTheatre } from './theatres/bubblegum-theatre';
import { CypherTheatre } from './theatres/cypher-theatre';
import { LivingProtocolTheatre } from './theatres/living-protocol-theatre';
import { SingleSourceTheatre } from './theatres/single-source-theatre';
import { makeShaderTheatre } from './theatres/shader-theatre';

/*
 * Theme → full-theatre visual — complete: every world stages something.
 * Bespoke canvas sims carry the flagship metaphors; wave-3 worlds whose
 * metaphor IS their signature ambient stage their ThemeShader.
 */
export const idleTheatres: Partial<Record<ThemeId, ComponentType>> = {
  'masque-of-knives': makeShaderTheatre('masque-of-knives'),
  'blood-cathedral': makeShaderTheatre('blood-cathedral'),
  'warchiefs-table': makeShaderTheatre('warchiefs-table'),
  core: CoreTheatre,
  'creation-engine': CreationEngineTheatre,
  daydream: DaydreamTheatre,
  'crt-rain': CrtRainTheatre,
  'deco-pixel-engine': DecoPixelTheatre,
  'audit-planetarium': AuditPlanetariumTheatre,
  bubblegum: BubblegumTheatre,
  cypher: CypherTheatre,
  'living-protocol': LivingProtocolTheatre,
  'single-source': SingleSourceTheatre,
  hermes: makeShaderTheatre('hermes'),
  hud: makeShaderTheatre('hud'),
  teaching: makeShaderTheatre('teaching'),
  architect: makeShaderTheatre('architect'),
  'marble-circuit': makeShaderTheatre('marble-circuit'),
  'argument-transit': makeShaderTheatre('argument-transit'),
  'field-systems': makeShaderTheatre('field-systems'),
  'frequency-cloister': makeShaderTheatre('frequency-cloister'),
  'pearl-protocol': makeShaderTheatre('pearl-protocol'),
  'riso-proof': makeShaderTheatre('riso-proof'),
  'tension-press': makeShaderTheatre('tension-press'),
  'tapestry-of-claims': makeShaderTheatre('tapestry-of-claims'),
};

export interface IdleTheatreProps extends Omit<IdleStageProps, 'children'> {
  /** Force a theme (stories/capture). Omit to follow data-theme on :root. */
  theme?: ThemeId;
}

/*
 * IdleTheatre — the whole opt-in, composed: reads the live theme, mounts
 * that theme's theatre visuals through IdleStage. Surfaces render this once
 * next to useIdleTheatre() and axis 11 works for every theme that has a
 * flagship implementation.
 */
export function IdleTheatre({ theme: forced, ...stageProps }: IdleTheatreProps) {
  const [observed, setObserved] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (forced !== undefined) return;
    const root = document.documentElement;
    const read = () => setObserved(root.dataset['theme']);
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [forced]);

  const theme = forced ?? observed;
  const Theatre = hasTheme(idleTheatres, theme) ? idleTheatres[theme] : undefined;
  if (!Theatre) return null;

  return (
    <IdleStage {...stageProps}>
      <Theatre />
    </IdleStage>
  );
}
