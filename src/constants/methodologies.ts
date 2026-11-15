import { colors } from '../theme/colors';
import { MoodType } from '../db/types';

export const APP_INFO = {
  packageName: 'MindPulse',
  persianName: 'نبض ذهن',
  version: '1.0.0',
  currentPhase: 1,
  currentPhaseTitle: 'فاز ۱: زیرساخت پایه (Foundation)',
} as const;

export interface MoodMeta {
  key: MoodType;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  bgColor: string;
}

export const MOOD_OPTIONS: MoodMeta[] = [
  {
    key: 'good',
    label: 'حال خوب',
    shortLabel: 'خوب',
    emoji: '😊',
    color: colors.moodGood,
    bgColor: colors.moodGoodBg,
  },
  {
    key: 'bad',
    label: 'حال بد',
    shortLabel: 'بد',
    emoji: '😔',
    color: colors.moodBad,
    bgColor: colors.moodBadBg,
  },
  {
    key: 'neutral',
    label: 'بی‌حال / خنثی',
    shortLabel: 'خنثی',
    emoji: '😐',
    color: colors.moodNeutral,
    bgColor: colors.moodNeutralBg,
  },
  {
    key: 'busy',
    label: 'شلوغ / بدون وقت',
    shortLabel: 'شلوغ',
    emoji: '🏃',
    color: colors.moodBusy,
    bgColor: colors.moodBusyBg,
  },
];

// PRD Section 3.2: Exact 5 Steps Methodology
export const FIVE_STEPS_DEFINITION = [
  {
    step: 1,
    title: 'مشخص کردن خواسته',
    prompt:
      'دقیقاً چی می‌خوای داشته باشی؟ دقیقاً چی می‌خوای اتفاق بیفته یا تجربه کنی؟ با تمام جزئیات بنویس.',
  },
  {
    step: 2,
    title: 'درخواست از خدا',
    prompt:
      'از خدا دقیق و عمیق و با اطمینان تمام چیزایی رو که مشخص کردی بخواه. مطمئن باش که خدا برات مهیا می‌کنه. بنویس چه چیزی رو از خدا می‌خوای.',
  },
  {
    step: 3,
    title: 'تجسم و احساس',
    prompt:
      'تجسم کن دقیقاً اگر اون اتفاقات بیفته چه حسی داری. طوری بنویس که انگار همین الان اتفاق افتاده و داری اون حس رو تجربه می‌کنی.',
  },
  {
    step: 4,
    title: 'تشکر و اطمینان',
    prompt:
      'یکبار دیگه از خدا بخواه ولی اینبار تشکر کن. جوری بنویس که انگار داریش. بدون ذره‌ای استرس، نگرانی یا شک. کامل بسپار به خدا.',
  },
  {
    step: 5,
    title: 'رها کردن',
    prompt:
      'رهاش کن. بنویس که خدایا خودت قراره این قضیه رو اوکی کنی. خیالت راحته. فقط حس کن که داریش و جایی برای نگرانی نیست.',
  },
] as const;

// PRD Section 3.3: Exact Bad-to-Good Trick Methodology
export const BAD_TO_GOOD_DEFINITION = [
  {
    step: 1,
    title: 'شناسایی درد',
    prompt:
      'دقیقاً چه چیزی داره اذیتت می‌کنه؟ کدوم بخشش حالت رو بد کرده و چرا؟ با جزئیات بنویس.',
  },
  {
    step: 2,
    title: 'ساخت نقطه مقابل',
    prompt:
      'نقطه مقابل چیزی که داره اذیتت می‌کنه چیه؟ دقیقاً اگر چه اتفاقی الان می‌افتاد حالت خوب می‌شد؟ اون رو بساز و تعریف کن.',
  },
  {
    step: 3,
    title: 'آگاهی از تونل واقعیت',
    prompt:
      'یادت بیار: زندگی تماماً تونل‌های واقعیتیه که خودت ساختی. هر زمان اراده کنی می‌تونی هوشیار بشی و از تونل فعلی بیای بیرون. به هر چیزی فکر کنی و حسش کنی، صددرصد اتفاق می‌افته. این آگاهی رو بنویس.',
  },
  {
    step: 4,
    title: 'تجسم و درخواست',
    prompt:
      'اون نقطه مقابلی که ساختی رو تصور کن. از خدا بخواه اون اتفاق بیفته. مطمئن باش خواسته‌ات به جریان افتاده. تونل واقعیت جدید رو ایجاد کن و غرقش شو. بنویس چه حسی داری.',
  },
  {
    step: 5,
    title: 'اتصال به ۵ مرحله',
    prompt:
      'در صورت لزوم، ۵ مرحله حل مسئله رو برای این شرایط جدید به کار ببر. آیا نیاز داری ۵ مرحله رو هم انجام بدی؟',
  },
] as const;
