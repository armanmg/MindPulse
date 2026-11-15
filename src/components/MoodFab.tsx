import React, { useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SmilePlus } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useMoodModal } from './MoodQuickModal';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export const MoodFab: React.FC = () => {
  const { openMoodModal } = useMoodModal();
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
      damping: 14,
      stiffness: 280,
      mass: 0.5,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 11,
      stiffness: 240,
      mass: 0.5,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  return (
    <View style={styles.fabContainer} pointerEvents="box-none">
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          onPress={() => openMoodModal(null)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityLabel="ثبت سریع روحیه"
          style={styles.fab}
        >
          <SmilePlus size={22} color="#0E1528" strokeWidth={2.3} />
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    bottom: 80,
    left: 20,
    zIndex: 50,
  },
  fab: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.36,
    shadowRadius: 12,
    elevation: 9,
  },
});
