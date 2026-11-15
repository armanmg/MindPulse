import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { DayPeriodType } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import { toPersianDigits } from '../utils/jalali';

export const PolarisFieldsManagerScreen: React.FC = () => {
  const navigation = useNavigation();
  const route =
    useRoute<RouteProp<RootStackParamList, 'PolarisFieldsManager'>>();
  const {
    polarisTemplates,
    addPolarisField,
    editPolarisField,
    removePolarisField,
    movePolarisField,
    resetPolarisFields,
  } = useDatabase();
  const { showToast } = useToast();

  const [activeType, setActiveType] = useState<DayPeriodType>(
    route.params?.initialType ?? 'morning'
  );
  const [newQuestion, setNewQuestion] = useState('');
  const [newPlaceholder, setNewPlaceholder] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editPlaceholder, setEditPlaceholder] = useState('');

  const filteredFields = useMemo(
    () => polarisTemplates.filter((t) => t.type === activeType),
    [polarisTemplates, activeType]
  );

  const isMorning = activeType === 'morning';
  const accentColor = isMorning ? '#F59E0B' : colors.primary;

  const handleAdd = async () => {
    const q = newQuestion.trim();
    if (!q) {
      showToast('متن سوال جدید را وارد کنید.');
      return;
    }
    await addPolarisField({
      type: activeType,
      question: q,
      placeholder: newPlaceholder,
    });
    setNewQuestion('');
    setNewPlaceholder('');
    showToast('فیلد جدید به پولاریس اضافه شد ✨');
  };

  const handleSaveEdit = async (id: number) => {
    if (!editQuestion.trim()) return;
    await editPolarisField(id, editQuestion, editPlaceholder);
    setEditingId(null);
    showToast('فیلد پولاریس ویرایش شد ✓');
  };

  const handleDelete = async (id: number) => {
    await removePolarisField(id);
    if (editingId === id) setEditingId(null);
    showToast('فیلد حذف شد.');
  };

  const handleReset = async () => {
    await resetPolarisFields(activeType);
    setEditingId(null);
    showToast(
      `فیلدهای پیش‌فرض پولاریس ${isMorning ? 'صبح' : 'شب'} بازگردانی شد.`
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Bar */}
      <View style={[styles.topBar, rtlRow]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.backBtn,
            rtlRow,
            pressed && { opacity: 0.8 },
          ]}
        >
          <ArrowRight size={19} color={colors.primary} />
          <AppText variant="bodyMedium" color={colors.primary}>
            بازگشت
          </AppText>
        </Pressable>
        <AppText variant="h2">فیلدهای پولاریس</AppText>
      </View>

      {/* Morning / Night Type Tabs */}
      <View style={[styles.typeTabs, rtlRow]}>
        <Pressable
          onPress={() => {
            setActiveType('morning');
            setEditingId(null);
          }}
          style={[
            styles.typeTab,
            rtlRow,
            isMorning && styles.typeTabMorningActive,
          ]}
        >
          <Sun size={18} color={isMorning ? '#F59E0B' : colors.textSecondary} />
          <AppText
            variant="bodyMedium"
            color={isMorning ? '#F59E0B' : colors.textSecondary}
          >
            فیلدهای صبح ({toPersianDigits(
              polarisTemplates.filter((t) => t.type === 'morning').length
            )})
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveType('night');
            setEditingId(null);
          }}
          style={[
            styles.typeTab,
            rtlRow,
            !isMorning && styles.typeTabNightActive,
          ]}
        >
          <Moon
            size={18}
            color={!isMorning ? colors.primary : colors.textSecondary}
          />
          <AppText
            variant="bodyMedium"
            color={!isMorning ? colors.primary : colors.textSecondary}
          >
            فیلدهای شب ({toPersianDigits(
              polarisTemplates.filter((t) => t.type === 'night').length
            )})
          </AppText>
        </Pressable>
      </View>

      {/* Add New Field Card */}
      <Card variant="highlight" style={styles.addCard}>
        <AppText variant="bodyMedium">
          + افزودن سوال به پولاریس {isMorning ? 'صبح ☀️' : 'شب 🌙'}
        </AppText>

        <TextInput
          value={newQuestion}
          onChangeText={setNewQuestion}
          placeholder="متن سوال (مثلاً: مهم‌ترین اولویت انرژی امروز چیه؟)"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={140}
        />

        <TextInput
          value={newPlaceholder}
          onChangeText={setNewPlaceholder}
          placeholder="متن راهنما / Placeholder (اختیاری)"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={120}
        />

        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: accentColor },
            rtlRow,
            pressed && { opacity: 0.9 },
          ]}
        >
          <Plus size={18} color="#0E1528" strokeWidth={2.5} />
          <AppText variant="bodyMedium" color="#0E1528">
            اضافه کردن سوال
          </AppText>
        </Pressable>
      </Card>

      {/* Current Fields List */}
      <Card style={styles.listCard}>
        <View style={[styles.listHeader, rtlRow]}>
          <AppText variant="h3">
            سوالات فعلی ({toPersianDigits(filteredFields.length)})
          </AppText>
          <Pressable onPress={handleReset} style={[styles.resetBtn, rtlRow]}>
            <RotateCcw size={13} color={colors.textSecondary} />
            <AppText variant="tiny" color={colors.textSecondary}>
              بازگردانی پیش‌فرض
            </AppText>
          </Pressable>
        </View>

        {filteredFields.length === 0 ? (
          <View style={styles.emptyBox}>
            <AppText
              variant="caption"
              color={colors.textMuted}
              align="center"
            >
              فیلدی ثبت نشده است. سوال جدیدی اضافه کنید یا پیش‌فرض‌ها را
              بازگردانید.
            </AppText>
          </View>
        ) : (
          <View style={styles.itemsCol}>
            {filteredFields.map((field, idx) => {
              const isEditing = editingId === field.id;
              return (
                <View key={field.id} style={styles.itemCard}>
                  {isEditing ? (
                    <View style={styles.editWrap}>
                      <TextInput
                        value={editQuestion}
                        onChangeText={setEditQuestion}
                        placeholder="متن سوال"
                        placeholderTextColor={colors.textMuted}
                        style={styles.editInput}
                        autoFocus
                      />
                      <TextInput
                        value={editPlaceholder}
                        onChangeText={setEditPlaceholder}
                        placeholder="متن راهنما (اختیاری)"
                        placeholderTextColor={colors.textMuted}
                        style={styles.editInput}
                      />
                      <View style={[styles.editActions, rtlRow]}>
                        <Pressable
                          onPress={() => handleSaveEdit(field.id)}
                          style={[
                            styles.smallSaveBtn,
                            { backgroundColor: colors.moodGood },
                            rtlRow,
                          ]}
                        >
                          <Check size={14} color="#0E1528" />
                          <AppText variant="tiny" color="#0E1528">
                            ذخیره
                          </AppText>
                        </Pressable>
                        <Pressable
                          onPress={() => setEditingId(null)}
                          style={[styles.smallCancelBtn, rtlRow]}
                        >
                          <X size={14} color={colors.textSecondary} />
                          <AppText variant="tiny" color={colors.textSecondary}>
                            انصراف
                          </AppText>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <View style={[styles.itemRow, rtlRow]}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <AppText variant="bodyMedium" color={colors.textPrimary}>
                          {toPersianDigits(idx + 1)}. {field.question}
                        </AppText>
                        {field.placeholder ? (
                          <AppText variant="tiny" color={colors.textMuted}>
                            راهنما: {field.placeholder}
                          </AppText>
                        ) : null}
                      </View>

                      <View style={[styles.iconActions, rtlRow]}>
                        <Pressable
                          disabled={idx === 0}
                          onPress={() => movePolarisField(field.id, 'up')}
                          style={[
                            styles.iconBtn,
                            idx === 0 && { opacity: 0.35 },
                          ]}
                        >
                          <ArrowUp size={14} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          disabled={idx === filteredFields.length - 1}
                          onPress={() => movePolarisField(field.id, 'down')}
                          style={[
                            styles.iconBtn,
                            idx === filteredFields.length - 1 && {
                              opacity: 0.35,
                            },
                          ]}
                        >
                          <ArrowDown size={14} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            setEditingId(field.id);
                            setEditQuestion(field.question);
                            setEditPlaceholder(field.placeholder ?? '');
                          }}
                          style={styles.iconBtn}
                        >
                          <Pencil size={14} color={colors.primary} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(field.id)}
                          style={styles.iconBtn}
                        >
                          <Trash2 size={14} color={colors.secondary} />
                        </Pressable>
                      </View>
                    </View>
                  )}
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
    paddingTop: 14,
    paddingBottom: 40,
    gap: 14,
  },
  topBar: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
  },
  typeTabs: {
    gap: 8,
  },
  typeTab: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  typeTabMorningActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: '#F59E0B',
  },
  typeTabNightActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  addCard: {
    gap: 10,
  },
  input: {
    ...rtlText,
    height: 44,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fontFamilies.regular,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  addBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  listCard: {
    gap: 12,
  },
  listHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resetBtn: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.backgroundDeep,
  },
  emptyBox: {
    paddingVertical: 18,
  },
  itemsCol: {
    gap: 8,
  },
  itemCard: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  itemRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  iconActions: {
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editWrap: {
    gap: 8,
  },
  editInput: {
    ...rtlText,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: fontFamilies.regular,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  editActions: {
    alignItems: 'center',
    gap: 8,
  },
  smallSaveBtn: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
  },
  smallCancelBtn: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.card,
  },
});
