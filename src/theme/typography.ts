export const fontFamilies = {
  light: 'Vazirmatn_300Light',
  regular: 'Vazirmatn_400Regular',
  medium: 'Vazirmatn_500Medium',
  semiBold: 'Vazirmatn_600SemiBold',
  bold: 'Vazirmatn_700Bold',
} as const;

export type FontWeightKey = keyof typeof fontFamilies;

export const typography = {
  h1: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    lineHeight: 34,
  },
  h2: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    lineHeight: 28,
  },
  h3: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 15,
    lineHeight: 24,
  },
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 23,
  },
  bodyMedium: {
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    lineHeight: 23,
  },
  caption: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    lineHeight: 19,
  },
  captionMedium: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    lineHeight: 19,
  },
  tiny: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    lineHeight: 16,
  },
} as const;
