import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

const BASE_ID = 710000;
const RESERVED_END = 799998;
const REMINDER_DAYS = [30, 14, 7, 0];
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

function localDateAtNine(dateString, daysBefore) {
  const [year, month, day] = String(dateString).split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day, 9, 0, 0, 0);
  date.setDate(date.getDate() - daysBefore);
  return date;
}

export async function syncVehicleReminders(cars = []) {
  if (!Capacitor.isNativePlatform()) return 0;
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
      for (const days of REMINDER_DAYS) {
        const at = localDateAtNine(dateString, days);
        if (!at || at <= now || id > RESERVED_END) { id += 1; continue; }
        notifications.push({
          id: id++,
          title: days === 0 ? 'SAFARIO – termín dnes' : 'SAFARIO – připomínka za ' + days + ' dní',
          body: label + ' – ' + carName + '. ' + (days === 0 ? 'Dnes končí platnost / nastává termín.' : 'Termín: ' + new Date(dateString + 'T12:00:00').toLocaleDateString('cs-CZ') + '.'),
          schedule: { at, allowWhileIdle: true },
          channelId: 'safario-reminders',
          extra: { carId: String(car.id), field, days }
        });
      }
    }
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  return notifications.length;
}
