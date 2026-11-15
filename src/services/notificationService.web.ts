import {
  NotificationService,
  REMINDER_DEFINITIONS,
  ReminderTargetRoute,
} from './notificationTypes';

class WebNotificationService implements NotificationService {
  async syncSchedules(settings: Record<string, string>): Promise<{
    scheduledCount: number;
    permissionGranted: boolean;
  }> {
    if (settings.notifications_enabled === 'false') {
      return { scheduledCount: 0, permissionGranted: true };
    }

    let count = 0;
    for (const def of REMINDER_DEFINITIONS) {
      if (settings[def.settingEnabledKey] !== 'false') {
        count += 1;
      }
    }

    let granted = true;
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (window.Notification.permission === 'default') {
        try {
          const res = await window.Notification.requestPermission();
          granted = res === 'granted';
        } catch {
          granted = false;
        }
      } else {
        granted = window.Notification.permission === 'granted';
      }
    }

    return { scheduledCount: count, permissionGranted: granted };
  }

  async sendTestNotification(title: string, body: string): Promise<boolean> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (window.Notification.permission === 'granted') {
          new window.Notification(title, { body });
          return true;
        }
      } catch {
        // Fallback to in-app toast handled by caller
      }
    }
    return true;
  }

  subscribeToResponses(
    _onTarget: (target: ReminderTargetRoute) => void
  ): () => void {
    return () => {};
  }
}

export const notificationService: NotificationService =
  new WebNotificationService();
