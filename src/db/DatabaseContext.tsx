import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { notificationService } from '../services/notificationService';
import { getJalaliInfo } from '../utils/jalali';
import { createDatabaseEngine } from './engine';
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
import { DEFAULT_SETTINGS } from './seed';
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
  PainPleasureDecisionDetail,
  PainPleasureDecisionSummary,
  PolarisEntry,
  PolarisFieldTemplate,
  QuickTask,
  QuickTaskStatus,
  RoutineItem,
  RoutineLog,
  TaskPriority,
} from './types';

interface DatabaseContextValue {
  engine: DatabaseEngine;
  isReady: boolean;
  error: string | null;
  diagnostics: DatabaseDiagnostics | null;
  clicheResponses: ClicheResponse[];
  polarisTemplates: PolarisFieldTemplate[];
  polarisEntries: PolarisEntry[];
  recentMoods: MoodEntry[];
  fiveStepSessions: FiveStepSession[];
  badToGoodTricks: BadToGoodTrick[];
  painPleasureDecisions: PainPleasureDecisionSummary[];
  routines: RoutineItem[];
  todayRoutineLogs: RoutineLog[];
  streaks: RoutineStreaks;
  streakDays: number;
  goals: GoalItem[];
  brainDumps: BrainDump[];
  quickTasks: QuickTask[];
  settings: Record<string, string>;
  refresh: () => Promise<void>;

  // Phase 2 Actions
  addMood: (input: AddMoodInput) => Promise<MoodEntry>;
  removeMood: (id: number) => Promise<void>;
  addCliche: (mood: MoodType, text: string) => Promise<void>;
  editCliche: (id: number, text: string) => Promise<void>;
  removeCliche: (id: number) => Promise<void>;
  resetMoodCliches: (mood: MoodType) => Promise<void>;

  // Phase 3 Actions
  saveFiveStep: (input: SaveFiveStepInput) => Promise<FiveStepSession>;
  removeFiveStep: (id: number) => Promise<void>;
  saveBadToGood: (input: SaveBadToGoodInput) => Promise<BadToGoodTrick>;
  removeBadToGood: (id: number) => Promise<void>;
  savePainPleasure: (
    input: SavePainPleasureInput
  ) => Promise<PainPleasureDecisionDetail>;
  removePainPleasure: (id: number) => Promise<void>;
  getPainPleasureDetail: (
    id: number
  ) => Promise<PainPleasureDecisionDetail | null>;

  // Phase 4 Actions
  upsertPolaris: (input: UpsertPolarisInput) => Promise<PolarisEntry>;
  removePolaris: (id: number) => Promise<void>;
  addPolarisField: (input: PolarisTemplateInput) => Promise<void>;
  editPolarisField: (
    id: number,
    question: string,
    placeholder?: string | null
  ) => Promise<void>;
  removePolarisField: (id: number) => Promise<void>;
  movePolarisField: (id: number, direction: 'up' | 'down') => Promise<void>;
  resetPolarisFields: (type: DayPeriodType) => Promise<void>;

  // Phase 5 Actions
  addRoutine: (input: AddRoutineInput) => Promise<RoutineItem>;
  editRoutine: (id: number, input: UpdateRoutineInput) => Promise<void>;
  removeRoutine: (id: number) => Promise<void>;
  moveRoutine: (id: number, direction: 'up' | 'down') => Promise<void>;
  getRoutineLogsForDate: (shamsiDate: string) => Promise<RoutineLog[]>;
  toggleRoutineLog: (routineId: number, shamsiDate: string) => Promise<boolean>;
  updateSetting: (key: string, value: string) => Promise<void>;

  // Phase 6 Actions
  addGoal: (input: AddGoalInput) => Promise<GoalItem>;
  editGoal: (id: number, input: UpdateGoalInput) => Promise<void>;
  cycleGoal: (id: number) => Promise<GoalStatus>;
  setGoalStatus: (id: number, status: GoalStatus) => Promise<void>;
  removeGoal: (id: number) => Promise<void>;

  saveBrainDump: (input: SaveBrainDumpInput) => Promise<BrainDump>;
  removeBrainDump: (id: number) => Promise<void>;

  addQuickTask: (title: string, priority: TaskPriority) => Promise<QuickTask>;
  editQuickTask: (
    id: number,
    title: string,
    priority: TaskPriority
  ) => Promise<void>;
  toggleQuickTask: (id: number) => Promise<QuickTaskStatus>;
  removeQuickTask: (id: number) => Promise<void>;

