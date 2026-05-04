import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  } as any),
});

const STORAGE_KEY = '@reading_reminder';

export async function registerForPushNotificationsAsync() {
  let token;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  return finalStatus === 'granted';
}

export async function scheduleReadingReminder(hour: number, minute: number) {
  // Cancelar previos
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Guardar en storage
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ hour, minute, active: true }));

  // Programar diario
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📖 ¡Es hora de tu lectura diaria!",
      body: "Relájate un momento y continúa escuchando tu audiolibro favorito.",
      data: { url: '/(tabs)' },
    },
    trigger: {
      hour,
      minute,
      repeats: true,
      type: Notifications.SchedulableTriggerInputTypes.DAILY
    } as any,
  });
}

export async function getScheduledReminder() {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : { hour: 20, minute: 0, active: false };
}

export async function cancelReminder() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ active: false }));
}
