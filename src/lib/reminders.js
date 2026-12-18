import { Capacitor } from '@capacitor/core';

const BASE_ID = 710000;
const RESERVED_END = 799998;
const DEFAULT_MINUTES = [30 * 1440, 14 * 1440, 7 * 1440, 0];
const TEST_DATE_VALUES = { insuranceDate:'2027-12-01', insuranceValidUntil:'2027-11-30', vignetteValidUntil:'2027-03-31', motValidUntil:'2027-06-30', nextServiceDate:'2027-02-15', oilChangeDate:'2026-11-15', brakeCheckDate:'2027-02-15', tireCheckDate:'2027-04-15' };
const DATE_FIELDS = [
  ['insuranceDate', 'Další platba pojištění'],
  ['insuranceValidUntil', 'Konec platnosti pojištění'],
  ['vignetteValidUntil', 'Konec dálniční známky'],
  ['motValidUntil', 'Konec technické kontroly (STK)'],
  ['nextServiceDate', 'Pravidelný servis'],
  ['oilChangeDate', 'Výměna oleje'],
  ['brakeCheckDate', 'Kontrola brzd'],
  ['tireCheckDate', 'Kontrola pneumatik']
];

function localDateAt(dateString, minutesBefore) {
  const [year, month, day] = String(dateString).split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day, 9, 0, 0, 0);
  date.setMinutes(date.getMinutes() - minutesBefore);
  return date;
}

function reminderOffsets(car, field) {
  const setting = car.reminderSettings?.[field] || 'default';
  if (setting === 'off') return [];
  if (setting === 'default') return DEFAULT_MINUTES;
  if (setting === '14,7,0') return [14 * 1440, 7 * 1440, 0];
  if (setting === '7,0') return [7 * 1440, 0];
  if (setting === '60,0') return [60, 0];
  if (setting === '0') return [0];
  return DEFAULT_MINUTES;
}

export async function syncVehicleReminders(cars = []) {
  if (!Capacitor.isNativePlatform()) return 0;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return 0;

  const pending = await LocalNotifications.getPending();
  const owned = (pending.notifications || []).filter(item => item.id >= BASE_ID && item.id <= RESERVED_END);
  if (owned.length) await LocalNotifications.cancel({ notifications: owned.map(item => ({ id: item.id })) });

  const now = new Date();
  const notifications = [];
  let id = BASE_ID;
  for (const car of cars) {
    const carName = car.name || [car.make, car.model].filter(Boolean).join(' ') || 'Vozidlo';
    for (const [field, label] of DATE_FIELDS) {
      const dateString = car[field];
      if (String(car.notes || '').includes('TESTOVACÍ ÚDAJE') && dateString === TEST_DATE_VALUES[field]) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateString || ''))) continue;
      for (const minutes of reminderOffsets(car, field)) {
        const at = localDateAt(dateString, minutes);
        if (!at || at <= now || id > RESERVED_END) { id += 1; continue; }
        const days = Math.floor(minutes / 1440);
        const timing = minutes === 0 ? 'v den termínu' : minutes < 1440 ? 'za ' + minutes + ' minut' : 'za ' + days + ' dní';
        notifications.push({
          id: id++,
          title: minutes === 0 ? 'SAFARIO – termín dnes' : 'SAFARIO – připomínka',
          body: label + ' – ' + carName + '. Připomínka ' + timing + '.',
          schedule: { at, allowWhileIdle: true },
          channelId: 'safario-reminders',
          extra: { carId: String(car.id), field, minutesBefore: minutes }
        });
      }
    }
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  return notifications.length;
}
