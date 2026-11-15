import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Compass,
  Flame,
  Layers,
  ListTodo,
  Quote,
  RefreshCw,
  Scale,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react-native';
import { AnimatedEntrance } from '../components/AnimatedEntrance';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { MoodCheckInForm } from '../components/MoodCheckInForm';
import { MOOD_OPTIONS } from '../constants/methodologies';
import { useDatabase } from '../db/DatabaseContext';
import { MoodEntry } from '../db/types';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import {
  formatRelativeJalaliDateTime,
  getJalaliInfo,
  getLast7DaysJalali,
  getTimeGreeting,
  isoToJalaliKey,
  toPersianDigits,
} from '../utils/jalali';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const {
    recentMoods,
    removeMood,
    streakDays,
    routines,
    todayRoutineLogs,
    polarisEntries,
    goals,
    quickTasks,
  } = useDatabase();
  const { showToast } = useToast();

  const todayCompletedCount = useMemo(
    () => todayRoutineLogs.filter((l) => l.is_completed === 1).length,
    [todayRoutineLogs]
  );

  const [selectedDayFilter, setSelectedDayFilter] = useState<string | null>(
    null
  );
  const [showAllHistory, setShowAllHistory] = useState(false);

  const today = useMemo(() => getJalaliInfo(new Date()), []);

  const todayPolarisStatus = useMemo(() => {
    const hasMorning = polarisEntries.some(
      (e) => e.date === today.dateKey && e.type === 'morning'
    );
    const hasNight = polarisEntries.some(
      (e) => e.date === today.dateKey && e.type === 'night'
    );
    return { hasMorning, hasNight };
  }, [polarisEntries, today.dateKey]);

  const openDailyAndQuickCount = useMemo(() => {
    const openDaily = goals.filter(
      (g) =>
        g.level === 'daily' &&
        g.status !== 'done' &&
        (g.target_date === null || g.target_date === today.dateKey)
    ).length;
    const openQuick = quickTasks.filter((t) => t.status === 'todo').length;
    return { openDaily, openQuick };
  }, [goals, quickTasks, today.dateKey]);
  const last7Days = useMemo(() => getLast7DaysJalali(), []);
  const greetingInfo = useMemo(() => getTimeGreeting(new Date()), []);

  // Group recent moods by Shamsi YYYY/MM/DD key
  const moodsByDay = useMemo(() => {
    const map: Record<string, MoodEntry[]> = {};
    for (const entry of recentMoods) {
      const key = isoToJalaliKey(entry.created_at);
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(entry);
    }
    return map;
  }, [recentMoods]);

  const displayedMoods = useMemo(() => {
    const base = selectedDayFilter
      ? moodsByDay[selectedDayFilter] ?? []
      : recentMoods;
    return showAllHistory ? base : base.slice(0, 5);
  }, [moodsByDay, recentMoods, selectedDayFilter, showAllHistory]);

  const totalFilteredCount = selectedDayFilter
    ? (moodsByDay[selectedDayFilter] ?? []).length
    : recentMoods.length;

  const handleDeleteMood = async (id: number) => {
    await removeMood(id);
    showToast('ثبت روحیه حذف شد.');
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Greeting + Shamsi Date + Settings Gear */}
      <View style={[styles.headerRow, rtlRow]}>
        <View style={styles.headerTextCol}>
          <AppText variant="h1">
            {greetingInfo.emoji} سلام، {greetingInfo.greeting}!
          </AppText>
          <View style={[styles.dateChip, rtlRow]}>
            <CalendarDays size={14} color={colors.primary} />
            <AppText variant="captionMedium" color={colors.primary}>
              امروز: {today.fullLabel}
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.navigate('Settings')}
          accessibilityLabel="تنظیمات"
          style={({ pressed }) => [
            styles.gearBtn,
            pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
          ]}
        >
          <Settings size={21} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Live Mood Check-In Card (Phase 2) */}
      <Card variant="highlight" style={styles.sectionCard}>
        <View style={[styles.cardHeaderRow, rtlRow]}>
          <AppText variant="h2">الان حالم چطوره؟</AppText>
          <AppText variant="tiny" color={colors.textSecondary}>
            ثبت سریع با یک ضربه
          </AppText>
        </View>

        <MoodCheckInForm
          compact
          onManageCliches={() => navigation.navigate('ClicheManager')}
        />
      </Card>

      {/* 7-Day Mood Strip + History List */}
      <Card style={styles.sectionCard}>
        <View style={[styles.cardHeaderRow, rtlRow]}>
          <AppText variant="h3">📊 آخرین ثبت‌های روحیه (۷ روز)</AppText>
          {selectedDayFilter ? (
            <Pressable
              onPress={() => setSelectedDayFilter(null)}
              style={styles.clearFilterChip}
            >
              <AppText variant="tiny" color={colors.primary}>
                نمایش همه ۷ روز
              </AppText>
            </Pressable>
          ) : (
            <AppText variant="tiny" color={colors.textMuted}>
              {toPersianDigits(recentMoods.length)} ثبت در هفته اخیر
            </AppText>
          )}
        </View>

        {/* 7-Day Shamsi Strip */}
        <View style={[styles.weekStrip, rtlRow]}>
          {last7Days.map((day) => {
            const entries = moodsByDay[day.dateKey] ?? [];
            const latest = entries[0] ?? null;
            const latestMeta = latest
              ? MOOD_OPTIONS.find((m) => m.key === latest.mood)
              : null;
            const isFiltered = selectedDayFilter === day.dateKey;

            return (
              <Pressable
                key={day.dateKey}
                onPress={() =>
                  setSelectedDayFilter((prev) =>
                    prev === day.dateKey ? null : day.dateKey
                  )
                }
                style={[
                  styles.dayCell,
                  day.isToday && styles.dayCellToday,
                  latestMeta && {
                    borderColor: latestMeta.color,
                    backgroundColor: latestMeta.bgColor,
                  },
                  isFiltered && styles.dayCellFiltered,
                ]}
              >
                <AppText
                  variant="bodyMedium"
                  align="center"
                  color={latestMeta ? colors.textPrimary : colors.textMuted}
                >
                  {latestMeta ? latestMeta.emoji : '—'}
                </AppText>
                <AppText
                  variant="captionMedium"
                  align="center"
                  color={day.isToday ? colors.primary : colors.textSecondary}
                >
                  {day.weekdayShort}
                </AppText>
                <AppText
                  variant="tiny"
                  align="center"
                  color={day.isToday ? colors.textPrimary : colors.textMuted}
                >
                  {entries.length > 1
                    ? `×${toPersianDigits(entries.length)}`
                    : toPersianDigits(day.jd)}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* 7-Day Entries History List */}
        {displayedMoods.length === 0 ? (
          <View style={styles.emptyHistoryBox}>
            <AppText
              variant="caption"
              color={colors.textMuted}
              align="center"
            >
              {selectedDayFilter
                ? 'در این روز حالتی ثبت نشده است.'
                : 'هنوز حالتی در ۷ روز گذشته ثبت نکردی. از کارت بالا اولین ثبت امروزت رو انجام بده!'}
            </AppText>
          </View>
        ) : (
          <View style={styles.historyList}>
            {displayedMoods.map((entry) => {
              const meta =
                MOOD_OPTIONS.find((m) => m.key === entry.mood) ??
                MOOD_OPTIONS[0];
              return (
                <View
                  key={entry.id}
                  style={[
                    styles.historyItem,
                    { borderRightColor: meta.color },
                  ]}
                >
                  <View style={[styles.historyTopRow, rtlRow]}>
                    <View style={[styles.historyMoodTitle, rtlRow]}>
                      <AppText variant="h3">{meta.emoji}</AppText>
                      <AppText variant="bodyMedium" color={meta.color}>
                        {meta.label}
                      </AppText>
                    </View>

                    <View style={[styles.historyRightMeta, rtlRow]}>
                      <AppText variant="tiny" color={colors.textMuted}>
                        {formatRelativeJalaliDateTime(entry.created_at)}
                      </AppText>
                      <Pressable
                        onPress={() => handleDeleteMood(entry.id)}
                        hitSlop={8}
                        accessibilityLabel="حذف ثبت"
                      >
                        <Trash2 size={14} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  {entry.reason ? (
                    <AppText
                      variant="caption"
                      color={colors.textPrimary}
                      style={styles.reasonText}
                    >
                      {entry.reason}
                    </AppText>
                  ) : null}

                  {entry.selected_cliche ? (
                    <View
                      style={[
                        styles.clicheTag,
                        { backgroundColor: meta.bgColor },
                        rtlRow,
                      ]}
                    >
                      <Quote size={12} color={meta.color} />
                      <AppText
                        variant="tiny"
                        color={colors.textPrimary}
                        style={{ flex: 1 }}
                      >
                        «{entry.selected_cliche}»
                      </AppText>
                    </View>
                  ) : null}
                </View>
              );
            })}

            {totalFilteredCount > 5 ? (
              <Pressable
                onPress={() => setShowAllHistory((prev) => !prev)}
                style={styles.showMoreBtn}
              >
                <AppText
                  variant="captionMedium"
                  color={colors.primary}
                  align="center"
                >
                  {showAllHistory
                    ? 'بستن لیست'
                    : `مشاهده همه (${toPersianDigits(totalFilteredCount)} ثبت)`}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        )}
      </Card>

      {/* Quick Access Tools */}
      <View style={styles.sectionBlock}>
        <View style={[styles.sectionTitleRow, rtlRow]}>
          <Zap size={17} color={colors.primary} />
          <AppText variant="h3">دسترسی سریع به ابزارها</AppText>
        </View>

        <View style={[styles.quickToolsRow, rtlRow]}>
          <Card
            style={styles.quickToolCard}
            onPress={() =>
              navigation.navigate('FiveSteps', { initialMode: 'wizard' })
            }
          >
            <View
              style={[
                styles.toolIconCircle,
                { backgroundColor: colors.primaryMuted },
              ]}
            >
              <Layers size={19} color={colors.primary} />
            </View>
            <AppText variant="bodyMedium" align="center">
              ۵ مرحله
            </AppText>
            <AppText variant="tiny" color={colors.textMuted} align="center">
              حل مسئله
            </AppText>
          </Card>

          <Card
            style={styles.quickToolCard}
            onPress={() =>
              navigation.navigate('BadToGood', { initialMode: 'wizard' })
            }
          >
            <View
              style={[
                styles.toolIconCircle,
                { backgroundColor: colors.secondaryMuted },
              ]}
            >
              <RefreshCw size={19} color={colors.secondary} />
            </View>
            <AppText variant="bodyMedium" align="center">
              بدتوگود
            </AppText>
            <AppText variant="tiny" color={colors.textMuted} align="center">
              تغییر تونل
            </AppText>
          </Card>

          <Card
            style={styles.quickToolCard}
            onPress={() => navigation.navigate('PainPleasureList')}
          >
            <View
              style={[
                styles.toolIconCircle,
                { backgroundColor: 'rgba(46, 204, 113, 0.14)' },
              ]}
            >
              <Scale size={19} color={colors.moodGood} />
            </View>
            <AppText variant="bodyMedium" align="center">
              اهرم رنج
            </AppText>
            <AppText variant="tiny" color={colors.textMuted} align="center">
              تصمیم‌گیری
            </AppText>
          </Card>
        </View>
      </View>

      {/* Today's Compass & Focus Snapshot */}
      <AnimatedEntrance delay={80}>
        <View style={[styles.snapshotRow, rtlRow]}>
          <Card
            style={styles.snapshotCard}
            onPress={() => navigation.navigate('Polaris')}
          >
            <View style={[styles.snapshotHeader, rtlRow]}>
              <Compass size={17} color={colors.primary} />
              <AppText variant="bodyMedium">قطب‌نمای امروز</AppText>
            </View>
            <AppText variant="tiny" color={colors.textSecondary}>
              صبح: {todayPolarisStatus.hasMorning ? 'ثبت شد ☀️' : 'باز'} · شب:{' '}
              {todayPolarisStatus.hasNight ? 'ثبت شد 🌙' : 'باز'}
            </AppText>
          </Card>

          <Card
            style={styles.snapshotCard}
            onPress={() => navigation.navigate('Planning')}
          >
            <View style={[styles.snapshotHeader, rtlRow]}>
              <ListTodo size={17} color={colors.secondary} />
              <AppText variant="bodyMedium">برنامه و کارها</AppText>
            </View>
            <AppText variant="tiny" color={colors.textSecondary}>
              {toPersianDigits(openDailyAndQuickCount.openDaily)} هدف امروز ·{' '}
              {toPersianDigits(openDailyAndQuickCount.openQuick)} کار یهویی
            </AppText>
          </Card>
        </View>
      </AnimatedEntrance>

      {/* Routine Streak & Daily Checklist Card */}
      <AnimatedEntrance delay={120}>
        <Card
          variant="accent"
          style={styles.sectionCard}
          onPress={() => navigation.navigate('RoutineDaily')}
        >
          <View style={[styles.streakRow, rtlRow]}>
            <View style={[styles.streakRight, rtlRow]}>
              <View style={styles.flameBadge}>
                <Flame size={20} color="#F59E0B" />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyMedium">
                  استریک روتین: {toPersianDigits(streakDays)} روز متوالی 🔥
                </AppText>
                <AppText variant="tiny" color={colors.textSecondary}>
                  {routines.length > 0
                    ? `امروز: ${toPersianDigits(
                        todayCompletedCount
                      )} از ${toPersianDigits(routines.length)} آیتم تیک خورده`
                    : 'برای ساخت و تیک زدن روتین صبح ☀️ و شب 🌙 ضربه بزن'}
                </AppText>
              </View>
            </View>
            {routines.length > 0 && todayCompletedCount === routines.length ? (
              <CheckCircle2 size={19} color={colors.success} />
            ) : (
              <ChevronLeft size={18} color={colors.primary} />
            )}
          </View>
        </Card>
      </AnimatedEntrance>

      {/* Bottom Settings & Backup Shortcut (PRD Section 4) */}
      <AnimatedEntrance delay={150}>
        <Pressable
          onPress={() => navigation.navigate('Settings')}
          style={({ pressed }) => [
            styles.settingsFullBtn,
            rtlRow,
            pressed && { opacity: 0.88 },
          ]}
        >
          <View style={[styles.settingsBtnLabel, rtlRow]}>
            <Settings size={17} color={colors.primary} />
            <AppText variant="bodyMedium" color={colors.textPrimary}>
              تنظیمات، یادآورها و پشتیبان‌گیری لوکال
            </AppText>
          </View>
          <ChevronLeft size={18} color={colors.textSecondary} />
        </Pressable>
      </AnimatedEntrance>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 142,
    gap: 14,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  headerTextCol: {
    flex: 1,
    gap: 4,
  },
  dateChip: {
    alignItems: 'center',
    gap: 6,
  },
  gearBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    gap: 12,
  },
  cardHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  clearFilterChip: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  weekStrip: {
    justifyContent: 'space-between',
    gap: 6,
  },
  dayCell: {
    flex: 1,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  dayCellToday: {
    borderColor: colors.primaryBorder,
  },
  dayCellFiltered: {
    borderWidth: 1.8,
    borderColor: colors.primary,
  },
  emptyHistoryBox: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
  },
  historyList: {
    gap: 8,
    marginTop: 2,
  },
  historyItem: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRightWidth: 3.5,
    gap: 6,
  },
  historyTopRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyMoodTitle: {
    alignItems: 'center',
    gap: 6,
  },
  historyRightMeta: {
    alignItems: 'center',
    gap: 10,
  },
  reasonText: {
    lineHeight: 21,
  },
  clicheTag: {
    borderRadius: 9,
    paddingVertical: 6,
    paddingHorizontal: 9,
    alignItems: 'center',
    gap: 6,
  },
  showMoreBtn: {
    paddingVertical: 6,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  quickToolsRow: {
    justifyContent: 'space-between',
    gap: 10,
  },
  quickToolCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  toolIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  snapshotRow: {
    justifyContent: 'space-between',
    gap: 10,
  },
  snapshotCard: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 12,
    gap: 6,
  },
  snapshotHeader: {
    alignItems: 'center',
    gap: 7,
  },
  streakRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  streakRight: {
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  flameBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsFullBtn: {
    backgroundColor: colors.card,
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.15)',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingsBtnLabel: {
    alignItems: 'center',
    gap: 8,
  },
});