  // Phase 7 Actions
  exportBackup: () => Promise<MindPulseBackupPayload>;
  importBackup: (
    payload: MindPulseBackupPayload,
    mode: BackupRestoreMode
  ) => Promise<{ importedRecords: number }>;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const engine = useMemo(() => createDatabaseEngine(), []);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<DatabaseDiagnostics | null>(
    null
  );
  const [clicheResponses, setClicheResponses] = useState<ClicheResponse[]>([]);
  const [polarisTemplates, setPolarisTemplates] = useState<
    PolarisFieldTemplate[]
  >([]);
  const [polarisEntries, setPolarisEntries] = useState<PolarisEntry[]>([]);
  const [recentMoods, setRecentMoods] = useState<MoodEntry[]>([]);
  const [fiveStepSessions, setFiveStepSessions] = useState<FiveStepSession[]>(
    []
  );
  const [badToGoodTricks, setBadToGoodTricks] = useState<BadToGoodTrick[]>([]);
  const [painPleasureDecisions, setPainPleasureDecisions] = useState<
    PainPleasureDecisionSummary[]
  >([]);
  const [routines, setRoutines] = useState<RoutineItem[]>([]);
  const [todayRoutineLogs, setTodayRoutineLogs] = useState<RoutineLog[]>([]);
  const [streaks, setStreaks] = useState<RoutineStreaks>({
    overall: 0,
    morning: 0,
    night: 0,
  });
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [brainDumps, setBrainDumps] = useState<BrainDump[]>([]);
  const [quickTasks, setQuickTasks] = useState<QuickTask[]>([]);
  const [settings, setSettings] =
    useState<Record<string, string>>(DEFAULT_SETTINGS);

  const loadSnapshot = useCallback(async () => {
    const todayKey = getJalaliInfo(new Date()).dateKey;
    const [
      diag,
      cliches,
      polarisTpl,
      polarisList,
      moods,
      fiveSteps,
      tricks,
      decisions,
      routineList,
      todayLogs,
      streakSummary,
      goalList,
      brainList,
      quickList,
      cfg,
    ] = await Promise.all([
      engine.getDiagnostics(),
      engine.getClicheResponses(),
      engine.getPolarisTemplates(),
      engine.getPolarisEntries(),
      engine.getRecentMoodEntries(7),
      engine.getFiveStepSessions(),
      engine.getBadToGoodTricks(),
      engine.getPainPleasureDecisions(),
      engine.getRoutines(),
      engine.getRoutineLogsByDate(todayKey),
      engine.getRoutineStreaks(),
      engine.getGoals(),
      engine.getBrainDumps(),
      engine.getQuickTasks(),
      engine.getSettings(),
    ]);
    setDiagnostics(diag);
    setClicheResponses(cliches);
    setPolarisTemplates(polarisTpl);
    setPolarisEntries(polarisList);
    setRecentMoods(moods);
    setFiveStepSessions(fiveSteps);
    setBadToGoodTricks(tricks);
    setPainPleasureDecisions(decisions);
    setRoutines(routineList);
    setTodayRoutineLogs(todayLogs);
    setStreaks(streakSummary);
    setGoals(goalList);
    setBrainDumps(brainList);
    setQuickTasks(quickList);
    setSettings(cfg);
  }, [engine]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await engine.init();
        await loadSnapshot();
        const cfg = await engine.getSettings();
        notificationService.syncSchedules(cfg).catch(() => {});
        if (mounted) {
          setIsReady(true);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'خطا در راه‌اندازی دیتابیس لوکال'
          );
          setIsReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [engine, loadSnapshot]);

  // Phase 2 Callbacks
  const addMood = useCallback(
    async (input: AddMoodInput) => {
      const entry = await engine.addMoodEntry(input);
      await loadSnapshot();
      return entry;
    },
    [engine, loadSnapshot]
  );

