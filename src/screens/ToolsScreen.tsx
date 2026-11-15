import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  History,
  Layers,
  List,
  Plus,
  RefreshCw,
  Scale,
  Zap,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { PhaseBadge } from '../components/PhaseBadge';
import { useDatabase } from '../db/DatabaseContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { toPersianDigits } from '../utils/jalali';

type ToolsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Tools'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const ToolsScreen: React.FC = () => {
  const navigation = useNavigation<ToolsNavProp>();
  const { fiveStepSessions, badToGoodTricks, painPleasureDecisions } =
    useDatabase();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.headerRow, rtlRow]}>
        <View style={[styles.titleWrap, rtlRow]}>
          <Zap size={22} color={colors.primary} />
          <View>
            <AppText variant="h1">ابزارهای ذهنی</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              حل مسئله · تغییر تونل واقعیت · تصمیم‌گیری شفاف
            </AppText>
          </View>
        </View>
        <PhaseBadge label="فعال ✓" tone="ready" />
      </View>

      {/* Tool 1: 5 Steps */}
      <Card variant="highlight" style={styles.toolCard}>
        <View style={[styles.cardTop, rtlRow]}>
          <View style={[styles.iconTitle, rtlRow]}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primaryMuted },
              ]}
            >
              <Layers size={21} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">۵ مرحله حل مسئله</AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                مشخص کردن خواسته · درخواست · تجسم · تشکر · رهاسازی
              </AppText>
            </View>
          </View>
          <View style={styles.countChipCyan}>
            <AppText variant="tiny" color={colors.primary}>
              {toPersianDigits(fiveStepSessions.length)} جلسه
            </AppText>
          </View>
        </View>

        <View style={[styles.actionRow, rtlRow]}>
          <Pressable
            onPress={() =>
              navigation.navigate('FiveSteps', { initialMode: 'wizard' })
            }
            style={[styles.primaryAction, { backgroundColor: colors.primary }, rtlRow]}
          >
            <Plus size={16} color="#0E1528" strokeWidth={2.5} />
            <AppText variant="captionMedium" color="#0E1528">
              شروع ۵ مرحله
            </AppText>
            <ArrowLeft size={15} color="#0E1528" />
          </Pressable>

          <Pressable
            onPress={() =>
              navigation.navigate('FiveSteps', { initialMode: 'history' })
            }
            style={[styles.secondaryAction, rtlRow]}
          >
            <History size={15} color={colors.textPrimary} />
            <AppText variant="captionMedium" color={colors.textPrimary}>
              تاریخچه
            </AppText>
          </Pressable>
        </View>
      </Card>

      {/* Tool 2: Bad-to-Good Trick */}
      <Card style={styles.toolCard}>
        <View style={[styles.cardTop, rtlRow]}>
          <View style={[styles.iconTitle, rtlRow]}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.secondaryMuted },
              ]}
            >
              <RefreshCw size={21} color={colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">تریک بدتوگود</AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                شناسایی درد · ساخت نقطه مقابل · ورود به تونل واقعیت جدید
              </AppText>
            </View>
          </View>
          <View style={styles.countChipCoral}>
            <AppText variant="tiny" color={colors.secondary}>
              {toPersianDigits(badToGoodTricks.length)} تریک
            </AppText>
          </View>
        </View>

        <View style={[styles.actionRow, rtlRow]}>
          <Pressable
            onPress={() =>
              navigation.navigate('BadToGood', { initialMode: 'wizard' })
            }
            style={[
              styles.primaryAction,
              { backgroundColor: colors.secondary },
              rtlRow,
            ]}
          >
            <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
            <AppText variant="captionMedium" color="#FFFFFF">
              شروع تریک جدید
            </AppText>
            <ArrowLeft size={15} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() =>
              navigation.navigate('BadToGood', { initialMode: 'history' })
            }
            style={[styles.secondaryAction, rtlRow]}
          >
            <History size={15} color={colors.textPrimary} />
            <AppText variant="captionMedium" color={colors.textPrimary}>
              تاریخچه
            </AppText>
          </Pressable>
        </View>
      </Card>

      {/* Tool 3: Pain-Pleasure Lever */}
      <Card style={styles.toolCard}>
        <View style={[styles.cardTop, rtlRow]}>
          <View style={[styles.iconTitle, rtlRow]}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: 'rgba(46, 204, 113, 0.14)' },
              ]}
            >
              <Scale size={21} color={colors.moodGood} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">اهرم رنج و لذت</AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                صفحه اختصاصی دو ستونی (۱۰+ پیامد لذت و رنج برای هر تصمیم)
              </AppText>
            </View>
          </View>
          <View style={styles.countChipGreen}>
            <AppText variant="tiny" color={colors.moodGood}>
              {toPersianDigits(painPleasureDecisions.length)} تصمیم
            </AppText>
          </View>
        </View>

        <View style={[styles.actionRow, rtlRow]}>
          <Pressable
            onPress={() =>
              navigation.navigate('PainPleasureDetail', {})
            }
            style={[
              styles.primaryAction,
              { backgroundColor: colors.moodGood },
              rtlRow,
            ]}
          >
            <Plus size={16} color="#0E1528" strokeWidth={2.5} />
            <AppText variant="captionMedium" color="#0E1528">
              تصمیم جدید
            </AppText>
            <ArrowLeft size={15} color="#0E1528" />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('PainPleasureList')}
            style={[styles.secondaryAction, rtlRow]}
          >
            <List size={15} color={colors.textPrimary} />
            <AppText variant="captionMedium" color={colors.textPrimary}>
              لیست تصمیمات
            </AppText>
          </Pressable>
        </View>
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
    paddingBottom: 140,
    gap: 14,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrap: {
    alignItems: 'center',
    gap: 10,
  },
  toolCard: {
    gap: 14,
  },
  cardTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  iconTitle: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countChipCyan: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  countChipCoral: {
    backgroundColor: colors.secondaryMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.secondaryBorder,
  },
  countChipGreen: {
    backgroundColor: 'rgba(46, 204, 113, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(46, 204, 113, 0.32)',
  },
  actionRow: {
    alignItems: 'center',
    gap: 8,
  },
  primaryAction: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryAction: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
