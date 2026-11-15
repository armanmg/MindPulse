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
import { TABLE_METADATA } from './schema';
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
  TaskPriority,
} from './types';

const STORAGE_KEY = 'mindpulse_local_db_v1';

interface WebDatabaseStore {
  counters: Record<string, number>;
  mood_entries: MoodEntry[];
  cliche_responses: ClicheResponse[];
  five_step_sessions: FiveStepSession[];
  bad_to_good_tricks: BadToGoodTrick[];
  pain_pleasure_decisions: PainPleasureDecision[];
  pain_pleasure_items: PainPleasureItem[];
  polaris_entries: PolarisEntry[];
  polaris_field_templates: PolarisFieldTemplate[];
  routines: RoutineItem[];
  routine_logs: RoutineLog[];
  goals: GoalItem[];
  brain_dumps: BrainDump[];
  quick_tasks: QuickTask[];
  settings: SettingRow[];
}

function nextGoalStatus(current: GoalStatus): GoalStatus {
  if (current === 'todo') return 'in_progress';
  if (current === 'in_progress') return 'done';
  return 'todo';
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const GOAL_STATUS_RANK: Record<GoalStatus, number> = {
  in_progress: 0,
  todo: 1,
  done: 2,
};

function createInitialStore(): WebDatabaseStore {
  const now = new Date().toISOString();
  const cliche_responses: ClicheResponse[] = DEFAULT_CLICHE_RESPONSES.map(
    (item, idx) => ({
      ...item,
      id: idx + 1,
    })
  );
  const polaris_field_templates: PolarisFieldTemplate[] =
    DEFAULT_POLARIS_TEMPLATES.map((tpl, idx) => ({
      ...tpl,
      id: idx + 1,
    }));
  const settings: SettingRow[] = Object.entries(DEFAULT_SETTINGS).map(
    ([key, value]) => ({
      key,
      value,
      updated_at: now,
    })
  );

  return {
    counters: {
      mood_entries: 0,
      cliche_responses: cliche_responses.length,
      five_step_sessions: 0,
      bad_to_good_tricks: 0,
      pain_pleasure_decisions: 0,
      pain_pleasure_items: 0,
      polaris_entries: 0,
      polaris_field_templates: polaris_field_templates.length,
      routines: 0,
      routine_logs: 0,
      goals: 0,
      brain_dumps: 0,
      quick_tasks: 0,
    },
    mood_entries: [],
    cliche_responses,
    five_step_sessions: [],
    bad_to_good_tricks: [],
    pain_pleasure_decisions: [],
    pain_pleasure_items: [],
    polaris_entries: [],
    polaris_field_templates,
    routines: [],
    routine_logs: [],
    goals: [],
    brain_dumps: [],
    quick_tasks: [],
    settings,
  };
}

class WebLocalDatabaseEngine implements DatabaseEngine {
  private memoryFallback: WebDatabaseStore | null = null;

  private readStore(): WebDatabaseStore {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          return JSON.parse(raw) as WebDatabaseStore;
        }
      }
    } catch {
      // Fallback to in-memory store
    }
    if (!this.memoryFallback) {
      this.memoryFallback = createInitialStore();
    }
    return this.memoryFallback;
  }

  private writeStore(store: WebDatabaseStore): void {
    this.memoryFallback = store;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  private nextId(
    store: WebDatabaseStore,
    tableName: string,
    items: { id: number }[]
  ): number {
    const maxExisting = items.reduce((m, item) => Math.max(m, item.id), 0);
    const next = Math.max(store.counters[tableName] ?? 0, maxExisting) + 1;
    store.counters[tableName] = next;
    return next;
  }

  async init(): Promise<void> {
    const store = this.readStore();
    let changed = false;

    if (!store.counters) {
      store.counters = {};
      changed = true;
    }
    if (!store.five_step_sessions) {
      store.five_step_sessions = [];
      changed = true;
    }
    if (!store.bad_to_good_tricks) {
      store.bad_to_good_tricks = [];
      changed = true;
    }
    if (!store.pain_pleasure_decisions) {
      store.pain_pleasure_decisions = [];
      changed = true;
    }
    if (!store.pain_pleasure_items) {
      store.pain_pleasure_items = [];
      changed = true;
    }
    if (!store.polaris_entries) {
      store.polaris_entries = [];
      changed = true;
    }
    if (!store.routines) {
      store.routines = [];
      changed = true;
    }
    if (!store.routine_logs) {
      store.routine_logs = [];
      changed = true;
    }
    if (!store.goals) {
      store.goals = [];
      changed = true;
    }
    if (!store.brain_dumps) {
      store.brain_dumps = [];
      changed = true;
    }
    if (!store.quick_tasks) {
      store.quick_tasks = [];
      changed = true;
    }

    if (!store.cliche_responses || store.cliche_responses.length === 0) {
      store.cliche_responses = DEFAULT_CLICHE_RESPONSES.map((item, idx) => ({
        ...item,
        id: idx + 1,
      }));
      store.counters.cliche_responses = store.cliche_responses.length;
      changed = true;
    }

    if (
      !store.polaris_field_templates ||
      store.polaris_field_templates.length === 0
    ) {
      store.polaris_field_templates = DEFAULT_POLARIS_TEMPLATES.map(
        (tpl, idx) => ({
          ...tpl,
          id: idx + 1,
        })
      );
      store.counters.polaris_field_templates =
        store.polaris_field_templates.length;
      changed = true;
    }

    const existingKeys = new Set(store.settings.map((s) => s.key));
    const now = new Date().toISOString();
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      if (!existingKeys.has(key)) {
        store.settings.push({ key, value, updated_at: now });
        changed = true;
      }
    }

    if (
      changed ||
      (typeof window !== 'undefined' && !window.localStorage?.getItem(STORAGE_KEY))
    ) {
      this.writeStore(store);
    }
  }

  async getDiagnostics(): Promise<DatabaseDiagnostics> {
    const store = this.readStore();
    const tables = TABLE_METADATA.map((meta) => {
      const collection = (store as unknown as Record<string, unknown[]>)[
        meta.name
      ];
      return {
        name: meta.name,
        persianTitle: meta.persianTitle,
        count: Array.isArray(collection) ? collection.length : 0,
      };
    });

    const settings = await this.getSettings();

    return {
      engineName: 'مخزن لوکال پیش‌نمایش وب (معادل SQLite اندروید)',
      isNativeSQLite: false,
      totalTables: tables.length,
      tables,
      clicheCount: store.cliche_responses.length,
      polarisTemplateCount: store.polaris_field_templates.length,
      settings,
    };
  }

  // --- Phase 2: Mood Entries ---

  async getRecentMoodEntries(daysLimit = 7): Promise<MoodEntry[]> {
    const store = this.readStore();
    const startOfWindow = new Date();
    startOfWindow.setHours(0, 0, 0, 0);
    startOfWindow.setDate(startOfWindow.getDate() - (daysLimit - 1));
    const cutoffMs = startOfWindow.getTime();

    return store.mood_entries
      .filter((m) => new Date(m.created_at).getTime() >= cutoffMs)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
          b.id - a.id
      );
  }

  async addMoodEntry(input: AddMoodInput): Promise<MoodEntry> {
    const store = this.readStore();
    const id = this.nextId(store, 'mood_entries', store.mood_entries);
    const entry: MoodEntry = {
      id,
      mood: input.mood,
      reason: input.reason?.trim() ? input.reason.trim() : null,
      selected_cliche: input.selected_cliche?.trim()
        ? input.selected_cliche.trim()
        : null,
      created_at: new Date().toISOString(),
    };
    store.mood_entries.unshift(entry);
    this.writeStore(store);
    return entry;
  }

  async deleteMoodEntry(id: number): Promise<void> {
    const store = this.readStore();
    store.mood_entries = store.mood_entries.filter((m) => m.id !== id);
    this.writeStore(store);
  }

  // --- Phase 2: Cliche Responses ---

  async getClicheResponses(mood?: MoodType): Promise<ClicheResponse[]> {
    const store = this.readStore();
    const list = mood
      ? store.cliche_responses.filter((c) => c.mood === mood)
      : [...store.cliche_responses];
    return list.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  async addClicheResponse(
    mood: MoodType,
    text: string
  ): Promise<ClicheResponse> {
    const store = this.readStore();
    const sameMood = store.cliche_responses.filter((c) => c.mood === mood);
    const maxOrder = sameMood.reduce(
      (max, item) => Math.max(max, item.sort_order),
      0
    );
    const id = this.nextId(store, 'cliche_responses', store.cliche_responses);
    const created: ClicheResponse = {
      id,
      mood,
      text: text.trim(),
      is_default: 0,
      sort_order: maxOrder + 1,
    };
    store.cliche_responses.push(created);
    this.writeStore(store);
    return created;
  }

  async updateClicheResponse(id: number, text: string): Promise<void> {
    const store = this.readStore();
    const target = store.cliche_responses.find((c) => c.id === id);
    if (target) {
      target.text = text.trim();
      this.writeStore(store);
    }
  }

  async deleteClicheResponse(id: number): Promise<void> {
    const store = this.readStore();
    store.cliche_responses = store.cliche_responses.filter((c) => c.id !== id);
    this.writeStore(store);
  }

  async resetDefaultClichesForMood(mood: MoodType): Promise<void> {
    const store = this.readStore();
    store.cliche_responses = store.cliche_responses.filter(
      (c) => c.mood !== mood
    );
    const defaults = DEFAULT_CLICHE_RESPONSES.filter((c) => c.mood === mood);
    for (const item of defaults) {
      const id = this.nextId(store, 'cliche_responses', store.cliche_responses);
      store.cliche_responses.push({
        ...item,
        id,
      });
    }
    this.writeStore(store);
  }

  // --- Phase 3: Five Steps ---

  async getFiveStepSessions(): Promise<FiveStepSession[]> {
    const store = this.readStore();
    return [...store.five_step_sessions].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
        b.id - a.id
    );
  }

  async getFiveStepSessionById(id: number): Promise<FiveStepSession | null> {
    const store = this.readStore();
    return store.five_step_sessions.find((s) => s.id === id) ?? null;
  }

  async saveFiveStepSession(
    input: SaveFiveStepInput
  ): Promise<FiveStepSession> {
    const store = this.readStore();
    const title = input.title.trim();
    const s1 = input.step1_answer.trim();
    const s2 = input.step2_answer.trim();
    const s3 = input.step3_answer.trim();
    const s4 = input.step4_answer.trim();
    const s5 = input.step5_answer.trim();

    if (input.id) {
      const existing = store.five_step_sessions.find((s) => s.id === input.id);
      if (existing) {
        existing.title = title;
        existing.step1_answer = s1;
        existing.step2_answer = s2;
        existing.step3_answer = s3;
        existing.step4_answer = s4;
        existing.step5_answer = s5;
        existing.status = 'completed';
        this.writeStore(store);
        return { ...existing };
      }
    }

    const id = this.nextId(
      store,
      'five_step_sessions',
      store.five_step_sessions
    );
    const created: FiveStepSession = {
      id,
      title,
      step1_answer: s1,
      step2_answer: s2,
      step3_answer: s3,
      step4_answer: s4,
      step5_answer: s5,
      status: 'completed',
      created_at: new Date().toISOString(),
    };
    store.five_step_sessions.unshift(created);

    if (input.linkToBadToGoodId) {
      const trick = store.bad_to_good_tricks.find(
        (t) => t.id === input.linkToBadToGoodId
      );
      if (trick) {
        trick.linked_five_step_id = id;
        trick.needs_five_steps = 1;
      }
    }

    this.writeStore(store);
    return created;
  }

  async deleteFiveStepSession(id: number): Promise<void> {
    const store = this.readStore();
    store.five_step_sessions = store.five_step_sessions.filter(
      (s) => s.id !== id
    );
    for (const trick of store.bad_to_good_tricks) {
      if (trick.linked_five_step_id === id) {
        trick.linked_five_step_id = null;
      }
    }
    this.writeStore(store);
  }

  // --- Phase 3: Bad-to-Good Tricks ---

  async getBadToGoodTricks(): Promise<BadToGoodTrick[]> {
    const store = this.readStore();
    return [...store.bad_to_good_tricks].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
        b.id - a.id
    );
  }

  async getBadToGoodTrickById(id: number): Promise<BadToGoodTrick | null> {
    const store = this.readStore();
    return store.bad_to_good_tricks.find((t) => t.id === id) ?? null;
  }

  async saveBadToGoodTrick(input: SaveBadToGoodInput): Promise<BadToGoodTrick> {
    const store = this.readStore();
    const title = input.title.trim();
    const s1 = input.step1_answer.trim();
    const s2 = input.step2_answer.trim();
    const s3 = input.step3_answer.trim();
    const s4 = input.step4_answer.trim();
    const s5 = input.step5_answer.trim();
    const needs5 = input.needs_five_steps ? 1 : 0;

    if (input.id) {
      const existing = store.bad_to_good_tricks.find((t) => t.id === input.id);
      if (existing) {
        existing.title = title;
        existing.step1_answer = s1;
        existing.step2_answer = s2;
        existing.step3_answer = s3;
        existing.step4_answer = s4;
        existing.step5_answer = s5;
        existing.needs_five_steps = needs5;
        this.writeStore(store);
        return { ...existing };
      }
    }

    const id = this.nextId(
      store,
      'bad_to_good_tricks',
      store.bad_to_good_tricks
    );
    const created: BadToGoodTrick = {
      id,
      title,
      step1_answer: s1,
      step2_answer: s2,
      step3_answer: s3,
      step4_answer: s4,
      step5_answer: s5,
      needs_five_steps: needs5,
      linked_five_step_id: input.linked_five_step_id ?? null,
      created_at: new Date().toISOString(),
    };
    store.bad_to_good_tricks.unshift(created);
    this.writeStore(store);
    return created;
  }

  async deleteBadToGoodTrick(id: number): Promise<void> {
    const store = this.readStore();
    store.bad_to_good_tricks = store.bad_to_good_tricks.filter(
      (t) => t.id !== id
    );
    this.writeStore(store);
  }

  // --- Phase 3: Pain-Pleasure Lever ---

  async getPainPleasureDecisions(): Promise<PainPleasureDecisionSummary[]> {
    const store = this.readStore();
    return store.pain_pleasure_decisions
      .map((d) => {
        const related = store.pain_pleasure_items.filter(
          (i) => i.decision_id === d.id
        );
        return {
          ...d,
          pleasureCount: related.filter((i) => i.type === 'pleasure').length,
          painCount: related.filter((i) => i.type === 'pain').length,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime() ||
          b.id - a.id
      );
  }

  async getPainPleasureDecisionDetail(
    id: number
  ): Promise<PainPleasureDecisionDetail | null> {
    const store = this.readStore();
    const decision = store.pain_pleasure_decisions.find((d) => d.id === id);
    if (!decision) return null;

    const related = store.pain_pleasure_items
      .filter((i) => i.decision_id === id)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

    return {
      decision: { ...decision },
      pleasureItems: related.filter((i) => i.type === 'pleasure'),
      painItems: related.filter((i) => i.type === 'pain'),
    };
  }

  async savePainPleasureDecision(
    input: SavePainPleasureInput
  ): Promise<PainPleasureDecisionDetail> {
    const store = this.readStore();
    const title = input.title.trim();
    const nowIso = new Date().toISOString();
    const cleanedPleasures = input.pleasureContents
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    const cleanedPains = input.painContents
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    let decision: PainPleasureDecision | undefined;

    if (input.id) {
      decision = store.pain_pleasure_decisions.find((d) => d.id === input.id);
      if (decision) {
        decision.title = title;
        decision.updated_at = nowIso;
        store.pain_pleasure_items = store.pain_pleasure_items.filter(
          (i) => i.decision_id !== decision!.id
        );
      }
    }

    if (!decision) {
      const id = this.nextId(
        store,
        'pain_pleasure_decisions',
        store.pain_pleasure_decisions
      );
      decision = {
        id,
        title,
        created_at: nowIso,
        updated_at: nowIso,
      };
      store.pain_pleasure_decisions.unshift(decision);
    }

    const pleasureItems: PainPleasureItem[] = [];
    const painItems: PainPleasureItem[] = [];

    for (let i = 0; i < cleanedPleasures.length; i += 1) {
      const itemId = this.nextId(
        store,
        'pain_pleasure_items',
        store.pain_pleasure_items
      );
      const item: PainPleasureItem = {
        id: itemId,
        decision_id: decision.id,
        type: 'pleasure',
        sort_order: i + 1,
        content: cleanedPleasures[i],
      };
      store.pain_pleasure_items.push(item);
      pleasureItems.push(item);
    }

    for (let i = 0; i < cleanedPains.length; i += 1) {
      const itemId = this.nextId(
        store,
        'pain_pleasure_items',
        store.pain_pleasure_items
      );
      const item: PainPleasureItem = {
        id: itemId,
        decision_id: decision.id,
        type: 'pain',
        sort_order: i + 1,
        content: cleanedPains[i],
      };
      store.pain_pleasure_items.push(item);
      painItems.push(item);
    }

    this.writeStore(store);

    return {
      decision: { ...decision },
      pleasureItems,
      painItems,
    };
  }

  async deletePainPleasureDecision(id: number): Promise<void> {
    const store = this.readStore();
    store.pain_pleasure_decisions = store.pain_pleasure_decisions.filter(
      (d) => d.id !== id
    );
    store.pain_pleasure_items = store.pain_pleasure_items.filter(
      (i) => i.decision_id !== id
    );
    this.writeStore(store);
  }

  // --- Phase 4: Polaris ---

  async getPolarisEntries(): Promise<PolarisEntry[]> {
    const store = this.readStore();
    return [...store.polaris_entries].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      if (a.type !== b.type) return a.type === 'morning' ? -1 : 1;
      return b.id - a.id;
    });
  }

  async upsertPolarisEntry(input: UpsertPolarisInput): Promise<PolarisEntry> {
    const store = this.readStore();
    const nowIso = new Date().toISOString();
    const serialized = JSON.stringify(
      input.answers.map((a) => ({
        question: a.question.trim(),
        answer: a.answer.trim(),
      }))
    );

    const existing = store.polaris_entries.find(
      (e) => e.type === input.type && e.date === input.date
    );

    if (existing) {
      existing.fields_data = serialized;
      existing.updated_at = nowIso;
      this.writeStore(store);
      return { ...existing };
    }

    const id = this.nextId(store, 'polaris_entries', store.polaris_entries);
    const created: PolarisEntry = {
      id,
      type: input.type,
      date: input.date,
      fields_data: serialized,
      created_at: nowIso,
      updated_at: nowIso,
    };
    store.polaris_entries.unshift(created);
    this.writeStore(store);
    return created;
  }

  async deletePolarisEntry(id: number): Promise<void> {
    const store = this.readStore();
    store.polaris_entries = store.polaris_entries.filter((e) => e.id !== id);
    this.writeStore(store);
  }

  async getPolarisTemplates(
    type?: DayPeriodType
  ): Promise<PolarisFieldTemplate[]> {
    const store = this.readStore();
    const list = store.polaris_field_templates.filter(
      (tpl) => tpl.is_active === 1 && (!type || tpl.type === type)
    );
    return list.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  async addPolarisTemplate(
    input: PolarisTemplateInput
  ): Promise<PolarisFieldTemplate> {
    const store = this.readStore();
    const sameType = store.polaris_field_templates.filter(
      (t) => t.type === input.type && t.is_active === 1
    );
    const maxOrder = sameType.reduce((m, t) => Math.max(m, t.sort_order), 0);
    const id = this.nextId(
      store,
      'polaris_field_templates',
      store.polaris_field_templates
    );
    const created: PolarisFieldTemplate = {
      id,
      type: input.type,
      question: input.question.trim(),
      placeholder: input.placeholder?.trim() ? input.placeholder.trim() : null,
      sort_order: maxOrder + 1,
      is_active: 1,
    };
    store.polaris_field_templates.push(created);
    this.writeStore(store);
    return created;
  }

  async updatePolarisTemplate(
    id: number,
    question: string,
    placeholder?: string | null
  ): Promise<void> {
    const store = this.readStore();
    const target = store.polaris_field_templates.find((t) => t.id === id);
    if (target) {
      target.question = question.trim();
      target.placeholder = placeholder?.trim() ? placeholder.trim() : null;
      this.writeStore(store);
    }
  }

  async deletePolarisTemplate(id: number): Promise<void> {
    const store = this.readStore();
    store.polaris_field_templates = store.polaris_field_templates.filter(
      (t) => t.id !== id
    );
    this.writeStore(store);
  }

  async movePolarisTemplate(
    id: number,
    direction: 'up' | 'down'
  ): Promise<void> {
    const store = this.readStore();
    const target = store.polaris_field_templates.find((t) => t.id === id);
    if (!target) return;

    const list = store.polaris_field_templates
      .filter((t) => t.type === target.type && t.is_active === 1)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

    const idx = list.findIndex((t) => t.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;

    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    reordered.forEach((item, i) => {
      item.sort_order = i + 1;
    });
    this.writeStore(store);
  }

  async resetDefaultPolarisTemplates(type: DayPeriodType): Promise<void> {
    const store = this.readStore();
    store.polaris_field_templates = store.polaris_field_templates.filter(
      (t) => t.type !== type
    );
    const defaults = DEFAULT_POLARIS_TEMPLATES.filter((t) => t.type === type);
    for (const tpl of defaults) {
      const id = this.nextId(
        store,
        'polaris_field_templates',
        store.polaris_field_templates
      );
      store.polaris_field_templates.push({
        ...tpl,
        id,
      });
    }
    this.writeStore(store);
  }

  // --- Phase 5: Routines, Logs & Streaks ---

  async getRoutines(type?: DayPeriodType): Promise<RoutineItem[]> {
    const store = this.readStore();
    const list = type
      ? store.routines.filter((r) => r.type === type)
      : [...store.routines];
    return list.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  async addRoutineItem(input: AddRoutineInput): Promise<RoutineItem> {
    const store = this.readStore();
    const sameType = store.routines.filter((r) => r.type === input.type);
    const maxOrder = sameType.reduce((m, r) => Math.max(m, r.sort_order), 0);
    const id = this.nextId(store, 'routines', store.routines);
    const created: RoutineItem = {
      id,
      type: input.type,
      title: input.title.trim(),
      description: input.description?.trim() ? input.description.trim() : null,
      audio_file_path: input.audio_file_path?.trim()
        ? input.audio_file_path.trim()
        : null,
      sort_order: maxOrder + 1,
      created_at: new Date().toISOString(),
    };
    store.routines.push(created);
    this.writeStore(store);
    return created;
  }

  async updateRoutineItem(
    id: number,
    input: UpdateRoutineInput
  ): Promise<void> {
    const store = this.readStore();
    const target = store.routines.find((r) => r.id === id);
    if (target) {
      target.title = input.title.trim();
      target.description = input.description?.trim()
        ? input.description.trim()
        : null;
      target.audio_file_path = input.audio_file_path?.trim()
        ? input.audio_file_path.trim()
        : null;
      this.writeStore(store);
    }
  }

  async deleteRoutineItem(id: number): Promise<void> {
    const store = this.readStore();
    store.routines = store.routines.filter((r) => r.id !== id);
    store.routine_logs = store.routine_logs.filter((l) => l.routine_id !== id);
    this.writeStore(store);
  }

  async moveRoutineItem(
    id: number,
    direction: 'up' | 'down'
  ): Promise<void> {
    const store = this.readStore();
    const target = store.routines.find((r) => r.id === id);
    if (!target) return;

    const list = store.routines
      .filter((r) => r.type === target.type)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

    const idx = list.findIndex((r) => r.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;

    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    reordered.forEach((item, i) => {
      item.sort_order = i + 1;
    });
    this.writeStore(store);
  }

  async getRoutineLogsByDate(shamsiDate: string): Promise<RoutineLog[]> {
    const store = this.readStore();
    return store.routine_logs.filter((l) => l.date === shamsiDate);
  }

  async toggleRoutineCompletion(
    routineId: number,
    shamsiDate: string
  ): Promise<boolean> {
    const store = this.readStore();
    const existing = store.routine_logs.find(
      (l) => l.routine_id === routineId && l.date === shamsiDate
    );
    const nowIso = new Date().toISOString();

    if (!existing) {
      const id = this.nextId(store, 'routine_logs', store.routine_logs);
      store.routine_logs.push({
        id,
        routine_id: routineId,
        date: shamsiDate,
        is_completed: 1,
        completed_at: nowIso,
      });
      this.writeStore(store);
      return true;
    }

    existing.is_completed = existing.is_completed === 1 ? 0 : 1;
    existing.completed_at = existing.is_completed === 1 ? nowIso : null;
    this.writeStore(store);
    return existing.is_completed === 1;
  }

  async getRoutineStreaks(): Promise<RoutineStreaks> {
    const store = this.readStore();
    const routineTypeMap = new Map<number, DayPeriodType>();
    for (const r of store.routines) {
      routineTypeMap.set(r.id, r.type);
    }

    const completedLogs = store.routine_logs.filter(
      (l) => l.is_completed === 1 && routineTypeMap.has(l.routine_id)
    );

    const allDates = completedLogs.map((l) => l.date);
    const morningDates = completedLogs
      .filter((l) => routineTypeMap.get(l.routine_id) === 'morning')
      .map((l) => l.date);
    const nightDates = completedLogs
      .filter((l) => routineTypeMap.get(l.routine_id) === 'night')
      .map((l) => l.date);

    return {
      overall: calculateConsecutiveShamsiStreak(allDates),
      morning: calculateConsecutiveShamsiStreak(morningDates),
      night: calculateConsecutiveShamsiStreak(nightDates),
    };
  }

  // --- Phase 6: Goals, Brain Dump & Quick Tasks ---

  async getGoals(): Promise<GoalItem[]> {
    const store = this.readStore();
    return [...store.goals].sort((a, b) => {
      const sr = GOAL_STATUS_RANK[a.status] - GOAL_STATUS_RANK[b.status];
      if (sr !== 0) return sr;
      const tDiff =
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      if (tDiff !== 0) return tDiff;
      return b.id - a.id;
    });
  }

  async addGoal(input: AddGoalInput): Promise<GoalItem> {
    const store = this.readStore();
    const id = this.nextId(store, 'goals', store.goals);
    const nowIso = new Date().toISOString();
    const created: GoalItem = {
      id,
      title: input.title.trim(),
      description: input.description?.trim() ? input.description.trim() : null,
      level: input.level,
      parent_goal_id: input.parent_goal_id ?? null,
      status: 'todo',
      target_date: input.target_date?.trim() ? input.target_date.trim() : null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    store.goals.unshift(created);
    this.writeStore(store);
    return created;
  }

  async updateGoal(id: number, input: UpdateGoalInput): Promise<void> {
    const store = this.readStore();
    const target = store.goals.find((g) => g.id === id);
    if (target) {
      target.title = input.title.trim();
      target.description = input.description?.trim()
        ? input.description.trim()
        : null;
      target.parent_goal_id = input.parent_goal_id ?? null;
      target.target_date = input.target_date?.trim()
        ? input.target_date.trim()
        : null;
      target.updated_at = new Date().toISOString();
      this.writeStore(store);
    }
  }

  async setGoalStatus(id: number, status: GoalStatus): Promise<void> {
    const store = this.readStore();
    const target = store.goals.find((g) => g.id === id);
    if (target) {
      target.status = status;
      target.updated_at = new Date().toISOString();
      this.writeStore(store);
    }
  }

  async cycleGoalStatus(id: number): Promise<GoalStatus> {
    const store = this.readStore();
    const target = store.goals.find((g) => g.id === id);
    const next = nextGoalStatus(target?.status ?? 'todo');
    if (target) {
      target.status = next;
      target.updated_at = new Date().toISOString();
      this.writeStore(store);
    }
    return next;
  }

  async deleteGoal(id: number): Promise<void> {
    const store = this.readStore();
    store.goals = store.goals.filter((g) => g.id !== id);
    // ON DELETE SET NULL parity with SQLite
    for (const g of store.goals) {
      if (g.parent_goal_id === id) {
        g.parent_goal_id = null;
      }
    }
    this.writeStore(store);
  }

  async getBrainDumps(): Promise<BrainDump[]> {
    const store = this.readStore();
    return [...store.brain_dumps].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime() ||
        b.id - a.id
    );
  }

  async saveBrainDump(input: SaveBrainDumpInput): Promise<BrainDump> {
    const store = this.readStore();
    const content = input.content.trim();
    const nowIso = new Date().toISOString();

    if (input.id) {
      const existing = store.brain_dumps.find((b) => b.id === input.id);
      if (existing) {
        existing.content = content;
        existing.updated_at = nowIso;
        this.writeStore(store);
        return { ...existing };
      }
    }

    const id = this.nextId(store, 'brain_dumps', store.brain_dumps);
    const created: BrainDump = {
      id,
      content,
      created_at: nowIso,
      updated_at: nowIso,
    };
    store.brain_dumps.unshift(created);
    this.writeStore(store);
    return created;
  }

  async deleteBrainDump(id: number): Promise<void> {
    const store = this.readStore();
    store.brain_dumps = store.brain_dumps.filter((b) => b.id !== id);
    this.writeStore(store);
  }

  async getQuickTasks(): Promise<QuickTask[]> {
    const store = this.readStore();
    return [...store.quick_tasks].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'todo' ? -1 : 1;
      }
      const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pr !== 0) return pr;
      const tDiff =
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (tDiff !== 0) return tDiff;
      return b.id - a.id;
    });
  }

  async addQuickTask(
    title: string,
    priority: TaskPriority
  ): Promise<QuickTask> {
    const store = this.readStore();
    const id = this.nextId(store, 'quick_tasks', store.quick_tasks);
    const created: QuickTask = {
      id,
      title: title.trim(),
      priority,
      status: 'todo',
      created_at: new Date().toISOString(),
    };
    store.quick_tasks.unshift(created);
    this.writeStore(store);
    return created;
  }

  async updateQuickTask(
    id: number,
    title: string,
    priority: TaskPriority
  ): Promise<void> {
    const store = this.readStore();
    const target = store.quick_tasks.find((t) => t.id === id);
    if (target) {
      target.title = title.trim();
      target.priority = priority;
      this.writeStore(store);
    }
  }

  async toggleQuickTask(id: number): Promise<QuickTaskStatus> {
    const store = this.readStore();
    const target = store.quick_tasks.find((t) => t.id === id);
    const next: QuickTaskStatus = target?.status === 'done' ? 'todo' : 'done';
    if (target) {
      target.status = next;
      this.writeStore(store);
    }
    return next;
  }

  async deleteQuickTask(id: number): Promise<void> {
    const store = this.readStore();
    store.quick_tasks = store.quick_tasks.filter((t) => t.id !== id);
    this.writeStore(store);
  }

  // --- Settings ---

  async getSettings(): Promise<Record<string, string>> {
    const store = this.readStore();
    const map: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of store.settings) {
      map[row.key] = row.value;
    }
    return map;
  }

  async setSetting(key: string, value: string): Promise<void> {
    const store = this.readStore();
    const now = new Date().toISOString();
    const idx = store.settings.findIndex((s) => s.key === key);
    if (idx >= 0) {
      store.settings[idx] = { key, value, updated_at: now };
    } else {
      store.settings.push({ key, value, updated_at: now });
    }
    this.writeStore(store);
  }

  // --- Phase 7: Full Local JSON Export & Import ---

  async exportFullBackup(): Promise<MindPulseBackupPayload> {
    const store = this.readStore();
    return {
      app: 'mindpulse',
      app_persian_name: 'نبض ذهن',
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      shamsi_date: getJalaliInfo(new Date()).dateKey,
      tables: {
        mood_entries: [...store.mood_entries],
        cliche_responses: [...store.cliche_responses],
        five_step_sessions: [...store.five_step_sessions],
        bad_to_good_tricks: [...store.bad_to_good_tricks],
        pain_pleasure_decisions: [...store.pain_pleasure_decisions],
        pain_pleasure_items: [...store.pain_pleasure_items],
        polaris_entries: [...store.polaris_entries],
        polaris_field_templates: [...store.polaris_field_templates],
        routines: [...store.routines],
        routine_logs: [...store.routine_logs],
        goals: [...store.goals],
        brain_dumps: [...store.brain_dumps],
        quick_tasks: [...store.quick_tasks],
        settings: [...store.settings],
      },
    };
  }

  async importFullBackup(
    payload: MindPulseBackupPayload,
    mode: BackupRestoreMode
  ): Promise<{ importedRecords: number }> {
    const t = payload.tables;
    let importedRecords = 0;

    if (mode === 'replace') {
      const fresh = createInitialStore();
      fresh.mood_entries = [...t.mood_entries];
      fresh.cliche_responses =
        t.cliche_responses.length > 0
          ? [...t.cliche_responses]
          : fresh.cliche_responses;
      fresh.five_step_sessions = [...t.five_step_sessions];
      fresh.bad_to_good_tricks = [...t.bad_to_good_tricks];
      fresh.pain_pleasure_decisions = [...t.pain_pleasure_decisions];
      fresh.pain_pleasure_items = [...t.pain_pleasure_items];
      fresh.polaris_entries = [...t.polaris_entries];
      fresh.polaris_field_templates =
        t.polaris_field_templates.length > 0
          ? [...t.polaris_field_templates]
          : fresh.polaris_field_templates;
      fresh.routines = [...t.routines];
      fresh.routine_logs = [...t.routine_logs];
      fresh.goals = [...t.goals];
      fresh.brain_dumps = [...t.brain_dumps];
      fresh.quick_tasks = [...t.quick_tasks];

      const settingMap = new Map<string, SettingRow>();
      for (const s of fresh.settings) settingMap.set(s.key, s);
      for (const s of t.settings) {
        settingMap.set(s.key, {
          key: s.key,
          value: s.value,
          updated_at: s.updated_at || new Date().toISOString(),
        });
      }
      fresh.settings = Array.from(settingMap.values());

      // Recalculate counters
      const maxOf = (arr: { id: number }[]) =>
        arr.reduce((m, item) => Math.max(m, item.id || 0), 0);
      fresh.counters = {
        mood_entries: maxOf(fresh.mood_entries),
        cliche_responses: maxOf(fresh.cliche_responses),
        five_step_sessions: maxOf(fresh.five_step_sessions),
        bad_to_good_tricks: maxOf(fresh.bad_to_good_tricks),
        pain_pleasure_decisions: maxOf(fresh.pain_pleasure_decisions),
        pain_pleasure_items: maxOf(fresh.pain_pleasure_items),
        polaris_entries: maxOf(fresh.polaris_entries),
        polaris_field_templates: maxOf(fresh.polaris_field_templates),
        routines: maxOf(fresh.routines),
        routine_logs: maxOf(fresh.routine_logs),
        goals: maxOf(fresh.goals),
        brain_dumps: maxOf(fresh.brain_dumps),
        quick_tasks: maxOf(fresh.quick_tasks),
      };

      importedRecords =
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
        t.settings.length;

      this.writeStore(fresh);
      return { importedRecords };
    }

    // --- MERGE MODE ---
    const store = this.readStore();

    for (const m of t.mood_entries) {
      const id = this.nextId(store, 'mood_entries', store.mood_entries);
      store.mood_entries.push({ ...m, id });
      importedRecords += 1;
    }

    const clicheSig = new Set(
      store.cliche_responses.map((c) => `${c.mood}::${c.text}`)
    );
    for (const c of t.cliche_responses) {
      const sig = `${c.mood}::${c.text}`;
      if (!clicheSig.has(sig)) {
        const id = this.nextId(
          store,
          'cliche_responses',
          store.cliche_responses
        );
        store.cliche_responses.push({ ...c, id });
        clicheSig.add(sig);
        importedRecords += 1;
      }
    }

    const fiveStepIdMap = new Map<number, number>();
    for (const s of t.five_step_sessions) {
      const id = this.nextId(
        store,
        'five_step_sessions',
        store.five_step_sessions
      );
      fiveStepIdMap.set(s.id, id);
      store.five_step_sessions.push({ ...s, id });
      importedRecords += 1;
    }

    for (const b of t.bad_to_good_tricks) {
      const id = this.nextId(
        store,
        'bad_to_good_tricks',
        store.bad_to_good_tricks
      );
      const linked = b.linked_five_step_id
        ? fiveStepIdMap.get(b.linked_five_step_id) ?? null
        : null;
      store.bad_to_good_tricks.push({ ...b, id, linked_five_step_id: linked });
      importedRecords += 1;
    }

    const decisionIdMap = new Map<number, number>();
    for (const d of t.pain_pleasure_decisions) {
      const id = this.nextId(
        store,
        'pain_pleasure_decisions',
        store.pain_pleasure_decisions
      );
      decisionIdMap.set(d.id, id);
      store.pain_pleasure_decisions.push({ ...d, id });
      importedRecords += 1;
    }

    for (const p of t.pain_pleasure_items) {
      const mappedDec = decisionIdMap.get(p.decision_id);
      if (!mappedDec) continue;
      const id = this.nextId(
        store,
        'pain_pleasure_items',
        store.pain_pleasure_items
      );
      store.pain_pleasure_items.push({ ...p, id, decision_id: mappedDec });
      importedRecords += 1;
    }

    const polarisSig = new Set(
      store.polaris_entries.map((pe) => `${pe.type}::${pe.date}`)
    );
    for (const pe of t.polaris_entries) {
      const sig = `${pe.type}::${pe.date}`;
      if (!polarisSig.has(sig)) {
        const id = this.nextId(store, 'polaris_entries', store.polaris_entries);
        store.polaris_entries.push({ ...pe, id });
        polarisSig.add(sig);
        importedRecords += 1;
      }
    }

    const tplSig = new Set(
      store.polaris_field_templates.map((pt) => `${pt.type}::${pt.question}`)
    );
    for (const pt of t.polaris_field_templates) {
      const sig = `${pt.type}::${pt.question}`;
      if (!tplSig.has(sig)) {
        const id = this.nextId(
          store,
          'polaris_field_templates',
          store.polaris_field_templates
        );
        store.polaris_field_templates.push({ ...pt, id });
        tplSig.add(sig);
        importedRecords += 1;
      }
    }

    const routineIdMap = new Map<number, number>();
    for (const r of t.routines) {
      const id = this.nextId(store, 'routines', store.routines);
      routineIdMap.set(r.id, id);
      store.routines.push({ ...r, id });
      importedRecords += 1;
    }

    for (const rl of t.routine_logs) {
      const mappedRoutine = routineIdMap.get(rl.routine_id);
      if (!mappedRoutine) continue;
      const id = this.nextId(store, 'routine_logs', store.routine_logs);
      store.routine_logs.push({ ...rl, id, routine_id: mappedRoutine });
      importedRecords += 1;
    }

    const goalIdMap = new Map<number, number>();
    const newlyInsertedGoals: { raw: GoalItem; created: GoalItem }[] = [];
    for (const g of t.goals) {
      const id = this.nextId(store, 'goals', store.goals);
      goalIdMap.set(g.id, id);
      const created: GoalItem = { ...g, id, parent_goal_id: null };
      store.goals.push(created);
      newlyInsertedGoals.push({ raw: g, created });
      importedRecords += 1;
    }
    for (const pair of newlyInsertedGoals) {
      if (pair.raw.parent_goal_id && goalIdMap.has(pair.raw.parent_goal_id)) {
        pair.created.parent_goal_id = goalIdMap.get(pair.raw.parent_goal_id)!;
      }
    }

    for (const bd of t.brain_dumps) {
      const id = this.nextId(store, 'brain_dumps', store.brain_dumps);
      store.brain_dumps.push({ ...bd, id });
      importedRecords += 1;
    }

    for (const qt of t.quick_tasks) {
      const id = this.nextId(store, 'quick_tasks', store.quick_tasks);
      store.quick_tasks.push({ ...qt, id });
      importedRecords += 1;
    }

    this.writeStore(store);
    return { importedRecords };
  }
}

export function createDatabaseEngine(): DatabaseEngine {
  return new WebLocalDatabaseEngine();
}
