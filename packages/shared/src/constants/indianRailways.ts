import type { CoachClassCode } from '../types/railway.js';

/**
 * Real-world metric constants (1 Three.js unit = 1 metre)
 * Adapted to Indian Railways Broad Gauge & LHB Coach standards.
 */
export const INDIAN_RAIL_METRICS = {
  broadGaugeWidthM: 1.676,
  ballastWidthM: 3.4,
  sleeperPitchM: 0.6,
  lhbCoachLengthM: 23.54,
  lhbCoachWidthM: 3.24,
  lhbFloorHeightM: 1.32,
  lhbRoofHeightM: 4.03,
  lhbInteriorCeilingM: 2.45,
  coachGapM: 0.72,
  locomotiveLengthM: 20.5,
} as const;

export interface CoachTierVisualTheme {
  code: CoachClassCode;
  title: string;
  unitNoun: string;
  accentHex: string;
  surfaceTint: string;
  ctaBg: string;
  ctaText: string;
}

export const COACH_TIER_THEMES: Record<CoachClassCode, CoachTierVisualTheme> = {
  SL: {
    code: 'SL',
    title: 'Sleeper',
    unitNoun: 'berth',
    accentHex: '#60A5FA',
    surfaceTint: 'rgba(22, 34, 52, 0.85)',
    ctaBg: '#93C5FD',
    ctaText: '#090B0E',
  },
  '3A': {
    code: '3A',
    title: 'AC Three Tier',
    unitNoun: 'berth',
    accentHex: '#38BDF8',
    surfaceTint: 'rgba(16, 44, 62, 0.85)',
    ctaBg: '#BAE6FD',
    ctaText: '#090B0E',
  },
  '2A': {
    code: '2A',
    title: 'AC Two Tier',
    unitNoun: 'berth',
    accentHex: '#34D399',
    surfaceTint: 'rgba(16, 54, 46, 0.85)',
    ctaBg: '#A7F3D0',
    ctaText: '#090B0E',
  },
  '1A': {
    code: '1A',
    title: 'AC First Class',
    unitNoun: 'cabin',
    accentHex: '#E6D38A',
    surfaceTint: 'rgba(28, 22, 18, 0.86)',
    ctaBg: '#E6D38A',
    ctaText: '#14110F',
  },
  CC: {
    code: 'CC',
    title: 'AC Chair Car',
    unitNoun: 'seat',
    accentHex: '#B8DFF8',
    surfaceTint: 'rgba(248, 246, 240, 0.9)',
    ctaBg: '#181A1F',
    ctaText: '#FFFFFF',
  },
  EC: {
    code: 'EC',
    title: 'Executive Chair Car',
    unitNoun: 'armchair',
    accentHex: '#1F7A63',
    surfaceTint: 'rgba(22, 68, 56, 0.82)',
    ctaBg: '#E6D38A',
    ctaText: '#141716',
  },
};

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
