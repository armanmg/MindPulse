import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  NotificationService,
  parseHourMinute,
  REMINDER_DEFINITIONS,
  ReminderTargetRoute,
} from './notificationTypes';

const CHANNEL_ID = 'mindpulse-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NativeNotificationService implements NotificationService {
  private async ensureAndroidChannel(): Promise<void> {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'یادآورهای روزانه نبض ذهن',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#53D8FB',
      });
    }
  }

  async syncSchedules(settings: Record<string, string>): Promise<{
    scheduledCount: number;
    permissionGranted: boolean;
  }> {
    await this.ensureAndroidChannel();

    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) {
      return { scheduledCount: 0, permissionGranted: false };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (settings.notifications_enabled === 'false') {
      return { scheduledCount: 0, permissionGranted: true };
    }

    let count = 0;
    for (const def of REMINDER_DEFINITIONS) {
      const itemEnabled = settings[def.settingEnabledKey] !== 'false';
      if (!itemEnabled) continue;

      const timeStr = settings[def.settingTimeKey] || def.defaultTime;
      const { hour, minute } = parseHourMinute(timeStr);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: def.title,
          body: def.body,
          sound: 'default',
          data: { target: def.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: CHANNEL_ID,
          hour,
          minute,
        },
      });
      count += 1;
    }

    return { scheduledCount: count, permissionGranted: true };
  }

  async sendTestNotification(title: string, body: string): Promise<boolean> {
    await this.ensureAndroidChannel();
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { target: 'routine_morning' },
      },
      trigger: null,
    });
    return true;
  }

  subscribeToResponses(
    onTarget: (target: ReminderTargetRoute) => void
  ): () => void {
    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const target = response.notification.request.content.data
          ?.target as ReminderTargetRoute | undefined;
        if (target) {
          onTarget(target);
        }
      }
    );
    return () => sub.remove();
  }
}

export const notificationService: NotificationService =
  new NativeNotificationService();
