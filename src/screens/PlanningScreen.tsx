import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  Brain,
  CalendarCheck2,
  Check,
  ChevronLeft,
  Circle,
  Clock3,
  Edit3,
  GitBranch,
  Link2,
  ListTodo,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import {
  GoalItem,
  GoalLevel,
  GoalStatus,
  QuickTask,
  TaskPriority,
} from '../db/types';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  getJalaliInfo,
  jalaliKeyToReadable,
  toPersianDigits,
} from '../utils/jalali';

type PlanningNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Planning'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const LEVEL_TABS: { key: GoalLevel; label: string; singular: string }[] = [
  { key: 'daily', label: 'روزانه', singular: 'هدف روزانه' },
  { key: 'weekly', label: 'هفتگی', singular: 'هدف هفتگی' },
  { key: 'monthly', label: 'ماهانه', singular: 'هدف ماهانه' },
];

const PRIORITY_OPTIONS: {
  key: TaskPriority;
  label: string;
  dot: string;
  color: string;
  bg: string;
}[] = [
  {
    key: 'high',
    label: 'بالا',
    dot: '🔴',
    color: colors.danger,
    bg: 'rgba(239, 68, 68, 0.14)',
  },
  {
    key: 'medium',
    label: 'متوسط',
    dot: '🟡',
    color: colors.warning,
    bg: 'rgba(245, 158, 11, 0.14)',
  },
  {
    key: 'low',
    label: 'پایین',
    dot: '🟢',
    color: colors.success,
    bg: 'rgba(46, 204, 113, 0.14)',
  },
];

const STATUS_META: Record<
  GoalStatus,
  { label: string; color: string; bg: string }
> = {
  todo: {
    label: 'انجام‌نشده',
    color: colors.textMuted,
    bg: 'rgba(148, 163, 184, 0.12)',
  },
  in_progress: {
    label: 'در حال انجام',
    color: colors.warning,
    bg: 'rgba(245, 158, 11, 0.15)',
  },
  done: {
    label: 'انجام‌شده ✓',
    color: colors.success,
    bg: 'rgba(46, 204, 113, 0.15)',
  },
};

type DailyFilterMode = 'all' | 'today' | 'tomorrow';

