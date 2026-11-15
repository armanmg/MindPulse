import * as SQLite from 'expo-sqlite';
import { getJalaliInfo } from '../utils/jalali';
import { calculateConsecutiveShamsiStreak } from '../utils/streak';
import {
  AddGoalInput,
  AddMoodInput,
  AddRoutineInput,
  DatabaseEngine,
  PolarisTemplateInput,
  RoutineStreaks,
  SaveBadToGoodInput,
  SaveBrainDumpInput,
  SaveFiveStepInput,
  SavePainPleasureInput,
  UpdateGoalInput,
  UpdateRoutineInput,
  UpsertPolarisInput,
} from './interface';
import { DATABASE_NAME, SCHEMA_SQL, TABLE_METADATA } from './schema';
import {
  DEFAULT_CLICHE_RESPONSES,
  DEFAULT_POLARIS_TEMPLATES,
  DEFAULT_SETTINGS,
} from './seed';
import {
  BackupRestoreMode,
  BadToGoodTrick,
  BrainDump,
  ClicheResponse,
  DatabaseDiagnostics,
  DayPeriodType,
  FiveStepSession,
  GoalItem,
  GoalStatus,
  MindPulseBackupPayload,
  MoodEntry,
  MoodType,
  PainPleasureDecision,
  PainPleasureDecisionDetail,
  PainPleasureDecisionSummary,
  PainPleasureItem,
  PolarisEntry,
  PolarisFieldTemplate,
  QuickTask,
  QuickTaskStatus,
  RoutineItem,
  RoutineLog,
  SettingRow,
  TableCountInfo,
  TaskPriority,
} from './types';

function nextGoalStatus(current: GoalStatus): GoalStatus {
  if (current === 'todo') return 'in_progress';
  if (current === 'in_progress') return 'done';
  return 'todo';
}

class NativeSQLiteEngine implements DatabaseEngine {
  private db: SQLite.SQLiteDatabase | null = null;

