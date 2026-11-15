import {
  MindPulseBackupPayload,
  MindPulseBackupTables,
} from '../db/types';
import { getJalaliInfo } from './jalali';

const REQUIRED_TABLE_KEYS: (keyof MindPulseBackupTables)[] = [
  'mood_entries',
  'cliche_responses',
  'five_step_sessions',
  'bad_to_good_tricks',
  'pain_pleasure_decisions',
  'pain_pleasure_items',
  'polaris_entries',
  'polaris_field_templates',
  'routines',
  'routine_logs',
  'goals',
  'brain_dumps',
  'quick_tasks',
  'settings',
];

export function parseAndValidateBackupJson(
  rawJson: string
): MindPulseBackupPayload {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    throw new Error('متن یا فایل پشتیبان خالی است.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('ساختار فایل JSON معتبر نیست.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('فرمت فایل پشتیبان نامعتبر است.');
  }

  const candidate = parsed as Partial<MindPulseBackupPayload> & {
    tables?: Record<string, unknown>;
  };

  if (!candidate.tables || typeof candidate.tables !== 'object') {
    throw new Error(
      'این فایل متعلق به پشتیبان «نبض ذهن» نیست (بخش tables یافت نشد).'
    );
  }

  const normalizedTables = {} as MindPulseBackupTables;
  for (const key of REQUIRED_TABLE_KEYS) {
    const arr = candidate.tables[key];
    (normalizedTables as unknown as Record<string, unknown[]>)[key] =
      Array.isArray(arr) ? arr : [];
  }

  return {
    app: 'mindpulse',
    app_persian_name: 'نبض ذهن',
    version: typeof candidate.version === 'string' ? candidate.version : '1.0.0',
    exported_at:
      typeof candidate.exported_at === 'string'
        ? candidate.exported_at
        : new Date().toISOString(),
    shamsi_date:
      typeof candidate.shamsi_date === 'string'
        ? candidate.shamsi_date
        : getJalaliInfo(new Date()).dateKey,
    tables: normalizedTables,
  };
}

export function countBackupRecords(payload: MindPulseBackupPayload): number {
  const t = payload.tables;
  return (
    t.mood_entries.length +
    t.cliche_responses.length +
    t.five_step_sessions.length +
    t.bad_to_good_tricks.length +
    t.pain_pleasure_decisions.length +
    t.pain_pleasure_items.length +
    t.polaris_entries.length +
    t.polaris_field_templates.length +
    t.routines.length +
    t.routine_logs.length +
    t.goals.length +
    t.brain_dumps.length +
    t.quick_tasks.length +
    t.settings.length
  );
}
