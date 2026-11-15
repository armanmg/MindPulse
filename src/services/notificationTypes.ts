export type ReminderTargetRoute =
  | 'polaris_morning'
  | 'routine_morning'
  | 'routine_night'
  | 'planning_tomorrow';

export interface NotificationScheduleItem {
  id: ReminderTargetRoute;
  settingTimeKey: string;
  settingEnabledKey: string;
  title: string;
  body: string;
  defaultTime: string;
}

export const REMINDER_DEFINITIONS: NotificationScheduleItem[] = [
  {
    id: 'polaris_morning',
    settingTimeKey: 'notif_polaris_morning',
    settingEnabledKey: 'notif_polaris_morning_on',
    title: 'قطب‌نمای صبح 🧭',
    body: 'قطب‌نمای امروزت رو تنظیم کن 🧭',
    defaultTime: '08:00',
  },
  {
    id: 'routine_morning',
    settingTimeKey: 'notif_routine_morning',
    settingEnabledKey: 'notif_routine_morning_on',
    title: 'روتین صبح ☀️',
    body: 'وقت روتین صبحت رسیده ☀️',
    defaultTime: '08:00',
  },
  {
    id: 'routine_night',
    settingTimeKey: 'notif_routine_night',
    settingEnabledKey: 'notif_routine_night_on',
    title: 'روتین شب 🌙',
    body: 'وقت روتین شبت رسیده 🌙',
    defaultTime: '22:00',
  },
  {
    id: 'planning_tomorrow',
    settingTimeKey: 'notif_planning_tomorrow',
    settingEnabledKey: 'notif_planning_tomorrow_on',
    title: 'برنامه فردا 📝',
    body: 'برنامه فردات رو نوشتی؟ 📝',
    defaultTime: '21:55',
  },
];

export function parseHourMinute(timeStr: string): {
  hour: number;
  minute: number;
} {
  const parts = timeStr.split(':').map((p) => parseInt(p, 10));
  const hour =
    Number.isFinite(parts[0]) && parts[0] >= 0 && parts[0] <= 23 ? parts[0] : 8;
  const minute =
    Number.isFinite(parts[1]) && parts[1] >= 0 && parts[1] <= 59 ? parts[1] : 0;
  return { hour, minute };
}

export interface NotificationService {
  syncSchedules(settings: Record<string, string>): Promise<{
    scheduledCount: number;
    permissionGranted: boolean;
  }>;
  sendTestNotification(title: string, body: string): Promise<boolean>;
  subscribeToResponses(
    onTarget: (target: ReminderTargetRoute) => void
  ): () => void;
}
