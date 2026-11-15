import * as jalaali from 'jalaali-js';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

// JS Date.getDay(): 0 = Sunday ... 6 = Saturday
const JS_DAY_TO_PERSIAN_FULL: Record<number, string> = {
  6: 'شنبه',
  0: 'یکشنبه',
  1: 'دوشنبه',
  2: 'سه‌شنبه',
  3: 'چهارشنبه',
  4: 'پنج‌شنبه',
  5: 'جمعه',
};

const JS_DAY_TO_PERSIAN_SHORT: Record<number, string> = {
  6: 'ش',
  0: 'ی',
  1: 'د',
  2: 'س',
  3: 'چ',
  4: 'پ',
  5: 'ج',
};

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (char) => String(PERSIAN_DIGITS.indexOf(char)))
    .replace(/[٠-٩]/g, (char) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)));
}

function pad2(num: number): string {
  return num < 10 ? `0${num}` : String(num);
}

export function parseSafeDate(raw: string): Date {
  if (!raw) return new Date();
  // Normalize SQLite 'YYYY-MM-DD HH:MM:SS' if needed
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)) {
    return new Date(`${raw.replace(' ', 'T')}Z`);
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export interface JalaliDayInfo {
  jy: number;
  jm: number;
  jd: number;
  /** ASCII key for SQLite storage: YYYY/MM/DD (e.g., 1405/08/23) */
  dateKey: string;
  /** Persian formatted slash date: ۱۴۰۵/۰۸/۲۳ */
  persianNumeric: string;
  /** Full readable Persian label: شنبه ۲۳ آبان ۱۴۰۵ */
  fullLabel: string;
  /** Short readable label: ۲۳ آبان */
  shortLabel: string;
  weekdayName: string;
  weekdayShort: string;
  monthName: string;
  isToday: boolean;
}

export function getJalaliInfo(date: Date = new Date()): JalaliDayInfo {
  const { jy, jm, jd } = jalaali.toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  const todayParts = jalaali.toJalaali(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate()
  );
  const isToday =
    jy === todayParts.jy && jm === todayParts.jm && jd === todayParts.jd;

  const dateKey = `${jy}/${pad2(jm)}/${pad2(jd)}`;
  const monthName = JALALI_MONTH_NAMES[jm - 1] ?? '';
  const dayOfWeek = date.getDay();
  const weekdayName = JS_DAY_TO_PERSIAN_FULL[dayOfWeek] ?? '';
  const weekdayShort = JS_DAY_TO_PERSIAN_SHORT[dayOfWeek] ?? '';

  return {
    jy,
    jm,
    jd,
    dateKey,
    persianNumeric: toPersianDigits(dateKey),
    fullLabel: `${weekdayName}، ${toPersianDigits(jd)} ${monthName} ${toPersianDigits(jy)}`,
    shortLabel: `${toPersianDigits(jd)} ${monthName}`,
    weekdayName,
    weekdayShort,
    monthName,
    isToday,
  };
}

export function isoToJalaliKey(isoString: string): string {
  return getJalaliInfo(parseSafeDate(isoString)).dateKey;
}

export function jalaliKeyToReadable(dateKey: string): string {
  const parts = dateKey.split('/').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return toPersianDigits(dateKey);
  }
  const [jy, jm, jd] = parts;
  try {
    const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
    const d = new Date(gy, gm - 1, gd);
    const info = getJalaliInfo(d);
    if (info.isToday) {
      return `امروز (${info.fullLabel})`;
    }
    return info.fullLabel;
  } catch {
    return toPersianDigits(dateKey);
  }
}

export function formatRelativeJalaliDateTime(isoString: string): string {
  const d = parseSafeDate(isoString);
  const info = getJalaliInfo(d);
  const hh = pad2(d.getHours());
  const mm = pad2(d.getMinutes());
  const timePersian = toPersianDigits(`${hh}:${mm}`);

  if (info.isToday) {
    return `امروز · ساعت ${timePersian}`;
  }

  const now = new Date();
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  );
  const yInfo = getJalaliInfo(yesterday);
  if (info.dateKey === yInfo.dateKey) {
    return `دیروز · ساعت ${timePersian}`;
  }

  return `${info.weekdayName} ${info.shortLabel} · ساعت ${timePersian}`;
}

/**
 * Returns the last 7 days (oldest to today) for the 7-day dashboard strip.
 */
export function getLast7DaysJalali(): JalaliDayInfo[] {
  const days: JalaliDayInfo[] = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push(getJalaliInfo(d));
  }
  return days;
}

export function getTimeGreeting(date: Date = new Date()): {
  greeting: string;
  emoji: string;
  subtitle: string;
} {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) {
    return {
      greeting: 'صبح بخیر',
      emoji: '☀️',
      subtitle: 'امروزت رو با آرامش و تمرکز شروع کن',
    };
  }
  if (hour >= 11 && hour < 16) {
    return {
      greeting: 'ظهر بخیر',
      emoji: '🌤️',
      subtitle: 'یه نفس عمیق بکش و به نبض ذهنت گوش بده',
    };
  }
  if (hour >= 16 && hour < 20) {
    return {
      greeting: 'عصر بخیر',
      emoji: '🌇',
      subtitle: 'چند لحظه مکث برای بازنگری انرژی امروزت',
    };
  }
  return {
    greeting: 'شب بخیر',
    emoji: '🌙',
    subtitle: 'ذهنت رو سبک کن و با آرامش به پایان روز برس',
  };
}
