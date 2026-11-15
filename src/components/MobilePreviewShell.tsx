import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Maximize2, Minimize2, Smartphone, Wifi, BatteryCharging } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { toPersianDigits } from '../utils/jalali';
import { AppText } from './AppText';

interface MobilePreviewShellProps {
  children: React.ReactNode;
}

export const MobilePreviewShell: React.FC<MobilePreviewShellProps> = ({
  children,
}) => {
  const { width, height } = useWindowDimensions();
  const [framedMode, setFramedMode] = useState(true);
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const id = setInterval(() => setClock(formatClock(new Date())), 30000);
    return () => clearInterval(id);
  }, []);

  // Native Android/iOS or narrow mobile browser: render 100% full screen
  if (Platform.OS !== 'web' || width < 540) {
    return <View style={styles.fullScreen}>{children}</View>;
  }

  if (!framedMode) {
    return (
      <View style={styles.fullScreen}>
        <View style={styles.floatingToggleWrap}>
          <Pressable
            onPress={() => setFramedMode(true)}
            style={styles.modeButton}
          >
            <Smartphone size={14} color={colors.primary} />
            <AppText variant="tiny" color={colors.textPrimary}>
              نمای موبایل اندروید
            </AppText>
          </Pressable>
        </View>
        {children}
      </View>
    );
  }

  const phoneHeight = Math.min(Math.max(height - 76, 640), 860);

  return (
    <View style={styles.desktopBackdrop}>
      {/* Top Studio Bar */}
      <View style={[styles.topBar, rtlRow]}>
        <View style={[styles.brandChip, rtlRow]}>
          <View style={styles.liveDot} />
          <AppText variant="captionMedium" color={colors.textPrimary}>
            نبض ذهن (MindPulse)
          </AppText>
          <AppText variant="tiny" color={colors.textSecondary}>
            · نسخه ۱.۰ کامل (تمام بخش‌ها فعال ✓)
          </AppText>
        </View>

        <Pressable
          onPress={() => setFramedMode(false)}
          style={[styles.modeButton, rtlRow]}
        >
          <Maximize2 size={13} color={colors.primary} />
          <AppText variant="tiny" color={colors.primary}>
            نمای تمام‌صفحه
          </AppText>
        </Pressable>
      </View>

      {/* Android Device Shell */}
      <View style={[styles.phoneFrame, { height: phoneHeight }]}>
        {/* Simulated Android Status Bar */}
        <View style={[styles.androidStatusBar, rtlRow]}>
          <AppText variant="tiny" color={colors.textSecondary}>
            {clock}
          </AppText>
          <View style={styles.cameraPunchHole} />
          <View style={[styles.statusIcons, rtlRow]}>
            <Wifi size={13} color={colors.textSecondary} />
            <BatteryCharging size={14} color={colors.moodGood} />
          </View>
        </View>

        {/* App Viewport */}
        <View style={styles.appViewport}>{children}</View>

        {/* Android Gesture Pill */}
        <View style={styles.gestureBarWrap}>
          <View style={styles.gesturePill} />
        </View>
      </View>
    </View>
  );
};

function formatClock(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return toPersianDigits(`${hh}:${mm}`);
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  desktopBackdrop: {
    flex: 1,
    backgroundColor: '#0D0F1C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  topBar: {
    width: '100%',
    maxWidth: 430,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  brandChip: {
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.moodGood,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(22, 33, 62, 0.9)',
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  floatingToggleWrap: {
    position: 'absolute',
    top: 12,
    left: 14,
    zIndex: 100,
  },
  phoneFrame: {
    width: 412,
    maxWidth: '100%',
    backgroundColor: colors.background,
    borderRadius: 36,
    borderWidth: 6,
    borderColor: '#252B48',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.55,
    shadowRadius: 36,
    elevation: 20,
  },
  androidStatusBar: {
    height: 30,
    backgroundColor: colors.backgroundDeep,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cameraPunchHole: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#070810',
  },
  statusIcons: {
    alignItems: 'center',
    gap: 6,
  },
  appViewport: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  gestureBarWrap: {
    height: 16,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gesturePill: {
    width: 108,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
});
