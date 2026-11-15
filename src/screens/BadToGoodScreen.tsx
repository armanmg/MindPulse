import React, { useMemo, useState } from 'react';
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
  ExternalLink,
  History,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { PhaseBadge } from '../components/PhaseBadge';
import { BAD_TO_GOOD_DEFINITION } from '../constants/methodologies';
import { useDatabase } from '../db/DatabaseContext';
import { BadToGoodTrick } from '../db/types';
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

export const BadToGoodScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'BadToGood'>>();
  const { badToGoodTricks, saveBadToGood, removeBadToGood } = useDatabase();
  const { showToast } = useToast();

  const [mode, setMode] = useState<ScreenMode>(
    route.params?.viewTrickId
      ? 'detail'
      : route.params?.initialMode ?? 'wizard'
  );

  // Wizard state: 0 = Title, 1..5 = 5 Steps, 6 = Summary
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [title, setTitle] = useState<string>('');
  const [answers, setAnswers] = useState<[string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    'خیر، همین تغییر تونل واقعیت در این لحظه برایم کافی است.',
  ]);
  const [needsFiveSteps, setNeedsFiveSteps] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);

  const [selectedId, setSelectedId] = useState<number | null>(
    route.params?.viewTrickId ?? null
  );

  const selectedTrick: BadToGoodTrick | null = useMemo(
    () => badToGoodTricks.find((t) => t.id === selectedId) ?? null,
    [badToGoodTricks, selectedId]
  );

  const startFresh = () => {
    setEditingId(undefined);
    setTitle('');
    setAnswers([
      '',
      '',
      '',
      '',
      'خیر، همین تغییر تونل واقعیت در این لحظه برایم کافی است.',
    ]);
    setNeedsFiveSteps(false);
    setStepIndex(0);
    setMode('wizard');
  };

  const startEdit = (trick: BadToGoodTrick) => {
    setEditingId(trick.id);
    setTitle(trick.title);
    setAnswers([
      trick.step1_answer,
      trick.step2_answer,
      trick.step3_answer,
      trick.step4_answer,
      trick.step5_answer,
    ]);
    setNeedsFiveSteps(trick.needs_five_steps === 1);
    setStepIndex(1);
    setMode('wizard');
  };

  const currentStepDef =
    stepIndex >= 1 && stepIndex <= 5
      ? BAD_TO_GOOD_DEFINITION[stepIndex - 1]
      : null;

  const canProceed = useMemo(() => {
    if (stepIndex === 0) return title.trim().length > 0;
    if (stepIndex >= 1 && stepIndex <= 4) {
      return answers[stepIndex - 1].trim().length > 0;
    }
    if (stepIndex === 5) {
      return answers[4].trim().length > 0;
    }
    return true;
  }, [stepIndex, title, answers]);

  const updateAnswer = (idx: number, val: string) => {
    setAnswers((prev) => {
      const next = [...prev] as [string, string, string, string, string];
      next[idx] = val;
      return next;
    });
  };

  const handleToggleNeedsFive = (choice: boolean) => {
    setNeedsFiveSteps(choice);
    updateAnswer(
      4,
      choice
        ? 'بله — می‌خواهم برای تثبیت این تونل واقعیت جدید، ۵ مرحله حل مسئله را هم انجام دهم.'
        : 'خیر — با همین تغییر زاویه دید و ساخت تونل جدید، حالم آرام شد.'
    );
  };

  const handleSave = async (navigateToFiveStepsAfter = false) => {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await saveBadToGood({
        id: editingId,
        title,
        step1_answer: answers[0],
        step2_answer: answers[1],
        step3_answer: answers[2],
        step4_answer: answers[3],
        step5_answer: answers[4],
        needs_five_steps: needsFiveSteps,
      });

      if (navigateToFiveStepsAfter) {
        showToast('تریک بدتوگود ذخیره شد — انتقال به ۵ مرحله ✨');
        setEditingId(undefined);
        setSelectedId(saved.id);
        setMode('detail');
        navigation.navigate('FiveSteps', {
          initialMode: 'wizard',
          prefillTitle: saved.title,
          linkToBadToGoodId: saved.id,
        });
      } else {
        showToast(
          editingId
            ? 'تغییرات تریک بدتوگود ذخیره شد ✨'
            : 'تریک بدتوگود با موفقیت ثبت شد ✨'
        );
        setEditingId(undefined);
        setSelectedId(saved.id);
        setMode('detail');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await removeBadToGood(id);
    showToast('جلسه تریک بدتوگود حذف شد.');
    setSelectedId(null);
    setMode('history');
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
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
          <RefreshCw size={18} color={colors.secondary} />
          <AppText variant="h3">تریک بدتوگود</AppText>
        </View>

        <Pressable
          onPress={() =>
            setMode((prev) => (prev === 'history' ? 'wizard' : 'history'))
          }
          style={[styles.modeSwitchBtn, rtlRow]}
        >
          {mode === 'history' ? (
            <>
              <Plus size={15} color={colors.secondary} />
              <AppText variant="tiny" color={colors.secondary}>
                تریک جدید
              </AppText>
            </>
          ) : (
            <>
              <History size={15} color={colors.secondary} />
              <AppText variant="tiny" color={colors.secondary}>
                تاریخچه ({toPersianDigits(badToGoodTricks.length)})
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
          {stepIndex >= 1 && stepIndex <= 5 ? (
            <View style={styles.progressSection}>
              <View style={[styles.progressHeader, rtlRow]}>
                <AppText variant="captionMedium" color={colors.secondary}>
                  گام {toPersianDigits(stepIndex)} از ۵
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

          {/* Step 0: Title */}
          {stepIndex === 0 ? (
            <Card variant="highlight" style={styles.wizardCard}>
              <View style={[styles.iconBadgeRow, rtlRow]}>
                <View style={styles.stepCircleLarge}>
                  <RefreshCw size={20} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="h2">تبدیل حال بد به تونل مثبت</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    وقتی فکری اذیتت می‌کنه، در ۵ گام هوشیار شو و تونل واقعیت جدیدت
                    رو بساز.
                  </AppText>
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <AppText variant="bodyMedium">
                  عنوان موضوع یا فکر منفی فعلی:
                </AppText>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="مثلاً: نگرانی از نتیجه جلسه فردا / دلخوری از یک گفتگو..."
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
                <AppText variant="bodyMedium" color="#FFFFFF">
                  شروع گام اول
                </AppText>
                <ArrowLeft size={17} color="#FFFFFF" />
              </Pressable>
            </Card>
          ) : null}

          {/* Steps 1 to 4 */}
          {currentStepDef && stepIndex <= 4 ? (
            <Card variant="highlight" style={styles.wizardCard}>
              <View style={[styles.stepTitleRow, rtlRow]}>
                <View style={styles.stepNumBadge}>
                  <AppText variant="bodyMedium" color="#FFFFFF" align="center">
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
                value={answers[stepIndex - 1]}
                onChangeText={(v) => updateAnswer(stepIndex - 1, v)}
                placeholder="با صداقت کامل بنویس..."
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
                    {stepIndex === 1 ? 'ویرایش عنوان' : 'گام قبل'}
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
                  <AppText variant="bodyMedium" color="#FFFFFF">
                    گام بعد
                  </AppText>
                  <ArrowLeft size={17} color="#FFFFFF" />
                </Pressable>
              </View>
            </Card>
          ) : null}

          {/* Step 5: Link to 5 Steps Question */}
          {currentStepDef && stepIndex === 5 ? (
            <Card variant="highlight" style={styles.wizardCard}>
              <View style={[styles.stepTitleRow, rtlRow]}>
                <View style={styles.stepNumBadge}>
                  <AppText variant="bodyMedium" color="#FFFFFF" align="center">
                    ۵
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

              {/* Yes / No Choice Cards */}
              <View style={styles.choiceCol}>
                <Pressable
                  onPress={() => handleToggleNeedsFive(true)}
                  style={[
                    styles.choiceCard,
                    rtlRow,
                    needsFiveSteps && styles.choiceCardActiveYes,
                  ]}
                >
                  <Layers
                    size={19}
                    color={needsFiveSteps ? colors.primary : colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText
                      variant="bodyMedium"
                      color={
                        needsFiveSteps ? colors.primary : colors.textPrimary
                      }
                    >
                      بله، می‌خوام ۵ مرحله رو هم انجام بدم
                    </AppText>
                    <AppText variant="tiny" color={colors.textSecondary}>
                      پس از ذخیره، مستقیماً وارد بخش ۵ مرحله برای این موضوع می‌شوی
                    </AppText>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => handleToggleNeedsFive(false)}
                  style={[
                    styles.choiceCard,
                    rtlRow,
                    !needsFiveSteps && styles.choiceCardActiveNo,
                  ]}
                >
                  <Check
                    size={19}
                    color={!needsFiveSteps ? colors.moodGood : colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText
                      variant="bodyMedium"
                      color={
                        !needsFiveSteps ? colors.moodGood : colors.textPrimary
                      }
                    >
                      خیر، همین تغییر تونل واقعیت کافیه
                    </AppText>
                    <AppText variant="tiny" color={colors.textSecondary}>
                      ذخیره در تاریخچه تریک‌های بدتوگود
                    </AppText>
                  </View>
                </Pressable>
              </View>

              <View style={styles.fieldWrap}>
                <AppText variant="tiny" color={colors.textSecondary}>
                  یادداشت جمع‌بندی گام پنجم:
                </AppText>
                <TextInput
                  value={answers[4]}
                  onChangeText={(v) => updateAnswer(4, v)}
                  multiline
                  style={styles.smallTextArea}
                />
              </View>

              <View style={[styles.wizardNavRow, rtlRow]}>
                <Pressable
                  onPress={() => setStepIndex(4)}
                  style={[styles.secondaryBtn, rtlRow]}
                >
                  <ArrowRight size={16} color={colors.textSecondary} />
                  <AppText variant="captionMedium" color={colors.textSecondary}>
                    گام قبل
                  </AppText>
                </Pressable>

                <Pressable
                  disabled={!canProceed}
                  onPress={() => setStepIndex(6)}
                  style={[
                    styles.primaryBtnFlex,
                    rtlRow,
                    !canProceed && styles.btnDisabled,
                  ]}
                >
                  <AppText variant="bodyMedium" color="#FFFFFF">
                    مشاهده خلاصه نهایی
                  </AppText>
                  <ArrowLeft size={17} color="#FFFFFF" />
                </Pressable>
              </View>
            </Card>
          ) : null}

          {/* Step 6: Final Summary */}
          {stepIndex === 6 ? (
            <View style={styles.summaryWrap}>
              <Card variant="accent" style={styles.summaryHeaderCard}>
                <AppText variant="tiny" color={colors.secondary}>
                  خلاصه کامل تریک بدتوگود
                </AppText>
                <AppText variant="h2">{title}</AppText>
              </Card>

              {BAD_TO_GOOD_DEFINITION.map((def, idx) => (
                <Card key={def.step} style={styles.summaryStepCard}>
                  <View style={[styles.summaryStepTop, rtlRow]}>
                    <AppText variant="bodyMedium" color={colors.secondary}>
                      گام {toPersianDigits(def.step)}: {def.title}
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

              {needsFiveSteps ? (
                <View style={{ gap: 8 }}>
                  <Pressable
                    onPress={() => handleSave(true)}
                    disabled={saving}
                    style={[styles.goFiveStepBtn, rtlRow]}
                  >
                    <Layers size={18} color="#0E1528" />
                    <AppText variant="bodyMedium" color="#0E1528">
                      {saving
                        ? 'در حال ذخیره...'
                        : 'ذخیره و رفتن به ۵ مرحله حل مسئله'}
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={() => handleSave(false)}
                    disabled={saving}
                    style={[styles.secondaryFullBtn, rtlRow]}
                  >
                    <Check size={16} color={colors.textPrimary} />
                    <AppText variant="captionMedium" color={colors.textPrimary}>
                      فقط ذخیره در تاریخچه (بعداً ۵ مرحله را انجام می‌دهم)
                    </AppText>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => handleSave(false)}
                  disabled={saving}
                  style={[styles.saveFinishBtn, rtlRow]}
                >
                  <Check size={19} color="#0E1528" strokeWidth={2.5} />
                  <AppText variant="bodyMedium" color="#0E1528">
                    {saving ? 'در حال ذخیره...' : 'ذخیره و اتمام تریک'}
                  </AppText>
                </Pressable>
              )}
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
            onPress={startFresh}
            style={[styles.newTrickBanner, rtlRow]}
          >
            <Plus size={18} color="#FFFFFF" strokeWidth={2.5} />
            <AppText variant="bodyMedium" color="#FFFFFF">
              شروع تریک بدتوگود جدید
            </AppText>
          </Pressable>

          {badToGoodTricks.length === 0 ? (
            <Card style={styles.emptyCard}>
              <RefreshCw size={28} color={colors.textMuted} />
              <AppText variant="bodyMedium" align="center">
                هنوز تریک بدتوگودی ثبت نشده است
              </AppText>
              <AppText
                variant="caption"
                color={colors.textSecondary}
                align="center"
              >
                هر وقت ذهنت درگیر فکر منفی شد، از اینجا تونل واقعیتت رو عوض کن.
              </AppText>
            </Card>
          ) : (
            badToGoodTricks.map((trick) => {
              const jInfo = getJalaliInfo(parseSafeDate(trick.created_at));
              return (
                <Card
                  key={trick.id}
                  style={styles.historyCard}
                  onPress={() => {
                    setSelectedId(trick.id);
                    setMode('detail');
                  }}
                >
                  <View style={[styles.historyTop, rtlRow]}>
                    <AppText
                      variant="h3"
                      style={{ flex: 1 }}
                      numberOfLines={1}
                    >
                      {trick.title}
                    </AppText>
                    <AppText variant="tiny" color={colors.secondary}>
                      {jInfo.persianNumeric}
                    </AppText>
                  </View>
                  <AppText
                    variant="caption"
                    color={colors.textSecondary}
                    numberOfLines={2}
                  >
                    نقطه مقابل: {trick.step2_answer}
                  </AppText>
                  <View style={[styles.historyFooter, rtlRow]}>
                    <AppText variant="tiny" color={colors.textMuted}>
                      {formatRelativeJalaliDateTime(trick.created_at)}
                    </AppText>
                    {trick.linked_five_step_id ? (
                      <PhaseBadge label="متصل به ۵ مرحله" tone="ready" />
                    ) : trick.needs_five_steps === 1 ? (
                      <PhaseBadge label="نیازمند ۵ مرحله" />
                    ) : null}
                  </View>
                </Card>
              );
            })
          )}
        </ScrollView>
      ) : null}

      {/* DETAIL MODE */}
      {mode === 'detail' && selectedTrick ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Card variant="accent" style={styles.detailHeaderCard}>
            <View style={[styles.detailHeaderTop, rtlRow]}>
              <AppText variant="tiny" color={colors.secondary}>
                {getJalaliInfo(parseSafeDate(selectedTrick.created_at)).fullLabel}
              </AppText>
              <View style={[styles.detailActions, rtlRow]}>
                <Pressable
                  onPress={() => startEdit(selectedTrick)}
                  style={styles.iconBtn}
                >
                  <Pencil size={15} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(selectedTrick.id)}
                  style={styles.iconBtn}
                >
                  <Trash2 size={15} color={colors.secondary} />
                </Pressable>
              </View>
            </View>
            <AppText variant="h2">{selectedTrick.title}</AppText>

            {/* Cross-link to 5 Steps */}
            {selectedTrick.linked_five_step_id ? (
              <Pressable
                onPress={() =>
                  navigation.navigate('FiveSteps', {
                    viewSessionId: selectedTrick.linked_five_step_id!,
                  })
                }
                style={[styles.linkedBanner, rtlRow]}
              >
                <Layers size={16} color={colors.primary} />
                <AppText
                  variant="captionMedium"
                  color={colors.primary}
                  style={{ flex: 1 }}
                >
                  مشاهده جلسه ۵ مرحله مرتبط با این تریک
                </AppText>
                <ExternalLink size={15} color={colors.primary} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() =>
                  navigation.navigate('FiveSteps', {
                    initialMode: 'wizard',
                    prefillTitle: selectedTrick.title,
                    linkToBadToGoodId: selectedTrick.id,
                  })
                }
                style={[styles.linkedBanner, rtlRow]}
              >
                <Layers size={16} color={colors.primary} />
                <AppText
                  variant="captionMedium"
                  color={colors.primary}
                  style={{ flex: 1 }}
                >
                  انجام ۵ مرحله حل مسئله برای این تونل جدید
                </AppText>
                <ArrowLeft size={15} color={colors.primary} />
              </Pressable>
            )}
          </Card>

          {[
            selectedTrick.step1_answer,
            selectedTrick.step2_answer,
            selectedTrick.step3_answer,
            selectedTrick.step4_answer,
            selectedTrick.step5_answer,
          ].map((ans, idx) => {
            const def = BAD_TO_GOOD_DEFINITION[idx];
            return (
              <Card key={def.step} style={styles.summaryStepCard}>
                <AppText variant="bodyMedium" color={colors.secondary}>
                  گام {toPersianDigits(def.step)}: {def.title}
                </AppText>
                <AppText variant="body" color={colors.textPrimary}>
                  {ans}
                </AppText>
              </Card>
            );
          })}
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
    backgroundColor: colors.secondaryMuted,
    borderWidth: 1,
    borderColor: colors.secondaryBorder,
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
    backgroundColor: colors.secondary,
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
    backgroundColor: colors.secondaryMuted,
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
    borderColor: colors.secondaryBorder,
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
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptBox: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 12,
    borderRightWidth: 3,
    borderRightColor: colors.secondary,
  },
  bigTextArea: {
    ...rtlText,
    minHeight: 145,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(233, 69, 96, 0.25)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 23,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  smallTextArea: {
    ...rtlText,
    minHeight: 70,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  choiceCol: {
    gap: 8,
  },
  choiceCard: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 13,
    padding: 12,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    gap: 10,
  },
  choiceCardActiveYes: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  choiceCardActiveNo: {
    borderColor: colors.moodGood,
    backgroundColor: 'rgba(46, 204, 113, 0.12)',
  },
  wizardNavRow: {
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnFlex: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.secondary,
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
    gap: 4,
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
  goFiveStepBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveFinishBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.moodGood,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryFullBtn: {
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newTrickBanner: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.secondary,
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
  historyFooter: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  detailHeaderCard: {
    gap: 10,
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
  linkedBanner: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    gap: 8,
  },
});
