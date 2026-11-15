import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Check, Sparkles } from 'lucide-react-native';
import { MOOD_OPTIONS } from '../constants/methodologies';
import { useDatabase } from '../db/DatabaseContext';
import { MoodType } from '../db/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import { AppText } from './AppText';
import { useToast } from './FeedbackToast';

interface MoodCheckInFormProps {
  initialMood?: MoodType | null;
  onSaved?: () => void;
  onManageCliches?: () => void;
  compact?: boolean;
}

export const MoodCheckInForm: React.FC<MoodCheckInFormProps> = ({
  initialMood = null,
  onSaved,
  onManageCliches,
  compact = false,
}) => {
  const { clicheResponses, addMood } = useDatabase();
  const { showToast } = useToast();

  const [selectedMood, setSelectedMood] = useState<MoodType | null>(
    initialMood
  );
  const [reason, setReason] = useState('');
  const [selectedCliche, setSelectedCliche] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeMoodMeta = useMemo(
    () => MOOD_OPTIONS.find((m) => m.key === selectedMood) ?? null,
    [selectedMood]
  );

  const moodCliches = useMemo(() => {
    if (!selectedMood) return [];
    return clicheResponses.filter((c) => c.mood === selectedMood);
  }, [clicheResponses, selectedMood]);

  const handleSelectMood = (mood: MoodType) => {
    if (selectedMood === mood && compact) {
      setSelectedMood(null);
      setSelectedCliche(null);
      setReason('');
      return;
    }
    setSelectedMood(mood);
    setSelectedCliche(null);
  };

  const handleSubmit = async () => {
    if (!selectedMood || saving) return;
    setSaving(true);
    try {
      await addMood({
        mood: selectedMood,
        reason,
        selected_cliche: selectedCliche,
      });
      const meta = MOOD_OPTIONS.find((m) => m.key === selectedMood);
      showToast(`${meta?.emoji ?? '✨'} حالت با موفقیت ثبت شد!`);
      setSelectedMood(null);
      setReason('');
      setSelectedCliche(null);
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* 4 Colorful Mood Options */}
      <View style={[styles.moodGrid, rtlRow]}>
        {MOOD_OPTIONS.map((item) => {
          const isSelected = selectedMood === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => handleSelectMood(item.key)}
              style={({ pressed }) => [
                styles.moodButton,
                {
                  backgroundColor: isSelected
                    ? item.bgColor
                    : colors.backgroundDeep,
                  borderColor: isSelected
                    ? item.color
                    : 'rgba(255, 255, 255, 0.08)',
                },
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="h1" align="center" style={styles.emoji}>
                {item.emoji}
              </AppText>
              <AppText
                variant="captionMedium"
                align="center"
                color={isSelected ? item.color : colors.textSecondary}
              >
                {item.shortLabel}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Expanded Details once a mood is chosen */}
      {selectedMood && activeMoodMeta ? (
        <View style={styles.expandedArea}>
          {/* Optional Reason Input */}
          <View style={styles.fieldGroup}>
            <AppText variant="captionMedium" color={colors.textSecondary}>
              دلیلش چیه؟ (اختیاری)
            </AppText>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="هر دلیلی که تو ذهنت هست رو کوتاه بنویس..."
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={280}
              style={styles.input}
            />
          </View>

          {/* Related Cliche Reminders */}
          <View style={styles.fieldGroup}>
            <View style={[styles.clicheHeaderRow, rtlRow]}>
              <View style={[styles.clicheTitleRow, rtlRow]}>
                <Sparkles size={14} color={activeMoodMeta.color} />
                <AppText variant="captionMedium" color={colors.textSecondary}>
                  یادآوری برای این لحظه (اختیاری — یکی رو انتخاب کن):
                </AppText>
              </View>
              {onManageCliches ? (
                <Pressable onPress={onManageCliches} hitSlop={8}>
                  <AppText variant="tiny" color={colors.primary}>
                    ویرایش لیست
                  </AppText>
                </Pressable>
              ) : null}
            </View>

            {moodCliches.length === 0 ? (
              <AppText variant="tiny" color={colors.textMuted}>
                یادآوری فعالی برای این حالت ثبت نشده است (از تنظیمات اضافه کنید).
              </AppText>
            ) : (
              <View style={styles.clicheList}>
                {moodCliches.map((item) => {
                  const chosen = selectedCliche === item.text;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        setSelectedCliche((prev) =>
                          prev === item.text ? null : item.text
                        )
                      }
                      style={[
                        styles.clicheChip,
                        rtlRow,
                        chosen && {
                          backgroundColor: activeMoodMeta.bgColor,
                          borderColor: activeMoodMeta.color,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          chosen && {
                            backgroundColor: activeMoodMeta.color,
                            borderColor: activeMoodMeta.color,
                          },
                        ]}
                      >
                        {chosen ? <Check size={11} color="#0E1528" /> : null}
                      </View>
                      <AppText
                        variant="caption"
                        color={chosen ? colors.textPrimary : colors.textSecondary}
                        style={{ flex: 1 }}
                      >
                        {item.text}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {/* Action Row: Quick Save + Cancel */}
          <View style={[styles.actionsRow, rtlRow]}>
            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: activeMoodMeta.color },
                pressed && styles.pressed,
              ]}
            >
              <Check size={17} color="#0E1528" strokeWidth={2.5} />
              <AppText variant="bodyMedium" color="#0E1528">
                {saving ? 'در حال ثبت...' : `ثبت «${activeMoodMeta.label}»`}
              </AppText>
            </Pressable>

            {compact ? (
              <Pressable
                onPress={() => {
                  setSelectedMood(null);
                  setReason('');
                  setSelectedCliche(null);
                }}
                style={styles.cancelBtn}
              >
                <AppText variant="captionMedium" color={colors.textMuted}>
                  انصراف
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  moodGrid: {
    justifyContent: 'space-between',
    gap: 8,
  },
  moodButton: {
    flex: 1,
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  emoji: {
    fontSize: 25,
    lineHeight: 31,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  expandedArea: {
    gap: 12,
    paddingTop: 4,
  },
  fieldGroup: {
    gap: 6,
  },
  input: {
    ...rtlText,
    fontFamily: fontFamilies.regular,
    fontSize: 13.5,
    color: colors.textPrimary,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.18)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 58,
    textAlignVertical: 'top',
  },
  clicheHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clicheTitleRow: {
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  clicheList: {
    gap: 6,
  },
  clicheChip: {
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 11,
    paddingVertical: 9,
    paddingHorizontal: 11,
    alignItems: 'center',
    gap: 8,
  },
  radioCircle: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.3,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 13,
  },
  cancelBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
