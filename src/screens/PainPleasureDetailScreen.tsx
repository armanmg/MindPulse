import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowRight,
  Check,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import { toPersianDigits } from '../utils/jalali';

const MIN_SLOTS = 10;

function padSlots(values: string[]): string[] {
  const copy = [...values];
  while (copy.length < MIN_SLOTS) {
    copy.push('');
  }
  return copy;
}

export const PainPleasureDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'PainPleasureDetail'>>();
  const { getPainPleasureDetail, savePainPleasure, removePainPleasure } =
    useDatabase();
  const { showToast } = useToast();

  const [decisionId, setDecisionId] = useState<number | undefined>(
    route.params?.decisionId
  );
  const [title, setTitle] = useState<string>(route.params?.initialTitle ?? '');
  const [pleasures, setPleasures] = useState<string[]>(() => padSlots([]));
  const [pains, setPains] = useState<string[]>(() => padSlots([]));
  const [isEditing, setIsEditing] = useState<boolean>(
    !route.params?.decisionId
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(route.params?.decisionId)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const id = route.params?.decisionId;
    if (!id) return;

    (async () => {
      const detail = await getPainPleasureDetail(id);
      if (mounted && detail) {
        setDecisionId(detail.decision.id);
        setTitle(detail.decision.title);
        setPleasures(padSlots(detail.pleasureItems.map((i) => i.content)));
        setPains(padSlots(detail.painItems.map((i) => i.content)));
      }
      if (mounted) setLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, [getPainPleasureDetail, route.params?.decisionId]);

  const updatePleasure = (idx: number, val: string) => {
    setPleasures((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const updatePain = (idx: number, val: string) => {
    setPains((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showToast('لطفاً عنوان تصمیم را در بالای صفحه بنویسید.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const saved = await savePainPleasure({
        id: decisionId,
        title,
        pleasureContents: pleasures,
        painContents: pains,
      });
      setDecisionId(saved.decision.id);
      setTitle(saved.decision.title);
      setPleasures(padSlots(saved.pleasureItems.map((i) => i.content)));
      setPains(padSlots(saved.painItems.map((i) => i.content)));
      setIsEditing(false);
      showToast('تصمیم در اهرم رنج و لذت ذخیره شد ✨');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!decisionId) {
      navigation.goBack();
      return;
    }
    await removePainPleasure(decisionId);
    showToast('تصمیم حذف شد.');
    navigation.goBack();
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const filledPleasures = pleasures.filter((p) => p.trim().length > 0);
  const filledPains = pains.filter((p) => p.trim().length > 0);

  return (
    <View style={styles.screen}>
      {/* Fixed Top Bar: Back + Edit/Save Action */}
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
            لیست تصمیمات
          </AppText>
        </Pressable>

        <View style={[styles.topActions, rtlRow]}>
          {isEditing ? (
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={[styles.saveTopBtn, rtlRow]}
            >
              <Check size={15} color="#0E1528" strokeWidth={2.5} />
              <AppText variant="captionMedium" color="#0E1528">
                {saving ? 'ذخیره...' : 'ذخیره'}
              </AppText>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setIsEditing(true)}
              style={[styles.editTopBtn, rtlRow]}
            >
              <Pencil size={14} color={colors.primary} />
              <AppText variant="captionMedium" color={colors.primary}>
                ویرایش
              </AppText>
            </Pressable>
          )}

          {decisionId ? (
            <Pressable onPress={handleDelete} style={styles.deleteTopBtn}>
              <Trash2 size={15} color={colors.secondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Fixed Decision Title Banner at Top */}
      <View style={styles.titleSection}>
        {isEditing ? (
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="عنوان تصمیم را بنویس (مثلاً: شروع ورزش روزانه)"
            placeholderTextColor={colors.textMuted}
            style={styles.titleInput}
            maxLength={140}
          />
        ) : (
          <View style={styles.titleReadBox}>
            <AppText variant="tiny" color={colors.textSecondary}>
              تصمیم من:
            </AppText>
            <AppText variant="h2">{title}</AppText>
          </View>
        )}
      </View>

      {/* Vertically Split Two-Column Area with Independent Scrolls */}
      <View style={[styles.columnsContainer, rtlRow]}>
        {/* RIGHT COLUMN (First child in RTL): ✅ Pleasure / Best Outcomes */}
        <View style={[styles.column, styles.pleasureColumn]}>
          <View style={styles.colHeaderPleasure}>
            <AppText variant="captionMedium" color={colors.moodGood}>
              ✅ بهترین اتفاقات
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              در صورت انجام...
            </AppText>
          </View>

          <ScrollView
            style={styles.colScroll}
            contentContainerStyle={styles.colScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {isEditing ? (
              <>
                {pleasures.map((val, idx) => (
                  <View key={`pl-${idx}`} style={[styles.slotRow, rtlRow]}>
                    <AppText
                      variant="tiny"
                      color={colors.moodGood}
                      style={styles.slotNum}
                    >
                      {toPersianDigits(idx + 1)}.
                    </AppText>
                    <TextInput
                      value={val}
                      onChangeText={(t) => updatePleasure(idx, t)}
                      placeholder={`مورد ${toPersianDigits(idx + 1)}...`}
                      placeholderTextColor="rgba(168, 181, 200, 0.38)"
                      multiline
                      style={[styles.slotInput, styles.slotInputPleasure]}
                    />
                  </View>
                ))}

                <Pressable
                  onPress={() => setPleasures((prev) => [...prev, ''])}
                  style={[styles.addMoreColBtn, styles.addMorePleasure, rtlRow]}
                >
                  <Plus size={14} color={colors.moodGood} />
                  <AppText variant="tiny" color={colors.moodGood}>
                    اضافه کردن مورد جدید
                  </AppText>
                </Pressable>
              </>
            ) : filledPleasures.length === 0 ? (
              <AppText
                variant="tiny"
                color={colors.textMuted}
                align="center"
                style={{ marginTop: 18 }}
              >
                موردی ثبت نشده (روی ویرایش بزنید)
              </AppText>
            ) : (
              filledPleasures.map((item, idx) => (
                <View key={`pl-read-${idx}`} style={styles.readItemPleasure}>
                  <AppText variant="caption" color={colors.textPrimary}>
                    <AppText variant="captionMedium" color={colors.moodGood}>
                      {toPersianDigits(idx + 1)}.{' '}
                    </AppText>
                    {item}
                  </AppText>
                </View>
              ))
            )}
          </ScrollView>
        </View>

        {/* LEFT COLUMN (Second child in RTL): ❌ Pain / Worst Outcomes */}
        <View style={[styles.column, styles.painColumn]}>
          <View style={styles.colHeaderPain}>
            <AppText variant="captionMedium" color={colors.moodBad}>
              ❌ بدترین اتفاقات
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              در صورت انجام ندادن...
            </AppText>
          </View>

          <ScrollView
            style={styles.colScroll}
            contentContainerStyle={styles.colScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {isEditing ? (
              <>
                {pains.map((val, idx) => (
                  <View key={`pn-${idx}`} style={[styles.slotRow, rtlRow]}>
                    <AppText
                      variant="tiny"
                      color={colors.moodBad}
                      style={styles.slotNum}
                    >
                      {toPersianDigits(idx + 1)}.
                    </AppText>
                    <TextInput
                      value={val}
                      onChangeText={(t) => updatePain(idx, t)}
                      placeholder={`مورد ${toPersianDigits(idx + 1)}...`}
                      placeholderTextColor="rgba(168, 181, 200, 0.38)"
                      multiline
                      style={[styles.slotInput, styles.slotInputPain]}
                    />
                  </View>
                ))}

                <Pressable
                  onPress={() => setPains((prev) => [...prev, ''])}
                  style={[styles.addMoreColBtn, styles.addMorePain, rtlRow]}
                >
                  <Plus size={14} color={colors.moodBad} />
                  <AppText variant="tiny" color={colors.moodBad}>
                    اضافه کردن مورد جدید
                  </AppText>
                </Pressable>
              </>
            ) : filledPains.length === 0 ? (
              <AppText
                variant="tiny"
                color={colors.textMuted}
                align="center"
                style={{ marginTop: 18 }}
              >
                موردی ثبت نشده (روی ویرایش بزنید)
              </AppText>
            ) : (
              filledPains.map((item, idx) => (
                <View key={`pn-read-${idx}`} style={styles.readItemPain}>
                  <AppText variant="caption" color={colors.textPrimary}>
                    <AppText variant="captionMedium" color={colors.moodBad}>
                      {toPersianDigits(idx + 1)}.{' '}
                    </AppText>
                    {item}
                  </AppText>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>

      {/* Bottom Sticky Save Bar when editing */}
      {isEditing ? (
        <View style={styles.bottomSaveBar}>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.bottomSaveBtn, rtlRow]}
          >
            <Check size={18} color="#0E1528" strokeWidth={2.5} />
            <AppText variant="bodyMedium" color="#0E1528">
              {saving ? 'در حال ذخیره...' : 'ذخیره کامل تصمیم'}
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  topActions: {
    alignItems: 'center',
    gap: 8,
  },
  saveTopBtn: {
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.moodGood,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  editTopBtn: {
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  deleteTopBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSection: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  titleInput: {
    ...rtlText,
    height: 44,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fontFamilies.semiBold,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  titleReadBox: {
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.14)',
    gap: 2,
  },
  columnsContainer: {
    flex: 1,
    paddingHorizontal: 10,
    paddingBottom: 8,
    gap: 8,
  },
  column: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pleasureColumn: {
    backgroundColor: 'rgba(46, 204, 113, 0.05)',
    borderColor: 'rgba(46, 204, 113, 0.28)',
  },
  painColumn: {
    backgroundColor: 'rgba(233, 69, 96, 0.05)',
    borderColor: 'rgba(233, 69, 96, 0.28)',
  },
  colHeaderPleasure: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(46, 204, 113, 0.14)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(46, 204, 113, 0.22)',
  },
  colHeaderPain: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(233, 69, 96, 0.14)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(233, 69, 96, 0.22)',
  },
  colScroll: {
    flex: 1,
  },
  colScrollContent: {
    padding: 8,
    paddingBottom: 20,
    gap: 7,
  },
  slotRow: {
    alignItems: 'flex-start',
    gap: 4,
  },
  slotNum: {
    width: 18,
    marginTop: 9,
  },
  slotInput: {
    ...rtlText,
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontFamily: fontFamilies.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textPrimary,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
  },
  slotInputPleasure: {
    borderColor: 'rgba(46, 204, 113, 0.22)',
  },
  slotInputPain: {
    borderColor: 'rgba(233, 69, 96, 0.22)',
  },
  addMoreColBtn: {
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addMorePleasure: {
    borderColor: 'rgba(46, 204, 113, 0.45)',
    backgroundColor: 'rgba(46, 204, 113, 0.08)',
  },
  addMorePain: {
    borderColor: 'rgba(233, 69, 96, 0.45)',
    backgroundColor: 'rgba(233, 69, 96, 0.08)',
  },
  readItemPleasure: {
    backgroundColor: 'rgba(19, 24, 42, 0.82)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 9,
    borderRightWidth: 2.5,
    borderRightColor: colors.moodGood,
  },
  readItemPain: {
    backgroundColor: 'rgba(19, 24, 42, 0.82)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 9,
    borderRightWidth: 2.5,
    borderRightColor: colors.moodBad,
  },
  bottomSaveBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    backgroundColor: colors.backgroundDeep,
  },
  bottomSaveBtn: {
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.moodGood,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
