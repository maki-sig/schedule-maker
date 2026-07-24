export type CategoryId = 'work' | 'study' | 'fitness' | 'personal' | 'meeting' | 'other';

export interface CategoryOption {
  id: CategoryId;
  name: string;
  color: string;
  borderColor: string;
  textColor: string;
  bgLight: string;
}

export interface GridConfig {
  startTime: string; // e.g. "08:00"
  endTime: string;   // e.g. "18:00"
  intervalMinutes: 30 | 60; // 30 mins or 1 hour
  selectedDays: number[]; // e.g. [1, 2, 3, 4, 5] for Mon-Fri or [0..6] for full week
  isConfigured: boolean;
  tableWidthPx?: number;
  tableHeightPx?: number;
  tableBackgroundColor?: string;
  tableFontFamily?: 'inter' | 'mono' | 'serif';
  tableFontSize?: 'xs' | 'sm' | 'base';
}

export interface ScheduleItem {
  id: string;
  title: string;
  description?: string;
  daysOfWeek: number[]; // e.g. [1, 3, 5] for Mon, Wed, Fri
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  category: CategoryId;
  color: string;
  createdAt: number;
  styleBorderType?: 'left' | 'full' | 'none';
  styleBorderRadius?: 'none' | 'sm' | 'md' | 'lg';
  styleOpacity?: number; // opacity level, e.g. 0.1 to 1.0
  styleFontFamily?: string; // e.g. 'Inter', 'mono', 'serif'
  styleFontSize?: 'xs' | 'sm' | 'base'; // text size preset
}

export interface TimeSlot {
  index: number;
  timeStr: string;   // "08:30"
  label: string;     // "08:30 AM"
  minutes: number;   // 510
}

export interface SelectionState {
  dayId: number | null;
  startSlotIndex: number | null;
  endSlotIndex: number | null;
  isDragging: boolean;
}

export interface ActionToast {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  type: 'info' | 'success' | 'warning' | 'error';
}
