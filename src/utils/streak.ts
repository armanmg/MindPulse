import { getJalaliInfo } from './jalali';

/**
 * Computes consecutive Shamsi days up to today (or yesterday if today isn't checked off yet).
 */
export function calculateConsecutiveShamsiStreak(
  completedDates: Iterable<string>
): number {
  const dateSet = new Set(completedDates);
  if (dateSet.size === 0) return 0;

  const now = new Date();
  const todayKey = getJalaliInfo(now).dateKey;

  let startOffset = 0;
  if (!dateSet.has(todayKey)) {
    const yesterday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1
    );
    const yesterdayKey = getJalaliInfo(yesterday).dateKey;
    if (!dateSet.has(yesterdayKey)) {
      return 0;
    }
    startOffset = 1;
  }

  let streak = 0;
  for (let offset = startOffset; offset < 730; offset += 1) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset
    );
    const key = getJalaliInfo(d).dateKey;
    if (dateSet.has(key)) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}
