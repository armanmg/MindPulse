import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Clock,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react-native';
import { AppSwitch } from '../components/AppSwitch';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { DEFAULT_SETTINGS } from '../db/seed';
import { RootStackParamList } from '../navigation/types';
import { notificationService } from '../services/notificationService';
import {
  parseHourMinute,
  REMINDER_DEFINITIONS,
} from '../services/notificationTypes';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { toPersianDigits } from '../utils/jalali';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const NotificationSettingsScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { showToast } = useToast();
  const { settings, updateSetting } = useDatabase();

  const masterEnabled = settings.notifications_enabled !== 'false';

  const handleToggleMaster = async (val: boolean) => {
    await updateSetting('notifications_enabled', val ? 'true' : 'false');
    showToast(
      val
        ? 'نوتیفیکیشن‌های روزانه فعال و زمان‌بندی شدند 🔔'
        : 'تمام یادآورهای روزانه متوقف شدند 🔕'
    );
  };

  const handleAdjustTime = async (
    settingTimeKey: string,
    currentTime: string,
    deltaHours: number,
    deltaMinutes: number
  ) => {
    const { hour, minute } = parseHourMinute(currentTime);
    const nextHour = (hour + deltaHours + 24) % 24;
    const nextMinute = (minute + deltaMinutes + 60) % 60;
    const formatted = `${String(nextHour).padStart(2, '0')}:${String(
      nextMinute
    ).padStart(2, '0')}`;
    await updateSetting(settingTimeKey, formatted);
  };

  const handleResetDefaults = async () => {
    await updateSetting('notifications_enabled', 'true');
    for (const def of REMINDER_DEFINITIONS) {
      await updateSetting(def.settingTimeKey, def.defaultTime);
      await updateSetting(def.settingEnabledKey, 'true');
    }
    showToast('ساعت تمام یادآورها به حالت پیش‌فرض برگشت ✨');
  };

  const handleTestReminder = async (title: string, body: string) => {
    const ok = await notificationService.sendTestNotification(title, body);
    if (ok) {
      showToast(`${title} — «${body}»`);
    } else {
      showToast('دسترسی نوتیفیکیشن در تنظیمات دستگاه غیرفعال است.');
    }
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="بازگشت"
        >
          <ArrowRight size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h2">نوتیفیکیشن‌های یادآور</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            یادآورهای ۱۰۰٪ لوکال روی دستگاه بدون نیاز به اینترنت
          </AppText>
        </View>
        <Pressable
          onPress={handleResetDefaults}
          style={styles.resetBtn}
          accessibilityLabel="بازنشانی پیش‌فرض"
        >
          <RotateCcw size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Master Switch Card */}
        <Card
          style={{
            borderColor: masterEnabled ? colors.primaryBorder : colors.divider,
          }}
        >
          <View style={styles.masterRow}>
            <View
              style={[
                styles.masterIconWrap,
                {
                  backgroundColor: masterEnabled
                    ? colors.primaryMuted
                    : colors.cardElevated,
                },
              ]}
            >
              {masterEnabled ? (
                <Bell size={22} color={colors.primary} />
              ) : (
                <BellOff size={22} color={colors.textMuted} />
              )}
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="bodyMedium">یادآورهای روزانه نبض ذهن</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {masterEnabled
                  ? 'فعال — یادآورها هر روز رأس ساعت انتخاب‌شده نمایش داده می‌شوند.'
                  : 'غیرفعال — هیچ نوتیفیکیشنی ارسال نخواهد شد.'}
              </AppText>
            </View>
            <AppSwitch
              value={masterEnabled}
              onValueChange={handleToggleMaster}
              activeColor={colors.primary}
              activeTrackColor="rgba(83, 216, 251, 0.22)"
              accessibilityLabel="فعال‌سازی کل نوتیفیکیشن‌ها"
            />
          </View>
        </Card>

        {/* Individual Reminder Schedule Cards */}
        {REMINDER_DEFINITIONS.map((def) => {
          const timeVal =
            settings[def.settingTimeKey] ||
            DEFAULT_SETTINGS[def.settingTimeKey] ||
            def.defaultTime;
          const itemEnabled = settings[def.settingEnabledKey] !== 'false';
          const { hour, minute } = parseHourMinute(timeVal);
          const isEffectiveActive = masterEnabled && itemEnabled;

          return (
            <Card
              key={def.id}
              style={[
                styles.reminderCard,
                !isEffectiveActive && { opacity: 0.62 },
              ]}
            >
              <View style={styles.reminderHeaderRow}>
                <View style={{ flex: 1, gap: 3 }}>
                  <AppText variant="h3">{def.title}</AppText>
                  <AppText variant="caption" color={colors.primary}>
                    «{def.body}»
                  </AppText>
                </View>
                <AppSwitch
                  value={itemEnabled}
                  disabled={!masterEnabled}
                  onValueChange={(v) =>
                    updateSetting(def.settingEnabledKey, v ? 'true' : 'false')
                  }
                  activeColor={colors.success}
                  activeTrackColor="rgba(46, 204, 113, 0.20)"
                  accessibilityLabel={`فعال‌سازی یادآور ${def.title}`}
                />
              </View>

              {/* Interactive HH:MM Stepper */}
              <View style={styles.timeEditorBox}>
                <View style={styles.timeLabelWrap}>
                  <Clock size={16} color={colors.warning} />
                  <AppText variant="caption" color={colors.textSecondary}>
                    ساعت یادآوری روزانه:
                  </AppText>
                </View>

                <View style={styles.clockStepperGroup}>
                  <View style={styles.timeUnitBox}>
                    <Pressable
                      disabled={!isEffectiveActive}
                      onPress={() =>
                        handleAdjustTime(def.settingTimeKey, timeVal, 0, 5)
                      }
                      style={styles.stepMiniBtn}
                      accessibilityLabel="افزایش دقیقه"
                    >
                      <Plus size={13} color={colors.textPrimary} />
                    </Pressable>
                    <AppText variant="h2" color={colors.warning}>
                      {toPersianDigits(String(minute).padStart(2, '0'))}
                    </AppText>
                    <Pressable
                      disabled={!isEffectiveActive}
                      onPress={() =>
                        handleAdjustTime(def.settingTimeKey, timeVal, 0, -5)
                      }
                      style={styles.stepMiniBtn}
                      accessibilityLabel="کاهش دقیقه"
                    >
                      <Minus size={13} color={colors.textPrimary} />
                    </Pressable>
                    <AppText variant="tiny" color={colors.textMuted}>
                      دقیقه
                    </AppText>
                  </View>

                  <AppText
                    variant="h2"
                    color={colors.warning}
                    style={{ marginHorizontal: 4 }}
                  >
                    :
                  </AppText>

                  <View style={styles.timeUnitBox}>
                    <Pressable
                      disabled={!isEffectiveActive}
                      onPress={() =>
                        handleAdjustTime(def.settingTimeKey, timeVal, 1, 0)
                      }
                      style={styles.stepMiniBtn}
                      accessibilityLabel="افزایش ساعت"
                    >
                      <Plus size={13} color={colors.textPrimary} />
                    </Pressable>
                    <AppText variant="h2" color={colors.warning}>
                      {toPersianDigits(String(hour).padStart(2, '0'))}
                    </AppText>
                    <Pressable
                      disabled={!isEffectiveActive}
                      onPress={() =>
                        handleAdjustTime(def.settingTimeKey, timeVal, -1, 0)
                      }
                      style={styles.stepMiniBtn}
                      accessibilityLabel="کاهش ساعت"
                    >
                      <Minus size={13} color={colors.textPrimary} />
                    </Pressable>
                    <AppText variant="tiny" color={colors.textMuted}>
                      ساعت
                    </AppText>
                  </View>
                </View>
              </View>

              <View style={styles.cardFooterRow}>
                <Pressable
                  disabled={!isEffectiveActive}
                  onPress={() =>
                    handleAdjustTime(def.settingTimeKey, timeVal, 0, 1)
                  }
                  style={styles.fineMinuteBtn}
                >
                  <AppText variant="caption" color={colors.textSecondary}>
                    +۱ دقیقه دقیق
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={() => handleTestReminder(def.title, def.body)}
                  style={styles.testNotifBtn}
                >
                  <BellRing size={14} color={colors.primary} />
                  <AppText variant="captionMedium" color={colors.primary}>
                    تست اعلان
                  </AppText>
                </Pressable>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    ...rtlRow,
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 18,
    paddingBottom: 44,
    gap: 14,
  },
  masterRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  masterIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  reminderCard: {
    gap: 12,
  },
  reminderHeaderRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timeEditorBox: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.backgroundDeep,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  timeLabelWrap: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  clockStepperGroup: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  timeUnitBox: {
    alignItems: 'center',
    gap: 3,
    minWidth: 50,
  },
  stepMiniBtn: {
    width: 34,
    height: 24,
    borderRadius: 7,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooterRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fineMinuteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.cardElevated,
  },
  testNotifBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
});
