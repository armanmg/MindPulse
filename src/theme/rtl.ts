import { I18nManager, Platform, ViewStyle, TextStyle } from 'react-native';

/**
 * Initializes RTL layout for both Native Android and Web Preview.
 * - On Web: sets document dir="rtl" and lang="fa" + loads Google Fonts fallback CSS.
 * - On Native: enables & forces RTL via I18nManager.
 */
export function initializeRTL(): void {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'fa');
    document.body.style.backgroundColor = '#0E101D';
    document.body.style.margin = '0';

    // Ensure Vazirmatn CSS fallback & smooth scrollbar styling on web preview
    const existingStyle = document.getElementById('mindpulse-rtl-style');
    if (!existingStyle) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap';
      document.head.appendChild(link);

      const style = document.createElement('style');
      style.id = 'mindpulse-rtl-style';
      style.textContent = `
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body, input, textarea, button {
          font-family: 'Vazirmatn_400Regular', 'Vazirmatn', system-ui, sans-serif;
        }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(83, 216, 251, 0.22); border-radius: 999px; }
      `;
      document.head.appendChild(style);
    }
  } else {
    if (!I18nManager.isRTL) {
      I18nManager.allowRTL(true);
      I18nManager.forceRTL(true);
    }
  }
}

/**
 * Returns horizontal row direction that flows Right-to-Left consistently:
 * - On Web (with dir="rtl") or Native when I18nManager.isRTL is active: 'row' already starts on the right.
 * - On Native first cold boot before reload (when I18nManager.isRTL is false): 'row-reverse' ensures immediate RTL!
 */
export function getRtlRowDirection(): ViewStyle['flexDirection'] {
  if (Platform.OS === 'web') {
    return 'row';
  }
  return I18nManager.isRTL ? 'row' : 'row-reverse';
}

export const rtlRow: ViewStyle = {
  flexDirection: getRtlRowDirection(),
};

export const rtlText: TextStyle = {
  textAlign: 'right',
  writingDirection: 'rtl',
};
