import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';

interface AppSwitchProps {
  value: boolean;
  onValueChange: (nextValue: boolean) => void;
  disabled?: boolean;
  activeColor?: string;
  activeTrackColor?: string;
  accessibilityLabel?: string;
}

/**
 * Precision cross-platform (Android + Web) RTL-safe Switch.
 * Avoids react-native-web's broken Switch thumb offset (`insetInlineStart: 100%` + `start: 0%`) under dir="rtl".
 */
export const AppSwitch: React.FC<AppSwitchProps> = ({
  value,
  onValueChange,
  disabled = false,
  activeColor = colors.primary,
  activeTrackColor = 'rgba(83, 216, 251, 0.20)',
  accessibilityLabel,
}) => {
  return (
    <Pressable
      role="switch"
      aria-checked={value}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        if (!disabled) {
          onValueChange(!value);
        }
      }}
      style={({ pressed }) => [
        styles.track,
        value
          ? {
              backgroundColor: activeTrackColor,
              borderColor: activeColor,
              justifyContent: 'flex-start',
            }
          : {
              backgroundColor: colors.backgroundDeep,
              borderColor: 'rgba(255, 255, 255, 0.16)',
              justifyContent: 'flex-end',
            },
        disabled && styles.trackDisabled,
        pressed && !disabled && { opacity: 0.85 },
      ]}
    >
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: value ? activeColor : colors.textMuted,
          },
        ]}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  track: {
    ...rtlRow,
    width: 48,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    flexShrink: 0,
  },
  trackDisabled: {
    opacity: 0.45,
  },
  thumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
});