  private async ensureDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.db) {
      this.db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await this.db.execAsync('PRAGMA foreign_keys = ON;');
    }
    return this.db;
  }

  async init(): Promise<void> {
    const db = await this.ensureDb();
    await db.execAsync(SCHEMA_SQL);

    const clicheRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM cliche_responses'
    );
    if (!clicheRow || clicheRow.count === 0) {
      await db.withTransactionAsync(async () => {
        for (const item of DEFAULT_CLICHE_RESPONSES) {
          await db.runAsync(
            'INSERT INTO cliche_responses (mood, text, is_default, sort_order) VALUES (?, ?, ?, ?)',
            [item.mood, item.text, item.is_default, item.sort_order]
          );
        }
      });
    }

    const polarisRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM polaris_field_templates'
    );
    if (!polarisRow || polarisRow.count === 0) {
      await db.withTransactionAsync(async () => {
        for (const tpl of DEFAULT_POLARIS_TEMPLATES) {
          await db.runAsync(
            'INSERT INTO polaris_field_templates (type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
            [tpl.type, tpl.question, tpl.placeholder, tpl.sort_order, tpl.is_active]
          );
        }
      });
    }

    await db.withTransactionAsync(async () => {
      for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        await db.runAsync(
          'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
          [key, value]
        );
      }
    });
  }

  async getDiagnostics(): Promise<DatabaseDiagnostics> {
    const db = await this.ensureDb();
    const tables: TableCountInfo[] = [];

    for (const meta of TABLE_METADATA) {
      const row = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${meta.name}`
      );
      tables.push({
        name: meta.name,
        persianTitle: meta.persianTitle,
        count: row?.count ?? 0,
      });
    }

    const settings = await this.getSettings();
    const clicheCount =
      tables.find((t) => t.name === 'cliche_responses')?.count ?? 0;
    const polarisTemplateCount =
      tables.find((t) => t.name === 'polaris_field_templates')?.count ?? 0;

    return {
      engineName: 'SQLite لوکال اندروید (expo-sqlite)',
      isNativeSQLite: true,
      totalTables: tables.length,
      tables,
      clicheCount,
      polarisTemplateCount,
      settings,
    };
  }

  // --- Phase 2: Mood Entries ---

  async getRecentMoodEntries(daysLimit = 7): Promise<MoodEntry[]> {
    const db = await this.ensureDb();
    const startOfWindow = new Date();
    startOfWindow.setHours(0, 0, 0, 0);
    startOfWindow.setDate(startOfWindow.getDate() - (daysLimit - 1));
    const cutoffIso = startOfWindow.toISOString();

    return db.getAllAsync<MoodEntry>(
      `SELECT * FROM mood_entries
       WHERE created_at >= ?
       ORDER BY created_at DESC, id DESC`,
      [cutoffIso]
    );
  }

  async addMoodEntry(input: AddMoodInput): Promise<MoodEntry> {
    const db = await this.ensureDb();
    const nowIso = new Date().toISOString();
    const reason = input.reason?.trim() ? input.reason.trim() : null;
    const selectedCliche = input.selected_cliche?.trim()
      ? input.selected_cliche.trim()
      : null;

    const result = await db.runAsync(
      'INSERT INTO mood_entries (mood, reason, selected_cliche, created_at) VALUES (?, ?, ?, ?)',
      [input.mood, reason, selectedCliche, nowIso]
    );

    return {
      id: Number(result.lastInsertRowId),
      mood: input.mood,
      reason,
      selected_cliche: selectedCliche,
      created_at: nowIso,
    };
  }

  async deleteMoodEntry(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM mood_entries WHERE id = ?', [id]);
  }

  // --- Phase 2: Cliche Responses ---

  async getClicheResponses(mood?: MoodType): Promise<ClicheResponse[]> {
    const db = await this.ensureDb();
    if (mood) {
      return db.getAllAsync<ClicheResponse>(
        'SELECT * FROM cliche_responses WHERE mood = ? ORDER BY sort_order ASC, id ASC',
        [mood]
      );
    }
    return db.getAllAsync<ClicheResponse>(
      'SELECT * FROM cliche_responses ORDER BY mood ASC, sort_order ASC, id ASC'
    );
  }

  async addClicheResponse(
    mood: MoodType,
    text: string
  ): Promise<ClicheResponse> {
    const db = await this.ensureDb();
    const trimmed = text.trim();
    const maxRow = await db.getFirstAsync<{ maxOrder: number | null }>(
      'SELECT MAX(sort_order) as maxOrder FROM cliche_responses WHERE mood = ?',
      [mood]
    );
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const res = await db.runAsync(
      'INSERT INTO cliche_responses (mood, text, is_default, sort_order) VALUES (?, ?, 0, ?)',
      [mood, trimmed, nextOrder]
    );

    return {
      id: Number(res.lastInsertRowId),
      mood,
      text: trimmed,
      is_default: 0,
      sort_order: nextOrder,
    };
  }

  async updateClicheResponse(id: number, text: string): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('UPDATE cliche_responses SET text = ? WHERE id = ?', [
      text.trim(),
      id,
    ]);
  }

  async deleteClicheResponse(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM cliche_responses WHERE id = ?', [id]);
  }

  async resetDefaultClichesForMood(mood: MoodType): Promise<void> {
    const db = await this.ensureDb();
    const defaults = DEFAULT_CLICHE_RESPONSES.filter((c) => c.mood === mood);
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM cliche_responses WHERE mood = ?', [mood]);
      for (const item of defaults) {
        await db.runAsync(
          'INSERT INTO cliche_responses (mood, text, is_default, sort_order) VALUES (?, ?, 1, ?)',
          [item.mood, item.text, item.sort_order]
        );
      }
    });
  }

  // --- Phase 3: Five Steps ---

  async getFiveStepSessions(): Promise<FiveStepSession[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<FiveStepSession>(
      'SELECT * FROM five_step_sessions ORDER BY created_at DESC, id DESC'
    );
  }

  async getFiveStepSessionById(id: number): Promise<FiveStepSession | null> {
    const db = await this.ensureDb();
    return db.getFirstAsync<FiveStepSession>(
      'SELECT * FROM five_step_sessions WHERE id = ?',
      [id]
    );
  }

  async saveFiveStepSession(
    input: SaveFiveStepInput
  ): Promise<FiveStepSession> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const s1 = input.step1_answer.trim();
    const s2 = input.step2_answer.trim();
    const s3 = input.step3_answer.trim();
    const s4 = input.step4_answer.trim();
    const s5 = input.step5_answer.trim();

    if (input.id) {
      await db.runAsync(
        `UPDATE five_step_sessions
         SET title = ?, step1_answer = ?, step2_answer = ?, step3_answer = ?, step4_answer = ?, step5_answer = ?, status = 'completed'
         WHERE id = ?`,
        [title, s1, s2, s3, s4, s5, input.id]
      );
      const updated = await this.getFiveStepSessionById(input.id);
      if (updated) return updated;
    }

    const nowIso = new Date().toISOString();
    let createdId = 0;

    await db.withTransactionAsync(async () => {
      const res = await db.runAsync(
        `INSERT INTO five_step_sessions
         (title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'completed', ?)`,
        [title, s1, s2, s3, s4, s5, nowIso]
      );
      createdId = Number(res.lastInsertRowId);

      if (input.linkToBadToGoodId) {
        await db.runAsync(
          'UPDATE bad_to_good_tricks SET linked_five_step_id = ?, needs_five_steps = 1 WHERE id = ?',
          [createdId, input.linkToBadToGoodId]
        );
      }
    });

    return {
      id: createdId,
      title,
      step1_answer: s1,
      step2_answer: s2,
      step3_answer: s3,
      step4_answer: s4,
      step5_answer: s5,
      status: 'completed',
      created_at: nowIso,
    };
  }

  async deleteFiveStepSession(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM five_step_sessions WHERE id = ?', [id]);
  }

  // --- Phase 3: Bad-to-Good Tricks ---

  async getBadToGoodTricks(): Promise<BadToGoodTrick[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<BadToGoodTrick>(
      'SELECT * FROM bad_to_good_tricks ORDER BY created_at DESC, id DESC'
    );
  }

  async getBadToGoodTrickById(id: number): Promise<BadToGoodTrick | null> {
    const db = await this.ensureDb();
    return db.getFirstAsync<BadToGoodTrick>(
      'SELECT * FROM bad_to_good_tricks WHERE id = ?',
      [id]
    );
  }

  async saveBadToGoodTrick(input: SaveBadToGoodInput): Promise<BadToGoodTrick> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const s1 = input.step1_answer.trim();
    const s2 = input.step2_answer.trim();
    const s3 = input.step3_answer.trim();
    const s4 = input.step4_answer.trim();
    const s5 = input.step5_answer.trim();
    const needs5 = input.needs_five_steps ? 1 : 0;

    if (input.id) {
      await db.runAsync(
        `UPDATE bad_to_good_tricks
         SET title = ?, step1_answer = ?, step2_answer = ?, step3_answer = ?, step4_answer = ?, step5_answer = ?, needs_five_steps = ?
         WHERE id = ?`,
        [title, s1, s2, s3, s4, s5, needs5, input.id]
      );
      const updated = await this.getBadToGoodTrickById(input.id);
      if (updated) return updated;
    }

    const nowIso = new Date().toISOString();
    const linkedId = input.linked_five_step_id ?? null;
    const res = await db.runAsync(
      `INSERT INTO bad_to_good_tricks
       (title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, needs_five_steps, linked_five_step_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, s1, s2, s3, s4, s5, needs5, linkedId, nowIso]
    );

    return {
      id: Number(res.lastInsertRowId),
      title,
      step1_answer: s1,
      step2_answer: s2,
      step3_answer: s3,
      step4_answer: s4,
      step5_answer: s5,
      needs_five_steps: needs5,
      linked_five_step_id: linkedId,
      created_at: nowIso,
    };
  }

  async deleteBadToGoodTrick(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM bad_to_good_tricks WHERE id = ?', [id]);
  }

  // --- Phase 3: Pain-Pleasure Lever ---

  async getPainPleasureDecisions(): Promise<PainPleasureDecisionSummary[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<PainPleasureDecisionSummary>(
      `SELECT d.*,
        (SELECT COUNT(*) FROM pain_pleasure_items p WHERE p.decision_id = d.id AND p.type = 'pleasure') as pleasureCount,
        (SELECT COUNT(*) FROM pain_pleasure_items p WHERE p.decision_id = d.id AND p.type = 'pain') as painCount
       FROM pain_pleasure_decisions d
       ORDER BY d.updated_at DESC, d.id DESC`
    );
  }

  async getPainPleasureDecisionDetail(
    id: number
  ): Promise<PainPleasureDecisionDetail | null> {
    const db = await this.ensureDb();
    const decision = await db.getFirstAsync<PainPleasureDecision>(
      'SELECT * FROM pain_pleasure_decisions WHERE id = ?',
      [id]
    );
    if (!decision) return null;

    const items = await db.getAllAsync<PainPleasureItem>(
      'SELECT * FROM pain_pleasure_items WHERE decision_id = ? ORDER BY sort_order ASC, id ASC',
      [id]
    );

    return {
      decision,
      pleasureItems: items.filter((i) => i.type === 'pleasure'),
      painItems: items.filter((i) => i.type === 'pain'),
    };
  }

  async savePainPleasureDecision(
    input: SavePainPleasureInput
  ): Promise<PainPleasureDecisionDetail> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const nowIso = new Date().toISOString();
    const cleanedPleasures = input.pleasureContents
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    const cleanedPains = input.painContents
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    let decisionId = input.id ?? 0;

    await db.withTransactionAsync(async () => {
      if (input.id) {
        await db.runAsync(
          'UPDATE pain_pleasure_decisions SET title = ?, updated_at = ? WHERE id = ?',
          [title, nowIso, input.id]
        );
        await db.runAsync(
          'DELETE FROM pain_pleasure_items WHERE decision_id = ?',
          [input.id]
        );
      } else {
        const res = await db.runAsync(
          'INSERT INTO pain_pleasure_decisions (title, created_at, updated_at) VALUES (?, ?, ?)',
          [title, nowIso, nowIso]
        );
        decisionId = Number(res.lastInsertRowId);
      }

      for (let i = 0; i < cleanedPleasures.length; i += 1) {
        await db.runAsync(
          'INSERT INTO pain_pleasure_items (decision_id, type, sort_order, content) VALUES (?, ?, ?, ?)',
          [decisionId, 'pleasure', i + 1, cleanedPleasures[i]]
        );
      }

      for (let i = 0; i < cleanedPains.length; i += 1) {
        await db.runAsync(
          'INSERT INTO pain_pleasure_items (decision_id, type, sort_order, content) VALUES (?, ?, ?, ?)',
          [decisionId, 'pain', i + 1, cleanedPains[i]]
        );
      }
    });

    const detail = await this.getPainPleasureDecisionDetail(decisionId);
    if (!detail) {
      throw new Error('خطا در ذخیره تصمیم رنج و لذت');
    }
    return detail;
  }

  async deletePainPleasureDecision(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM pain_pleasure_decisions WHERE id = ?', [id]);
  }

  // --- Phase 4: Polaris ---

  async getPolarisEntries(): Promise<PolarisEntry[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<PolarisEntry>(
      'SELECT * FROM polaris_entries ORDER BY date DESC, type ASC, id DESC'
    );
  }

  async upsertPolarisEntry(input: UpsertPolarisInput): Promise<PolarisEntry> {
    const db = await this.ensureDb();
    const nowIso = new Date().toISOString();
    const serialized = JSON.stringify(
      input.answers.map((a) => ({
        question: a.question.trim(),
        answer: a.answer.trim(),
      }))
    );

    await db.runAsync(
      `INSERT INTO polaris_entries (type, date, fields_data, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(type, date) DO UPDATE SET
         fields_data = excluded.fields_data,
         updated_at = excluded.updated_at`,
      [input.type, input.date, serialized, nowIso, nowIso]
    );

    const row = await db.getFirstAsync<PolarisEntry>(
      'SELECT * FROM polaris_entries WHERE type = ? AND date = ?',
      [input.type, input.date]
    );
    if (!row) {
      throw new Error('خطا در ذخیره قطب‌نمای پولاریس');
    }
    return row;
  }

  async deletePolarisEntry(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM polaris_entries WHERE id = ?', [id]);
  }

  async getPolarisTemplates(
    type?: DayPeriodType
  ): Promise<PolarisFieldTemplate[]> {
    const db = await this.ensureDb();
    if (type) {
      return db.getAllAsync<PolarisFieldTemplate>(
        'SELECT * FROM polaris_field_templates WHERE type = ? AND is_active = 1 ORDER BY sort_order ASC, id ASC',
        [type]
      );
    }
    return db.getAllAsync<PolarisFieldTemplate>(
      'SELECT * FROM polaris_field_templates WHERE is_active = 1 ORDER BY type ASC, sort_order ASC, id ASC'
    );
  }

  async addPolarisTemplate(
    input: PolarisTemplateInput
  ): Promise<PolarisFieldTemplate> {
    const db = await this.ensureDb();
    const q = input.question.trim();
    const ph = input.placeholder?.trim() ? input.placeholder.trim() : null;
    const maxRow = await db.getFirstAsync<{ maxOrder: number | null }>(
      'SELECT MAX(sort_order) as maxOrder FROM polaris_field_templates WHERE type = ? AND is_active = 1',
      [input.type]
    );
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const res = await db.runAsync(
      'INSERT INTO polaris_field_templates (type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, 1)',
      [input.type, q, ph, nextOrder]
    );

    return {
      id: Number(res.lastInsertRowId),
      type: input.type,
      question: q,
      placeholder: ph,
      sort_order: nextOrder,
      is_active: 1,
    };
  }

  async updatePolarisTemplate(
    id: number,
    question: string,
    placeholder?: string | null
  ): Promise<void> {
    const db = await this.ensureDb();
    const ph = placeholder?.trim() ? placeholder.trim() : null;
    await db.runAsync(
      'UPDATE polaris_field_templates SET question = ?, placeholder = ? WHERE id = ?',
      [question.trim(), ph, id]
    );
  }

  async deletePolarisTemplate(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM polaris_field_templates WHERE id = ?', [id]);
  }

  async movePolarisTemplate(
    id: number,
    direction: 'up' | 'down'
  ): Promise<void> {
    const db = await this.ensureDb();
    const target = await db.getFirstAsync<PolarisFieldTemplate>(
      'SELECT * FROM polaris_field_templates WHERE id = ?',
      [id]
    );
    if (!target) return;

    const list = await this.getPolarisTemplates(target.type);
    const idx = list.findIndex((i) => i.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;

    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    await db.withTransactionAsync(async () => {
      for (let i = 0; i < reordered.length; i += 1) {
        await db.runAsync(
          'UPDATE polaris_field_templates SET sort_order = ? WHERE id = ?',
          [i + 1, reordered[i].id]
        );
      }
    });
  }

  async resetDefaultPolarisTemplates(type: DayPeriodType): Promise<void> {
    const db = await this.ensureDb();
    const defaults = DEFAULT_POLARIS_TEMPLATES.filter((t) => t.type === type);
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM polaris_field_templates WHERE type = ?', [
        type,
      ]);
      for (const tpl of defaults) {
        await db.runAsync(
          'INSERT INTO polaris_field_templates (type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, 1)',
          [tpl.type, tpl.question, tpl.placeholder, tpl.sort_order]
        );
      }
    });
  }

  // --- Phase 5: Routines, Logs & Streaks ---

  async getRoutines(type?: DayPeriodType): Promise<RoutineItem[]> {
    const db = await this.ensureDb();
    if (type) {
      return db.getAllAsync<RoutineItem>(
        'SELECT * FROM routines WHERE type = ? ORDER BY sort_order ASC, id ASC',
        [type]
      );
    }
    return db.getAllAsync<RoutineItem>(
      'SELECT * FROM routines ORDER BY type ASC, sort_order ASC, id ASC'
    );
  }

  async addRoutineItem(input: AddRoutineInput): Promise<RoutineItem> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const desc = input.description?.trim() ? input.description.trim() : null;
    const audio = input.audio_file_path?.trim()
      ? input.audio_file_path.trim()
      : null;
    const nowIso = new Date().toISOString();

    const maxRow = await db.getFirstAsync<{ maxOrder: number | null }>(
      'SELECT MAX(sort_order) as maxOrder FROM routines WHERE type = ?',
      [input.type]
    );
    const nextOrder = (maxRow?.maxOrder ?? 0) + 1;

    const res = await db.runAsync(
      'INSERT INTO routines (type, title, description, audio_file_path, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [input.type, title, desc, audio, nextOrder, nowIso]
    );

    return {
      id: Number(res.lastInsertRowId),
      type: input.type,
      title,
      description: desc,
      audio_file_path: audio,
      sort_order: nextOrder,
      created_at: nowIso,
    };
  }

  async updateRoutineItem(
    id: number,
    input: UpdateRoutineInput
  ): Promise<void> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const desc = input.description?.trim() ? input.description.trim() : null;
    const audio = input.audio_file_path?.trim()
      ? input.audio_file_path.trim()
      : null;

    await db.runAsync(
      'UPDATE routines SET title = ?, description = ?, audio_file_path = ? WHERE id = ?',
      [title, desc, audio, id]
    );
  }

  async deleteRoutineItem(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM routines WHERE id = ?', [id]);
  }

  async moveRoutineItem(
    id: number,
    direction: 'up' | 'down'
  ): Promise<void> {
    const db = await this.ensureDb();
    const target = await db.getFirstAsync<RoutineItem>(
      'SELECT * FROM routines WHERE id = ?',
      [id]
    );
    if (!target) return;

    const list = await this.getRoutines(target.type);
    const idx = list.findIndex((i) => i.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;

    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    await db.withTransactionAsync(async () => {
      for (let i = 0; i < reordered.length; i += 1) {
        await db.runAsync('UPDATE routines SET sort_order = ? WHERE id = ?', [
          i + 1,
          reordered[i].id,
        ]);
      }
    });
  }

  async getRoutineLogsByDate(shamsiDate: string): Promise<RoutineLog[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<RoutineLog>(
      'SELECT * FROM routine_logs WHERE date = ?',
      [shamsiDate]
    );
  }

  async toggleRoutineCompletion(
    routineId: number,
    shamsiDate: string
  ): Promise<boolean> {
    const db = await this.ensureDb();
    const existing = await db.getFirstAsync<RoutineLog>(
      'SELECT * FROM routine_logs WHERE routine_id = ? AND date = ?',
      [routineId, shamsiDate]
    );

    const nowIso = new Date().toISOString();
    if (!existing) {
      await db.runAsync(
        'INSERT INTO routine_logs (routine_id, date, is_completed, completed_at) VALUES (?, ?, 1, ?)',
        [routineId, shamsiDate, nowIso]
      );
      return true;
    }

    const nextCompleted = existing.is_completed === 1 ? 0 : 1;
    await db.runAsync(
      'UPDATE routine_logs SET is_completed = ?, completed_at = ? WHERE id = ?',
      [nextCompleted, nextCompleted === 1 ? nowIso : null, existing.id]
    );
    return nextCompleted === 1;
  }

  async getRoutineStreaks(): Promise<RoutineStreaks> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{ date: string; type: DayPeriodType }>(
      `SELECT DISTINCT l.date as date, r.type as type
       FROM routine_logs l
       INNER JOIN routines r ON r.id = l.routine_id
       WHERE l.is_completed = 1`
    );

    const allDates = rows.map((r) => r.date);
    const morningDates = rows
      .filter((r) => r.type === 'morning')
      .map((r) => r.date);
    const nightDates = rows
      .filter((r) => r.type === 'night')
      .map((r) => r.date);

    return {
      overall: calculateConsecutiveShamsiStreak(allDates),
      morning: calculateConsecutiveShamsiStreak(morningDates),
      night: calculateConsecutiveShamsiStreak(nightDates),
    };
  }

  // --- Phase 6: Goals, Brain Dump & Quick Tasks ---

  async getGoals(): Promise<GoalItem[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<GoalItem>(
      `SELECT * FROM goals
       ORDER BY
         CASE status WHEN 'in_progress' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END ASC,
         updated_at DESC,
         id DESC`
    );
  }

  async addGoal(input: AddGoalInput): Promise<GoalItem> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const desc = input.description?.trim() ? input.description.trim() : null;
    const parentId = input.parent_goal_id ?? null;
    const targetDate = input.target_date?.trim()
      ? input.target_date.trim()
      : null;
    const nowIso = new Date().toISOString();

    const res = await db.runAsync(
      `INSERT INTO goals (title, description, level, parent_goal_id, status, target_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'todo', ?, ?, ?)`,
      [title, desc, input.level, parentId, targetDate, nowIso, nowIso]
    );

    return {
      id: Number(res.lastInsertRowId),
      title,
      description: desc,
      level: input.level,
      parent_goal_id: parentId,
      status: 'todo',
      target_date: targetDate,
      created_at: nowIso,
      updated_at: nowIso,
    };
  }

  async updateGoal(id: number, input: UpdateGoalInput): Promise<void> {
    const db = await this.ensureDb();
    const title = input.title.trim();
    const desc = input.description?.trim() ? input.description.trim() : null;
    const parentId = input.parent_goal_id ?? null;
    const targetDate = input.target_date?.trim()
      ? input.target_date.trim()
      : null;
    const nowIso = new Date().toISOString();

    await db.runAsync(
      `UPDATE goals
       SET title = ?, description = ?, parent_goal_id = ?, target_date = ?, updated_at = ?
       WHERE id = ?`,
      [title, desc, parentId, targetDate, nowIso, id]
    );
  }

  async setGoalStatus(id: number, status: GoalStatus): Promise<void> {
    const db = await this.ensureDb();
    const nowIso = new Date().toISOString();
    await db.runAsync(
      'UPDATE goals SET status = ?, updated_at = ? WHERE id = ?',
      [status, nowIso, id]
    );
  }

  async cycleGoalStatus(id: number): Promise<GoalStatus> {
    const db = await this.ensureDb();
    const existing = await db.getFirstAsync<{ status: GoalStatus }>(
      'SELECT status FROM goals WHERE id = ?',
      [id]
    );
    const next = nextGoalStatus(existing?.status ?? 'todo');
    await this.setGoalStatus(id, next);
    return next;
  }

  async deleteGoal(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
  }

  async getBrainDumps(): Promise<BrainDump[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<BrainDump>(
      'SELECT * FROM brain_dumps ORDER BY updated_at DESC, id DESC'
    );
  }

  async saveBrainDump(input: SaveBrainDumpInput): Promise<BrainDump> {
    const db = await this.ensureDb();
    const content = input.content.trim();
    const nowIso = new Date().toISOString();

    if (input.id) {
      await db.runAsync(
        'UPDATE brain_dumps SET content = ?, updated_at = ? WHERE id = ?',
        [content, nowIso, input.id]
      );
      const updated = await db.getFirstAsync<BrainDump>(
        'SELECT * FROM brain_dumps WHERE id = ?',
        [input.id]
      );
      if (updated) return updated;
    }

    const res = await db.runAsync(
      'INSERT INTO brain_dumps (content, created_at, updated_at) VALUES (?, ?, ?)',
      [content, nowIso, nowIso]
    );

    return {
      id: Number(res.lastInsertRowId),
      content,
      created_at: nowIso,
      updated_at: nowIso,
    };
  }

  async deleteBrainDump(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM brain_dumps WHERE id = ?', [id]);
  }

  async getQuickTasks(): Promise<QuickTask[]> {
    const db = await this.ensureDb();
    return db.getAllAsync<QuickTask>(
      `SELECT * FROM quick_tasks
       ORDER BY
         CASE status WHEN 'todo' THEN 0 ELSE 1 END ASC,
         CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END ASC,
         created_at DESC,
         id DESC`
    );
  }

  async addQuickTask(
    title: string,
    priority: TaskPriority
  ): Promise<QuickTask> {
    const db = await this.ensureDb();
    const trimmed = title.trim();
    const nowIso = new Date().toISOString();
    const res = await db.runAsync(
      `INSERT INTO quick_tasks (title, priority, status, created_at)
       VALUES (?, ?, 'todo', ?)`,
      [trimmed, priority, nowIso]
    );

    return {
      id: Number(res.lastInsertRowId),
      title: trimmed,
      priority,
      status: 'todo',
      created_at: nowIso,
    };
  }

  async updateQuickTask(
    id: number,
    title: string,
    priority: TaskPriority
  ): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync(
      'UPDATE quick_tasks SET title = ?, priority = ? WHERE id = ?',
      [title.trim(), priority, id]
    );
  }

  async toggleQuickTask(id: number): Promise<QuickTaskStatus> {
    const db = await this.ensureDb();
    const existing = await db.getFirstAsync<{ status: QuickTaskStatus }>(
      'SELECT status FROM quick_tasks WHERE id = ?',
      [id]
    );
    const next: QuickTaskStatus = existing?.status === 'done' ? 'todo' : 'done';
    await db.runAsync('UPDATE quick_tasks SET status = ? WHERE id = ?', [
      next,
      id,
    ]);
    return next;
  }

  async deleteQuickTask(id: number): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM quick_tasks WHERE id = ?', [id]);
  }

  // --- Settings ---

  async getSettings(): Promise<Record<string, string>> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<SettingRow>(
      'SELECT key, value, updated_at FROM settings'
    );
    const map: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  }

  async setSetting(key: string, value: string): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
      [key, value]
    );
  }

  // --- Phase 7: Full Local JSON Export & Import ---

  async exportFullBackup(): Promise<MindPulseBackupPayload> {
    const db = await this.ensureDb();
    const [
      mood_entries,
      cliche_responses,
      five_step_sessions,
      bad_to_good_tricks,
      pain_pleasure_decisions,
      pain_pleasure_items,
      polaris_entries,
      polaris_field_templates,
      routines,
      routine_logs,
      goals,
      brain_dumps,
      quick_tasks,
      settings,
    ] = await Promise.all([
      db.getAllAsync<MoodEntry>('SELECT * FROM mood_entries ORDER BY id ASC'),
      db.getAllAsync<ClicheResponse>(
        'SELECT * FROM cliche_responses ORDER BY id ASC'
      ),
      db.getAllAsync<FiveStepSession>(
        'SELECT * FROM five_step_sessions ORDER BY id ASC'
      ),
      db.getAllAsync<BadToGoodTrick>(
        'SELECT * FROM bad_to_good_tricks ORDER BY id ASC'
      ),
      db.getAllAsync<PainPleasureDecision>(
        'SELECT * FROM pain_pleasure_decisions ORDER BY id ASC'
      ),
      db.getAllAsync<PainPleasureItem>(
        'SELECT * FROM pain_pleasure_items ORDER BY id ASC'
      ),
      db.getAllAsync<PolarisEntry>(
        'SELECT * FROM polaris_entries ORDER BY id ASC'
      ),
      db.getAllAsync<PolarisFieldTemplate>(
        'SELECT * FROM polaris_field_templates ORDER BY id ASC'
      ),
      db.getAllAsync<RoutineItem>('SELECT * FROM routines ORDER BY id ASC'),
      db.getAllAsync<RoutineLog>('SELECT * FROM routine_logs ORDER BY id ASC'),
      db.getAllAsync<GoalItem>('SELECT * FROM goals ORDER BY id ASC'),
      db.getAllAsync<BrainDump>('SELECT * FROM brain_dumps ORDER BY id ASC'),
      db.getAllAsync<QuickTask>('SELECT * FROM quick_tasks ORDER BY id ASC'),
      db.getAllAsync<SettingRow>('SELECT * FROM settings ORDER BY key ASC'),
    ]);

    return {
      app: 'mindpulse',
      app_persian_name: 'نبض ذهن',
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      shamsi_date: getJalaliInfo(new Date()).dateKey,
      tables: {
        mood_entries,
        cliche_responses,
        five_step_sessions,
        bad_to_good_tricks,
        pain_pleasure_decisions,
        pain_pleasure_items,
        polaris_entries,
        polaris_field_templates,
        routines,
        routine_logs,
        goals,
        brain_dumps,
        quick_tasks,
        settings,
      },
    };
  }

  async importFullBackup(
    payload: MindPulseBackupPayload,
    mode: BackupRestoreMode
  ): Promise<{ importedRecords: number }> {
    const db = await this.ensureDb();
    const t = payload.tables;
    let importedRecords = 0;

    if (mode === 'replace') {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM routine_logs');
        await db.runAsync('DELETE FROM routines');
        await db.runAsync('DELETE FROM pain_pleasure_items');
        await db.runAsync('DELETE FROM pain_pleasure_decisions');
        await db.runAsync('DELETE FROM bad_to_good_tricks');
        await db.runAsync('DELETE FROM five_step_sessions');
        await db.runAsync('UPDATE goals SET parent_goal_id = NULL');
        await db.runAsync('DELETE FROM goals');
        await db.runAsync('DELETE FROM mood_entries');
        await db.runAsync('DELETE FROM cliche_responses');
        await db.runAsync('DELETE FROM polaris_entries');
        await db.runAsync('DELETE FROM polaris_field_templates');
        await db.runAsync('DELETE FROM brain_dumps');
        await db.runAsync('DELETE FROM quick_tasks');
        await db.runAsync('DELETE FROM settings');

        for (const m of t.mood_entries) {
          await db.runAsync(
            'INSERT INTO mood_entries (id, mood, reason, selected_cliche, created_at) VALUES (?, ?, ?, ?, ?)',
            [m.id, m.mood, m.reason ?? null, m.selected_cliche ?? null, m.created_at]
          );
          importedRecords += 1;
        }

        const clichesToInsert =
          t.cliche_responses.length > 0 ? t.cliche_responses : [];
        for (const c of clichesToInsert) {
          await db.runAsync(
            'INSERT INTO cliche_responses (id, mood, text, is_default, sort_order) VALUES (?, ?, ?, ?, ?)',
            [c.id, c.mood, c.text, c.is_default ?? 0, c.sort_order ?? 0]
          );
          importedRecords += 1;
        }
        if (clichesToInsert.length === 0) {
          for (const item of DEFAULT_CLICHE_RESPONSES) {
            await db.runAsync(
              'INSERT INTO cliche_responses (mood, text, is_default, sort_order) VALUES (?, ?, ?, ?)',
              [item.mood, item.text, item.is_default, item.sort_order]
            );
          }
        }

        const fiveStepIds = new Set<number>();
        for (const s of t.five_step_sessions) {
          await db.runAsync(
            `INSERT INTO five_step_sessions (id, title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              s.id,
              s.title,
              s.step1_answer,
              s.step2_answer,
              s.step3_answer,
              s.step4_answer,
              s.step5_answer,
              s.status ?? 'completed',
              s.created_at,
            ]
          );
          fiveStepIds.add(s.id);
          importedRecords += 1;
        }

        for (const b of t.bad_to_good_tricks) {
          const linked =
            b.linked_five_step_id && fiveStepIds.has(b.linked_five_step_id)
              ? b.linked_five_step_id
              : null;
          await db.runAsync(
            `INSERT INTO bad_to_good_tricks (id, title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, needs_five_steps, linked_five_step_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              b.id,
              b.title,
              b.step1_answer,
              b.step2_answer,
              b.step3_answer,
              b.step4_answer,
              b.step5_answer,
              b.needs_five_steps ?? 0,
              linked,
              b.created_at,
            ]
          );
          importedRecords += 1;
        }

        const decisionIds = new Set<number>();
        for (const d of t.pain_pleasure_decisions) {
          await db.runAsync(
            'INSERT INTO pain_pleasure_decisions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
            [d.id, d.title, d.created_at, d.updated_at]
          );
          decisionIds.add(d.id);
          importedRecords += 1;
        }

        for (const p of t.pain_pleasure_items) {
          if (!decisionIds.has(p.decision_id)) continue;
          await db.runAsync(
            'INSERT INTO pain_pleasure_items (id, decision_id, type, sort_order, content) VALUES (?, ?, ?, ?, ?)',
            [p.id, p.decision_id, p.type, p.sort_order ?? 1, p.content]
          );
          importedRecords += 1;
        }

        for (const pe of t.polaris_entries) {
          await db.runAsync(
            'INSERT OR REPLACE INTO polaris_entries (id, type, date, fields_data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
            [pe.id, pe.type, pe.date, pe.fields_data, pe.created_at, pe.updated_at]
          );
          importedRecords += 1;
        }

        if (t.polaris_field_templates.length > 0) {
          for (const pt of t.polaris_field_templates) {
            await db.runAsync(
              'INSERT INTO polaris_field_templates (id, type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
              [
                pt.id,
                pt.type,
                pt.question,
                pt.placeholder ?? null,
                pt.sort_order ?? 1,
                pt.is_active ?? 1,
              ]
            );
            importedRecords += 1;
          }
        } else {
          for (const tpl of DEFAULT_POLARIS_TEMPLATES) {
            await db.runAsync(
              'INSERT INTO polaris_field_templates (type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
              [tpl.type, tpl.question, tpl.placeholder, tpl.sort_order, tpl.is_active]
            );
          }
        }

        const routineIds = new Set<number>();
        for (const r of t.routines) {
          await db.runAsync(
            'INSERT INTO routines (id, type, title, description, audio_file_path, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              r.id,
              r.type,
              r.title,
              r.description ?? null,
              r.audio_file_path ?? null,
              r.sort_order ?? 1,
              r.created_at,
            ]
          );
          routineIds.add(r.id);
          importedRecords += 1;
        }

        for (const rl of t.routine_logs) {
          if (!routineIds.has(rl.routine_id)) continue;
          await db.runAsync(
            'INSERT OR REPLACE INTO routine_logs (id, routine_id, date, is_completed, completed_at) VALUES (?, ?, ?, ?, ?)',
            [
              rl.id,
              rl.routine_id,
              rl.date,
              rl.is_completed ?? 0,
              rl.completed_at ?? null,
            ]
          );
          importedRecords += 1;
        }

        // Two-pass insert for self-referencing goals
        const goalIds = new Set<number>();
        for (const g of t.goals) {
          await db.runAsync(
            `INSERT INTO goals (id, title, description, level, parent_goal_id, status, target_date, created_at, updated_at)
             VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
            [
              g.id,
              g.title,
              g.description ?? null,
              g.level,
              g.status ?? 'todo',
              g.target_date ?? null,
              g.created_at,
              g.updated_at,
            ]
          );
          goalIds.add(g.id);
          importedRecords += 1;
        }
        for (const g of t.goals) {
          if (g.parent_goal_id && goalIds.has(g.parent_goal_id)) {
            await db.runAsync(
              'UPDATE goals SET parent_goal_id = ? WHERE id = ?',
              [g.parent_goal_id, g.id]
            );
          }
        }

        for (const bd of t.brain_dumps) {
          await db.runAsync(
            'INSERT INTO brain_dumps (id, content, created_at, updated_at) VALUES (?, ?, ?, ?)',
            [bd.id, bd.content, bd.created_at, bd.updated_at]
          );
          importedRecords += 1;
        }

        for (const qt of t.quick_tasks) {
          await db.runAsync(
            'INSERT INTO quick_tasks (id, title, priority, status, created_at) VALUES (?, ?, ?, ?, ?)',
            [qt.id, qt.title, qt.priority ?? 'medium', qt.status ?? 'todo', qt.created_at]
          );
          importedRecords += 1;
        }

        for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
          await db.runAsync(
            'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
            [key, value]
          );
        }
        for (const s of t.settings) {
          await db.runAsync(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
            [s.key, s.value, s.updated_at ?? new Date().toISOString()]
          );
          importedRecords += 1;
        }
      });

      return { importedRecords };
    }

    // --- MERGE MODE ---
    await db.withTransactionAsync(async () => {
      for (const m of t.mood_entries) {
        await db.runAsync(
          'INSERT INTO mood_entries (mood, reason, selected_cliche, created_at) VALUES (?, ?, ?, ?)',
          [m.mood, m.reason ?? null, m.selected_cliche ?? null, m.created_at]
        );
        importedRecords += 1;
      }

      const existingCliches = await db.getAllAsync<{ mood: string; text: string }>(
        'SELECT mood, text FROM cliche_responses'
      );
      const clicheSig = new Set(existingCliches.map((c) => `${c.mood}::${c.text}`));
      for (const c of t.cliche_responses) {
        const sig = `${c.mood}::${c.text}`;
        if (!clicheSig.has(sig)) {
          await db.runAsync(
            'INSERT INTO cliche_responses (mood, text, is_default, sort_order) VALUES (?, ?, ?, ?)',
            [c.mood, c.text, c.is_default ?? 0, c.sort_order ?? 1]
          );
          clicheSig.add(sig);
          importedRecords += 1;
        }
      }

      const fiveStepIdMap = new Map<number, number>();
      for (const s of t.five_step_sessions) {
        const res = await db.runAsync(
          `INSERT INTO five_step_sessions (title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.title,
            s.step1_answer,
            s.step2_answer,
            s.step3_answer,
            s.step4_answer,
            s.step5_answer,
            s.status ?? 'completed',
            s.created_at,
          ]
        );
        fiveStepIdMap.set(s.id, Number(res.lastInsertRowId));
        importedRecords += 1;
      }

      for (const b of t.bad_to_good_tricks) {
        const mappedLink = b.linked_five_step_id
          ? fiveStepIdMap.get(b.linked_five_step_id) ?? null
          : null;
        await db.runAsync(
          `INSERT INTO bad_to_good_tricks (title, step1_answer, step2_answer, step3_answer, step4_answer, step5_answer, needs_five_steps, linked_five_step_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            b.title,
            b.step1_answer,
            b.step2_answer,
            b.step3_answer,
            b.step4_answer,
            b.step5_answer,
            b.needs_five_steps ?? 0,
            mappedLink,
            b.created_at,
          ]
        );
        importedRecords += 1;
      }

      const decisionIdMap = new Map<number, number>();
      for (const d of t.pain_pleasure_decisions) {
        const res = await db.runAsync(
          'INSERT INTO pain_pleasure_decisions (title, created_at, updated_at) VALUES (?, ?, ?)',
          [d.title, d.created_at, d.updated_at]
        );
        decisionIdMap.set(d.id, Number(res.lastInsertRowId));
        importedRecords += 1;
      }

      for (const p of t.pain_pleasure_items) {
        const mappedDec = decisionIdMap.get(p.decision_id);
        if (!mappedDec) continue;
        await db.runAsync(
          'INSERT INTO pain_pleasure_items (decision_id, type, sort_order, content) VALUES (?, ?, ?, ?)',
          [mappedDec, p.type, p.sort_order ?? 1, p.content]
        );
        importedRecords += 1;
      }

      for (const pe of t.polaris_entries) {
        await db.runAsync(
          'INSERT OR IGNORE INTO polaris_entries (type, date, fields_data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
          [pe.type, pe.date, pe.fields_data, pe.created_at, pe.updated_at]
        );
        importedRecords += 1;
      }

      const existingTemplates = await db.getAllAsync<{
        type: string;
        question: string;
      }>('SELECT type, question FROM polaris_field_templates');
      const tplSig = new Set(
        existingTemplates.map((pt) => `${pt.type}::${pt.question}`)
      );
      for (const pt of t.polaris_field_templates) {
        const sig = `${pt.type}::${pt.question}`;
        if (!tplSig.has(sig)) {
          await db.runAsync(
            'INSERT INTO polaris_field_templates (type, question, placeholder, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
            [
              pt.type,
              pt.question,
              pt.placeholder ?? null,
              pt.sort_order ?? 1,
              pt.is_active ?? 1,
            ]
          );
          tplSig.add(sig);
          importedRecords += 1;
        }
      }

      const routineIdMap = new Map<number, number>();
      for (const r of t.routines) {
        const res = await db.runAsync(
          'INSERT INTO routines (type, title, description, audio_file_path, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [
            r.type,
            r.title,
            r.description ?? null,
            r.audio_file_path ?? null,
            r.sort_order ?? 1,
            r.created_at,
          ]
        );
        routineIdMap.set(r.id, Number(res.lastInsertRowId));
        importedRecords += 1;
      }

      for (const rl of t.routine_logs) {
        const mappedRoutine = routineIdMap.get(rl.routine_id);
        if (!mappedRoutine) continue;
        await db.runAsync(
          'INSERT OR IGNORE INTO routine_logs (routine_id, date, is_completed, completed_at) VALUES (?, ?, ?, ?)',
          [
            mappedRoutine,
            rl.date,
            rl.is_completed ?? 0,
            rl.completed_at ?? null,
          ]
        );
        importedRecords += 1;
      }

      const goalIdMap = new Map<number, number>();
      for (const g of t.goals) {
        const res = await db.runAsync(
          `INSERT INTO goals (title, description, level, parent_goal_id, status, target_date, created_at, updated_at)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?)`,
          [
            g.title,
            g.description ?? null,
            g.level,
            g.status ?? 'todo',
            g.target_date ?? null,
            g.created_at,
            g.updated_at,
          ]
        );
        goalIdMap.set(g.id, Number(res.lastInsertRowId));
        importedRecords += 1;
      }
      for (const g of t.goals) {
        if (g.parent_goal_id && goalIdMap.has(g.parent_goal_id)) {
          const newChildId = goalIdMap.get(g.id)!;
          const newParentId = goalIdMap.get(g.parent_goal_id)!;
          await db.runAsync(
            'UPDATE goals SET parent_goal_id = ? WHERE id = ?',
            [newParentId, newChildId]
          );
        }
      }

      for (const bd of t.brain_dumps) {
        await db.runAsync(
          'INSERT INTO brain_dumps (content, created_at, updated_at) VALUES (?, ?, ?)',
          [bd.content, bd.created_at, bd.updated_at]
        );
        importedRecords += 1;
      }

      for (const qt of t.quick_tasks) {
        await db.runAsync(
          'INSERT INTO quick_tasks (title, priority, status, created_at) VALUES (?, ?, ?, ?)',
          [qt.title, qt.priority ?? 'medium', qt.status ?? 'todo', qt.created_at]
        );
        importedRecords += 1;
      }
    });

    return { importedRecords };
  }
}

export function createDatabaseEngine(): DatabaseEngine {
  return new NativeSQLiteEngine();
}
