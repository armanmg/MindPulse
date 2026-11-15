export type MoodType = 'good' | 'bad' | 'neutral' | 'busy';
export type SessionStatus = 'in_progress' | 'completed';
export type PainPleasureType = 'pleasure' | 'pain';
export type DayPeriodType = 'morning' | 'night';
export type GoalLevel = 'monthly' | 'weekly' | 'daily';
export type GoalStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';
export type QuickTaskStatus = 'todo' | 'done';

export interface MoodEntry {
  id: number;
  mood: MoodType;
  reason: string | null;
  selected_cliche: string | null;
  created_at: string;
}

export interface ClicheResponse {
  id: number;
  mood: MoodType;
  text: string;
  is_default: number;
  sort_order: number;
}

export interface FiveStepSession {
  id: number;
  title: string;
  step1_answer: string;
  step2_answer: string;
  step3_answer: string;
  step4_answer: string;
  step5_answer: string;
  status: SessionStatus;
  created_at: string;
}

export interface BadToGoodTrick {
  id: number;
  title: string;
  step1_answer: string;
  step2_answer: string;
  step3_answer: string;
  step4_answer: string;
  step5_answer: string;
  needs_five_steps: number;
  linked_five_step_id: number | null;
  created_at: string;
}

export interface PainPleasureDecision {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface PainPleasureItem {
  id: number;
  decision_id: number;
  type: PainPleasureType;
  sort_order: number;
  content: string;
}

export interface PainPleasureDecisionSummary extends PainPleasureDecision {
  pleasureCount: number;
  painCount: number;
}

export interface PainPleasureDecisionDetail {
  decision: PainPleasureDecision;
  pleasureItems: PainPleasureItem[];
  painItems: PainPleasureItem[];
}

export interface PolarisFieldAnswer {
  question: string;
  answer: string;
}

export interface PolarisEntry {
  id: number;
  type: DayPeriodType;
  date: string; // YYYY/MM/DD Shamsi
  fields_data: string; // JSON serialized PolarisFieldAnswer[]
  created_at: string;
  updated_at: string;
}

export interface PolarisFieldTemplate {
  id: number;
  type: DayPeriodType;
  question: string;
  placeholder: string | null;
  sort_order: number;
  is_active: number;
}

export interface RoutineItem {
  id: number;
  type: DayPeriodType;
  title: string;
  description: string | null;
  audio_file_path: string | null;
  sort_order: number;
  created_at: string;
}

export interface RoutineLog {
  id: number;
  routine_id: number;
  date: string; // YYYY/MM/DD Shamsi
  is_completed: number;
  completed_at: string | null;
}

export interface GoalItem {
  id: number;
  title: string;
  description: string | null;
  level: GoalLevel;
  parent_goal_id: number | null;
  status: GoalStatus;
  target_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrainDump {
  id: number;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface QuickTask {
  id: number;
  title: string;
  priority: TaskPriority;
  status: QuickTaskStatus;
  created_at: string;
}

export interface SettingRow {
  key: string;
  value: string;
  updated_at: string;
}

export interface TableCountInfo {
  name: string;
  persianTitle: string;
  count: number;
}

export interface DatabaseDiagnostics {
  engineName: string;
  isNativeSQLite: boolean;
  totalTables: number;
  tables: TableCountInfo[];
  clicheCount: number;
  polarisTemplateCount: number;
  settings: Record<string, string>;
}

export type BackupRestoreMode = 'replace' | 'merge';

export interface MindPulseBackupTables {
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

export interface MindPulseBackupPayload {
  app: 'mindpulse';
  app_persian_name: 'نبض ذهن';
  version: string;
  exported_at: string;
  shamsi_date: string;
  tables: MindPulseBackupTables;
}
