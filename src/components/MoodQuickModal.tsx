import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { MoodType } from '../db/types';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { AppText } from './AppText';
import { MoodCheckInForm } from './MoodCheckInForm';

interface MoodModalContextValue {
  openMoodModal: (initialMood?: MoodType | null) => void;
  closeMoodModal: () => void;
}

const MoodModalContext = createContext<MoodModalContextValue>({
  openMoodModal: () => {},
  closeMoodModal: () => {},
});

export const MoodModalProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [initialMood, setInitialMood] = useState<MoodType | null>(null);
  const [formKey, setFormKey] = useState(0);

  const openMoodModal = useCallback((preset: MoodType | null = null) => {
    setInitialMood(preset);
    setFormKey((k) => k + 1);
    setVisible(true);
  }, []);

  const closeMoodModal = useCallback(() => {
    setVisible(false);
  }, []);

  const value = useMemo(
    () => ({ openMoodModal, closeMoodModal }),
    [openMoodModal, closeMoodModal]
  );

  return (
    <MoodModalContext.Provider value={value}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeMoodModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.overlay}
        >
          <Pressable style={styles.backdropTap} onPress={closeMoodModal} />
          <View style={styles.sheet}>
            <View style={styles.handlePill} />
            <View style={[styles.headerRow, rtlRow]}>
              <View>
                <AppText variant="h2">الان حالت چطوره؟</AppText>
                <AppText variant="tiny" color={colors.textSecondary}>
                  با یک ضربه حالتت رو انتخاب و ثبت کن
                </AppText>
              </View>
              <Pressable onPress={closeMoodModal} style={styles.closeBtn}>
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <MoodCheckInForm
                key={formKey}
                initialMood={initialMood}
                onSaved={closeMoodModal}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </MoodModalContext.Provider>
  );
};

export function useMoodModal(): MoodModalContextValue {
  return useContext(MoodModalContext);
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropTap: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '86%',
    backgroundColor: colors.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 12,
  },
  handlePill: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'center',
    marginBottom: 2,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
