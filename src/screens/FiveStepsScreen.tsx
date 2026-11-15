import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  History,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { FIVE_STEPS_DEFINITION } from '../constants/methodologies';
import { useDatabase } from '../db/DatabaseContext';
import { FiveStepSession } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  formatRelativeJalaliDateTime,
  getJalaliInfo,
  parseSafeDate,
  toPersianDigits,
} from '../utils/jalali';

type ScreenMode = 'wizard' | 'history' | 'detail';

export const FiveStepsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'FiveSteps'>>();
  const { fiveStepSessions, saveFiveStep, removeFiveStep } = useDatabase();
  const { showToast } = useToast();

  const [mode, setMode] = useState<ScreenMode>(
    route.params?.viewSessionId
      ? 'detail'
      : route.params?.initialMode ?? 'wizard'
  );

  // Wizard state: stepIndex 0 = Title, 1..5 = 5 Steps, 6 = Final Summary
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [stepIndex, setStepIndex] = useState<number>(
    route.params?.prefillTitle ? 1 : 0
  );
  const [title, setTitle] = useState<string>(route.params?.prefillTitle ?? '');
  const [answers, setAnswers] = useState<[string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    '',
  ]);
  const [saving, setSaving] = useState(false);

  // Selected session for detail view
  const [selectedId, setSelectedId] = useState<number | null>(
    route.params?.viewSessionId ?? null
  );

  useEffect(() => {
    if (route.params?.viewSessionId) {
      setSelectedId(route.params.viewSessionId);
      setMode('detail');
    }
  }, [route.params?.viewSessionId]);

  const selectedSession: FiveStepSession | null = useMemo(
    () => fiveStepSessions.find((s) => s.id === selectedId) ?? null,
    [fiveStepSessions, selectedId]
  );

  const startFreshSession = () => {
    setEditingId(undefined);
    setTitle('');
    setAnswers(['', '', '', '', '']);
    setStepIndex(0);
    setMode('wizard');
  };

  const startEditSession = (session: FiveStepSession) => {
    setEditingId(session.id);
    setTitle(session.title);
    setAnswers([
      session.step1_answer,
      session.step2_answer,
      session.step3_answer,
      session.step4_answer,
      session.step5_answer,
    ]);
    setStepIndex(1);
    setMode('wizard');
  };

  const currentStepDef =
    stepIndex >= 1 && stepIndex <= 5
      ? FIVE_STEPS_DEFINITION[stepIndex - 1]
      : null;

  const currentAnswer =
    stepIndex >= 1 && stepIndex <= 5 ? answers[stepIndex - 1] : '';

  const canProceed = useMemo(() => {
    if (stepIndex === 0) return title.trim().length > 0;
    if (stepIndex >= 1 && stepIndex <= 5) {
      return answers[stepIndex - 1].trim().length > 0;
    }
    return true;
  }, [stepIndex, title, answers]);

  const updateCurrentAnswer = (val: string) => {
    if (stepIndex < 1 || stepIndex > 5) return;
    setAnswers((prev) => {
      const next = [...prev] as [string, string, string, string, string];
      next[stepIndex - 1] = val;
      return next;
    });
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await saveFiveStep({
        id: editingId,
        title,
        step1_answer: answers[0],
        step2_answer: answers[1],
        step3_answer: answers[2],
        step4_answer: answers[3],
        step5_answer: answers[4],
        linkToBadToGoodId: editingId
          ? undefined
          : route.params?.linkToBadToGoodId ?? null,
      });
      showToast(
        editingId
          ? 'تغییرات جلسه ۵ مرحله ذخیره شد ✨'
          : 'جلسه ۵ مرحله با موفقیت ذخیره شد ✨'
      );
      setEditingId(undefined);
      setSelectedId(saved.id);
      setMode('detail');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await removeFiveStep(id);
    showToast('جلسه حذف شد.');
    setSelectedId(null);
    setMode('history');
  };

  return (
    <View style={styles.screen}>
      {/* Top Header */}
      <View style={[styles.topBar, rtlRow]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.backBtn,
            rtlRow,
            pressed && { opacity: 0.8 },
          ]}
        >
          <ArrowRight size={18} color={colors.primary} />
          <AppText variant="captionMedium" color={colors.primary}>
            بازگشت
          </AppText>
        </Pressable>

        <View style={[styles.headerCenter, rtlRow]}>
          <Layers size={18} color={colors.primary} />
          <AppText variant="h3">۵ مرحله حل مسئله</AppText>
        </View>

        <Pressable
          onPress={() =>
            setMode((prev) => (prev === 'history' ? 'wizard' : 'history'))
          }
          style={[styles.modeSwitchBtn, rtlRow]}
        >
          {mode === 'history' ? (
            <>
              <Plus size={15} color={colors.primary} />
              <AppText variant="tiny" color={colors.primary}>
                جلسه جدید
              </AppText>
            </>
          ) : (
            <>
              <History size={15} color={colors.primary} />
              <AppText variant="tiny" color={colors.primary}>
                تاریخچه ({toPersianDigits(fiveStepSessions.length)})
              </AppText>
            </>
          )}
        </Pressable>
      </View>

      {/* WIZARD MODE */}
      {mode === 'wizard' ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Progress Dots (Steps 1..5) */}
          {stepIndex >= 1 && stepIndex <= 5 ? (
            <View style={styles.progressSection}>
              <View style={[styles.progressHeader, rtlRow]}>
                <AppText variant="captionMedium" color={colors.primary}>
                  مرحله {toPersianDigits(stepIndex)} از ۵
                </AppText>
                <AppText
                  variant="tiny"
                  color={colors.textSecondary}
                  numberOfLines={1}
                  style={{ maxWidth: '68%' }}
                >
                  موضوع: {title}
                </AppText>
              </View>
              <View style={[styles.progressTrack, rtlRow]}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <View
                    key={n}
                    style={[
                      styles.progressSegment,
                      n <= stepIndex && styles.progressSegmentFilled,
                    ]}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {/* Step 0: Session Title */}
          {stepIndex === 0 ? (
            <Card variant="highlight" style={styles.wizardCard}>
              <View style={[styles.iconBadgeRow, rtlRow]}>
                <View style={styles.stepCircleLarge}>
                  <Sparkles size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="h2">شروع جلسه ۵ مرحله</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    هر چالش، خواسته یا هدفی که در ذهن داری رو وارد کن تا در ۵ گام
                    عمیق حلش کنیم.
                  </AppText>
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <AppText variant="bodyMedium">مسئله یا هدفت رو بنویس:</AppText>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="مثلاً: قبولی در مصاحبه شغلی / آرامش ذهنی در پروژه جدید..."
                  placeholderTextColor={colors.textMuted}
                  style={styles.titleInput}
                  maxLength={140}
                />
              </View>

              <Pressable
                disabled={!canProceed}
                onPress={() => setStepIndex(1)}
                style={[
                  styles.primaryBtn,
                  rtlRow,
                  !canProceed && styles.btnDisabled,
                ]}
              >
                <AppText variant="bodyMedium" color="#0E1528">
                  شروع مرحله اول
                </AppText>
                <ArrowLeft size={17} color="#0E1528" />
              </Pressable>
            </Card>
          ) : null}

          {/* Steps 1 to 5 */}
          {currentStepDef ? (
            <Card variant="highlight" style={styles.wizardCard}>
              <View style={[styles.stepTitleRow, rtlRow]}>
                <View style={styles.stepNumBadge}>
                  <AppText variant="bodyMedium" color="#0E1528" align="center">
                    {toPersianDigits(currentStepDef.step)}
                  </AppText>
                </View>
                <AppText variant="h2" style={{ flex: 1 }}>
                  {currentStepDef.title}
                </AppText>
              </View>

              <View style={styles.promptBox}>
                <AppText variant="body" color={colors.textPrimary}>
                  {currentStepDef.prompt}
                </AppText>
              </View>

              <TextInput
                value={currentAnswer}
                onChangeText={updateCurrentAnswer}
                placeholder="با آرامش و تمام جزئیات اینجا بنویس..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={styles.bigTextArea}
              />

              <View style={[styles.wizardNavRow, rtlRow]}>
                <Pressable
                  onPress={() => setStepIndex((s) => Math.max(0, s - 1))}
                  style={[styles.secondaryBtn, rtlRow]}
                >
                  <ArrowRight size={16} color={colors.textSecondary} />
                  <AppText variant="captionMedium" color={colors.textSecondary}>
                    {stepIndex === 1 ? 'ویرایش عنوان' : 'مرحله قبل'}
                  </AppText>
                </Pressable>

                <Pressable
                  disabled={!canProceed}
                  onPress={() => setStepIndex((s) => s + 1)}
                  style={[
                    styles.primaryBtnFlex,
                    rtlRow,
                    !canProceed && styles.btnDisabled,
                  ]}
                >
                  <AppText variant="bodyMedium" color="#0E1528">
                    {stepIndex === 5 ? 'مشاهده خلاصه نهایی' : 'مرحله بعد'}
                  </AppText>
                  <ArrowLeft size={17} color="#0E1528" />
                </Pressable>
              </View>
            </Card>
          ) : null}

          {/* Step 6: Final Summary Before Saving */}
          {stepIndex === 6 ? (
            <View style={styles.summaryWrap}>
              <Card variant="accent" style={styles.summaryHeaderCard}>
                <AppText variant="tiny" color={colors.primary}>
                  مرور نهایی پیش از ذخیره
                </AppText>
                <AppText variant="h2">{title}</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  پاسخ‌هایت را مرور کن. در صورت نیاز روی «ویرایش» هر مرحله بزن و
                  در پایان دکمه ذخیره را لمس کن.
                </AppText>
              </Card>

              {FIVE_STEPS_DEFINITION.map((def, idx) => (
                <Card key={def.step} style={styles.summaryStepCard}>
                  <View style={[styles.summaryStepTop, rtlRow]}>
                    <AppText variant="bodyMedium" color={colors.primary}>
                      مرحله {toPersianDigits(def.step)}: {def.title}
                    </AppText>
                    <Pressable
                      onPress={() => setStepIndex(def.step)}
                      style={[styles.inlineEditChip, rtlRow]}
                    >
                      <Pencil size={12} color={colors.primary} />
                      <AppText variant="tiny" color={colors.primary}>
                        ویرایش
                      </AppText>
                    </Pressable>
                  </View>
                  <AppText variant="body" color={colors.textPrimary}>
                    {answers[idx]}
                  </AppText>
                </Card>
              ))}

              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={[styles.saveFinishBtn, rtlRow]}
              >
                <Check size={19} color="#0E1528" strokeWidth={2.5} />
                <AppText variant="bodyMedium" color="#0E1528">
                  {saving ? 'در حال ذخیره...' : 'ذخیره و اتمام جلسه'}
                </AppText>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {/* HISTORY MODE */}
      {mode === 'history' ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={startFreshSession}
            style={[styles.newSessionBanner, rtlRow]}
          >
            <Plus size={18} color="#0E1528" strokeWidth={2.5} />
            <AppText variant="bodyMedium" color="#0E1528">
              شروع جلسه جدید ۵ مرحله
            </AppText>
          </Pressable>

          {fiveStepSessions.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Layers size={28} color={colors.textMuted} />
              <AppText variant="bodyMedium" align="center">
                هنوز جلسه‌ای ثبت نشده است
              </AppText>
              <AppText
                variant="caption"
                color={colors.textSecondary}
                align="center"
              >
                اولین مسئله یا خواسته‌ات رو با متد ۵ مرحله حل کن تا اینجا ذخیره بشه.
              </AppText>
            </Card>
          ) : (
            fiveStepSessions.map((session) => {
              const jInfo = getJalaliInfo(parseSafeDate(session.created_at));
              return (
                <Card
                  key={session.id}
                  style={styles.historyCard}
                  onPress={() => {
                    setSelectedId(session.id);
                    setMode('detail');
                  }}
                >
                  <View style={[styles.historyTop, rtlRow]}>
                    <AppText
                      variant="h3"
                      style={{ flex: 1 }}
                      numberOfLines={1}
                    >
                      {session.title}
                    </AppText>
                    <AppText variant="tiny" color={colors.primary}>
                      {jInfo.persianNumeric}
                    </AppText>
                  </View>
                  <AppText
                    variant="caption"
                    color={colors.textSecondary}
                    numberOfLines={2}
                  >
                    خواسته: {session.step1_answer}
                  </AppText>
                  <AppText variant="tiny" color={colors.textMuted}>
                    {formatRelativeJalaliDateTime(session.created_at)}
                  </AppText>
                </Card>
              );
            })
          )}
        </ScrollView>
      ) : null}

      {/* DETAIL VIEW MODE */}
      {mode === 'detail' && selectedSession ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Card variant="accent" style={styles.detailHeaderCard}>
            <View style={[styles.detailHeaderTop, rtlRow]}>
              <AppText variant="tiny" color={colors.primary}>
                {getJalaliInfo(parseSafeDate(selectedSession.created_at)).fullLabel}
              </AppText>
              <View style={[styles.detailActions, rtlRow]}>
                <Pressable
                  onPress={() => startEditSession(selectedSession)}
                  style={[styles.iconBtn, rtlRow]}
                >
                  <Pencil size={15} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(selectedSession.id)}
                  style={[styles.iconBtn, rtlRow]}
                >
                  <Trash2 size={15} color={colors.secondary} />
                </Pressable>
              </View>
            </View>
            <AppText variant="h2">{selectedSession.title}</AppText>
          </Card>

          {[
            selectedSession.step1_answer,
            selectedSession.step2_answer,
            selectedSession.step3_answer,
            selectedSession.step4_answer,
            selectedSession.step5_answer,
          ].map((ans, idx) => {
            const def = FIVE_STEPS_DEFINITION[idx];
            return (
              <Card key={def.step} style={styles.summaryStepCard}>
                <AppText variant="bodyMedium" color={colors.primary}>
                  مرحله {toPersianDigits(def.step)}: {def.title}
                </AppText>
                <AppText variant="body" color={colors.textPrimary}>
                  {ans}
                </AppText>
              </Card>
            );
          })}

          <Pressable
            onPress={startFreshSession}
            style={[styles.secondaryFullBtn, rtlRow]}
          >
            <Plus size={17} color={colors.primary} />
            <AppText variant="bodyMedium" color={colors.primary}>
              شروع یک جلسه ۵ مرحله جدید
            </AppText>
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 6,
  },
  modeSwitchBtn: {
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 12,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTrack: {
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  progressSegmentFilled: {
    backgroundColor: colors.primary,
  },
  wizardCard: {
    gap: 14,
  },
  iconBadgeRow: {
    alignItems: 'center',
    gap: 12,
  },
  stepCircleLarge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldWrap: {
    gap: 6,
  },
  titleInput: {
    ...rtlText,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  stepTitleRow: {
    alignItems: 'center',
    gap: 10,
  },
  stepNumBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptBox: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 12,
    borderRightWidth: 3,
    borderRightColor: colors.primary,
  },
  bigTextArea: {
    ...rtlText,
    minHeight: 150,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.22)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 23,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  wizardNavRow: {
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnFlex: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtn: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: colors.backgroundDeep,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnDisabled: {
    opacity: 0.42,
  },
  summaryWrap: {
    gap: 12,
  },
  summaryHeaderCard: {
    gap: 6,
  },
  summaryStepCard: {
    gap: 6,
  },
  summaryStepTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inlineEditChip: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.primaryMuted,
  },
  saveFinishBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.moodGood,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  newSessionBanner: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  historyCard: {
    gap: 6,
  },
  historyTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  detailHeaderCard: {
    gap: 8,
  },
  detailHeaderTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailActions: {
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryFullBtn: {
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
