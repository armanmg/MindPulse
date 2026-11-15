import { NavigatorScreenParams } from '@react-navigation/native';
import { DayPeriodType, MoodType } from '../db/types';

export type MainTabParamList = {
  Home: undefined;
  Polaris: undefined;
  Planning: undefined;
  Tools:
    | { highlightTool?: 'five_steps' | 'bad_to_good' | 'pain_pleasure' }
    | undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Settings: undefined;
  ClicheManager: { initialMood?: MoodType } | undefined;

  // Phase 3 Tool Screens
  FiveSteps:
    | {
        initialMode?: 'wizard' | 'history';
        prefillTitle?: string;
        linkToBadToGoodId?: number;
        viewSessionId?: number;
      }
    | undefined;
  BadToGood:
    | {
        initialMode?: 'wizard' | 'history';
        viewTrickId?: number;
      }
    | undefined;
  PainPleasureList: undefined;
  PainPleasureDetail: {
    decisionId?: number;
    initialTitle?: string;
  };

  // Phase 4 Polaris Screens
  PolarisFieldsManager: { initialType?: DayPeriodType } | undefined;

  // Phase 5 Routine & Notification Screens
  RoutineDaily: { initialType?: DayPeriodType } | undefined;
  RoutineManager: { initialType?: DayPeriodType } | undefined;
  NotificationSettings: undefined;

  // Phase 6 Planning Screens
  BrainDump: undefined;

  // Phase 7 Backup & Restore Screen
  Backup: undefined;
};
