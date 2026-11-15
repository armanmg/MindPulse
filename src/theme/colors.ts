export const colors = {
  // Core Dark Mode Palette (PRD Section 1)
  background: '#1A1A2E',
  backgroundDeep: '#131324',
  card: '#16213E',
  cardElevated: '#1C2A4D',
  accentSurface: '#0F3460',
  accentBorder: '#1E497A',

  // Brand Highlights
  primary: '#53D8FB',
  primaryMuted: 'rgba(83, 216, 251, 0.14)',
  primaryBorder: 'rgba(83, 216, 251, 0.32)',
  secondary: '#E94560',
  secondaryMuted: 'rgba(233, 69, 96, 0.14)',
  secondaryBorder: 'rgba(233, 69, 96, 0.32)',

  // Typography Colors
  textPrimary: '#F1F5F9',
  textSecondary: '#A8B5C8',
  textMuted: '#6E7E96',

  // Mood States (PRD Section 3.1)
  moodGood: '#2ECC71',
  moodGoodBg: 'rgba(46, 204, 113, 0.14)',
  moodBad: '#E94560',
  moodBadBg: 'rgba(233, 69, 96, 0.14)',
  moodNeutral: '#94A3B8',
  moodNeutralBg: 'rgba(148, 163, 184, 0.14)',
  moodBusy: '#F59E0B',
  moodBusyBg: 'rgba(245, 158, 11, 0.14)',

  // Semantic & Priority (PRD Section 3.4 & 3.7)
  success: '#2ECC71',
  warning: '#F59E0B',
  danger: '#EF4444',
  divider: 'rgba(255, 255, 255, 0.07)',
  overlay: 'rgba(10, 12, 24, 0.78)',
} as const;

export type ColorName = keyof typeof colors;
