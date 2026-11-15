import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  History,
  Moon,
  Pencil,
  SlidersHorizontal,
  Sun,
  Trash2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { PhaseBadge } from '../components/PhaseBadge';
import { useDatabase } from '../db/DatabaseContext';
import {
  PolarisEntry,
  PolarisFieldAnswer,
  PolarisFieldTemplate,
} from '../db/types';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  formatRelativeJalaliDateTime,
  getJalaliInfo,
  jalaliKeyToReadable,
  toPersianDigits,
} from '../utils/jalali';

type PolarisNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Polaris'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface EditableField {
  question: string;
  placeholder: string | null;
  answer: string;
}

function parseFieldsData(raw: string): PolarisFieldAnswer[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildEditableFields(
  templates: PolarisFieldTemplate[],
  existingEntry: PolarisEntry | null
): EditableField[] {
  const existingAnswers = existingEntry
    ? parseFieldsData(existingEntry.fields_data)
    : [];
  const answerMap = new Map<string, string>();
  for (const item of existingAnswers) {
    answerMap.set(item.question, item.answer);
  }

  const fields: EditableField[] = templates.map((tpl) => ({
    question: tpl.question,
    placeholder: tpl.placeholder,
    answer: answerMap.get(tpl.question) ?? '',
  }));

  // Preserve any custom/historical question from existing entry not in current templates
  const templateQuestions = new Set(templates.map((t) => t.question));
  for (const item of existingAnswers) {
    if (!templateQuestions.has(item.question) && item.answer.trim()) {
      fields.push({
        question: item.question,
        placeholder: null,
        answer: item.answer,
      });
    }
  }

  return fields;
}

export const PolarisScreen: React.FC = () => {
  const navigation = useNavigation<PolarisNavProp>();
  const {
    polarisTemplates,
    polarisEntries,
    upsertPolaris,
    removePolaris,
  } = useDatabase();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'day' | 'history'>('day');
  // dayOffset: 0 = Today, -1 = Yesterday, etc.
  const [dayOffset, setDayOffset] = useState<number>(0);
  const [customDateKey, setCustomDateKey] = useState<string | null>(null);

  const activeDateInfo = useMemo(() => {
    const now = new Date();
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset
    );
    return getJalaliInfo(d);
  }, [dayOffset]);

  const activeDateKey = customDateKey ?? activeDateInfo.dateKey;
  const activeReadableDate = customDateKey
    ? jalaliKeyToReadable(customDateKey)
    : activeDateInfo.isToday
      ? `امروز · ${activeDateInfo.fullLabel}`
      : activeDateInfo.fullLabel;

  const morningTemplates = useMemo(
    () => polarisTemplates.filter((t) => t.type === 'morning'),
    [polarisTemplates]
  );
  const nightTemplates = useMemo(
    () => polarisTemplates.filter((t) => t.type === 'night'),
    [polarisTemplates]
  );

  const morningEntry = useMemo(
    () =>
      polarisEntries.find(
        (e) => e.date === activeDateKey && e.type === 'morning'
      ) ?? null,
    [polarisEntries, activeDateKey]
  );
  const nightEntry = useMemo(
    () =>
      polarisEntries.find(
        (e) => e.date === activeDateKey && e.type === 'night'
      ) ?? null,
    [polarisEntries, activeDateKey]
  );

  // Edit mode flags & drafts
  const [editingMorning, setEditingMorning] = useState(false);
  const [morningDraft, setMorningDraft] = useState<EditableField[]>([]);
  const [savingMorning, setSavingMorning] = useState(false);

  const [editingNight, setEditingNight] = useState(false);
  const [nightDraft, setNightDraft] = useState<EditableField[]>([]);
  const [savingNight, setSavingNight] = useState(false);

  const [morningRefExpanded, setMorningRefExpanded] = useState(true);
  const [expandedHistoryDate, setExpandedHistoryDate] = useState<string | null>(
    null
  );

  // Sync Morning form whenever date, templates, or entry changes
  useEffect(() => {
    setMorningDraft(buildEditableFields(morningTemplates, morningEntry));
    setEditingMorning(!morningEntry);
  }, [activeDateKey, morningTemplates, morningEntry]);

  // Sync Night form whenever date, templates, or entry changes
  useEffect(() => {
    setNightDraft(buildEditableFields(nightTemplates, nightEntry));
    setEditingNight(!nightEntry);
  }, [activeDateKey, nightTemplates, nightEntry]);

  const handleSaveMorning = async () => {
    const hasAny = morningDraft.some((f) => f.answer.trim().length > 0);
    if (!hasAny) {
      showToast('حداقل یکی از فیلدهای پولاریس صبح را پر کنید.');
      return;
    }
    if (savingMorning) return;
    setSavingMorning(true);
    try {
      await upsertPolaris({
        type: 'morning',
        date: activeDateKey,
        answers: morningDraft.map((f) => ({
          question: f.question,
          answer: f.answer,
        })),
      });
      setEditingMorning(false);
      showToast('قطب‌نمای صبح با موفقیت ذخیره شد ☀️');
    } finally {
      setSavingMorning(false);
    }
  };

  const handleSaveNight = async () => {
    const hasAny = nightDraft.some((f) => f.answer.trim().length > 0);
    if (!hasAny) {
      showToast('حداقل یکی از فیلدهای پولاریس شب را پر کنید.');
      return;
    }
    if (savingNight) return;
    setSavingNight(true);
    try {
      await upsertPolaris({
        type: 'night',
        date: activeDateKey,
        answers: nightDraft.map((f) => ({
          question: f.question,
          answer: f.answer,
        })),
      });
      setEditingNight(false);
      showToast('قطب‌نمای شب با موفقیت ذخیره شد 🌙');
    } finally {
      setSavingNight(false);
    }
  };

  const handleDeleteEntry = async (entry: PolarisEntry) => {
    await removePolaris(entry.id);
    showToast(
      `پولاریس ${entry.type === 'morning' ? 'صبح' : 'شب'} حذف شد.`
    );
  };

  // Group all entries by Shamsi date for History view
  const groupedHistory = useMemo(() => {
    const map = new Map<
      string,
      { date: string; morning: PolarisEntry | null; night: PolarisEntry | null }
    >();
    for (const entry of polarisEntries) {
      if (!map.has(entry.date)) {
        map.set(entry.date, { date: entry.date, morning: null, night: null });
      }
      const group = map.get(entry.date)!;
      if (entry.type === 'morning') group.morning = entry;
      else group.night = entry;
    }
    return Array.from(map.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [polarisEntries]);

  const morningSavedAnswers = useMemo(
    () => (morningEntry ? parseFieldsData(morningEntry.fields_data) : []),
    [morningEntry]
  );
  const nightSavedAnswers = useMemo(
    () => (nightEntry ? parseFieldsData(nightEntry.fields_data) : []),
    [nightEntry]
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={[styles.headerRow, rtlRow]}>
        <View style={[styles.titleWrap, rtlRow]}>
          <Compass size={23} color={colors.primary} />
          <View>
            <AppText variant="h1">قطب‌نمای پولاریس</AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              تنظیم مسیر صبحگاهی و بازبینی آرام شبانه
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.navigate('PolarisFieldsManager')}
          style={({ pressed }) => [
            styles.customizeBtn,
            rtlRow,
            pressed && { opacity: 0.85 },
          ]}
        >
          <SlidersHorizontal size={14} color={colors.primary} />
          <AppText variant="tiny" color={colors.primary}>
            سوالات
          </AppText>
        </Pressable>
      </View>

      {/* Top Mode Switcher: Today / History */}
      <View style={[styles.modeBar, rtlRow]}>
        <Pressable
          onPress={() => setViewMode('day')}
          style={[
            styles.modeBtn,
            rtlRow,
            viewMode === 'day' && styles.modeBtnActive,
          ]}
        >
          <Compass
            size={15}
            color={viewMode === 'day' ? '#0E1528' : colors.textSecondary}
          />
          <AppText
            variant="captionMedium"
            color={viewMode === 'day' ? '#0E1528' : colors.textSecondary}
          >
            قطب‌نمای روز
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setViewMode('history')}
          style={[
            styles.modeBtn,
            rtlRow,
            viewMode === 'history' && styles.modeBtnActive,
          ]}
        >
          <History
            size={15}
            color={viewMode === 'history' ? '#0E1528' : colors.textSecondary}
          />
          <AppText
            variant="captionMedium"
            color={viewMode === 'history' ? '#0E1528' : colors.textSecondary}
          >
            تاریخچه ({toPersianDigits(groupedHistory.length)} روز)
          </AppText>
        </Pressable>
      </View>

      {/* DAY VIEW */}
      {viewMode === 'day' ? (
        <>
          {/* Date Stepper Strip */}
          <View style={[styles.dateStepper, rtlRow]}>
            <Pressable
              onPress={() => {
                setCustomDateKey(null);
                setDayOffset((d) => d - 1);
              }}
              style={[styles.stepArrowBtn, rtlRow]}
            >
              <ChevronRight size={17} color={colors.textSecondary} />
              <AppText variant="tiny" color={colors.textSecondary}>
                روز قبل
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => {
                setCustomDateKey(null);
                setDayOffset(0);
              }}
              style={styles.dateCenterWrap}
            >
              <AppText variant="captionMedium" color={colors.primary} align="center">
                {activeReadableDate}
              </AppText>
              {(dayOffset !== 0 || customDateKey) ? (
                <AppText variant="tiny" color={colors.textMuted} align="center">
                  ضربه بزن برای بازگشت به امروز
                </AppText>
              ) : null}
            </Pressable>

            <Pressable
              disabled={!customDateKey && dayOffset >= 0}
              onPress={() => {
                if (customDateKey) {
                  setCustomDateKey(null);
                  setDayOffset(0);
                } else {
                  setDayOffset((d) => Math.min(0, d + 1));
                }
              }}
              style={[
                styles.stepArrowBtn,
                rtlRow,
                !customDateKey && dayOffset >= 0 && { opacity: 0.3 },
              ]}
            >
              <AppText variant="tiny" color={colors.textSecondary}>
                روز بعد
              </AppText>
              <ChevronLeft size={17} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* MORNING POLARIS CARD */}
          <Card variant="highlight" style={styles.polarisCard}>
            <View style={[styles.cardHeader, rtlRow]}>
              <View style={[styles.cardTitleGroup, rtlRow]}>
                <View style={styles.sunBadge}>
                  <Sun size={20} color="#F59E0B" />
                </View>
                <View>
                  <AppText variant="h2">پولاریس صبح ☀️</AppText>
                  <AppText variant="tiny" color={colors.textSecondary}>
                    {morningEntry
                      ? `ثبت‌شده · ${formatRelativeJalaliDateTime(morningEntry.updated_at)}`
                      : 'قطب‌نمای آغاز روزت رو تنظیم کن'}
                  </AppText>
                </View>
              </View>

              {morningEntry && !editingMorning ? (
                <View style={[styles.headerActionGroup, rtlRow]}>
                  <Pressable
                    onPress={() => setEditingMorning(true)}
                    style={[styles.editChip, rtlRow]}
                  >
                    <Pencil size={13} color={colors.primary} />
                    <AppText variant="tiny" color={colors.primary}>
                      ویرایش
                    </AppText>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeleteEntry(morningEntry)}
                    style={styles.deleteIconBtn}
                  >
                    <Trash2 size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              ) : (
                <PhaseBadge
                  label={morningEntry ? 'در حال ویرایش' : 'پر نشده'}
                  tone={morningEntry ? 'ready' : 'upcoming'}
                />
              )}
            </View>

            {editingMorning ? (
              <View style={styles.formList}>
                {morningDraft.map((field, idx) => (
                  <View key={`m-f-${idx}`} style={styles.fieldBlock}>
                    <AppText variant="bodyMedium" color={colors.textPrimary}>
                      {toPersianDigits(idx + 1)}. {field.question}
                    </AppText>
                    <TextInput
                      value={field.answer}
                      onChangeText={(val) =>
                        setMorningDraft((prev) => {
                          const next = [...prev];
                          next[idx] = { ...next[idx], answer: val };
                          return next;
                        })
                      }
                      placeholder={field.placeholder ?? 'پاسخت رو بنویس...'}
                      placeholderTextColor={colors.textMuted}
                      multiline
                      style={[styles.answerInput, styles.morningInputBorder]}
                    />
                  </View>
                ))}

                <View style={[styles.formActionsRow, rtlRow]}>
                  <Pressable
                    onPress={handleSaveMorning}
                    disabled={savingMorning}
                    style={[styles.saveMorningBtn, rtlRow]}
                  >
                    <Check size={17} color="#0E1528" strokeWidth={2.5} />
                    <AppText variant="bodyMedium" color="#0E1528">
                      {savingMorning ? 'در حال ذخیره...' : 'ذخیره پولاریس صبح'}
                    </AppText>
                  </Pressable>

                  {morningEntry ? (
                    <Pressable
                      onPress={() => {
                        setMorningDraft(
                          buildEditableFields(morningTemplates, morningEntry)
                        );
                        setEditingMorning(false);
                      }}
                      style={styles.cancelEditBtn}
                    >
                      <AppText variant="captionMedium" color={colors.textMuted}>
                        انصراف
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : (
              <View style={styles.savedAnswersCol}>
                {morningSavedAnswers.map((qa, idx) => (
                  <View key={`m-a-${idx}`} style={styles.savedAnswerCardMorning}>
                    <AppText variant="tiny" color="#F59E0B">
                      {toPersianDigits(idx + 1)}. {qa.question}
                    </AppText>
                    <AppText variant="body" color={colors.textPrimary}>
                      {qa.answer.trim() ? qa.answer : '—'}
                    </AppText>
                  </View>
                ))}
              </View>
            )}
          </Card>

          {/* NIGHT POLARIS CARD (With Linked Morning Summary on Top!) */}
          <Card style={styles.polarisCard}>
            <View style={[styles.cardHeader, rtlRow]}>
              <View style={[styles.cardTitleGroup, rtlRow]}>
                <View style={styles.moonBadge}>
                  <Moon size={20} color={colors.primary} />
                </View>
                <View>
                  <AppText variant="h2">پولاریس شب 🌙</AppText>
                  <AppText variant="tiny" color={colors.textSecondary}>
                    {nightEntry
                      ? `ثبت‌شده · ${formatRelativeJalaliDateTime(nightEntry.updated_at)}`
                      : 'بازبینی آرام روز در امتداد قطب‌نمای صبح'}
                  </AppText>
                </View>
              </View>

              {nightEntry && !editingNight ? (
                <View style={[styles.headerActionGroup, rtlRow]}>
                  <Pressable
                    onPress={() => setEditingNight(true)}
                    style={[styles.editChip, rtlRow]}
                  >
                    <Pencil size={13} color={colors.primary} />
                    <AppText variant="tiny" color={colors.primary}>
                      ویرایش
                    </AppText>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeleteEntry(nightEntry)}
                    style={styles.deleteIconBtn}
                  >
                    <Trash2 size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              ) : (
                <PhaseBadge
                  label={nightEntry ? 'در حال ویرایش' : 'پر نشده'}
                  tone={nightEntry ? 'ready' : 'upcoming'}
                />
              )}
            </View>

            {/* Linked Morning Reference Box Inside Top of Night Card (PRD 3.5) */}
            {morningEntry ? (
              <View style={styles.linkedMorningBox}>
                <Pressable
                  onPress={() => setMorningRefExpanded((p) => !p)}
                  style={[styles.linkedMorningHeader, rtlRow]}
                >
                  <View style={[styles.linkedMorningTitle, rtlRow]}>
                    <Sun size={14} color="#F59E0B" />
                    <AppText variant="captionMedium" color="#F59E0B">
                      مرور قطب‌نمای صبح همین روز
                    </AppText>
                  </View>
                  {morningRefExpanded ? (
                    <ChevronUp size={15} color="#F59E0B" />
                  ) : (
                    <ChevronDown size={15} color="#F59E0B" />
                  )}
                </Pressable>

                {morningRefExpanded ? (
                  <View style={styles.linkedMorningBody}>
                    {morningSavedAnswers
                      .filter((i) => i.answer.trim().length > 0)
                      .map((qa, i) => (
                        <AppText
                          key={`ref-${i}`}
                          variant="tiny"
                          color={colors.textSecondary}
                        >
                          • {qa.question}:{' '}
                          <AppText variant="tiny" color={colors.textPrimary}>
                            {qa.answer}
                          </AppText>
                        </AppText>
                      ))}
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.unfilledMorningHint}>
                <AppText variant="tiny" color={colors.textMuted}>
                  ☀️ پولاریس صبح این روز هنوز ثبت نشده است — از کارت بالا
                  می‌توانی ثبتش کنی.
                </AppText>
              </View>
            )}

            {editingNight ? (
              <View style={styles.formList}>
                {nightDraft.map((field, idx) => (
                  <View key={`n-f-${idx}`} style={styles.fieldBlock}>
                    <AppText variant="bodyMedium" color={colors.textPrimary}>
                      {toPersianDigits(idx + 1)}. {field.question}
                    </AppText>
                    <TextInput
                      value={field.answer}
                      onChangeText={(val) =>
                        setNightDraft((prev) => {
                          const next = [...prev];
                          next[idx] = { ...next[idx], answer: val };
                          return next;
                        })
                      }
                      placeholder={field.placeholder ?? 'پاسخت رو بنویس...'}
                      placeholderTextColor={colors.textMuted}
                      multiline
                      style={[styles.answerInput, styles.nightInputBorder]}
                    />
                  </View>
                ))}

                <View style={[styles.formActionsRow, rtlRow]}>
                  <Pressable
                    onPress={handleSaveNight}
                    disabled={savingNight}
                    style={[styles.saveNightBtn, rtlRow]}
                  >
                    <Check size={17} color="#0E1528" strokeWidth={2.5} />
                    <AppText variant="bodyMedium" color="#0E1528">
                      {savingNight ? 'در حال ذخیره...' : 'ذخیره پولاریس شب'}
                    </AppText>
                  </Pressable>

                  {nightEntry ? (
                    <Pressable
                      onPress={() => {
                        setNightDraft(
                          buildEditableFields(nightTemplates, nightEntry)
                        );
                        setEditingNight(false);
                      }}
                      style={styles.cancelEditBtn}
                    >
                      <AppText variant="captionMedium" color={colors.textMuted}>
                        انصراف
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : (
              <View style={styles.savedAnswersCol}>
                {nightSavedAnswers.map((qa, idx) => (
                  <View key={`n-a-${idx}`} style={styles.savedAnswerCardNight}>
                    <AppText variant="tiny" color={colors.primary}>
                      {toPersianDigits(idx + 1)}. {qa.question}
                    </AppText>
                    <AppText variant="body" color={colors.textPrimary}>
                      {qa.answer.trim() ? qa.answer : '—'}
                    </AppText>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
      ) : (
        /* HISTORY VIEW */
        <View style={styles.historyCol}>
          {groupedHistory.length === 0 ? (
            <Card style={styles.emptyHistoryCard}>
              <Compass size={28} color={colors.textMuted} />
              <AppText variant="bodyMedium" align="center">
                هنوز قطب‌نمایی ثبت نشده است
              </AppText>
              <AppText
                variant="caption"
                color={colors.textSecondary}
                align="center"
              >
                اولین پولاریس صبح یا شبت رو ثبت کن تا آرشیو روزانه‌ات شکل بگیره.
              </AppText>
            </Card>
          ) : (
            groupedHistory.map((dayGroup) => {
              const isExpanded = expandedHistoryDate === dayGroup.date;
              const mAnswers = dayGroup.morning
                ? parseFieldsData(dayGroup.morning.fields_data)
                : [];
              const nAnswers = dayGroup.night
                ? parseFieldsData(dayGroup.night.fields_data)
                : [];

              return (
                <Card key={dayGroup.date} style={styles.historyDayCard}>
                  <Pressable
                    onPress={() =>
                      setExpandedHistoryDate((prev) =>
                        prev === dayGroup.date ? null : dayGroup.date
                      )
                    }
                    style={[styles.historyDayHeader, rtlRow]}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <AppText variant="h3">
                        {jalaliKeyToReadable(dayGroup.date)}
                      </AppText>
                      <View style={[styles.badgesRow, rtlRow]}>
                        <View
                          style={[
                            styles.statusMiniPill,
                            dayGroup.morning
                              ? styles.morningPillActive
                              : styles.pillInactive,
                          ]}
                        >
                          <AppText
                            variant="tiny"
                            color={
                              dayGroup.morning ? '#F59E0B' : colors.textMuted
                            }
                          >
                            ☀️ صبح: {dayGroup.morning ? 'ثبت شد' : 'خالی'}
                          </AppText>
                        </View>
                        <View
                          style={[
                            styles.statusMiniPill,
                            dayGroup.night
                              ? styles.nightPillActive
                              : styles.pillInactive,
                          ]}
                        >
                          <AppText
                            variant="tiny"
                            color={
                              dayGroup.night ? colors.primary : colors.textMuted
                            }
                          >
                            🌙 شب: {dayGroup.night ? 'ثبت شد' : 'خالی'}
                          </AppText>
                        </View>
                      </View>
                    </View>

                    {isExpanded ? (
                      <ChevronUp size={18} color={colors.textSecondary} />
                    ) : (
                      <ChevronDown size={18} color={colors.textSecondary} />
                    )}
                  </Pressable>

                  {isExpanded ? (
                    <View style={styles.historyExpandedBody}>
                      {dayGroup.morning ? (
                        <View style={styles.historySectionBoxMorning}>
                          <AppText variant="captionMedium" color="#F59E0B">
                            ☀️ پولاریس صبح
                          </AppText>
                          {mAnswers.map((qa, idx) => (
                            <View key={idx} style={{ gap: 2 }}>
                              <AppText
                                variant="tiny"
                                color={colors.textSecondary}
                              >
                                {toPersianDigits(idx + 1)}. {qa.question}
                              </AppText>
                              <AppText variant="caption" color={colors.textPrimary}>
                                {qa.answer || '—'}
                              </AppText>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {dayGroup.night ? (
                        <View style={styles.historySectionBoxNight}>
                          <AppText
                            variant="captionMedium"
                            color={colors.primary}
                          >
                            🌙 پولاریس شب
                          </AppText>
                          {nAnswers.map((qa, idx) => (
                            <View key={idx} style={{ gap: 2 }}>
                              <AppText
                                variant="tiny"
                                color={colors.textSecondary}
                              >
                                {toPersianDigits(idx + 1)}. {qa.question}
                              </AppText>
                              <AppText variant="caption" color={colors.textPrimary}>
                                {qa.answer || '—'}
                              </AppText>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      <Pressable
                        onPress={() => {
                          setCustomDateKey(dayGroup.date);
                          setViewMode('day');
                        }}
                        style={[styles.openInDayBtn, rtlRow]}
                      >
                        <Pencil size={14} color={colors.primary} />
                        <AppText variant="captionMedium" color={colors.primary}>
                          باز کردن و ویرایش این روز
                        </AppText>
                      </Pressable>
                    </View>
                  ) : null}
                </Card>
              );
            })
          )}
        </View>
      )}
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
    gap: 13,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrap: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  customizeBtn: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  modeBar: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 4,
    gap: 6,
  },
  modeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  dateStepper: {
    backgroundColor: colors.card,
    borderRadius: 13,
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.12)',
  },
  stepArrowBtn: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dateCenterWrap: {
    flex: 1,
    alignItems: 'center',
  },
  polarisCard: {
    gap: 12,
  },
  cardHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitleGroup: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sunBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionGroup: {
    alignItems: 'center',
    gap: 6,
  },
  editChip: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  deleteIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formList: {
    gap: 12,
  },
  fieldBlock: {
    gap: 6,
  },
  answerInput: {
    ...rtlText,
    minHeight: 58,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.regular,
    fontSize: 13.5,
    lineHeight: 22,
    color: colors.textPrimary,
    borderWidth: 1,
    textAlignVertical: 'top',
  },
  morningInputBorder: {
    borderColor: 'rgba(245, 158, 11, 0.28)',
  },
  nightInputBorder: {
    borderColor: 'rgba(83, 216, 251, 0.25)',
  },
  formActionsRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  saveMorningBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveNightBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelEditBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedAnswersCol: {
    gap: 8,
  },
  savedAnswerCardMorning: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRightWidth: 3,
    borderRightColor: '#F59E0B',
    gap: 3,
  },
  savedAnswerCardNight: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRightWidth: 3,
    borderRightColor: colors.primary,
    gap: 3,
  },
  linkedMorningBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.28)',
    padding: 10,
    gap: 6,
  },
  linkedMorningHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkedMorningTitle: {
    alignItems: 'center',
    gap: 6,
  },
  linkedMorningBody: {
    gap: 4,
    paddingTop: 2,
  },
  unfilledMorningHint: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  historyCol: {
    gap: 10,
  },
  emptyHistoryCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  historyDayCard: {
    gap: 10,
  },
  historyDayHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  badgesRow: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  statusMiniPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  morningPillActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.32)',
  },
  nightPillActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primaryBorder,
  },
  pillInactive: {
    backgroundColor: colors.backgroundDeep,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  historyExpandedBody: {
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  historySectionBoxMorning: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 11,
    borderRightWidth: 3,
    borderRightColor: '#F59E0B',
    gap: 7,
  },
  historySectionBoxNight: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 11,
    borderRightWidth: 3,
    borderRightColor: colors.primary,
    gap: 7,
  },
  openInDayBtn: {
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
