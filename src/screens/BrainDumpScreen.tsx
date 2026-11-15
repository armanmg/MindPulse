import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Brain,
  Check,
  Edit3,
  Feather,
  ListTodo,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { BrainDump } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  formatRelativeJalaliDateTime,
  toPersianDigits,
} from '../utils/jalali';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const BrainDumpScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { showToast } = useToast();
  const { brainDumps, saveBrainDump, removeBrainDump, addQuickTask } =
    useDatabase();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [content, setContent] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  const wordCount = content.trim()
    ? content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const handleReset = () => {
    setEditingId(null);
    setContent('');
  };

  const handleSave = async () => {
    const trimmed = content.trim();
    if (!trimmed) {
      showToast('اول هر چیزی توی ذهنت می‌گذره رو بنویس 🧠');
      return;
    }

    await saveBrainDump({
      id: editingId ?? undefined,
      content: trimmed,
    });

    showToast(
      editingId !== null
        ? 'یادداشت خلوت ذهن ویرایش شد ✨'
        : 'ذهنت سبک‌تر شد! یادداشت با موفقیت ذخیره شد 🧠'
    );
    handleReset();
  };

  const handleStartEdit = (item: BrainDump) => {
    setEditingId(item.id);
    setContent(item.content);
  };

  const handleDelete = async (id: number) => {
    await removeBrainDump(id);
    if (editingId === id) {
      handleReset();
    }
    showToast('یادداشت حذف شد.');
  };

  const handleConvertToQuickTask = async (rawText: string) => {
    const firstLine = rawText
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 0);
    if (!firstLine) return;
    const taskTitle =
      firstLine.length > 90 ? `${firstLine.slice(0, 90)}…` : firstLine;
    await addQuickTask(taskTitle, 'medium');
    showToast('به لیست «کارهای یهویی» اضافه شد ⚡');
  };

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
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
          <AppText variant="h2">خلوت کردن ذهن 🧠</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            فضای آزاد تخلیه افکار بدون ساختار، قضاوت یا تاریخ انقضا
          </AppText>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Free Writing Canvas */}
        <Card
          variant="highlight"
          style={{
            borderColor:
              editingId !== null ? colors.secondary : colors.primaryBorder,
          }}
        >
          <View style={styles.canvasHeader}>
            <View style={styles.canvasTitleRow}>
              <Feather size={17} color={colors.primary} />
              <AppText variant="h3">
                {editingId !== null
                  ? 'ویرایش یادداشت ذهنی'
                  : 'الان توی ذهنت چی می‌گذره؟'}
              </AppText>
            </View>
            {editingId !== null ? (
              <Pressable onPress={handleReset} style={styles.cancelChip}>
                <X size={14} color={colors.textSecondary} />
                <AppText variant="caption" color={colors.textSecondary}>
                  انصراف
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="tiny" color={colors.textMuted}>
                {toPersianDigits(wordCount)} کلمه
              </AppText>
            )}
          </View>

          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="هر دغدغه، فکر پراکنده، نگرانی، ایده یا کاری که ذهنت رو شلوغ کرده همین‌جا آزادانه بنویس..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={styles.freeInput}
          />

          <View style={styles.canvasFooter}>
            {content.trim().length > 0 ? (
              <Pressable
                onPress={() => handleConvertToQuickTask(content)}
                style={styles.quickConvertBtn}
              >
                <ListTodo size={15} color={colors.warning} />
                <AppText variant="captionMedium" color={colors.warning}>
                  افزودن خط اول به کار یهویی
                </AppText>
              </Pressable>
            ) : (
              <View />
            )}

            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Check size={17} color={colors.backgroundDeep} />
              <AppText variant="bodyMedium" color={colors.backgroundDeep}>
                {editingId !== null ? 'ذخیره ویرایش' : 'تخلیه و ثبت در خلوت ذهن'}
              </AppText>
            </Pressable>
          </View>
        </Card>

        {/* History Section */}
        <View style={styles.historyHeader}>
          <Brain size={17} color={colors.primary} />
          <AppText variant="h3">
            تاریخچه خلوت ذهن ({toPersianDigits(brainDumps.length)})
          </AppText>
        </View>

        {brainDumps.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Sparkles size={26} color={colors.primary} />
            <AppText variant="bodyMedium" align="center">
              هنوز یادداشتی ثبت نکردی
            </AppText>
            <AppText
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              وقتی ذهنت پر از افکار مختلفه، نوشتنشون روی کاغذ دیجیتال باعث می‌شه
              فضای ذهنت فوری باز بشه.
            </AppText>
          </Card>
        ) : (
          brainDumps.map((item) => {
            const isLong = item.content.length > 180;
            const isExpanded = !!expandedIds[item.id];
            const displayedText =
              isLong && !isExpanded
                ? `${item.content.slice(0, 180)}…`
                : item.content;

            return (
              <Card key={item.id} style={styles.dumpCard}>
                <View style={styles.dumpMetaRow}>
                  <AppText variant="tiny" color={colors.primary}>
                    {formatRelativeJalaliDateTime(item.updated_at)}
                  </AppText>
                  <View style={styles.dumpActions}>
                    <Pressable
                      onPress={() => handleConvertToQuickTask(item.content)}
                      style={styles.iconActionBtn}
                      accessibilityLabel="تبدیل به کار یهویی"
                    >
                      <ListTodo size={14} color={colors.warning} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleStartEdit(item)}
                      style={styles.iconActionBtn}
                      accessibilityLabel="ویرایش"
                    >
                      <Edit3 size={14} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(item.id)}
                      style={styles.iconActionBtn}
                      accessibilityLabel="حذف"
                    >
                      <Trash2 size={14} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  disabled={!isLong}
                  onPress={() => toggleExpand(item.id)}
                >
                  <AppText variant="body" style={styles.dumpText}>
                    {displayedText}
                  </AppText>
                  {isLong ? (
                    <AppText
                      variant="captionMedium"
                      color={colors.primary}
                      style={{ marginTop: 4 }}
                    >
                      {isExpanded ? 'بستن متن' : 'نمایش کامل یادداشت'}
                    </AppText>
                  ) : null}
                </Pressable>
              </Card>
            );
          })
        )}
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
  content: {
    padding: 18,
    paddingBottom: 44,
    gap: 14,
  },
  canvasHeader: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  canvasTitleRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
  },
  cancelChip: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.cardElevated,
  },
  freeInput: {
    minHeight: 150,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 24,
    textAlignVertical: 'top',
    ...rtlText,
  },
  canvasFooter: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickConvertBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.moodBusyBg,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  saveBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  historyHeader: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  dumpCard: {
    gap: 8,
  },
  dumpMetaRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dumpActions: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dumpText: {
    lineHeight: 24,
  },
});
