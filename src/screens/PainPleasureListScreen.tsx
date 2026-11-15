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
  ArrowLeft,
  ArrowRight,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  getJalaliInfo,
  parseSafeDate,
  toPersianDigits,
} from '../utils/jalali';

export const PainPleasureListScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { painPleasureDecisions, removePainPleasure } = useDatabase();
  const { showToast } = useToast();
  const [newTitle, setNewTitle] = useState('');

  const handleStartNew = () => {
    const trimmed = newTitle.trim();
    setNewTitle('');
    navigation.navigate('PainPleasureDetail', {
      initialTitle: trimmed,
    });
  };

  const handleDelete = async (id: number) => {
    await removePainPleasure(id);
    showToast('تصمیم حذف شد.');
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
          <Scale size={18} color={colors.moodGood} />
          <AppText variant="h3">اهرم رنج و لذت</AppText>
        </View>

        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Create New Decision Card */}
        <Card variant="highlight" style={styles.createCard}>
          <AppText variant="h2">ایجاد تصمیم جدید</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            تصمیم مهمت رو بنویس تا در یک صفحه اختصاصی دو ستونه، بهترین نتایج
            انجام و بدترین پیامدهای انجام ندادنش رو شفاف کنی:
          </AppText>

          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="تصمیمت چیه؟ (مثلاً: شروع ورزش روزانه)"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={140}
            onSubmitEditing={handleStartNew}
          />

          <Pressable
            onPress={handleStartNew}
            style={({ pressed }) => [
              styles.createBtn,
              rtlRow,
              pressed && { opacity: 0.9 },
            ]}
          >
            <Plus size={18} color="#0E1528" strokeWidth={2.5} />
            <AppText variant="bodyMedium" color="#0E1528">
              باز کردن صفحه دو ستونی تصمیم
            </AppText>
            <ArrowLeft size={16} color="#0E1528" />
          </Pressable>
        </Card>

        {/* Saved Decisions List */}
        <View style={[styles.listTitleRow, rtlRow]}>
          <AppText variant="h3">
            لیست تصمیمات من ({toPersianDigits(painPleasureDecisions.length)})
          </AppText>
        </View>

        {painPleasureDecisions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Scale size={28} color={colors.textMuted} />
            <AppText variant="bodyMedium" align="center">
              هنوز تصمیمی ثبت نکرده‌ای
            </AppText>
            <AppText
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              از کادر بالا اولین تصمیمت رو بساز تا کارت اختصاصی‌اش اینجا قرار
              بگیره.
            </AppText>
          </Card>
        ) : (
          painPleasureDecisions.map((d) => {
            const jDate = getJalaliInfo(parseSafeDate(d.created_at));
            return (
              <Card
                key={d.id}
                style={styles.decisionCard}
                onPress={() =>
                  navigation.navigate('PainPleasureDetail', {
                    decisionId: d.id,
                  })
                }
              >
                <View style={[styles.decisionTop, rtlRow]}>
                  <AppText variant="h3" style={{ flex: 1 }}>
                    {d.title}
                  </AppText>
                  <Pressable
                    onPress={() => handleDelete(d.id)}
                    hitSlop={8}
                    style={styles.deleteBtn}
                  >
                    <Trash2 size={15} color={colors.textMuted} />
                  </Pressable>
                </View>

                <View style={[styles.countsRow, rtlRow]}>
                  <View style={styles.pleasurePill}>
                    <AppText variant="tiny" color={colors.moodGood}>
                      ✅ {toPersianDigits(d.pleasureCount)} مورد لذت
                    </AppText>
                  </View>
                  <View style={styles.painPill}>
                    <AppText variant="tiny" color={colors.moodBad}>
                      ❌ {toPersianDigits(d.painCount)} مورد رنج
                    </AppText>
                  </View>
                  <View style={{ flex: 1 }} />
                  <AppText variant="tiny" color={colors.textMuted}>
                    {jDate.fullLabel}
                  </AppText>
                </View>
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
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 12,
  },
  createCard: {
    gap: 10,
  },
  input: {
    ...rtlText,
    height: 46,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(46, 204, 113, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  createBtn: {
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.moodGood,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  listTitleRow: {
    marginTop: 4,
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  decisionCard: {
    gap: 10,
  },
  decisionTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  deleteBtn: {
    padding: 4,
  },
  countsRow: {
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  pleasurePill: {
    backgroundColor: 'rgba(46, 204, 113, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(46, 204, 113, 0.3)',
  },
  painPill: {
    backgroundColor: 'rgba(233, 69, 96, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(233, 69, 96, 0.3)',
  },
});
