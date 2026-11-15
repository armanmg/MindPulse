import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { AppText } from './AppText';

interface PhaseBadgeProps {
  label: string;
  tone?: 'ready' | 'upcoming' | 'coral';
}

export const PhaseBadge: React.FC<PhaseBadgeProps> = ({
  label,
  tone = 'upcoming',
}) => {
  const bg =
    tone === 'ready'
      ? 'rgba(46, 204, 113, 0.15)'
      : tone === 'coral'
        ? colors.secondaryMuted
        : colors.primaryMuted;

  const border =
    tone === 'ready'
      ? 'rgba(46, 204, 113, 0.35)'
      : tone === 'coral'
        ? colors.secondaryBorder
        : colors.primaryBorder;

  const textColor =
    tone === 'ready'
      ? colors.moodGood
      : tone === 'coral'
        ? colors.secondary
        : colors.primary;

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }]}>
      <AppText variant="tiny" color={textColor}>
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
