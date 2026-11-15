import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  Compass,
  Database,
  FileJson,
  MessageSquareQuote,
  Repeat,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { PhaseBadge } from '../components/PhaseBadge';
import { useDatabase } from '../db/DatabaseContext';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { toPersianDigits } from '../utils/jalali';

export const SettingsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { diagnostics, settings, routines } = useDatabase();
  const { showToast } = useToast();

  const morningRoutineCount = routines.filter((r) => r.type === 'morning').length;
  const nightRoutineCount = routines.filter((r) => r.type === 'night').length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar with Back to Home */}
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
            بازگشت به خانه
          </AppText>
        </Pressable>
        <AppText variant="h2">⚙️ تنظیمات</AppText>
      </View>

      {/* 1. Cliche Responses Manager (Active in Phase 2!) */}
      <Card
        variant="highlight"
        style={styles.card}
        onPress={() => navigation.navigate('ClicheManager')}
      >
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <MessageSquareQuote size={18} color={colors.moodGood} />
            <AppText variant="h3">مدیریت پاسخ‌های کلیشه‌ای</AppText>
          </View>
          <View style={[styles.activeActionRight, rtlRow]}>
            <PhaseBadge label="فعال ✓" tone="ready" />
            <ChevronLeft size={17} color={colors.primary} />
          </View>
        </View>
        <AppText variant="caption" color={colors.textSecondary}>
          افزودن، ویرایش و حذف جملات یادآوری برای هر ۴ حالت روحی (در حال حاضر{' '}
          {toPersianDigits(diagnostics?.clicheCount ?? 12)} جمله فعال)
        </AppText>
      </Card>

      {/* 2. Local Notifications (Active in Phase 5!) */}
      <Card
        variant="highlight"
        style={styles.card}
        onPress={() => navigation.navigate('NotificationSettings')}
      >
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <Bell size={18} color={colors.primary} />
            <AppText variant="h3">نوتیفیکیشن‌های یادآور</AppText>
          </View>
          <View style={[styles.activeActionRight, rtlRow]}>
            <PhaseBadge
              label={
                settings.notifications_enabled === 'false'
                  ? 'خاموش'
                  : 'فعال ✓'
              }
              tone={
                settings.notifications_enabled === 'false' ? 'coral' : 'ready'
              }
            />
            <ChevronLeft size={17} color={colors.primary} />
          </View>
        </View>

        <View style={styles.settingRows}>
          <SettingTimeRow
            label="ساعت پولاریس صبح 🧭"
            time={settings.notif_polaris_morning ?? '08:00'}
          />
          <SettingTimeRow
            label="ساعت روتین صبح ☀️"
            time={settings.notif_routine_morning ?? '08:00'}
          />
          <SettingTimeRow
            label="ساعت روتین شب 🌙"
            time={settings.notif_routine_night ?? '22:00'}
          />
          <SettingTimeRow
            label="یادآوری برنامه فردا 📝"
            time={settings.notif_planning_tomorrow ?? '21:55'}
          />
        </View>
      </Card>

      {/* 3. Polaris Fields Manager (Active in Phase 4!) */}
      <Card
        variant="highlight"
        style={styles.card}
        onPress={() => navigation.navigate('PolarisFieldsManager')}
      >
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <Compass size={18} color={colors.primary} />
            <AppText variant="h3">مدیریت فیلدهای پولاریس</AppText>
          </View>
          <View style={[styles.activeActionRight, rtlRow]}>
            <PhaseBadge label="فعال ✓" tone="ready" />
            <ChevronLeft size={17} color={colors.primary} />
          </View>
        </View>
        <AppText variant="caption" color={colors.textSecondary}>
          افزودن، ویرایش، حذف و جابجایی سوالات پولاریس صبح و شب (در حال حاضر{' '}
          {toPersianDigits(diagnostics?.polarisTemplateCount ?? 8)} فیلد فعال)
        </AppText>
      </Card>

      {/* 4. Routines Manager (Active in Phase 5!) */}
      <Card
        variant="highlight"
        style={styles.card}
        onPress={() => navigation.navigate('RoutineManager')}
      >
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <Repeat size={18} color="#F59E0B" />
            <AppText variant="h3">روتین‌های من (صبح و شب)</AppText>
          </View>
          <View style={[styles.activeActionRight, rtlRow]}>
            <PhaseBadge label="فعال ✓" tone="ready" />
            <ChevronLeft size={17} color={colors.primary} />
          </View>
        </View>
        <AppText variant="caption" color={colors.textSecondary}>
          ساخت آیتم‌های متنی + ضبط مستقیم ویس یا انتخاب فایل صوتی بدون محدودیت حجم
          ({toPersianDigits(morningRoutineCount)} صبح ·{' '}
          {toPersianDigits(nightRoutineCount)} شب)
        </AppText>
      </Card>

      {/* 5. Backup JSON (Active in Phase 7!) */}
      <Card
        variant="highlight"
        style={styles.card}
        onPress={() => navigation.navigate('Backup')}
      >
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <FileJson size={18} color={colors.secondary} />
            <AppText variant="h3">پشتیبان‌گیری لوکال (JSON)</AppText>
          </View>
          <View style={[styles.activeActionRight, rtlRow]}>
            <PhaseBadge label="فعال ✓" tone="ready" />
            <ChevronLeft size={17} color={colors.primary} />
          </View>
        </View>
        <AppText variant="caption" color={colors.textSecondary}>
          دریافت خروجی یکپارچه از تمام ۱۴ جدول لوکال (Export) و بازیابی ایمن به
          دو روش ادغام یا جایگزینی کامل (Import)
        </AppText>
      </Card>

      {/* Database Inspector */}
      <Card variant="accent" style={styles.card}>
        <View style={[styles.cardHeader, rtlRow]}>
          <View style={[styles.titleGroup, rtlRow]}>
            <Database size={18} color={colors.moodGood} />
            <AppText variant="h3">وضعیت جداول دیتابیس لوکال</AppText>
          </View>
          <PhaseBadge label="فعال ✓" tone="ready" />
        </View>
        <AppText variant="tiny" color={colors.primary}>
          موتور فعال: {diagnostics?.engineName ?? 'در حال بررسی...'}
        </AppText>

        <View style={styles.tableList}>
          {diagnostics?.tables.map((tbl) => (
            <View key={tbl.name} style={[styles.tableRow, rtlRow]}>
              <View style={{ flex: 1 }}>
                <AppText variant="captionMedium" color={colors.textPrimary}>
                  {tbl.persianTitle}
                </AppText>
                <AppText variant="tiny" color={colors.textMuted}>
                  {tbl.name}
                </AppText>
              </View>
              <View style={styles.countPill}>
                <AppText variant="tiny" color={colors.primary}>
                  {toPersianDigits(tbl.count)} رکورد
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </Card>
    </ScrollView>
  );
};

const SettingTimeRow: React.FC<{ label: string; time: string }> = ({
  label,
  time,
}) => (
  <View style={[styles.timeRow, rtlRow]}>
    <AppText variant="caption" color={colors.textPrimary}>
      {label}
    </AppText>
    <View style={styles.timeBadge}>
      <AppText variant="captionMedium" color={colors.primary}>
        {toPersianDigits(time)}
      </AppText>
    </View>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 12,
  },
  topBar: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  backBtn: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
  },
  card: {
    gap: 10,
  },
  cardHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    alignItems: 'center',
    gap: 8,
  },
  activeActionRight: {
    alignItems: 'center',
    gap: 4,
  },
  settingRows: {
    gap: 8,
    marginTop: 2,
  },
  timeRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.backgroundDeep,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  timeBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  tableList: {
    gap: 6,
    marginTop: 4,
  },
  tableRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(19, 19, 36, 0.65)',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  countPill: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
