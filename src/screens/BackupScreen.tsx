import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCopy,
  Download,
  FileJson,
  FolderOpen,
  Layers,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react-native';
import { AnimatedEntrance } from '../components/AnimatedEntrance';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { BackupRestoreMode, MindPulseBackupPayload } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { backupFileService } from '../services/backupService';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import {
  countBackupRecords,
  parseAndValidateBackupJson,
} from '../utils/backupValidator';
import {
  getJalaliInfo,
  jalaliKeyToReadable,
  toPersianDigits,
} from '../utils/jalali';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const BackupScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { showToast } = useToast();
  const { diagnostics, exportBackup, importBackup } = useDatabase();

  const [restoreMode, setRestoreMode] = useState<BackupRestoreMode>('merge');
  const [exportedJsonPreview, setExportedJsonPreview] = useState<string | null>(
    null
  );
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [pendingPayload, setPendingPayload] = useState<{
    sourceLabel: string;
    payload: MindPulseBackupPayload;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const totalCurrentRecords = useMemo(() => {
    if (!diagnostics) return 0;
    return diagnostics.tables.reduce((sum, tbl) => sum + tbl.count, 0);
  }, [diagnostics]);

  const makeBackupFileName = () => {
    const shamsi = getJalaliInfo(new Date()).dateKey.replace(/\//g, '-');
    return `mindpulse-backup-${shamsi}.json`;
  };

  const handleDownloadBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const payload = await exportBackup();
      const jsonStr = JSON.stringify(payload, null, 2);
      const fileName = makeBackupFileName();
      const ok = await backupFileService.exportJsonFile(fileName, jsonStr);
      if (ok) {
        showToast(
          Platform.OS === 'web'
            ? `فایل پشتیبان (${fileName}) آماده دانلود شد 📥`
            : 'فایل پشتیبان آماده ذخیره یا اشتراک‌گذاری شد 📥'
        );
      } else {
        setExportedJsonPreview(jsonStr);
        showToast('متن پشتیبان تولید شد؛ می‌توانید کپی کنید 📋');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در ساخت فایل پشتیبان'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyBackupJson = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const payload = await exportBackup();
      const jsonStr = JSON.stringify(payload, null, 2);
      setExportedJsonPreview(jsonStr);
      const copied = await backupFileService.copyToClipboard(jsonStr);
      showToast(
        copied
          ? 'کل داده‌های پشتیبان (JSON) در کلیپ‌بورد کپی شد 📋'
          : 'پیش‌نمایش JSON باز شد؛ می‌توانید متن را انتخاب و کپی کنید.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در خروجی گرفتن');
    } finally {
      setBusy(false);
    }
  };

  const handlePickBackupFile = async () => {
    if (busy) return;
    try {
      const picked = await backupFileService.pickJsonFile();
      if (!picked) return;
      const validated = parseAndValidateBackupJson(picked.content);
      setPendingPayload({
        sourceLabel: picked.fileName,
        payload: validated,
      });
      showToast('فایل پشتیبان بررسی و آماده بازیابی شد ✓');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'فایل انتخاب‌شده معتبر نیست.'
      );
    }
  };

  const handleValidatePastedJson = () => {
    try {
      const validated = parseAndValidateBackupJson(pastedJson);
      setPendingPayload({
        sourceLabel: 'متن JSON جای‌گذاری‌شده',
        payload: validated,
      });
      setPasteBoxOpen(false);
      showToast('ساختار JSON معتبر است؛ آماده تأیید بازیابی ✓');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ساختار JSON معتبر نیست.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingPayload || busy) return;
    setBusy(true);
    try {
      const res = await importBackup(pendingPayload.payload, restoreMode);
      setPendingPayload(null);
      setPastedJson('');
      showToast(
        `بازیابی با موفقیت انجام شد! (${toPersianDigits(
          res.importedRecords
        )} رکورد پردازش شد) 🎉`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در بازیابی فایل پشتیبان'
      );
    } finally {
      setBusy(false);
    }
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
          <AppText variant="h2">پشتیبان‌گیری و بازیابی (JSON)</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            ۱۰۰٪ آفلاین و خصوصی · انتقال امن به گوشی جدید
          </AppText>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Privacy & Current Snapshot Summary */}
        <AnimatedEntrance delay={0}>
          <Card variant="accent" style={styles.summaryCard}>
            <View style={styles.rowStart}>
              <View style={styles.shieldCircle}>
                <ShieldCheck size={22} color={colors.success} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="bodyMedium">
                  تمام اطلاعات فقط روی دستگاه خودت ذخیره می‌شه
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  در حال حاضر مجموعاً{' '}
                  <AppText variant="captionMedium" color={colors.primary}>
                    {toPersianDigits(totalCurrentRecords)} رکورد
                  </AppText>{' '}
                  در ۱۴ جدول دیتابیس «نبض ذهن» ثبت شده است.
                </AppText>
              </View>
            </View>
          </Card>
        </AnimatedEntrance>

        {/* Export Section */}
        <AnimatedEntrance delay={60}>
          <Card variant="highlight" style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Download size={19} color={colors.primary} />
              <AppText variant="h3">۱. دریافت خروجی پشتیبان (Export)</AppText>
            </View>
            <AppText variant="caption" color={colors.textSecondary}>
              یک فایل یکپارچه JSON شامل تمام ثبت‌های روحیه، پاسخ‌های کلیشه‌ای، ۵
              مرحله، بدتوگود، اهرم رنج و لذت، پولاریس، روتین‌ها، اهداف، خلوت ذهن و
              تنظیمات ساخته می‌شود.
            </AppText>

            <View style={styles.actionButtonsCol}>
              <Pressable
                onPress={handleDownloadBackup}
                disabled={busy}
                style={[styles.primaryExportBtn, busy && { opacity: 0.6 }]}
              >
                <FileJson size={18} color={colors.backgroundDeep} />
                <AppText variant="bodyMedium" color={colors.backgroundDeep}>
                  دانلود / اشتراک‌گذاری فایل پشتیبان (.json)
                </AppText>
              </Pressable>

              <Pressable
                onPress={handleCopyBackupJson}
                disabled={busy}
                style={styles.secondaryActionBtn}
              >
                <ClipboardCopy size={16} color={colors.primary} />
                <AppText variant="captionMedium" color={colors.primary}>
                  نمایش و کپی متن JSON پشتیبان در کلیپ‌بورد
                </AppText>
              </Pressable>
            </View>

            {exportedJsonPreview ? (
              <View style={styles.previewBox}>
                <View style={styles.rowBetween}>
                  <AppText variant="tiny" color={colors.primary}>
                    پیش‌نمایش خروجی JSON ({toPersianDigits(exportedJsonPreview.length)}{' '}
                    کاراکتر)
                  </AppText>
                  <Pressable
                    onPress={() => setExportedJsonPreview(null)}
                    style={styles.closeMiniBtn}
                  >
                    <X size={13} color={colors.textSecondary} />
                  </Pressable>
                </View>
                <TextInput
                  value={exportedJsonPreview}
                  editable={false}
                  multiline
                  selectTextOnFocus
                  style={styles.codeBox}
                />
              </View>
            ) : null}
          </Card>
        </AnimatedEntrance>

        {/* Import Section */}
        <AnimatedEntrance delay={120}>
          <Card style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Upload size={19} color={colors.secondary} />
              <AppText variant="h3">۲. بازیابی اطلاعات (Import)</AppText>
            </View>

            {/* Restore Mode Selector */}
            <AppText variant="captionMedium" color={colors.textSecondary}>
              حالت بازیابی را انتخاب کن:
            </AppText>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => setRestoreMode('merge')}
                style={[
                  styles.modeCard,
                  restoreMode === 'merge' && styles.modeCardActiveMerge,
                ]}
              >
                <Layers
                  size={16}
                  color={
                    restoreMode === 'merge' ? colors.success : colors.textMuted
                  }
                />
                <AppText
                  variant="captionMedium"
                  color={
                    restoreMode === 'merge'
                      ? colors.success
                      : colors.textSecondary
                  }
                >
                  ادغام هوشمند
                </AppText>
                <AppText variant="tiny" color={colors.textMuted} align="center">
                  حفظ داده‌های فعلی + افزودن بکاپ
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => setRestoreMode('replace')}
                style={[
                  styles.modeCard,
                  restoreMode === 'replace' && styles.modeCardActiveReplace,
                ]}
              >
                <AlertCircle
                  size={16}
                  color={
                    restoreMode === 'replace'
                      ? colors.warning
                      : colors.textMuted
                  }
                />
                <AppText
                  variant="captionMedium"
                  color={
                    restoreMode === 'replace'
                      ? colors.warning
                      : colors.textSecondary
                  }
                >
                  جایگزینی کامل
                </AppText>
                <AppText variant="tiny" color={colors.textMuted} align="center">
                  پاک‌سازی فعلی و بازگردانی دقیق
                </AppText>
              </Pressable>
            </View>

            {/* Pending Confirmation Card */}
            {pendingPayload ? (
              <View style={styles.confirmBox}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodyMedium" color={colors.success}>
                    فایل معتبر و آماده بازیابی است ✓
                  </AppText>
                  <Pressable
                    onPress={() => setPendingPayload(null)}
                    style={styles.closeMiniBtn}
                  >
                    <X size={14} color={colors.textSecondary} />
                  </Pressable>
                </View>

                <AppText variant="caption" color={colors.textPrimary}>
                  منبع: {pendingPayload.sourceLabel}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  تاریخ بکاپ:{' '}
                  {jalaliKeyToReadable(pendingPayload.payload.shamsi_date)} ·
                  تعداد کل رکوردها:{' '}
                  {toPersianDigits(countBackupRecords(pendingPayload.payload))}
                </AppText>

                <Pressable
                  onPress={handleConfirmRestore}
                  disabled={busy}
                  style={[styles.confirmRestoreBtn, busy && { opacity: 0.6 }]}
                >
                  <Check size={17} color={colors.backgroundDeep} />
                  <AppText variant="bodyMedium" color={colors.backgroundDeep}>
                    {restoreMode === 'replace'
                      ? 'تأیید و جایگزینی کامل داده‌ها'
                      : 'تأیید و ادغام با داده‌های فعلی'}
                  </AppText>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionButtonsCol}>
                <Pressable
                  onPress={handlePickBackupFile}
                  style={styles.pickFileBtn}
                >
                  <FolderOpen size={17} color="#FFF" />
                  <AppText variant="bodyMedium" color="#FFF">
                    انتخاب فایل پشتیبان (.json) از دستگاه
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={() => setPasteBoxOpen((p) => !p)}
                  style={styles.secondaryActionBtn}
                >
                  <FileJson size={16} color={colors.textSecondary} />
                  <AppText variant="captionMedium" color={colors.textSecondary}>
                    {pasteBoxOpen
                      ? 'بستن کادر جای‌گذاری متن JSON'
                      : 'یا جای‌گذاری مستقیم متن JSON'}
                  </AppText>
                </Pressable>
              </View>
            )}

            {pasteBoxOpen && !pendingPayload ? (
              <View style={styles.pasteContainer}>
                <TextInput
                  value={pastedJson}
                  onChangeText={setPastedJson}
                  placeholder='متن کامل JSON پشتیبان را اینجا Paste کن...'
                  placeholderTextColor={colors.textMuted}
                  multiline
                  style={styles.pasteInput}
                />
                <Pressable
                  onPress={handleValidatePastedJson}
                  style={styles.validateBtn}
                >
                  <Check size={16} color={colors.backgroundDeep} />
                  <AppText
                    variant="captionMedium"
                    color={colors.backgroundDeep}
                  >
                    بررسی فایل و آماده‌سازی بازیابی
                  </AppText>
                </Pressable>
              </View>
            ) : null}
          </Card>
        </AnimatedEntrance>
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
    paddingBottom: 46,
    gap: 14,
  },
  summaryCard: {
    gap: 8,
  },
  rowStart: {
    ...rtlRow,
    alignItems: 'center',
    gap: 12,
  },
  rowBetween: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shieldCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.moodGoodBg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionCard: {
    gap: 12,
  },
  sectionTitleRow: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
  },
  actionButtonsCol: {
    gap: 9,
  },
  primaryExportBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  pickFileBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: colors.secondary,
  },
  secondaryActionBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  previewBox: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: 10,
    gap: 8,
  },
  codeBox: {
    maxHeight: 140,
    color: colors.textSecondary,
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    textAlign: 'left',
    backgroundColor: '#0C0F1D',
    borderRadius: 8,
    padding: 8,
  },
  closeMiniBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeRow: {
    ...rtlRow,
    gap: 10,
  },
  modeCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1.5,
    borderColor: colors.divider,
  },
  modeCardActiveMerge: {
    borderColor: colors.success,
    backgroundColor: 'rgba(46, 204, 113, 0.08)',
  },
  modeCardActiveReplace: {
    borderColor: colors.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
  },
  confirmBox: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.success,
    padding: 12,
    gap: 8,
  },
  confirmRestoreBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: colors.success,
    marginTop: 4,
  },
  pasteContainer: {
    gap: 8,
    marginTop: 4,
  },
  pasteInput: {
    minHeight: 110,
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 10,
    color: colors.textPrimary,
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    textAlignVertical: 'top',
    ...rtlText,
  },
  validateBtn: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
});
