import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet,
  TouchableOpacity, FlatList, Alert, Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

type Reminder = {
  id: string;
  medicineName: string;
  dosage: string;
  time: string;
};

export default function HomeScreen() {
  const [expoPushToken, setExpoPushToken] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [time, setTime] = useState('');
  const [reminders, setReminders] = useState<Reminder[]>([]);

  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    registerForPushNotificationsAsync().then(token => {
      if (token) setExpoPushToken(token);
    });

    notificationListener.current =
      Notifications.addNotificationReceivedListener(notification => {
        console.log('Notifikasi diterima:', notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(response => {
        console.log('Response notifikasi:', response);
      });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  const addReminder = async () => {
    if (!medicineName || !dosage || !time) {
      Alert.alert('Error', 'Mohon isi semua field terlebih dahulu!');
      return;
    }

    const newReminder: Reminder = {
      id: Date.now().toString(),
      medicineName,
      dosage,
      time,
    };

    setReminders(prev => [...prev, newReminder]);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💊 Pengingat Minum Obat',
        body: `Waktunya minum ${medicineName} ${dosage}mg — jam ${time}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        channelId: 'default',
      },
    });

    Alert.alert('Berhasil!', `Reminder untuk ${medicineName} ditambahkan.`);
    setMedicineName('');
    setDosage('');
    setTime('');
  };

  const deleteReminder = (id: string) => {
    Alert.alert(
      'Hapus Reminder',
      'Yakin ingin menghapus reminder ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => {
          setReminders(prev => prev.filter(r => r.id !== id));
        }},
      ]
    );
  };

  const renderItem = ({ item }: { item: Reminder }) => (
    <View style={styles.reminderItem}>
      <Text style={styles.pillEmoji}>💊</Text>
      <View style={styles.reminderInfo}>
        <Text style={styles.medicineName}>{item.medicineName} {item.dosage}mg</Text>
        <Text style={styles.reminderTime}>🕐 {item.time} • Setiap hari</Text>
      </View>
      <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteReminder(item.id)}>
        <Text style={styles.deleteBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>💊 Medicine Reminder</Text>
        <Text style={styles.headerSubtitle}>Jangan lupa minum obat hari ini</Text>
      </View>

      <FlatList
        data={reminders}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.scrollContent}
        ListHeaderComponent={
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Tambah Reminder Baru</Text>
              <TextInput
                style={styles.input}
                placeholder="Nama obat (cth: Paracetamol)"
                value={medicineName}
                onChangeText={setMedicineName}
                placeholderTextColor="#aaa"
              />
              <TextInput
                style={styles.input}
                placeholder="Dosis dalam mg (cth: 500)"
                value={dosage}
                onChangeText={setDosage}
                keyboardType="numeric"
                placeholderTextColor="#aaa"
              />
              <TextInput
                style={styles.input}
                placeholder="Jam minum (cth: 08:00)"
                value={time}
                onChangeText={setTime}
                placeholderTextColor="#aaa"
              />
              <TouchableOpacity style={styles.addButton} onPress={addReminder}>
                <Text style={styles.addButtonText}>+ Tambah Reminder</Text>
              </TouchableOpacity>
            </View>

            {reminders.length > 0 && (
              <Text style={styles.sectionLabel}>
                Jadwal Aktif ({reminders.length})
              </Text>
            )}
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Belum ada reminder.</Text>
            <Text style={styles.emptySubText}>Tambahkan jadwal minum obat di atas.</Text>
          </View>
        }
        renderItem={renderItem}
        ListFooterComponent={
          <View style={styles.tokenCard}>
            <Text style={styles.tokenLabel}>📱 Expo Push Token</Text>
            <Text style={styles.tokenValue}>
              {expoPushToken || 'Expo Go - Local Notification Only'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    Alert.alert('Info', 'Gunakan physical device.');
    return;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    Alert.alert('Permission Ditolak', 'Izinkan notifikasi di pengaturan HP.');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563eb',
    });
  }

  return 'Expo Go - Local Only';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#2563eb',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: '#bfdbfe', marginTop: 4 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: '#e5e7eb',
  },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    marginBottom: 10,
    color: '#111',
    backgroundColor: '#fafafa',
  },
  addButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
    marginTop: 4,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 0.5,
    borderColor: '#e5e7eb',
  },
  pillEmoji: { fontSize: 24, marginRight: 12 },
  reminderInfo: { flex: 1 },
  medicineName: { fontSize: 14, fontWeight: '600', color: '#111' },
  reminderTime: { fontSize: 12, color: '#888', marginTop: 2 },
  deleteBtn: {
    backgroundColor: '#fee2e2',
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: { fontSize: 15, color: '#888', fontWeight: '500' },
  emptySubText: { fontSize: 12, color: '#aaa', marginTop: 4 },
  tokenCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  tokenLabel: { fontSize: 11, fontWeight: '600', color: '#2563eb', marginBottom: 4 },
  tokenValue: { fontSize: 10, color: '#555', lineHeight: 16 },
});