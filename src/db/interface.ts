import {
  BackupRestoreMode,
  BadToGoodTrick,
  BrainDump,
  ClicheResponse,
  DatabaseDiagnostics,
  DayPeriodType,
  FiveStepSession,
  GoalItem,
  GoalLevel,
  GoalStatus,
  MindPulseBackupPayload,
  MoodEntry,
  MoodType,
  PainPleasureDecisionDetail,
  PainPleasureDecisionSummary,
  PolarisEntry,
  PolarisFieldAnswer,
  PolarisFieldTemplate,
  QuickTask,
  QuickTaskStatus,
  RoutineItem,
  RoutineLog,
  TaskPriority,
} from './types';

export interface AddMoodInput {
  mood: MoodType;
  reason?: string | null;
  selected_cliche?: string | null;
}

export interface SaveFiveStepInput {
  id?: number;
  title: string;
  step1_answer: string;
  step2_answer: string;
  step3_answer: string;
  step4_answer: string;
  step5_answer: string;
  linkToBadToGoodId?: number | null;
}

export interface SaveBadToGoodInput {
  id?: number;
  title: string;
  step1_answer: string;
  step2_answer: string;
  step3_answer: string;
  step4_answer: string;
  step5_answer: string;
  needs_five_steps: boolean;
  linked_five_step_id?: number | null;
}

export interface SavePainPleasureInput {
  id?: number;
  title: string;
  pleasureContents: string[];
  painContents: string[];
}

export interface UpsertPolarisInput {
  type: DayPeriodType;
  date: string;
  answers: PolarisFieldAnswer[];
}

export interface PolarisTemplateInput {
  type: DayPeriodType;
  question: string;
  placeholder?: string | null;
}

export interface AddRoutineInput {
  type: DayPeriodType;
  title: string;
  description?: string | null;
  audio_file_path?: string | null;
}

export interface UpdateRoutineInput {
  title: string;
  description?: string | null;
  audio_file_path?: string | null;
}

export interface RoutineStreaks {
  overall: number;
  morning: number;
  night: number;
}

export interface AddGoalInput {
  title: string;
  description?: string | null;
  level: GoalLevel;
  parent_goal_id?: number | null;
  target_date?: string | null;
}

export interface UpdateGoalInput {
  title: string;
  description?: string | null;
  parent_goal_id?: number | null;
  target_date?: string | null;
}

export interface SaveBrainDumpInput {
  id?: number;
  content: string;
}

export interface DatabaseEngine {
  init(): Promise<void>;
  getDiagnostics(): Promise<DatabaseDiagnostics>;

  // Phase 2: Mood Journal & Cliche Responses
  getRecentMoodEntries(daysLimit?: number): Promise<MoodEntry[]>;
  addMoodEntry(input: AddMoodInput): Promise<MoodEntry>;
  deleteMoodEntry(id: number): Promise<void>;

  getClicheResponses(mood?: MoodType): Promise<ClicheResponse[]>;
  addClicheResponse(mood: MoodType, text: string): Promise<ClicheResponse>;
  updateClicheResponse(id: number, text: string): Promise<void>;
  deleteClicheResponse(id: number): Promise<void>;
  resetDefaultClichesForMood(mood: MoodType): Promise<void>;

  // Phase 3: Tools
  getFiveStepSessions(): Promise<FiveStepSession[]>;
  getFiveStepSessionById(id: number): Promise<FiveStepSession | null>;
  saveFiveStepSession(input: SaveFiveStepInput): Promise<FiveStepSession>;
  deleteFiveStepSession(id: number): Promise<void>;

  getBadToGoodTricks(): Promise<BadToGoodTrick[]>;
  getBadToGoodTrickById(id: number): Promise<BadToGoodTrick | null>;
  saveBadToGoodTrick(input: SaveBadToGoodInput): Promise<BadToGoodTrick>;
  deleteBadToGoodTrick(id: number): Promise<void>;

  getPainPleasureDecisions(): Promise<PainPleasureDecisionSummary[]>;
  getPainPleasureDecisionDetail(
    id: number
  ): Promise<PainPleasureDecisionDetail | null>;
  savePainPleasureDecision(
    input: SavePainPleasureInput
  ): Promise<PainPleasureDecisionDetail>;
  deletePainPleasureDecision(id: number): Promise<void>;

  // Phase 4: Polaris
  getPolarisEntries(): Promise<PolarisEntry[]>;
  upsertPolarisEntry(input: UpsertPolarisInput): Promise<PolarisEntry>;
  deletePolarisEntry(id: number): Promise<void>;

  getPolarisTemplates(type?: DayPeriodType): Promise<PolarisFieldTemplate[]>;
  addPolarisTemplate(input: PolarisTemplateInput): Promise<PolarisFieldTemplate>;
  updatePolarisTemplate(
    id: number,
    question: string,
    placeholder?: string | null
  ): Promise<void>;
  deletePolarisTemplate(id: number): Promise<void>;
  movePolarisTemplate(id: number, direction: 'up' | 'down'): Promise<void>;
  resetDefaultPolarisTemplates(type: DayPeriodType): Promise<void>;

  // Phase 5: Routines, Logs, Streaks & Settings
  getRoutines(type?: DayPeriodType): Promise<RoutineItem[]>;
  addRoutineItem(input: AddRoutineInput): Promise<RoutineItem>;
  updateRoutineItem(id: number, input: UpdateRoutineInput): Promise<void>;
  deleteRoutineItem(id: number): Promise<void>;
  moveRoutineItem(id: number, direction: 'up' | 'down'): Promise<void>;
  getRoutineLogsByDate(shamsiDate: string): Promise<RoutineLog[]>;
  toggleRoutineCompletion(
    routineId: number,
    shamsiDate: string
  ): Promise<boolean>;
  getRoutineStreaks(): Promise<RoutineStreaks>;

  // Phase 6: Planning (Goals, Brain Dump, Quick Tasks)
  getGoals(): Promise<GoalItem[]>;
  addGoal(input: AddGoalInput): Promise<GoalItem>;
  updateGoal(id: number, input: UpdateGoalInput): Promise<void>;
  setGoalStatus(id: number, status: GoalStatus): Promise<void>;
  cycleGoalStatus(id: number): Promise<GoalStatus>;
  deleteGoal(id: number): Promise<void>;

  getBrainDumps(): Promise<BrainDump[]>;
  saveBrainDump(input: SaveBrainDumpInput): Promise<BrainDump>;
  deleteBrainDump(id: number): Promise<void>;

  getQuickTasks(): Promise<QuickTask[]>;
  addQuickTask(title: string, priority: TaskPriority): Promise<QuickTask>;
  updateQuickTask(
    id: number,
    title: string,
    priority: TaskPriority
  ): Promise<void>;
  toggleQuickTask(id: number): Promise<QuickTaskStatus>;
  deleteQuickTask(id: number): Promise<void>;

  getSettings(): Promise<Record<string, string>>;
  setSetting(key: string, value: string): Promise<void>;

  // Phase 7: Full Local JSON Export & Import
  exportFullBackup(): Promise<MindPulseBackupPayload>;
  importFullBackup(
    payload: MindPulseBackupPayload,
    mode: BackupRestoreMode
  ): Promise<{ importedRecords: number }>;
}
