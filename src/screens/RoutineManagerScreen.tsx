import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Edit3,
  FileAudio,
  FolderUp,
  Mic,
  Moon,
  Music,
  Play,
  Plus,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { useToast } from '../components/FeedbackToast';
import { useDatabase } from '../db/DatabaseContext';
import { DayPeriodType, RoutineItem } from '../db/types';
import { RootStackParamList } from '../navigation/types';
import { audioService } from '../services/audioService';
import { extractAudioLabel } from '../services/audioTypes';
import { colors } from '../theme/colors';
import { rtlRow, rtlText } from '../theme/rtl';
import { fontFamilies } from '../theme/typography';
import { toPersianDigits } from '../utils/jalali';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = RouteProp<RootStackParamList, 'RoutineManager'>;

export const RoutineManagerScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { showToast } = useToast();
  const { routines, addRoutine, editRoutine, removeRoutine, moveRoutine } =
    useDatabase();

  const [activeType, setActiveType] = useState<DayPeriodType>(
    route.params?.initialType ?? 'morning'
  );

  // Form state (used for both Add & Edit)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [audioLabel, setAudioLabel] = useState<string>('');

  // Recording & Playback states
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const filteredItems = useMemo(
    () =>
      routines
        .filter((r) => r.type === activeType)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    [routines, activeType]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      audioService.stopPlayback().catch(() => {});
      audioService.cancelRecording().catch(() => {});
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setAudioPath(null);
    setAudioLabel('');
  };

  const handleSelectTab = (type: DayPeriodType) => {
    setActiveType(type);
    resetForm();
  };

  const handleStartEdit = (item: RoutineItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setAudioPath(item.audio_file_path);
    setAudioLabel(extractAudioLabel(item.audio_file_path));
  };

  const handleToggleRecord = async () => {
    if (isRecording) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      try {
        const res = await audioService.stopRecording();
        setAudioPath(res.uri);
        setAudioLabel(res.label);
        showToast('صدای شما با موفقیت ضبط و پیوست شد 🎙️');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'خطا در ذخیره صدای ضبط‌شده'
        );
      }
      return;
    }

    try {
      await audioService.stopPlayback();
      setPlayingKey(null);
      await audioService.startRecording();
      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'دسترسی به میکروفن امکان‌پذیر نشد؛ می‌توانید فایل صوتی آپلود کنید'
      );
    }
  };

  const handleUploadAudio = async () => {
    try {
      await audioService.stopPlayback();
      setPlayingKey(null);
      const picked = await audioService.pickAudioFile();
      if (picked) {
        setAudioPath(picked.uri);
        setAudioLabel(picked.label);
        showToast('فایل صوتی بدون محدودیت حجم پیوست شد 📁');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در انتخاب فایل صوتی'
      );
    }
  };

  const handleAttachSampleTone = async () => {
    try {
      const sample = await audioService.createSampleTone();
      setAudioPath(sample.uri);
      setAudioLabel(sample.label);
      showToast('زنگ صوتی آرامش‌بخش پیوست شد 🎵');
    } catch {
      showToast('خطا در ساخت نمونه صوتی');
    }
  };

  const handleTogglePlay = async (key: string, uri: string | null) => {
    if (!uri) return;
    if (playingKey === key) {
      await audioService.stopPlayback();
      setPlayingKey(null);
      return;
    }

    try {
      setPlayingKey(key);
      await audioService.playAudio(uri, () => {
        setPlayingKey((prev) => (prev === key ? null : prev));
      });
    } catch (err) {
      setPlayingKey(null);
      showToast(
        err instanceof Error ? err.message : 'امکان پخش فایل صوتی وجود ندارد'
      );
    }
  };

  const handleSaveItem = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showToast('لطفاً عنوان آیتم روتین را وارد کن (الزامی)');
      return;
    }

    if (editingId !== null) {
      await editRoutine(editingId, {
        title: trimmedTitle,
        description: description.trim() || null,
        audio_file_path: audioPath,
      });
      showToast('آیتم روتین ویرایش شد ✨');
    } else {
      await addRoutine({
        type: activeType,
        title: trimmedTitle,
        description: description.trim() || null,
        audio_file_path: audioPath,
      });
      showToast(
        activeType === 'morning'
          ? 'به روتین صبح اضافه شد ☀️'
          : 'به روتین شب اضافه شد 🌙'
      );
    }

    resetForm();
  };

  const handleDeleteItem = async (item: RoutineItem) => {
    if (playingKey === `item-${item.id}`) {
      await audioService.stopPlayback();
      setPlayingKey(null);
    }
    if (item.audio_file_path) {
      await audioService.deleteAudioFile(item.audio_file_path);
    }
    await removeRoutine(item.id);
    if (editingId === item.id) {
      resetForm();
    }
    showToast('آیتم روتین حذف شد.');
  };

  const handleAddStarterPack = async () => {
    if (activeType === 'morning') {
      await addRoutine({
        type: 'morning',
        title: 'نفس عمیق و نوشیدن یک لیوان آب',
        description: 'سه نفس عمیق شکمی قبل از چک کردن گوشی و شروع آرام روز.',
      });
      await addRoutine({
        type: 'morning',
        title: 'مرور جملات تأکیدی و هدف اول امروز',
        description: 'امروز با آرامش و تمرکز، فقط مهم‌ترین قدمم رو برمی‌دارم.',
      });
      showToast('۲ آیتم پیشنهادی به روتین صبح اضافه شد ☀️');
    } else {
      await addRoutine({
        type: 'night',
        title: 'خاموش کردن صفحه‌نمایش‌ها ۱۵ دقیقه قبل خواب',
        description: 'ذهنم رو از ورودی‌های خبری و شبکه‌های اجتماعی آزاد می‌کنم.',
      });
      await addRoutine({
        type: 'night',
        title: 'مرور ۳ اتفاق خوب یا درس امروز',
        description: 'امروز رو با رضایت و بخشش خودم به پایان می‌رسونم.',
      });
      showToast('۲ آیتم پیشنهادی به روتین شب اضافه شد 🌙');
    }
  };

  const formatDuration = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return toPersianDigits(`${m}:${s}`);
  };

  const isMorning = activeType === 'morning';
  const accentColor = isMorning ? colors.warning : colors.primary;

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
        <View style={styles.headerTitles}>
          <AppText variant="h2">مدیریت روتین‌های صبح و شب</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            ساخت آیتم‌های متنی و صوتی با ترتیب دلخواه (۱۰۰٪ لوکال)
          </AppText>
        </View>
        <Pressable
          onPress={() =>
            navigation.navigate('RoutineDaily', { initialType: activeType })
          }
          style={styles.checklistShortcutBtn}
        >
          <AppText variant="captionMedium" color={colors.primary}>
            چک‌لیست
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Morning / Night Switcher */}
        <View style={styles.switcherWrap}>
          <Pressable
            onPress={() => handleSelectTab('morning')}
            style={[
              styles.switchTab,
              isMorning && {
                backgroundColor: colors.moodBusyBg,
                borderColor: colors.warning,
              },
            ]}
          >
            <Sun
              size={18}
              color={isMorning ? colors.warning : colors.textMuted}
            />
            <AppText
              variant="bodyMedium"
              color={isMorning ? colors.warning : colors.textSecondary}
            >
              روتین صبح ☀️ (
              {toPersianDigits(
                routines.filter((r) => r.type === 'morning').length
              )}
              )
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => handleSelectTab('night')}
            style={[
              styles.switchTab,
              !isMorning && {
                backgroundColor: colors.primaryMuted,
                borderColor: colors.primary,
              },
            ]}
          >
            <Moon
              size={18}
              color={!isMorning ? colors.primary : colors.textMuted}
            />
            <AppText
              variant="bodyMedium"
              color={!isMorning ? colors.primary : colors.textSecondary}
            >
              روتین شب 🌙 (
              {toPersianDigits(
                routines.filter((r) => r.type === 'night').length
              )}
              )
            </AppText>
          </Pressable>
        </View>

        {/* Add / Edit Form Card */}
        <Card
          style={{
            borderColor:
              editingId !== null
                ? colors.secondary
                : isMorning
                ? 'rgba(245, 158, 11, 0.35)'
                : colors.primaryBorder,
          }}
        >
          <View style={styles.formHeaderRow}>
            <View style={styles.formTitleWrap}>
              <Plus size={18} color={accentColor} />
              <AppText variant="h3">
                {editingId !== null
                  ? 'ویرایش آیتم روتین'
                  : isMorning
                  ? 'افزودن آیتم جدید به روتین صبح'
                  : 'افزودن آیتم جدید به روتین شب'}
              </AppText>
            </View>
            {editingId !== null ? (
              <Pressable onPress={resetForm} style={styles.cancelEditChip}>
                <X size={14} color={colors.textSecondary} />
                <AppText variant="caption" color={colors.textSecondary}>
                  انصراف
                </AppText>
              </Pressable>
            ) : null}
          </View>

          <AppText variant="captionMedium" color={colors.textSecondary}>
            عنوان آیتم (الزامی) *
          </AppText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="مثلاً: گوش دادن به ویس تأکیدی یا شکرگزاری..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <AppText
            variant="captionMedium"
            color={colors.textSecondary}
            style={{ marginTop: 6 }}
          >
            محتوای متنی یا توضیح (اختیاری)
          </AppText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="متن مراقبه، جملاتی که می‌خوای بخونی یا یادداشت راهنما..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={[styles.input, styles.multilineInput]}
          />

          {/* Audio Attachment Section */}
          <AppText
            variant="captionMedium"
            color={colors.textSecondary}
            style={{ marginTop: 6 }}
          >
            فایل صوتی همراه (اختیاری · بدون محدودیت حجم)
          </AppText>

          <View style={styles.audioButtonsRow}>
            <Pressable
              onPress={handleToggleRecord}
              style={[
                styles.audioBtn,
                isRecording && styles.audioBtnRecording,
              ]}
            >
              {isRecording ? (
                <Square size={15} color="#FFF" fill="#FFF" />
              ) : (
                <Mic size={16} color={colors.secondary} />
              )}
              <AppText
                variant="captionMedium"
                color={isRecording ? '#FFF' : colors.textPrimary}
              >
                {isRecording
                  ? `توقف ضبط (${formatDuration(recordSeconds)})`
                  : 'ضبط صدا'}
              </AppText>
            </Pressable>

            <Pressable
              onPress={handleUploadAudio}
              disabled={isRecording}
              style={[styles.audioBtn, isRecording && { opacity: 0.5 }]}
            >
              <FolderUp size={16} color={colors.primary} />
              <AppText variant="captionMedium" color={colors.textPrimary}>
                آپلود فایل صوتی
              </AppText>
            </Pressable>

            {Platform.OS === 'web' ? (
              <Pressable
                onPress={handleAttachSampleTone}
                disabled={isRecording}
                style={[styles.audioBtn, isRecording && { opacity: 0.5 }]}
              >
                <Music size={16} color={colors.success} />
                <AppText variant="captionMedium" color={colors.textPrimary}>
                  صدای نمونه
                </AppText>
              </Pressable>
            ) : null}
          </View>

          {audioPath ? (
            <View style={styles.attachedAudioBox}>
              <View style={styles.attachedAudioInfo}>
                <FileAudio size={18} color={colors.primary} />
                <AppText
                  variant="caption"
                  color={colors.textPrimary}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {audioLabel || extractAudioLabel(audioPath)}
                </AppText>
              </View>
              <View style={styles.attachedAudioActions}>
                <Pressable
                  onPress={() => handleTogglePlay('form-preview', audioPath)}
                  style={styles.playMiniBtn}
                >
                  {playingKey === 'form-preview' ? (
                    <Square size={13} color={colors.backgroundDeep} />
                  ) : (
                    <Play size={14} color={colors.backgroundDeep} />
                  )}
                  <AppText variant="captionMedium" color={colors.backgroundDeep}>
                    {playingKey === 'form-preview' ? 'توقف' : 'پخش'}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setAudioPath(null);
                    setAudioLabel('');
                  }}
                  style={styles.removeAudioBtn}
                >
                  <Trash2 size={14} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          ) : null}

          <Pressable
            onPress={handleSaveItem}
            disabled={isRecording}
            style={[
              styles.submitBtn,
              { backgroundColor: accentColor },
              isRecording && { opacity: 0.5 },
            ]}
          >
            <Check size={18} color={colors.backgroundDeep} />
            <AppText variant="bodyMedium" color={colors.backgroundDeep}>
              {editingId !== null ? 'ذخیره تغییرات آیتم' : 'افزودن به روتین'}
            </AppText>
          </Pressable>
        </Card>

        {/* Routine Items List + Reordering */}
        <View style={styles.listHeader}>
          <AppText variant="h3">
            آیتم‌های {isMorning ? 'روتین صبح' : 'روتین شب'}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            ترتیب نمایش در چک‌لیست روزانه را با فلش‌ها جابجا کن
          </AppText>
        </View>

        {filteredItems.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Sparkles size={26} color={accentColor} />
            <AppText
              variant="bodyMedium"
              align="center"
              style={{ marginTop: 4 }}
            >
              هنوز آیتمی برای {isMorning ? 'روتین صبح' : 'روتین شب'} نساختی
            </AppText>
            <AppText
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              از فرم بالا اولین آیتم متنی یا صوتی خودت رو بساز یا با دکمه زیر ۲
              آیتم پیشنهادی اضافه کن.
            </AppText>
            <Pressable
              onPress={handleAddStarterPack}
              style={styles.starterPackBtn}
            >
              <Sparkles size={15} color={colors.primary} />
              <AppText variant="captionMedium" color={colors.primary}>
                افزودن ۲ آیتم پیشنهادی شروع سریع
              </AppText>
            </Pressable>
          </Card>
        ) : (
          filteredItems.map((item, idx) => {
            const playKey = `item-${item.id}`;
            const isPlaying = playingKey === playKey;

            return (
              <Card key={item.id} style={styles.routineCard}>
                <View style={styles.routineTopRow}>
                  <View style={styles.orderCircle}>
                    <AppText variant="captionMedium" color={accentColor}>
                      {toPersianDigits(idx + 1)}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText variant="bodyMedium">{item.title}</AppText>
                    {item.description ? (
                      <AppText variant="caption" color={colors.textSecondary}>
                        {item.description}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                {item.audio_file_path ? (
                  <Pressable
                    onPress={() =>
                      handleTogglePlay(playKey, item.audio_file_path)
                    }
                    style={[
                      styles.inlineAudioBar,
                      isPlaying && styles.inlineAudioBarActive,
                    ]}
                  >
                    <Volume2
                      size={16}
                      color={isPlaying ? colors.success : colors.primary}
                    />
                    <AppText
                      variant="caption"
                      color={isPlaying ? colors.success : colors.textPrimary}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {isPlaying
                        ? 'در حال پخش فایل صوتی...'
                        : extractAudioLabel(item.audio_file_path)}
                    </AppText>
                    <View style={styles.inlinePlayPill}>
                      <AppText
                        variant="captionMedium"
                        color={colors.backgroundDeep}
                      >
                        {isPlaying ? 'توقف' : 'پخش صدا'}
                      </AppText>
                    </View>
                  </Pressable>
                ) : null}

                <View style={styles.cardActionsRow}>
                  <View style={styles.reorderGroup}>
                    <Pressable
                      disabled={idx === 0}
                      onPress={() => moveRoutine(item.id, 'up')}
                      style={[
                        styles.iconActionBtn,
                        idx === 0 && { opacity: 0.3 },
                      ]}
                      accessibilityLabel="انتقال به بالا"
                    >
                      <ArrowUp size={15} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      disabled={idx === filteredItems.length - 1}
                      onPress={() => moveRoutine(item.id, 'down')}
                      style={[
                        styles.iconActionBtn,
                        idx === filteredItems.length - 1 && { opacity: 0.3 },
                      ]}
                      accessibilityLabel="انتقال به پایین"
                    >
                      <ArrowDown size={15} color={colors.textSecondary} />
                    </Pressable>
                  </View>

                  <View style={styles.reorderGroup}>
                    <Pressable
                      onPress={() => handleStartEdit(item)}
                      style={styles.iconActionBtn}
                      accessibilityLabel="ویرایش آیتم"
                    >
                      <Edit3 size={15} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteItem(item)}
                      style={styles.iconActionBtn}
                      accessibilityLabel="حذف آیتم"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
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
  headerTitles: {
    flex: 1,
    gap: 2,
  },
  checklistShortcutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  content: {
    padding: 18,
    paddingBottom: 44,
    gap: 14,
  },
  switcherWrap: {
    ...rtlRow,
    gap: 10,
  },
  switchTab: {
    flex: 1,
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  formHeaderRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  formTitleWrap: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
  },
  cancelEditChip: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.cardElevated,
  },
  input: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    ...rtlText,
  },
  multilineInput: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  audioButtonsRow: {
    ...rtlRow,
    flexWrap: 'wrap',
    gap: 8,
  },
  audioBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  audioBtnRecording: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  attachedAudioBox: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  attachedAudioInfo: {
    flex: 1,
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
  },
  attachedAudioActions: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  playMiniBtn: {
    ...rtlRow,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.primary,
  },
  removeAudioBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondaryMuted,
  },
  submitBtn: {
    marginTop: 6,
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 13,
  },
  listHeader: {
    marginTop: 4,
    gap: 2,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  starterPackBtn: {
    marginTop: 6,
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  routineCard: {
    gap: 10,
  },
  routineTopRow: {
    ...rtlRow,
    alignItems: 'flex-start',
    gap: 10,
  },
  orderCircle: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineAudioBar: {
    ...rtlRow,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  inlineAudioBarActive: {
    borderColor: colors.success,
    backgroundColor: colors.moodGoodBg,
  },
  inlinePlayPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  cardActionsRow: {
    ...rtlRow,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  reorderGroup: {
    ...rtlRow,
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
