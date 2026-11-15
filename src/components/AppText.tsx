import React from 'react';
import { StyleProp, StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { colors } from '../theme/colors';
import { rtlText } from '../theme/rtl';
import { typography } from '../theme/typography';

export type TextVariant = keyof typeof typography;

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: 'right' | 'center' | 'left';
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  color = colors.textPrimary,
  align = 'right',
  style,
  children,
  ...rest
}) => {
  return (
    <Text
      style={[
        styles.base,
        typography[variant],
        { color, textAlign: align },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    ...rtlText,
  },
});
