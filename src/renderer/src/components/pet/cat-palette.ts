import type { PetAppearance } from '@shared/types';

export interface CatPalette {
  body: string;
  belly: string;
  outline: string;
  earInner: string;
  blush: string;
  eye: string;
  eyeDot: string;
  eyeShine: string;
  nose: string;
  whisker: string;
}

export const CAT_PALETTES: Record<PetAppearance, CatPalette> = {
  orange: {
    body: '#FF9A5C',
    belly: '#FFF8EC',
    outline: '#2B2A33',
    earInner: '#FF7A90',
    blush: '#FF7A90',
    eye: '#2B2A33',
    eyeDot: '#FFD166',
    eyeShine: '#FFFFFF',
    nose: '#FF7A90',
    whisker: '#2B2A33',
  },
  white: {
    body: '#FFFFFF',
    belly: '#F4E9D8',
    outline: '#2B2A33',
    earInner: '#FFB3C1',
    blush: '#FFB3C1',
    eye: '#2B2A33',
    eyeDot: '#FFD166',
    eyeShine: '#FFFFFF',
    nose: '#FF7A90',
    whisker: '#2B2A33',
  },
  black: {
    body: '#232229',
    belly: '#3A3942',
    outline: '#0E0D12',
    earInner: '#4A4852',
    blush: '#4A4852',
    eye: '#FFD166',
    eyeDot: '#FF7A90',
    eyeShine: '#FFFFFF',
    nose: '#FF8FA3',
    whisker: '#C9C5D2',
  },
};