export const PlanningScreen: React.FC = () => {
  const navigation = useNavigation<PlanningNavProp>();
  const { showToast } = useToast();
  const {
    goals,
    brainDumps,
    quickTasks,
    settings,
    addGoal,
    editGoal,
    cycleGoal,
    removeGoal,
    addQuickTask,
    editQuickTask,
    toggleQuickTask,
    removeQuickTask,
  } = useDatabase();

  const todayInfo = useMemo(() => getJalaliInfo(new Date()), []);
  const tomorrowInfo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getJalaliInfo(d);
  }, []);

  // --- Goals State (Default: Daily per PRD 3.7) ---
  const [activeLevel, setActiveLevel] = useState<GoalLevel>('daily');
  const [dailyFilter, setDailyFilter] = useState<DailyFilterMode>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null);
  const [selectedTargetDate, setSelectedTargetDate] = useState<string | null>(
    todayInfo.dateKey
  );

  // --- Quick Tasks State ---
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('high');
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);

  const goalMap = useMemo(() => {
    const m = new Map<number, GoalItem>();
    for (const g of goals) m.set(g.id, g);
    return m;
  }, [goals]);

  const childCountMap = useMemo(() => {
    const m = new Map<number, number>();
    for (const g of goals) {
      if (g.parent_goal_id) {
        m.set(g.parent_goal_id, (m.get(g.parent_goal_id) ?? 0) + 1);
      }
    }
    return m;
  }, [goals]);

  // Candidate parent goals when creating/editing Weekly or Daily goal
  const candidateParents = useMemo(() => {
    if (activeLevel === 'weekly') {
      return goals.filter(
        (g) => g.level === 'monthly' && g.id !== editingGoalId
      );
    }
    if (activeLevel === 'daily') {
      return goals.filter(
        (g) =>
          (g.level === 'weekly' || g.level === 'monthly') &&
          g.id !== editingGoalId
      );
    }
    return [];
  }, [goals, activeLevel, editingGoalId]);

  const filteredGoals = useMemo(() => {
    const byLevel = goals.filter((g) => g.level === activeLevel);
    if (activeLevel !== 'daily' || dailyFilter === 'all') {
      return byLevel;
    }
    const wantedDate =
      dailyFilter === 'today' ? todayInfo.dateKey : tomorrowInfo.dateKey;
    return byLevel.filter(
      (g) => g.target_date === wantedDate || g.target_date === null
    );
  }, [goals, activeLevel, dailyFilter, todayInfo.dateKey, tomorrowInfo.dateKey]);

  const resetGoalForm = (nextLevel: GoalLevel = activeLevel) => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalDesc('');
    setSelectedParentId(null);
    setSelectedTargetDate(
      nextLevel === 'daily'
        ? dailyFilter === 'tomorrow'
          ? tomorrowInfo.dateKey
          : todayInfo.dateKey
        : null
    );
  };

  const handleSelectLevel = (lvl: GoalLevel) => {
    setActiveLevel(lvl);
    setComposerOpen(false);
    resetGoalForm(lvl);
  };

  const handleOpenNewGoal = (
    lvl: GoalLevel = activeLevel,
    presetParentId: number | null = null
  ) => {
    setActiveLevel(lvl);
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalDesc('');
    setSelectedParentId(presetParentId);
    setSelectedTargetDate(
      lvl === 'daily'
        ? dailyFilter === 'tomorrow'
          ? tomorrowInfo.dateKey
          : todayInfo.dateKey
        : null
    );
    setComposerOpen(true);
  };

  const handleStartEditGoal = (g: GoalItem) => {
    setActiveLevel(g.level);
    setEditingGoalId(g.id);
    setGoalTitle(g.title);
    setGoalDesc(g.description ?? '');
    setSelectedParentId(g.parent_goal_id);
    setSelectedTargetDate(g.target_date);
    setComposerOpen(true);
  };

  const handleSaveGoal = async () => {
    const trimmed = goalTitle.trim();
    if (!trimmed) {
      showToast('لطفاً عنوان هدف را بنویس 🎯');
      return;
    }

    if (editingGoalId !== null) {
      await editGoal(editingGoalId, {
        title: trimmed,
        description: goalDesc.trim() || null,
        parent_goal_id: activeLevel === 'monthly' ? null : selectedParentId,
        target_date: activeLevel === 'daily' ? selectedTargetDate : null,
      });
      showToast('هدف با موفقیت ویرایش شد ✨');
    } else {
      await addGoal({
        title: trimmed,
        description: goalDesc.trim() || null,
        level: activeLevel,
        parent_goal_id: activeLevel === 'monthly' ? null : selectedParentId,
        target_date: activeLevel === 'daily' ? selectedTargetDate : null,
      });
      showToast('هدف جدید ثبت شد 🎯');
    }

    setComposerOpen(false);
    resetGoalForm();
  };

  const handleCycleGoalStatus = async (g: GoalItem) => {
    const next = await cycleGoal(g.id);
    if (next === 'done') {
      showToast('دمت گرم! هدف تکمیل شد ✅');
    }
  };

  const handleSaveQuickTask = async () => {
    const trimmed = taskTitle.trim();
    if (!trimmed) {
      showToast('عنوان کار یهویی رو بنویس ⚡');
      return;
    }

    if (editingTaskId !== null) {
      await editQuickTask(editingTaskId, trimmed, taskPriority);
      setEditingTaskId(null);
      showToast('کار یهویی ویرایش شد ✨');
    } else {
      await addQuickTask(trimmed, taskPriority);
      showToast('به کارهای یهویی اضافه شد ⚡');
    }
    setTaskTitle('');
  };

  const handleStartEditTask = (t: QuickTask) => {
    setEditingTaskId(t.id);
    setTaskTitle(t.title);
    setTaskPriority(t.priority);
  };

  const latestDump = brainDumps[0] ?? null;
  const activeQuickCount = quickTasks.filter((t) => t.status === 'todo').length;
  const planningNotifTime = settings.notif_planning_tomorrow ?? '21:55';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header + Tomorrow Reminder Shortcut */}
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <CalendarCheck2 size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <AppText variant="h1">برنامه‌ریزی و تمرکز</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              اهداف ماهانه، هفتگی و روزانه · خلوت ذهن · کارهای یهویی
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.navigate('NotificationSettings')}
          style={styles.reminderPill}
          accessibilityLabel="تنظیم یادآور برنامه فردا"
        >
          <Bell size={13} color={colors.warning} />
          <AppText variant="tiny" color={colors.warning}>
            یادآور: {toPersianDigits(planningNotifTime)}
          </AppText>
        </Pressable>
      </View>

      {/* 1. Brain Dump Card (خلوت کردن ذهن) */}
      <Card
        variant="accent"
        style={styles.brainCard}
        onPress={() => navigation.navigate('BrainDump')}
      >
        <View style={styles.rowBetween}>
          <View style={styles.rowStart}>
            <View style={styles.brainIcon}>
              <Brain size={21} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h3">
                خلوت کردن ذهن 🧠 ({toPersianDigits(brainDumps.length)})
              </AppText>
              <AppText
                variant="caption"
                color={colors.textSecondary}
                numberOfLines={1}
              >
                {latestDump
                  ? `آخرین یادداشت: ${latestDump.content.replace(/\n/g, ' ')}`
                  : 'هر فکری ذهنت رو شلوغ کرده بدون ساختار اینجا خالی کن...'}
              </AppText>
            </View>
          </View>
          <ChevronLeft size={18} color={colors.primary} />
        </View>
      </Card>

      {/* 2. Hierarchical & Independent Goals (Default: Daily) */}
      <Card style={styles.goalsCard}>
        {/* Level Switcher */}
        <View style={styles.segmentedBar}>
          {LEVEL_TABS.map((tab) => {
            const active = activeLevel === tab.key;
            const count = goals.filter(
              (g) => g.level === tab.key && g.status !== 'done'
            ).length;
            return (
              <Pressable
                key={tab.key}
                onPress={() => handleSelectLevel(tab.key)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <AppText
                  variant="captionMedium"
                  align="center"
                  color={active ? colors.backgroundDeep : colors.textSecondary}
                >
                  {tab.label}{' '}
                  {count > 0 ? `(${toPersianDigits(count)})` : ''}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* Daily Sub-Filter (All / Today / Tomorrow 📝) */}
        {activeLevel === 'daily' ? (
          <View style={styles.dailySubBar}>
            <Pressable
              onPress={() => setDailyFilter('all')}
              style={[
                styles.subFilterChip,
                dailyFilter === 'all' && styles.subFilterChipActive,
              ]}
            >
              <AppText
                variant="tiny"
                color={
                  dailyFilter === 'all' ? colors.primary : colors.textSecondary
                }
              >
                همه روزانه
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => {
                setDailyFilter('today');
                if (!editingGoalId) setSelectedTargetDate(todayInfo.dateKey);
              }}
              style={[
                styles.subFilterChip,
                dailyFilter === 'today' && styles.subFilterChipActive,
              ]}
            >
              <AppText
                variant="tiny"
                color={
                  dailyFilter === 'today' ? colors.primary : colors.textSecondary
                }
              >
                امروز ({todayInfo.shortLabel})
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => {
                setDailyFilter('tomorrow');
                if (!editingGoalId) setSelectedTargetDate(tomorrowInfo.dateKey);
              }}
              style={[
                styles.subFilterChip,
                dailyFilter === 'tomorrow' && styles.subFilterChipActive,
              ]}
            >
              <AppText
                variant="tiny"
                color={
                  dailyFilter === 'tomorrow'
                    ? colors.warning
                    : colors.textSecondary
                }
              >
                برنامه فردا 📝 ({tomorrowInfo.shortLabel})
              </AppText>
            </Pressable>
          </View>
        ) : null}

        {/* Add Goal Trigger or Composer */}
        {!composerOpen ? (
          <Pressable
            onPress={() => handleOpenNewGoal(activeLevel, null)}
            style={styles.openComposerBtn}
          >
            <Plus size={17} color={colors.primary} />
            <AppText variant="bodyMedium" color={colors.primary}>
              افزودن{' '}
              {LEVEL_TABS.find((t) => t.key === activeLevel)?.singular} (مستقل
              یا زیرمجموعه)
            </AppText>
          </Pressable>
        ) : (
          <View style={styles.composerBox}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyMedium" color={colors.primary}>
                {editingGoalId !== null
                  ? 'ویرایش هدف'
                  : `ثبت ${
                      LEVEL_TABS.find((t) => t.key === activeLevel)?.singular
                    }`}
              </AppText>
              <Pressable
                onPress={() => {
                  setComposerOpen(false);
                  resetGoalForm();
                }}
                style={styles.closeMiniBtn}
              >
                <X size={14} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={goalTitle}
              onChangeText={setGoalTitle}
              placeholder="عنوان هدف را وارد کن..."
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <TextInput
              value={goalDesc}
              onChangeText={setGoalDesc}
              placeholder="توضیح کوتاه یا معیار انجام شدن (اختیاری)..."
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            {/* Daily Target Date Picker (Today / Tomorrow / Timeless) */}
            {activeLevel === 'daily' ? (
              <View style={styles.metaSelectorBlock}>
                <AppText variant="tiny" color={colors.textSecondary}>
                  زمان هدف روزانه:
                </AppText>
                <View style={styles.chipsWrap}>
                  <Pressable
                    onPress={() => setSelectedTargetDate(todayInfo.dateKey)}
                    style={[
                      styles.choiceChip,
                      selectedTargetDate === todayInfo.dateKey &&
                        styles.choiceChipSelected,
                    ]}
                  >
                    <AppText
                      variant="tiny"
                      color={
                        selectedTargetDate === todayInfo.dateKey
                          ? colors.primary
                          : colors.textSecondary
                      }
                    >
                      امروز ({todayInfo.shortLabel})
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={() => setSelectedTargetDate(tomorrowInfo.dateKey)}
                    style={[
                      styles.choiceChip,
                      selectedTargetDate === tomorrowInfo.dateKey &&
                        styles.choiceChipSelected,
                    ]}
                  >
                    <AppText
                      variant="tiny"
                      color={
                        selectedTargetDate === tomorrowInfo.dateKey
                          ? colors.warning
                          : colors.textSecondary
                      }
                    >
                      فردا 📝 ({tomorrowInfo.shortLabel})
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={() => setSelectedTargetDate(null)}
                    style={[
                      styles.choiceChip,
                      selectedTargetDate === null && styles.choiceChipSelected,
                    ]}
                  >
                    <AppText
                      variant="tiny"
                      color={
                        selectedTargetDate === null
                          ? colors.primary
                          : colors.textSecondary
                      }
                    >
                      بدون تاریخ خاص
                    </AppText>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Optional Parent Goal Selector (Hierarchical OR Standalone) */}
            {activeLevel !== 'monthly' ? (
              <View style={styles.metaSelectorBlock}>
                <AppText variant="tiny" color={colors.textSecondary}>
                  ساختار هدف (می‌تونه کاملاً مستقل باشه یا وصل به هدف بالاتر):
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalChips}
                >
                  <Pressable
                    onPress={() => setSelectedParentId(null)}
                    style={[
                      styles.choiceChip,
                      selectedParentId === null && styles.choiceChipSelected,
                    ]}
                  >
                    <AppText
                      variant="tiny"
                      color={
                        selectedParentId === null
                          ? colors.primary
                          : colors.textSecondary
                      }
                    >
                      مستقل (بدون هدف والد)
                    </AppText>
                  </Pressable>

                  {candidateParents.map((parent) => {
                    const isSelected = selectedParentId === parent.id;
                    return (
                      <Pressable
                        key={parent.id}
                        onPress={() => setSelectedParentId(parent.id)}
                        style={[
                          styles.choiceChip,
                          isSelected && styles.choiceChipSelected,
                        ]}
                      >
                        <Link2
                          size={12}
                          color={
                            isSelected ? colors.primary : colors.textMuted
                          }
                        />
                        <AppText
                          variant="tiny"
                          color={
                            isSelected ? colors.primary : colors.textSecondary
                          }
                        >
                          {parent.level === 'monthly' ? 'ماهانه: ' : 'هفتگی: '}
                          {parent.title}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <Pressable onPress={handleSaveGoal} style={styles.saveGoalBtn}>
              <Check size={16} color={colors.backgroundDeep} />
              <AppText variant="bodyMedium" color={colors.backgroundDeep}>
                {editingGoalId !== null ? 'ذخیره تغییرات هدف' : 'ثبت هدف'}
              </AppText>
            </Pressable>
          </View>
        )}

        {/* Goals List */}
        {filteredGoals.length === 0 ? (
          <View style={styles.emptyBox}>
            <Sparkles size={22} color={colors.primary} />
            <AppText variant="bodyMedium" align="center">
              هنوز هدفی در سطح{' '}
              {LEVEL_TABS.find((t) => t.key === activeLevel)?.label} ثبت نشده
            </AppText>
            <AppText
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              می‌تونی اهداف بزرگ ماهانه رو به هفتگی و روزانه بشکنی، یا مستقیم یه
              هدف مستقل روزانه ثبت کنی.
            </AppText>
          </View>
        ) : (
          <View style={styles.goalItemsList}>
            {filteredGoals.map((goal) => {
              const statusInfo = STATUS_META[goal.status];
              const parentGoal = goal.parent_goal_id
                ? goalMap.get(goal.parent_goal_id)
                : null;
              const subCount = childCountMap.get(goal.id) ?? 0;
              const isDone = goal.status === 'done';

              return (
                <View
                  key={goal.id}
                  style={[styles.goalCard, isDone && styles.goalCardDone]}
                >
                  <View style={styles.goalTopRow}>
                    {/* One-tap Status Toggle */}
                    <Pressable
                      onPress={() => handleCycleGoalStatus(goal)}
                      style={[
                        styles.statusIconCircle,
                        goal.status === 'done' && {
                          backgroundColor: colors.success,
                          borderColor: colors.success,
                        },
                        goal.status === 'in_progress' && {
                          backgroundColor: colors.moodBusyBg,
                          borderColor: colors.warning,
                        },
                      ]}
                      accessibilityLabel="تغییر وضعیت هدف با یک ضربه"
                    >
                      {goal.status === 'done' ? (
                        <Check size={14} color={colors.backgroundDeep} />
                      ) : goal.status === 'in_progress' ? (
                        <Clock3 size={14} color={colors.warning} />
                      ) : (
                        <Circle size={14} color={colors.textMuted} />
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => handleCycleGoalStatus(goal)}
                      style={{ flex: 1, gap: 3 }}
                    >
                      <AppText
                        variant="bodyMedium"
                        color={
                          isDone ? colors.textSecondary : colors.textPrimary
                        }
                        style={isDone ? styles.strikethrough : undefined}
                      >
                        {goal.title}
                      </AppText>

                      {goal.description ? (
                        <AppText variant="caption" color={colors.textMuted}>
                          {goal.description}
                        </AppText>
                      ) : null}
                    </Pressable>

                    {/* Status Pill (also 1-tap clickable) */}
                    <Pressable
                      onPress={() => handleCycleGoalStatus(goal)}
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusInfo.bg },
                      ]}
                    >
                      <AppText variant="tiny" color={statusInfo.color}>
                        {statusInfo.label}
                      </AppText>
                    </Pressable>
                  </View>

                  {/* Parent Link / Date / Breakdown Footer */}
                  <View style={styles.goalFooterRow}>
                    <View style={styles.goalBadgesWrap}>
                      {parentGoal ? (
                        <View style={styles.parentTag}>
                          <Link2 size={11} color={colors.primary} />
                          <AppText variant="tiny" color={colors.primary}>
                            در راستای: {parentGoal.title}
                          </AppText>
                        </View>
                      ) : null}

                      {goal.target_date ? (
                        <View style={styles.dateTag}>
                          <AppText variant="tiny" color={colors.textSecondary}>
                            {goal.target_date === todayInfo.dateKey
                              ? 'امروز'
                              : goal.target_date === tomorrowInfo.dateKey
                              ? 'فردا 📝'
                              : jalaliKeyToReadable(goal.target_date)}
                          </AppText>
                        </View>
                      ) : null}

                      {subCount > 0 ? (
                        <View style={styles.subCountTag}>
                          <GitBranch size={11} color={colors.moodGood} />
                          <AppText variant="tiny" color={colors.moodGood}>
                            {toPersianDigits(subCount)} زیرهدف
                          </AppText>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.goalActions}>
                      {goal.level !== 'daily' ? (
                        <Pressable
                          onPress={() =>
                            handleOpenNewGoal(
                              goal.level === 'monthly' ? 'weekly' : 'daily',
                              goal.id
                            )
                          }
                          style={styles.breakdownBtn}
                        >
                          <Plus size={12} color={colors.primary} />
                          <AppText variant="tiny" color={colors.primary}>
                            {goal.level === 'monthly'
                              ? 'هدف هفتگی'
                              : 'هدف روزانه'}
                          </AppText>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => handleStartEditGoal(goal)}
                        style={styles.miniActionBtn}
                        accessibilityLabel="ویرایش هدف"
                      >
                        <Edit3 size={13} color={colors.textSecondary} />
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          removeGoal(goal.id);
                          showToast('هدف حذف شد.');
                        }}
                        style={styles.miniActionBtn}
                        accessibilityLabel="حذف هدف"
                      >
                        <Trash2 size={13} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* 3. Quick Tasks (کارهای یهویی — بدون تاریخ انقضا، مرتب‌شده بر اساس اهمیت) */}
      <Card style={styles.quickTasksCard}>
        <View style={styles.rowBetween}>
          <View style={styles.rowStart}>
            <ListTodo size={19} color={colors.secondary} />
            <View>
              <AppText variant="h3">
                کارهای یهویی ⚡ ({toPersianDigits(activeQuickCount)} باز)
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                بدون تاریخ انقضا · مرتب‌سازی خودکار بر اساس اولویت
              </AppText>
            </View>
          </View>
          {editingTaskId !== null ? (
            <Pressable
              onPress={() => {
                setEditingTaskId(null);
                setTaskTitle('');
              }}
              style={styles.closeMiniBtn}
            >
              <X size={14} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Inline Quick Task Creator */}
        <View style={styles.quickInputRow}>
          <TextInput
            value={taskTitle}
            onChangeText={setTaskTitle}
            placeholder="یه کار یهویی یادت افتاد؟ سریع بنویس..."
            placeholderTextColor={colors.textMuted}
            onSubmitEditing={handleSaveQuickTask}
            style={[styles.input, { flex: 1 }]}
          />
          <Pressable onPress={handleSaveQuickTask} style={styles.addQuickBtn}>
            <Check size={18} color="#FFF" />
          </Pressable>
        </View>

        {/* Priority Selector Pills */}
        <View style={styles.prioritySelectorRow}>
          <AppText variant="tiny" color={colors.textSecondary}>
            درجه اهمیت:
          </AppText>
          <View style={styles.priorityPillsGroup}>
            {PRIORITY_OPTIONS.map((opt) => {
              const selected = taskPriority === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setTaskPriority(opt.key)}
                  style={[
                    styles.priorityPill,
                    selected && {
                      backgroundColor: opt.bg,
                      borderColor: opt.color,
                    },
                  ]}
                >
                  <AppText
                    variant="tiny"
                    color={selected ? opt.color : colors.textSecondary}
                  >
                    {opt.dot} {opt.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Sorted Quick Tasks List */}
        {quickTasks.length === 0 ? (
          <View style={styles.emptyQuickBox}>
            <AppText variant="caption" color={colors.textMuted} align="center">
              لیست کارهای یهویی خالیه؛ هر کاری که نباید فراموش بشه رو با اولویت
              ثبت کن.
            </AppText>
          </View>
        ) : (
          <View style={styles.quickList}>
            {quickTasks.map((task) => {
              const pMeta =
                PRIORITY_OPTIONS.find((p) => p.key === task.priority) ??
                PRIORITY_OPTIONS[1];
              const isDone = task.status === 'done';

              return (
                <View
                  key={task.id}
                  style={[
                    styles.quickTaskRow,
                    { borderRightColor: isDone ? colors.textMuted : pMeta.color },
                    isDone && { opacity: 0.65 },
                  ]}
                >
                  <Pressable
                    onPress={() => toggleQuickTask(task.id)}
                    style={[
                      styles.quickCheck,
                      isDone && {
                        backgroundColor: colors.success,
                        borderColor: colors.success,
                      },
                    ]}
                  >
                    {isDone ? (
                      <Check size={13} color={colors.backgroundDeep} />
                    ) : null}
                  </Pressable>

                  <Pressable
                    onPress={() => toggleQuickTask(task.id)}
                    style={{ flex: 1 }}
                  >
                    <AppText
                      variant="body"
                      color={isDone ? colors.textMuted : colors.textPrimary}
                      style={isDone ? styles.strikethrough : undefined}
                    >
                      {task.title}
                    </AppText>
                  </Pressable>

                  <View
                    style={[
                      styles.priorityTagMini,
                      { backgroundColor: pMeta.bg },
                    ]}
                  >
                    <AppText variant="tiny" color={pMeta.color}>
                      {pMeta.label}
                    </AppText>
                  </View>

                  <Pressable
                    onPress={() => handleStartEditTask(task)}
                    hitSlop={6}
                    style={styles.miniActionBtn}
                  >
                    <Edit3 size={13} color={colors.textSecondary} />
                  </Pressable>

                  <Pressable
                    onPress={() => removeQuickTask(task.id)}
                    hitSlop={6}
                    style={styles.miniActionBtn}
                  >
                    <Trash2 size={13} color={colors.danger} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </Card>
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
    paddingBottom: 146,
    gap: 14,
  },
  headerRow: {
    ...rtlRow,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  titleWrap: {
    ...rtlRow,
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  reminderPill: {
    ...rtlRow,
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.moodBusyBg,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  brainCard: {
    borderColor: colors.primaryBorder,
  },
  rowBetween: {
    ...rtlRow,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  rowStart: {
    ...rtlRow,
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brainIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalsCard: {
    gap: 12,
  },
  segmentedBar: {
    ...rtlRow,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  dailySubBar: {
    ...rtlRow,
    flexWrap: 'wrap',
    gap: 6,
  },
  subFilterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  subFilterChipActive: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryMuted,
  },
  openComposerBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  composerBox: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: 12,
    gap: 9,
  },
  closeMiniBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: colors.textPrimary,
    fontFamily: fontFamilies.regular,
    fontSize: 13.5,
    ...rtlText,
  },
  metaSelectorBlock: {
    gap: 5,
  },
  chipsWrap: {
    ...rtlRow,
    flexWrap: 'wrap',
    gap: 6,
  },
  horizontalChips: {
    ...rtlRow,
    gap: 6,
    paddingVertical: 2,
  },
  choiceChip: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  choiceChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  saveGoalBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: colors.primary,
    marginTop: 2,
  },
  emptyBox: {
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 7,
  },
  goalItemsList: {
    gap: 9,
  },
  goalCard: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 11,
    gap: 9,
  },
  goalCardDone: {
    borderColor: 'rgba(46, 204, 113, 0.32)',
    backgroundColor: 'rgba(46, 204, 113, 0.05)',
  },
  goalTopRow: {
    ...rtlRow,
    alignItems: 'flex-start',
    gap: 10,
  },
  statusIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.divider,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  goalFooterRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  goalBadgesWrap: {
    ...rtlRow,
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  parentTag: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.primaryMuted,
  },
  dateTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.cardElevated,
  },
  subCountTag: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.moodGoodBg,
  },
  goalActions: {
    ...rtlRow,
    alignItems: 'center',
    gap: 5,
  },
  breakdownBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  miniActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTasksCard: {
    gap: 11,
  },
  quickInputRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
  },
  addQuickBtn: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prioritySelectorRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priorityPillsGroup: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  priorityPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  emptyQuickBox: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: colors.backgroundDeep,
  },
  quickList: {
    gap: 7,
  },
  quickTaskRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 11,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRightWidth: 3.5,
  },
  quickCheck: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.8,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityTagMini: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
});
