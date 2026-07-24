import { CategoryId, CategoryOption, ScheduleItem, TimeSlot, GridConfig } from '@/lib/types';

export const DEFAULT_GRID_CONFIG: GridConfig = {
  startTime: '08:00',
  endTime: '18:00',
  intervalMinutes: 30,
  selectedDays: [1, 2, 3, 4, 5], // Default Monday to Friday
  isConfigured: false,
  tableWidthPx: 960,
  tableHeightPx: 600,
  tableBackgroundColor: '#ffffff',
  tableFontFamily: 'inter',
  tableFontSize: 'sm',
};

export const CATEGORIES: Record<CategoryId, CategoryOption> = {
  work: {
    id: 'work',
    name: 'Work & Projects',
    color: '#3b82f6',
    borderColor: '#2563eb',
    textColor: '#1d4ed8',
    bgLight: '#eff6ff',
  },
  meeting: {
    id: 'meeting',
    name: 'Meetings',
    color: '#8b5cf6',
    borderColor: '#7c3aed',
    textColor: '#6d28d9',
    bgLight: '#f5f3ff',
  },
  study: {
    id: 'study',
    name: 'Study & Learning',
    color: '#10b981',
    borderColor: '#059669',
    textColor: '#047857',
    bgLight: '#ecfdf5',
  },
  fitness: {
    id: 'fitness',
    name: 'Health & Fitness',
    color: '#f59e0b',
    borderColor: '#d97706',
    textColor: '#b45309',
    bgLight: '#fffbeb',
  },
  personal: {
    id: 'personal',
    name: 'Personal Time',
    color: '#ec4899',
    borderColor: '#db2777',
    textColor: '#be185d',
    bgLight: '#fdf2f8',
  },
  other: {
    id: 'other',
    name: 'Other',
    color: '#6b7280',
    borderColor: '#4b5563',
    textColor: '#374151',
    bgLight: '#f9fafb',
  },
};

export const DAYS_OF_WEEK = [
  { id: 0, full: 'Sunday', short: 'Sun' },
  { id: 1, full: 'Monday', short: 'Mon' },
  { id: 2, full: 'Tuesday', short: 'Tue' },
  { id: 3, full: 'Wednesday', short: 'Wed' },
  { id: 4, full: 'Thursday', short: 'Thu' },
  { id: 5, full: 'Friday', short: 'Fri' },
  { id: 6, full: 'Saturday', short: 'Sat' },
];

/**
 * Convert HH:mm string to total minutes from midnight
 */
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

/**
 * Format total minutes into HH:mm (24h)
 */
export function minutesToTimeStr(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Format HH:mm into 12-hour AM/PM string (e.g., "09:30 AM")
 */
export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = m.toString().padStart(2, '0');
  return `${displayH}:${displayM} ${period}`;
}

/**
 * Calculate formatted duration string between two HH:mm times
 */
export function getDurationString(startTime: string, endTime: string): string {
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const diff = Math.max(0, endMin - startMin);

  const hours = Math.floor(diff / 60);
  const mins = diff % 60;

  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

/**
 * Generate time slots array for weekly grid based on start, end, and interval minutes
 */
export function generateTimeSlots(
  startTime: string,
  endTime: string,
  intervalMinutes: number
): TimeSlot[] {
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);

  const slots: TimeSlot[] = [];
  let index = 0;

  for (let current = startMin; current < endMin; current += intervalMinutes) {
    const timeStr = minutesToTimeStr(current);
    slots.push({
      index,
      timeStr,
      label: formatTime12h(timeStr),
      minutes: current,
    });
    index++;
  }

  return slots;
}

/**
 * Given start and end slot index, return HH:mm startTime and HH:mm endTime
 */
export function getTimesFromSlotRange(
  startSlotIndex: number,
  endSlotIndex: number,
  slots: TimeSlot[],
  intervalMinutes: number
): { startTime: string; endTime: string } {
  const minIdx = Math.min(startSlotIndex, endSlotIndex);
  const maxIdx = Math.max(startSlotIndex, endSlotIndex);

  const startSlot = slots[minIdx] || slots[0];
  const endSlotMin = (slots[maxIdx]?.minutes || 0) + intervalMinutes;

  return {
    startTime: startSlot.timeStr,
    endTime: minutesToTimeStr(endSlotMin),
  };
}

/**
 * Check if two time ranges overlap
 */
export function doTimesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);

  return Math.max(s1, s2) < Math.min(e1, e2);
}

/**
 * Detect all overlapping conflicts for a given list of weekly schedules
 */
export function findConflictingScheduleIds(schedules: ScheduleItem[]): Set<string> {
  const conflictingIds = new Set<string>();

  for (let i = 0; i < schedules.length; i++) {
    for (let j = i + 1; j < schedules.length; j++) {
      const itemA = schedules[i];
      const itemB = schedules[j];

      const haveCommonDay = itemA.daysOfWeek.some((d) => itemB.daysOfWeek.includes(d));

      if (
        haveCommonDay &&
        doTimesOverlap(itemA.startTime, itemA.endTime, itemB.startTime, itemB.endTime)
      ) {
        conflictingIds.add(itemA.id);
        conflictingIds.add(itemB.id);
      }
    }
  }

  return conflictingIds;
}

export const DEMO_SCHEDULES: ScheduleItem[] = [
  {
    id: 'demo-1',
    title: 'Morning Team Standup',
    description: 'Daily sync with development and design team',
    daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
    startTime: '09:00',
    endTime: '09:30',
    category: 'meeting',
    color: CATEGORIES.meeting.color,
    createdAt: Date.now() - 50000,
  },
  {
    id: 'demo-2',
    title: 'Deep Work / Coding',
    description: 'Focus on core features implementation',
    daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
    startTime: '10:00',
    endTime: '12:00',
    category: 'work',
    color: CATEGORIES.work.color,
    createdAt: Date.now() - 40000,
  },
  {
    id: 'demo-3',
    title: 'Gym & Cardio Session',
    description: 'Strength training workout',
    daysOfWeek: [2, 4], // Tue, Thu
    startTime: '08:00',
    endTime: '09:30',
    category: 'fitness',
    color: CATEGORIES.fitness.color,
    createdAt: Date.now() - 30000,
  },
  {
    id: 'demo-4',
    title: 'UI Design & Next.js Study',
    description: 'Learn modern Web APIs and CSS grid',
    daysOfWeek: [3], // Wed
    startTime: '13:00',
    endTime: '15:00',
    category: 'study',
    color: CATEGORIES.study.color,
    createdAt: Date.now() - 20000,
  },
  {
    id: 'demo-5',
    title: 'Dinner & Relaxation',
    description: 'Weekly team social night',
    daysOfWeek: [5], // Fri
    startTime: '18:00',
    endTime: '20:00',
    category: 'personal',
    color: CATEGORIES.personal.color,
    createdAt: Date.now() - 10000,
  },
];