  const removeMood = useCallback(
    async (id: number) => {
      await engine.deleteMoodEntry(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const addCliche = useCallback(
    async (mood: MoodType, text: string) => {
      await engine.addClicheResponse(mood, text);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const editCliche = useCallback(
    async (id: number, text: string) => {
      await engine.updateClicheResponse(id, text);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const removeCliche = useCallback(
    async (id: number) => {
      await engine.deleteClicheResponse(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const resetMoodCliches = useCallback(
    async (mood: MoodType) => {
      await engine.resetDefaultClichesForMood(mood);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  // Phase 3 Callbacks
  const saveFiveStep = useCallback(
    async (input: SaveFiveStepInput) => {
      const session = await engine.saveFiveStepSession(input);
      await loadSnapshot();
      return session;
    },
    [engine, loadSnapshot]
  );

  const removeFiveStep = useCallback(
    async (id: number) => {
      await engine.deleteFiveStepSession(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const saveBadToGood = useCallback(
    async (input: SaveBadToGoodInput) => {
      const trick = await engine.saveBadToGoodTrick(input);
      await loadSnapshot();
      return trick;
    },
    [engine, loadSnapshot]
  );

  const removeBadToGood = useCallback(
    async (id: number) => {
      await engine.deleteBadToGoodTrick(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const savePainPleasure = useCallback(
    async (input: SavePainPleasureInput) => {
      const detail = await engine.savePainPleasureDecision(input);
      await loadSnapshot();
      return detail;
    },
    [engine, loadSnapshot]
  );

  const removePainPleasure = useCallback(
    async (id: number) => {
      await engine.deletePainPleasureDecision(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const getPainPleasureDetail = useCallback(
    async (id: number) => engine.getPainPleasureDecisionDetail(id),
    [engine]
  );

  // Phase 4 Callbacks
  const upsertPolaris = useCallback(
    async (input: UpsertPolarisInput) => {
      const saved = await engine.upsertPolarisEntry(input);
      await loadSnapshot();
      return saved;
    },
    [engine, loadSnapshot]
  );

  const removePolaris = useCallback(
    async (id: number) => {
      await engine.deletePolarisEntry(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const addPolarisField = useCallback(
    async (input: PolarisTemplateInput) => {
      await engine.addPolarisTemplate(input);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const editPolarisField = useCallback(
    async (id: number, question: string, placeholder?: string | null) => {
      await engine.updatePolarisTemplate(id, question, placeholder);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const removePolarisField = useCallback(
    async (id: number) => {
      await engine.deletePolarisTemplate(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const movePolarisField = useCallback(
    async (id: number, direction: 'up' | 'down') => {
      await engine.movePolarisTemplate(id, direction);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const resetPolarisFields = useCallback(
    async (type: DayPeriodType) => {
      await engine.resetDefaultPolarisTemplates(type);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  // Phase 5 Callbacks
  const addRoutine = useCallback(
    async (input: AddRoutineInput) => {
      const created = await engine.addRoutineItem(input);
      await loadSnapshot();
      return created;
    },
    [engine, loadSnapshot]
  );

  const editRoutine = useCallback(
    async (id: number, input: UpdateRoutineInput) => {
      await engine.updateRoutineItem(id, input);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const removeRoutine = useCallback(
    async (id: number) => {
      await engine.deleteRoutineItem(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const moveRoutine = useCallback(
    async (id: number, direction: 'up' | 'down') => {
      await engine.moveRoutineItem(id, direction);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const getRoutineLogsForDate = useCallback(
    async (shamsiDate: string) => engine.getRoutineLogsByDate(shamsiDate),
    [engine]
  );

  const toggleRoutineLog = useCallback(
    async (routineId: number, shamsiDate: string) => {
      const completed = await engine.toggleRoutineCompletion(
        routineId,
        shamsiDate
      );
      await loadSnapshot();
      return completed;
    },
    [engine, loadSnapshot]
  );

  const updateSetting = useCallback(
    async (key: string, value: string) => {
      await engine.setSetting(key, value);
      const updatedCfg = await engine.getSettings();
      setSettings(updatedCfg);
      await notificationService.syncSchedules(updatedCfg).catch(() => {});
    },
    [engine]
  );

  // Phase 6 Callbacks
  const addGoal = useCallback(
    async (input: AddGoalInput) => {
      const created = await engine.addGoal(input);
      await loadSnapshot();
      return created;
    },
    [engine, loadSnapshot]
  );

  const editGoal = useCallback(
    async (id: number, input: UpdateGoalInput) => {
      await engine.updateGoal(id, input);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const cycleGoal = useCallback(
    async (id: number) => {
      const next = await engine.cycleGoalStatus(id);
      await loadSnapshot();
      return next;
    },
    [engine, loadSnapshot]
  );

  const setGoalStatus = useCallback(
    async (id: number, status: GoalStatus) => {
      await engine.setGoalStatus(id, status);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const removeGoal = useCallback(
    async (id: number) => {
      await engine.deleteGoal(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const saveBrainDump = useCallback(
    async (input: SaveBrainDumpInput) => {
      const saved = await engine.saveBrainDump(input);
      await loadSnapshot();
      return saved;
    },
    [engine, loadSnapshot]
  );

  const removeBrainDump = useCallback(
    async (id: number) => {
      await engine.deleteBrainDump(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const addQuickTask = useCallback(
    async (title: string, priority: TaskPriority) => {
      const created = await engine.addQuickTask(title, priority);
      await loadSnapshot();
      return created;
    },
    [engine, loadSnapshot]
  );

  const editQuickTask = useCallback(
    async (id: number, title: string, priority: TaskPriority) => {
      await engine.updateQuickTask(id, title, priority);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  const toggleQuickTask = useCallback(
    async (id: number) => {
      const next = await engine.toggleQuickTask(id);
      await loadSnapshot();
      return next;
    },
    [engine, loadSnapshot]
  );

  const removeQuickTask = useCallback(
    async (id: number) => {
      await engine.deleteQuickTask(id);
      await loadSnapshot();
    },
    [engine, loadSnapshot]
  );

  // Phase 7 Callbacks
  const exportBackup = useCallback(
    async () => engine.exportFullBackup(),
    [engine]
  );

  const importBackup = useCallback(
    async (payload: MindPulseBackupPayload, mode: BackupRestoreMode) => {
      const result = await engine.importFullBackup(payload, mode);
      await loadSnapshot();
      const updatedCfg = await engine.getSettings();
      await notificationService.syncSchedules(updatedCfg).catch(() => {});
      return result;
    },
    [engine, loadSnapshot]
  );

  const value = useMemo<DatabaseContextValue>(
    () => ({
      engine,
      isReady,
      error,
      diagnostics,
      clicheResponses,
      polarisTemplates,
      polarisEntries,
      recentMoods,
      fiveStepSessions,
      badToGoodTricks,
      painPleasureDecisions,
      routines,
      todayRoutineLogs,
      streaks,
      streakDays: streaks.overall,
      goals,
      brainDumps,
      quickTasks,
      settings,
      refresh: loadSnapshot,
      addMood,
      removeMood,
      addCliche,
      editCliche,
      removeCliche,
      resetMoodCliches,
      saveFiveStep,
      removeFiveStep,
      saveBadToGood,
      removeBadToGood,
      savePainPleasure,
      removePainPleasure,
      getPainPleasureDetail,
      upsertPolaris,
      removePolaris,
      addPolarisField,
      editPolarisField,
      removePolarisField,
      movePolarisField,
      resetPolarisFields,
      addRoutine,
      editRoutine,
      removeRoutine,
      moveRoutine,
      getRoutineLogsForDate,
      toggleRoutineLog,
      updateSetting,
      addGoal,
      editGoal,
      cycleGoal,
      setGoalStatus,
      removeGoal,
      saveBrainDump,
      removeBrainDump,
      addQuickTask,
      editQuickTask,
      toggleQuickTask,
      removeQuickTask,
      exportBackup,
      importBackup,
    }),
    [
      engine,
      isReady,
      error,
      diagnostics,
      clicheResponses,
      polarisTemplates,
      polarisEntries,
      recentMoods,
      fiveStepSessions,
      badToGoodTricks,
      painPleasureDecisions,
      routines,
      todayRoutineLogs,
      streaks,
      goals,
      brainDumps,
      quickTasks,
      settings,
      loadSnapshot,
      addMood,
      removeMood,
      addCliche,
      editCliche,
      removeCliche,
      resetMoodCliches,
      saveFiveStep,
      removeFiveStep,
      saveBadToGood,
      removeBadToGood,
      savePainPleasure,
      removePainPleasure,
      getPainPleasureDetail,
      upsertPolaris,
      removePolaris,
      addPolarisField,
      editPolarisField,
      removePolarisField,
      movePolarisField,
      resetPolarisFields,
      addRoutine,
      editRoutine,
      removeRoutine,
      moveRoutine,
      getRoutineLogsForDate,
      toggleRoutineLog,
      updateSetting,
      addGoal,
      editGoal,
      cycleGoal,
      setGoalStatus,
      removeGoal,
      saveBrainDump,
      removeBrainDump,
      addQuickTask,
      editQuickTask,
      toggleQuickTask,
      removeQuickTask,
      exportBackup,
      importBackup,
    ]
  );

  return (
    <DatabaseContext.Provider value={value}>
      {children}
    </DatabaseContext.Provider>
  );
};

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) {
    throw new Error('useDatabase must be used inside DatabaseProvider');
  }
  return ctx;
}
