import { StoreWorkingHours, YardStore } from '../types';

export const DEFAULT_WORKING_HOURS: StoreWorkingHours = {
  openHour: 8,
  openMinute: 0,
  closeHour: 21,
  closeMinute: 0,
  daysOpen: [0, 1, 2, 3, 4, 6], // Sunday - Thursday & Saturday
  labelAr: 'السبت - الخميس: 8:00 ص - 9:00 م',
};

export interface StoreStatusEvaluation {
  isOpen: boolean;
  statusLabelAr: string;
  statusLabelEn: string;
  scheduleSummaryAr: string;
  scheduleSummaryEn: string;
  timeRangeAr: string;
  timeRangeEn: string;
  currentRiyadhTimeStr: string;
}

function formatArabic12Hour(hour: number, minute: number): string {
  const period = hour >= 12 ? 'م' : 'ص';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}

function format24Hour(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Extracts day-of-week (0..6), hour (0..23), minute (0..59) in Saudi Arabia (Asia/Riyadh).
 */
function getRiyadhClockParts(date: Date): { dayIndex: number; minutesOfDay: number; formattedTime: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Riyadh',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);

    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    const wd = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
    const hrRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? date.getHours());
    const minRaw = Number(parts.find((p) => p.type === 'minute')?.value ?? date.getMinutes());
    const hr = hrRaw === 24 ? 0 : hrRaw;

    return {
      dayIndex: weekdayMap[wd] ?? date.getDay(),
      minutesOfDay: hr * 60 + minRaw,
      formattedTime: formatArabic12Hour(hr, minRaw),
    };
  } catch {
    return {
      dayIndex: date.getDay(),
      minutesOfDay: date.getHours() * 60 + date.getMinutes(),
      formattedTime: formatArabic12Hour(date.getHours(), date.getMinutes()),
    };
  }
}

export function evaluateStoreOpenStatus(store: YardStore, now: Date = new Date()): StoreStatusEvaluation {
  const wh = store.workingHours || DEFAULT_WORKING_HOURS;
  const { dayIndex, minutesOfDay, formattedTime } = getRiyadhClockParts(now);

  const openTotal = wh.openHour * 60 + wh.openMinute;
  const closeTotal = wh.closeHour * 60 + wh.closeMinute;
  const days = Array.isArray(wh.daysOpen) && wh.daysOpen.length > 0 ? wh.daysOpen : DEFAULT_WORKING_HOURS.daysOpen;

  let isWithinSchedule = false;
  if (days.includes(dayIndex)) {
    if (openTotal === closeTotal) {
      isWithinSchedule = true; // 24 hours
    } else if (closeTotal > openTotal) {
      isWithinSchedule = minutesOfDay >= openTotal && minutesOfDay < closeTotal;
    } else {
      // Overnight schedule (e.g., 16:00 -> 02:00)
      isWithinSchedule = minutesOfDay >= openTotal || minutesOfDay < closeTotal;
    }
  }

  // If store has workingHours defined, compute from workingHours; otherwise honor explicit store.isOpen
  const isOpen = store.workingHours ? isWithinSchedule : (typeof store.isOpen === 'boolean' ? store.isOpen : isWithinSchedule);

  const timeRangeAr = `${formatArabic12Hour(wh.openHour, wh.openMinute)} - ${formatArabic12Hour(wh.closeHour, wh.closeMinute)}`;
  const timeRangeEn = `${format24Hour(wh.openHour, wh.openMinute)} - ${format24Hour(wh.closeHour, wh.closeMinute)}`;
  const scheduleSummaryAr = wh.labelAr || (days.includes(5) ? `يومياً: ${timeRangeAr}` : `السبت - الخميس: ${timeRangeAr}`);
  const scheduleSummaryEn = days.includes(5) ? `Daily: ${timeRangeEn}` : `Sat - Thu: ${timeRangeEn}`;

  return {
    isOpen,
    statusLabelAr: isOpen ? 'مفتوح الآن' : 'مغلق حالياً',
    statusLabelEn: isOpen ? 'Open Now' : 'Closed',
    scheduleSummaryAr,
    scheduleSummaryEn,
    timeRangeAr,
    timeRangeEn,
    currentRiyadhTimeStr: formattedTime,
  };
}
