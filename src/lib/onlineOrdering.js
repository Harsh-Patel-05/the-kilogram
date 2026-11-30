import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase.js';
import { hours } from '../data/site.js';
import { DELIVERY_PHONE_DISPLAY } from '../data/restaurantLocation.js';

const istClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
});

const WEEKDAY_MAP = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

export function minutesNowIST(d = new Date()) {
  const parts = istClock.formatToParts(d);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}

export function weekdayNowIST(d = new Date()) {
  const parts = istClock.formatToParts(d);
  const wd = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  return WEEKDAY_MAP[wd] ?? d.getDay();
}

/** Default: Monday–Friday only */
export function isDeliveryDay(day, deliveryDays = [1, 2, 3, 4, 5]) {
  return (deliveryDays || [1, 2, 3, 4, 5]).includes(day);
}

export function isWithinOnlineOrderSchedule(now = new Date(), deliveryDays = [1, 2, 3, 4, 5]) {
  const day = weekdayNowIST(now);
  if (!isDeliveryDay(day, deliveryDays)) return false;
  const m = minutesNowIST(now);
  return hours.slots.some((s) => m >= s.open && m < s.close);
}

/** Next slot open label, e.g. "6 PM" or "11 AM tomorrow". */
export function nextOpenLabel(now = new Date(), deliveryDays = [1, 2, 3, 4, 5]) {
  const day = weekdayNowIST(now);
  const m = minutesNowIST(now);
  const days = deliveryDays || [1, 2, 3, 4, 5];

  if (isDeliveryDay(day, days)) {
    const nextToday = hours.slots.find((s) => m < s.open);
    if (nextToday) return nextToday.openLabel;
  }

  for (let i = 1; i <= 7; i += 1) {
    const d = (day + i) % 7;
    if (!isDeliveryDay(d, days)) continue;
    const label = hours.slots[0]?.openLabel || '11 AM';
    return i === 1 ? `${label} tomorrow` : label;
  }
  return hours.slots[0]?.openLabel || '6 PM';
}

export function scheduleDetail(now = new Date(), deliveryDays = [1, 2, 3, 4, 5]) {
  const day = weekdayNowIST(now);
  if (!isDeliveryDay(day, deliveryDays)) {
    return 'website delivery runs Mon–Fri';
  }
  const m = minutesNowIST(now);
  const current = hours.slots.find((s) => m >= s.open && m < s.close);
  if (current) return `until ${current.closeLabel}`;
  const next = hours.slots.find((s) => m < s.open);
  if (next) return `opens at ${next.openLabel}`;
  return `opens next weekday at ${hours.slots[0].openLabel}`;
}

/**
 * @param {{ mode?: string, manualEnabled?: boolean, pauseMessage?: string, deliveryDays?: number[] } | null | undefined} settings
 */
export function resolveOnlineOrderingEnabled(settings, now = new Date()) {
  const deliveryDays = Array.isArray(settings?.deliveryDays) ? settings.deliveryDays : [1, 2, 3, 4, 5];
  const scheduleOpen = isWithinOnlineOrderSchedule(now, deliveryDays);
  const nextOpen = nextOpenLabel(now, deliveryDays);
  const timingDetail = `Currently out of operating timings. We will be live at ${nextOpen}.`;
  const callHintClosed = `Need help? Call ${DELIVERY_PHONE_DISPLAY}`;

  const manual = settings?.mode === 'manual';
  const manualOn = Boolean(settings?.manualEnabled);

  // Always closed outside kitchen hours — timing message, never kitchen-load copy
  if (!scheduleOpen) {
    return {
      enabled: false,
      mode: manual ? 'manual' : 'auto',
      scheduleOpen: false,
      deliveryDays,
      nextOpenLabel: nextOpen,
      label: 'Outside operating hours',
      detail: timingDetail,
      callHint: callHintClosed,
      closedReason: 'hours',
    };
  }

  if (manual && !manualOn) {
    return {
      enabled: false,
      mode: 'manual',
      scheduleOpen: true,
      deliveryDays,
      nextOpenLabel: nextOpen,
      label: 'Outside operating hours',
      detail: timingDetail,
      callHint: callHintClosed,
      closedReason: 'paused',
    };
  }

  return {
    enabled: true,
    mode: manual ? 'manual' : 'auto',
    scheduleOpen: true,
    deliveryDays,
    nextOpenLabel: nextOpen,
    label: 'Online ordering open',
    detail: `Accepting orders ${scheduleDetail(now, deliveryDays)}`,
    callHint: null,
    closedReason: null,
  };
}

export function subscribeOnlineOrderingSettings(onData, onError) {
  try {
    return onSnapshot(
      doc(db, 'settings', 'onlineOrdering'),
      (snap) => {
        if (!snap.exists()) {
          onData({ mode: 'auto', manualEnabled: false, deliveryDays: [1, 2, 3, 4, 5], pauseMessage: '' });
          return;
        }
        const d = snap.data() || {};
        onData({
          mode: d.mode === 'manual' ? 'manual' : 'auto',
          manualEnabled: Boolean(d.manualEnabled),
          deliveryDays: Array.isArray(d.deliveryDays) ? d.deliveryDays : [1, 2, 3, 4, 5],
          pauseMessage: String(d.pauseMessage || ''),
        });
      },
      (err) => {
        onError?.(err);
        onData({ mode: 'auto', manualEnabled: false, deliveryDays: [1, 2, 3, 4, 5], pauseMessage: '' });
      },
    );
  } catch (err) {
    onError?.(err);
    onData({ mode: 'auto', manualEnabled: false, deliveryDays: [1, 2, 3, 4, 5], pauseMessage: '' });
    return () => {};
  }
}
