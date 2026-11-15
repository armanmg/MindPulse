import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Moon,
  Play,
  Plus,
  Settings2,
  Sparkles,
  Square,
  Sun,
  Volume2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { DayPeriodType, RoutineLog } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { audioService } from '../services/audioService';
import { extractAudioLabel } from '../services/audioTypes';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import {
  getJalaliInfo,
  jalaliKeyToReadable,
  toPersianDigits,
} from '../utils/jalali';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = RouteProp<RootStackParamList, 'RoutineDaily'>;

export const RoutineDailyScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { showToast } = useToast();
  const { routines, streaks, getRoutineLogsForDate, toggleRoutineLog } =
    useDatabase();

  const defaultPeriod: DayPeriodType = useMemo(() => {
    if (route.params?.initialType) return route.params.initialType;
    return new Date().getHours() >= 17 ? 'night' : 'morning';
  }, [route.params?.initialType]);

  const [activeType, setActiveType] = useState<DayPeriodType>(defaultPeriod);
  const [dayOffset, setDayOffset] = useState(0);
  const [logs, setLogs] = useState<RoutineLog[]>([]);
  const [playingRoutineId, setPlayingRoutineId] = useState<number | null>(null);

  const selectedDateInfo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return getJalaliInfo(d);
  }, [dayOffset]);

  const loadLogs = useCallback(async () => {
    const rows = await getRoutineLogsForDate(selectedDateInfo.dateKey);
    setLogs(rows);
  }, [getRoutineLogsForDate, selectedDateInfo.dateKey]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, routines]);

  useEffect(() => {
    return () => {
      audioService.stopPlayback().catch(() => {});
    };
  }, []);

  const periodItems = useMemo(
    () =>
      routines
        .filter((r) => r.type === activeType)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    [routines, activeType]
  );

  const completedIdSet = useMemo(() => {
    const set = new Set<number>();
    for (const l of logs) {
      if (l.is_completed === 1) {
        set.add(l.routine_id);
      }
    }
    return set;
  }, [logs]);

  const completedCount = useMemo(
    () => periodItems.filter((item) => completedIdSet.has(item.id)).length,
    [periodItems, completedIdSet]
  );

  const progressRatio =
    periodItems.length > 0 ? completedCount / periodItems.length : 0;

  const handleToggleItem = async (routineId: number) => {
    const nowDone = await toggleRoutineLog(routineId, selectedDateInfo.dateKey);
    await loadLogs();
    if (nowDone) {
      const nextDoneCount = completedCount + 1;
      if (nextDoneCount === periodItems.length && periodItems.length > 0) {
        showToast(
          activeType === 'morning'
            ? 'دمت گرم! تمام روتین صبحت کامل شد ☀️✨'
            : 'آفرین! تمام روتین شبت با آرامش کامل شد 🌙✨'
        );
      }
    }
  };

  const handleToggleAudio = async (routineId: number, uri: string | null) => {
    if (!uri) return;
    if (playingRoutineId === routineId) {
      await audioService.stopPlayback();
      setPlayingRoutineId(null);
      return;
    }

    try {
      setPlayingRoutineId(routineId);
      await audioService.playAudio(uri, () => {
        setPlayingRoutineId((prev) => (prev === routineId ? null : prev));
      });
    } catch (err) {
      setPlayingRoutineId(null);
      showToast(err instanceof Error ? err.message : 'خطا در پخش فایل صوتی');
    }
  };

  const isMorning = activeType === 'morning';
  const accentColor = isMorning ? colors.warning : colors.primary;

  const streakMessage =
    streaks.overall > 0
      ? `استریک فعلی: ${toPersianDigits(
          streaks.overall
        )} روز پیوسته همراه خودت بودی! همین ریتم ملایم رو ادامه بده ✨`
      : 'هر لحظه بهترین زمان برای یک شروع تازه و آرومه؛ بدون هیچ قضاوتی 🌱';

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
          accessibilityLabel="بازگشت"
        >
          <ArrowRight size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h2">روتین روزانه من</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            قدم‌های کوچک صبحگاهی و شبانه، با ریتم دلخواه تو
          </AppText>
        </View>
        <Pressable
          onPress={() =>
            navigation.navigate('RoutineManager', { initialType: activeType })
          }
          style={styles.manageBtn}
          accessibilityLabel="مدیریت آیتم‌های روتین"
        >
          <Settings2 size={16} color={colors.primary} />
          <AppText variant="captionMedium" color={colors.primary}>
            ویرایش آیتم‌ها
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Non-punitive Encouraging Streak Banner */}
        <Card style={styles.streakBanner}>
          <View style={styles.streakTopRow}>
            <View style={styles.flameCircle}>
              <Flame
                size={22}
                color={streaks.overall > 0 ? colors.warning : colors.primary}
              />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="h3">
                {streaks.overall > 0
                  ? `${toPersianDigits(streaks.overall)} روز استریک متوالی 🔥`
                  : 'آماده شروع زنجیره روزانه 🌱'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {streakMessage}
              </AppText>
            </View>
          </View>

          <View style={styles.subStreaksRow}>
            <View style={styles.subStreakPill}>
              <Sun size={14} color={colors.warning} />
              <AppText variant="caption" color={colors.textSecondary}>
                استریک صبح: {toPersianDigits(streaks.morning)} روز
              </AppText>
            </View>
            <View style={styles.subStreakPill}>
              <Moon size={14} color={colors.primary} />
              <AppText variant="caption" color={colors.textSecondary}>
                استریک شب: {toPersianDigits(streaks.night)} روز
              </AppText>
            </View>
          </View>
        </Card>

        {/* Shamsi Date Stepper */}
        <View style={styles.dateBar}>
          <Pressable
            onPress={() => setDayOffset((d) => d - 1)}
            style={styles.dateStepBtn}
            accessibilityLabel="روز قبل"
          >
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => setDayOffset(0)}
            style={styles.dateCenterWrap}
          >
            <AppText variant="bodyMedium" color={colors.textPrimary}>
              {dayOffset === 0
                ? `امروز · ${selectedDateInfo.fullLabel}`
                : selectedDateInfo.fullLabel}
            </AppText>
            {dayOffset !== 0 ? (
              <AppText variant="caption" color={colors.primary}>
                بازگشت به امروز
              </AppText>
            ) : null}
          </Pressable>

          <Pressable
            disabled={dayOffset >= 0}
            onPress={() => setDayOffset((d) => Math.min(0, d + 1))}
            style={[styles.dateStepBtn, dayOffset >= 0 && { opacity: 0.3 }]}
            accessibilityLabel="روز بعد"
          >
            <ChevronLeft size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Morning / Night Switcher */}
        <View style={styles.switcherRow}>
          <Pressable
            onPress={() => setActiveType('morning')}
            style={[
              styles.periodTab,
              isMorning && {
                backgroundColor: colors.moodBusyBg,
                borderColor: colors.warning,
              },
            ]}
          >
            <Sun
              size={18}
              color={isMorning ? colors.warning : colors.textMuted}
            />
            <AppText
              variant="bodyMedium"
              color={isMorning ? colors.warning : colors.textSecondary}
            >
              روتین صبح ☀️
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setActiveType('night')}
            style={[
              styles.periodTab,
              !isMorning && {
                backgroundColor: colors.primaryMuted,
                borderColor: colors.primary,
              },
            ]}
          >
            <Moon
              size={18}
              color={!isMorning ? colors.primary : colors.textMuted}
            />
            <AppText
              variant="bodyMedium"
              color={!isMorning ? colors.primary : colors.textSecondary}
            >
              روتین شب 🌙
            </AppText>
          </Pressable>
        </View>

        {/* Progress Card */}
        {periodItems.length > 0 ? (
          <View style={styles.progressSection}>
            <View style={styles.progressTextRow}>
              <AppText variant="caption" color={colors.textSecondary}>
                پیشرفت {isMorning ? 'روتین صبح' : 'روتین شب'}
              </AppText>
              <AppText variant="bodyMedium" color={accentColor}>
                {toPersianDigits(completedCount)} از{' '}
                {toPersianDigits(periodItems.length)} انجام شده
              </AppText>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progressRatio * 100)}%`,
                    backgroundColor:
                      progressRatio === 1 ? colors.success : accentColor,
                  },
                ]}
              />
            </View>
          </View>
        ) : null}

        {/* Checklist Items */}
        {periodItems.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Sparkles size={28} color={accentColor} />
            <AppText variant="h3" align="center">
              {isMorning
                ? 'روتین صبحگاهی‌ات هنوز خالیه ☀️'
                : 'روتین شبانه‌ات هنوز خالیه 🌙'}
            </AppText>
            <AppText variant="body" color={colors.textSecondary} align="center">
              می‌تونی آیتم‌های متنی، ویس ضبط‌شده با صدای خودت یا فایل صوتی دلخواهت
              رو اضافه کنی تا هر روز تیک بزنی.
            </AppText>
            <Pressable
              onPress={() =>
                navigation.navigate('RoutineManager', {
                  initialType: activeType,
                })
              }
              style={[styles.createBtn, { backgroundColor: accentColor }]}
            >
              <Plus size={18} color={colors.backgroundDeep} />
              <AppText variant="bodyMedium" color={colors.backgroundDeep}>
                ساخت آیتم‌های {isMorning ? 'روتین صبح' : 'روتین شب'}
              </AppText>
            </Pressable>
          </Card>
        ) : (
          periodItems.map((item) => {
            const isDone = completedIdSet.has(item.id);
            const isPlaying = playingRoutineId === item.id;

            return (
              <Card
                key={item.id}
                style={[
                  styles.checklistCard,
                  isDone && styles.checklistCardDone,
                ]}
              >
                <Pressable
                  onPress={() => handleToggleItem(item.id)}
                  style={styles.checkRowPressable}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isDone && {
                        backgroundColor: colors.success,
                        borderColor: colors.success,
                      },
                    ]}
                  >
                    {isDone ? (
                      <Check size={16} color={colors.backgroundDeep} />
                    ) : null}
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText
                      variant="bodyMedium"
                      color={isDone ? colors.textSecondary : colors.textPrimary}
                      style={isDone ? styles.strikethroughText : undefined}
                    >
                      {item.title}
                    </AppText>

                    {item.description ? (
                      <AppText
                        variant="caption"
                        color={isDone ? colors.textMuted : colors.textSecondary}
                      >
                        {item.description}
                      </AppText>
                    ) : null}
                  </View>
                </Pressable>

                {item.audio_file_path ? (
                  <Pressable
                    onPress={() =>
                      handleToggleAudio(item.id, item.audio_file_path)
                    }
                    style={[
                      styles.audioPlayerRow,
                      isPlaying && styles.audioPlayerRowActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.audioPlayIconCircle,
                        {
                          backgroundColor: isPlaying
                            ? colors.success
                            : colors.primary,
                        },
                      ]}
                    >
                      {isPlaying ? (
                        <Square size={12} color={colors.backgroundDeep} />
                      ) : (
                        <Play size={13} color={colors.backgroundDeep} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText
                        variant="caption"
                        color={isPlaying ? colors.success : colors.textPrimary}
                        numberOfLines={1}
                      >
                        {isPlaying
                          ? 'در حال پخش فایل صوتی روتین...'
                          : extractAudioLabel(item.audio_file_path)}
                      </AppText>
                    </View>
                    <Volume2
                      size={16}
                      color={isPlaying ? colors.success : colors.textMuted}
                    />
                  </Pressable>
                ) : null}
              </Card>
            );
          })
        )}

        {periodItems.length > 0 ? (
          <Pressable
            onPress={() =>
              navigation.navigate('RoutineManager', { initialType: activeType })
            }
            style={styles.bottomAddLink}
          >
            <Plus size={16} color={colors.primary} />
            <AppText variant="captionMedium" color={colors.primary}>
              افزودن یا تغییر ترتیب آیتم‌های روتین
            </AppText>
          </Pressable>
        ) : null}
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
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  content: {
    padding: 18,
    paddingBottom: 44,
    gap: 14,
  },
  streakBanner: {
    borderColor: 'rgba(245, 158, 11, 0.32)',
    gap: 12,
  },
  streakTopRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 12,
  },
  flameCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.moodBusyBg,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subStreaksRow: {
    ...rtlRow,
    gap: 8,
  },
  subStreakPill: {
    flex: 1,
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  dateBar: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  dateStepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenterWrap: {
    alignItems: 'center',
    gap: 2,
  },
  switcherRow: {
    ...rtlRow,
    gap: 10,
  },
  periodTab: {
    flex: 1,
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  progressSection: {
    gap: 6,
  },
  progressTextRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.cardElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 26,
    gap: 10,
  },
  createBtn: {
    marginTop: 6,
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 13,
  },
  checklistCard: {
    gap: 10,
  },
  checklistCardDone: {
    borderColor: 'rgba(46, 204, 113, 0.42)',
    backgroundColor: 'rgba(46, 204, 113, 0.08)',
  },
  checkRowPressable: {
    ...rtlRow,
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textMuted,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  strikethroughText: {
    textDecorationLine: 'line-through',
  },
  audioPlayerRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  audioPlayerRowActive: {
    borderColor: colors.success,
    backgroundColor: colors.moodGoodBg,
  },
  audioPlayIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomAddLink: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
});
