import React, { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'default' | 'accent' | 'highlight';
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  variant = 'default',
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const variantStyle =
    variant === 'accent'
      ? styles.accent
      : variant === 'highlight'
      ? styles.highlight
      : styles.default;

  if (onPress) {
    const flat = StyleSheet.flatten(style);
    const wrapperLayout: ViewStyle = {};
    if (flat?.flex !== undefined) wrapperLayout.flex = flat.flex;
    if (flat?.width !== undefined) wrapperLayout.width = flat.width;

    const handlePressIn = () => {
      Animated.spring(scale, {
        toValue: 0.975,
        damping: 16,
        stiffness: 260,
        mass: 0.6,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scale, {
        toValue: 1,
        damping: 14,
        stiffness: 220,
        mass: 0.6,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };

    return (
      <Animated.View style={[wrapperLayout, { transform: [{ scale }] }]}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[styles.base, variantStyle, style]}
        >
          {children}
        </Pressable>
      </Animated.View>
    );
  }

  return <View style={[styles.base, variantStyle, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  default: {
    backgroundColor: colors.card,
    borderColor: 'rgba(83, 216, 251, 0.10)',
  },
  accent: {
    backgroundColor: colors.accentSurface,
    borderColor: colors.accentBorder,
  },
  highlight: {
    backgroundColor: colors.cardElevated,
    borderColor: colors.primaryBorder,
  },
});
