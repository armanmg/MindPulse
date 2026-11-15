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
  ArrowRight,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { MOOD_OPTIONS } from '../constants/methodologies';
import { useDatabase } from '../db/DatabaseContext';
import { MoodType } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import { toPersianDigits } from '../utils/jalali';

export const ClicheManagerScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'ClicheManager'>>();
  const {
    clicheResponses,
    addCliche,
    editCliche,
    removeCliche,
    resetMoodCliches,
  } = useDatabase();
  const { showToast } = useToast();

  const [activeMood, setActiveMood] = useState<MoodType>(
    route.params?.initialMood ?? 'good'
  );
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const activeMeta = useMemo(
    () => MOOD_OPTIONS.find((m) => m.key === activeMood) ?? MOOD_OPTIONS[0],
    [activeMood]
  );

  const filteredCliches = useMemo(
    () => clicheResponses.filter((c) => c.mood === activeMood),
    [clicheResponses, activeMood]
  );

  const handleAdd = async () => {
    const trimmed = newText.trim();
    if (!trimmed) {
      showToast('متن یادآوری را وارد کنید.');
      return;
    }
    await addCliche(activeMood, trimmed);
    setNewText('');
    showToast('یادآوری جدید اضافه شد ✨');
  };

  const handleSaveEdit = async (id: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    await editCliche(id, trimmed);
    setEditingId(null);
    setEditingText('');
    showToast('متن یادآوری ویرایش شد ✓');
  };

  const handleDelete = async (id: number) => {
    await removeCliche(id);
    if (editingId === id) {
      setEditingId(null);
    }
    showToast('یادآوری حذف شد.');
  };

  const handleReset = async () => {
    await resetMoodCliches(activeMood);
    setEditingId(null);
    showToast(`یادآوری‌های پیش‌فرض «${activeMeta.label}» بازگردانی شد.`);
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
        <AppText variant="h2">پاسخ‌های کلیشه‌ای</AppText>
      </View>

      {/* Mood Selector Tabs */}
      <View style={[styles.moodTabs, rtlRow]}>
        {MOOD_OPTIONS.map((m) => {
          const active = m.key === activeMood;
          const count = clicheResponses.filter((c) => c.mood === m.key).length;
          return (
            <Pressable
              key={m.key}
              onPress={() => {
                setActiveMood(m.key);
                setEditingId(null);
              }}
              style={[
                styles.moodTab,
                {
                  backgroundColor: active ? m.bgColor : colors.card,
                  borderColor: active ? m.color : 'rgba(255,255,255,0.08)',
                },
              ]}
            >
              <AppText variant="h3" align="center">
                {m.emoji}
              </AppText>
              <AppText
                variant="tiny"
                align="center"
                color={active ? m.color : colors.textSecondary}
              >
                {m.shortLabel} ({toPersianDigits(count)})
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Add New Cliche Card */}
      <Card variant="highlight" style={styles.addCard}>
        <AppText variant="bodyMedium">
          افزودن یادآوری برای «{activeMeta.emoji} {activeMeta.label}»
        </AppText>
        <View style={[styles.addRow, rtlRow]}>
          <TextInput
            value={newText}
            onChangeText={setNewText}
            placeholder="مثلاً: یه نفس عمیق می‌کشم و ادامه می‌دم..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={160}
            onSubmitEditing={handleAdd}
          />
          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: activeMeta.color },
              pressed && { opacity: 0.88 },
            ]}
          >
            <Plus size={20} color="#0E1528" strokeWidth={2.5} />
          </Pressable>
        </View>
      </Card>

      {/* List of Cliches */}
      <Card style={styles.listCard}>
        <View style={[styles.listHeader, rtlRow]}>
          <AppText variant="h3">
            لیست فعلی ({toPersianDigits(filteredCliches.length)} مورد)
          </AppText>
          <Pressable
            onPress={handleReset}
            style={[styles.resetBtn, rtlRow]}
          >
            <RotateCcw size={13} color={colors.textSecondary} />
            <AppText variant="tiny" color={colors.textSecondary}>
              بازگردانی پیش‌فرض
            </AppText>
          </Pressable>
        </View>

        {filteredCliches.length === 0 ? (
          <View style={styles.emptyWrap}>
            <AppText
              variant="caption"
              color={colors.textMuted}
              align="center"
            >
              هیچ یادآوری برای این حالت ثبت نشده است. از کادر بالا اضافه کنید یا
              پیش‌فرض‌ها را بازگردانید.
            </AppText>
          </View>
        ) : (
          <View style={styles.itemsCol}>
            {filteredCliches.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <View key={item.id} style={styles.itemCard}>
                  {isEditing ? (
                    <View style={styles.editWrap}>
                      <TextInput
                        value={editingText}
                        onChangeText={setEditingText}
                        style={styles.editInput}
                        autoFocus
                        maxLength={160}
                      />
                      <View style={[styles.editActions, rtlRow]}>
                        <Pressable
                          onPress={() => handleSaveEdit(item.id)}
                          style={[
                            styles.smallActionBtn,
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
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="body" color={colors.textPrimary}>
                          «{item.text}»
                        </AppText>
                        <AppText variant="tiny" color={colors.textMuted}>
                          {item.is_default === 1 ? 'پیش‌فرض' : 'شخصی‌سازی‌شده'}
                        </AppText>
                      </View>
                      <View style={[styles.iconActions, rtlRow]}>
                        <Pressable
                          onPress={() => {
                            setEditingId(item.id);
                            setEditingText(item.text);
                          }}
                          style={styles.iconBtn}
                          accessibilityLabel="ویرایش"
                        >
                          <Pencil size={15} color={colors.primary} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(item.id)}
                          style={styles.iconBtn}
                          accessibilityLabel="حذف"
                        >
                          <Trash2 size={15} color={colors.secondary} />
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
  moodTabs: {
    gap: 8,
  },
  moodTab: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1.3,
    alignItems: 'center',
    gap: 3,
  },
  addCard: {
    gap: 10,
  },
  addRow: {
    alignItems: 'center',
    gap: 8,
  },
  input: {
    ...rtlText,
    flex: 1,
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
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
  emptyWrap: {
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
    gap: 10,
  },
  iconActions: {
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
  smallActionBtn: {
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
