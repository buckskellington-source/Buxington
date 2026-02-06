
export type SolfeggioFrequency = 174 | 285 | 396 | 417 | 528 | 639 | 741 | 852 | 963;

export interface InstrumentSample {
  id: string;
  name: string;
  category: 'percussion' | 'tonal' | 'ambient';
  color: string;
}

export interface MixerTrack {
  id: string;
  name: string;
  volume: number;
  isMuted: boolean;
  type: 'bass' | 'rhythm' | 'synth' | 'upload';
}

export enum EffectType {
  DRONE = 'Drone',
  MODULATION = 'Modulation',
  DELAY = 'Delay',
}

export type CeremonyVariation = 'Classic' | 'Heartbeat' | 'Shamanic' | 'Tribal' | 'Steady' | 'Sufi' | 'Mantra' | 'Ethereal' | 'Gaia';

export type HarmonyInterval = 'Sub' | 'Unison' | 'Third' | 'Fourth' | 'Fifth' | 'Octave';

export const HARMONY_RATIOS: Record<HarmonyInterval, number> = {
  Sub: 0.5,
  Unison: 1,
  Third: 1.25,
  Fourth: 1.333333,
  Fifth: 1.5,
  Octave: 2
};
