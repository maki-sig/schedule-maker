'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ScheduleItem, GridConfig, SelectionState, TimeSlot } from '@/lib/types';
import {
  DAYS_OF_WEEK,
  generateTimeSlots,
  getTimesFromSlotRange,
  CATEGORIES,
  getDurationString,
  timeToMinutes,
  formatTime12h,
} from '@/utils/timeUtils';
import { Check, X, Plus, AlertCircle, Sparkles, Clock, MousePointer2 } from 'lucide-react';

interface WeeklyTimetableGridProps {
  gridConfig: GridConfig;
  schedules: ScheduleItem[];
  conflictingIds: Set<string>;
  isAddModeActive: boolean;
  onConfirmSelection: (selection: { dayOfWeek: number; startTime: string; endTime: string }) => void;
  onEditSchedule: (schedule: ScheduleItem) => void;
  onToggleAddMode: (active: boolean) => void;
}

export const WeeklyTimetableGrid: React.FC<WeeklyTimetableGridProps> = ({
  gridConfig,
  schedules,
  conflictingIds,
  isAddModeActive,
  onConfirmSelection,
  onEditSchedule,
  onToggleAddMode,
}) => {
  const timeSlots = useMemo(() => {
    return generateTimeSlots(
      gridConfig.startTime,
      gridConfig.endTime,
      gridConfig.intervalMinutes
    );
  }, [gridConfig]);

  const [selection, setSelection] = useState<SelectionState>({
    dayId: null,
    startSlotIndex: null,
    endSlotIndex: null,
    isDragging: false,
  });

  const gridRef = useRef<HTMLDivElement>(null);

  // Clear selection if mode toggled off
  useEffect(() => {
    if (!isAddModeActive) {
      setSelection({
        dayId: null,
        startSlotIndex: null,
        endSlotIndex: null,
        isDragging: false,
      });
    }
  }, [isAddModeActive]);

  // Global mouse up to stop drag selection
  useEffect(() => {
    const handleMouseUpGlobal = () => {
      if (selection.isDragging) {
        setSelection((prev) => ({ ...prev, isDragging: false }));
      }
    };

    window.addEventListener('mouseup', handleMouseUpGlobal);
    return () => window.removeEventListener('mouseup', handleMouseUpGlobal);
  }, [selection.isDragging]);

  const handleSlotMouseDown = (dayId: number, slotIdx: number) => {
    onToggleAddMode(true);
    setSelection({
      dayId,
      startSlotIndex: slotIdx,
      endSlotIndex: slotIdx,
      isDragging: true,
    });
  };

  const handleSlotMouseEnter = (dayId: number, slotIdx: number) => {
    if (selection.isDragging && selection.dayId === dayId) {
      setSelection((prev) => ({
        ...prev,
        endSlotIndex: slotIdx,
      }));
    }
  };

  const handleSlotClick = (dayId: number, slotIdx: number) => {
    if (!selection.isDragging && selection.dayId === dayId && selection.startSlotIndex !== null) {
      setSelection((prev) => ({
        ...prev,
        endSlotIndex: slotIdx,
      }));
    }
  };

  // Calculate selected range details
  const selectionInfo = useMemo(() => {
    if (
      selection.dayId === null ||
      selection.startSlotIndex === null ||
      selection.endSlotIndex === null
    ) {
      return null;
    }

    const { startTime, endTime } = getTimesFromSlotRange(
      selection.startSlotIndex,
      selection.endSlotIndex,
      timeSlots,
      gridConfig.intervalMinutes
    );

    const dayObj = DAYS_OF_WEEK.find((d) => d.id === selection.dayId);
    const duration = getDurationString(startTime, endTime);

    return {
      dayOfWeek: selection.dayId,
      dayName: dayObj?.full || '',
      startTime,
      endTime,
      duration,
      minSlot: Math.min(selection.startSlotIndex, selection.endSlotIndex),
      maxSlot: Math.max(selection.startSlotIndex, selection.endSlotIndex),
    };
  }, [selection, timeSlots, gridConfig.intervalMinutes]);

  const handleConfirm = () => {
    if (!selectionInfo) return;
    onConfirmSelection({
      dayOfWeek: selectionInfo.dayOfWeek,
      startTime: selectionInfo.startTime,
      endTime: selectionInfo.endTime,
    });
  };

  const clearSelection = () => {
    setSelection({
      dayId: null,
      startSlotIndex: null,
      endSlotIndex: null,
      isDragging: false,
    });
    onToggleAddMode(false);
  };

  // Map schedules to specific slots
  const getSchedulesForDay = (dayId: number) => {
    return schedules.filter((s) => s.dayOfWeek === dayId);
  };

  const calculateCardPosition = (item: ScheduleItem) => {
    const gridStartMin = timeToMinutes(gridConfig.startTime);
    const gridEndMin = timeToMinutes(gridConfig.endTime);
    const totalGridMin = Math.max(1, gridEndMin - gridStartMin);

    const startMin = timeToMinutes(item.startTime);
    const endMin = timeToMinutes(item.endTime);

    const clampedStartMin = Math.max(gridStartMin, startMin);
    const clampedEndMin = Math.min(gridEndMin, endMin);

    const topPercent = ((clampedStartMin - gridStartMin) / totalGridMin) * 100;
    const heightPercent = (Math.max(15, clampedEndMin - clampedStartMin) / totalGridMin) * 100;

    return {
      top: `${topPercent}%`,
      height: `${heightPercent}%`,
    };
  };

  const activeDays = useMemo(() => {
    if (!gridConfig.selectedDays || gridConfig.selectedDays.length === 0) {
      return DAYS_OF_WEEK;
    }
    return DAYS_OF_WEEK.filter((d) => gridConfig.selectedDays.includes(d.id));
  }, [gridConfig.selectedDays]);

  const gridColumnsStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(${activeDays.length + 1}, minmax(0, 1fr))`,
  };

  return (
    <div className="w-full flex flex-col space-y-4">
      {/* Main Grid Visualizer */}
      <div
        ref={gridRef}
        className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-xl overflow-hidden flex flex-col relative select-none"
      >
        {/* Header Row: Days of Week */}
        <div style={gridColumnsStyle} className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 sticky top-0 z-20">
          <div className="p-3 text-center text-xs font-bold uppercase tracking-wider text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          {activeDays.map((day) => {
            const isSelectedDay = selectionInfo?.dayOfWeek === day.id;
            return (
              <div
                key={day.id}
                className={`p-3 text-center border-r border-zinc-200 dark:border-zinc-800 last:border-r-0 transition-colors ${
                  isSelectedDay ? 'bg-blue-100/60 dark:bg-blue-900/40 font-black' : ''
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  {day.full}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium mt-0.5">
                  {getSchedulesForDay(day.id).length} items
                </div>
              </div>
            );
          })}
        </div>

        {/* Timetable Body */}
        <div className="relative overflow-y-auto max-h-[680px] flex-1">
          <div style={gridColumnsStyle} className="relative min-h-[500px]">
            {/* Time Slot Markers Column */}
            <div className="border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40">
              {timeSlots.map((slot) => (
                <div
                  key={slot.index}
                  className="h-5 border-b border-zinc-100 dark:border-zinc-800/50 px-1.5 text-right text-[10px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center justify-end leading-none"
                >
                  {slot.label}
                </div>
              ))}
            </div>

            {/* Day Columns */}
            {activeDays.map((day) => {
              const daySchedules = getSchedulesForDay(day.id);
              const isCurrentDaySelected = selectionInfo?.dayOfWeek === day.id;

              return (
                <div
                  key={day.id}
                  className="relative border-r border-zinc-200/80 dark:border-zinc-800/80 last:border-r-0"
                >
                  {/* Slot Rows */}
                  {timeSlots.map((slot) => {
                    const isHighlighted =
                      isCurrentDaySelected &&
                      selectionInfo &&
                      slot.index >= selectionInfo.minSlot &&
                      slot.index <= selectionInfo.maxSlot;

                    const isStartSlot = isHighlighted && slot.index === selectionInfo?.minSlot;
                    const isEndSlot = isHighlighted && slot.index === selectionInfo?.maxSlot;

                    return (
                      <div
                        key={slot.index}
                        onMouseDown={() => handleSlotMouseDown(day.id, slot.index)}
                        onMouseEnter={() => handleSlotMouseEnter(day.id, slot.index)}
                        onClick={() => handleSlotClick(day.id, slot.index)}
                        className={`h-5 border-b border-zinc-100 dark:border-zinc-800/40 transition-all cursor-pointer relative ${
                          isHighlighted
                            ? 'bg-blue-500/30 dark:bg-blue-600/40 border-blue-400'
                            : 'hover:bg-blue-50/40 dark:hover:bg-blue-950/20'
                        }`}
                      >
                        {isStartSlot && (
                          <div className="absolute inset-0 flex items-center justify-center bg-blue-600/80 text-white text-[8px] font-bold z-10 pointer-events-none leading-none">
                            ▸ {selectionInfo.startTime}
                          </div>
                        )}
                        {isEndSlot && !isStartSlot && (
                          <div className="absolute inset-0 flex items-center justify-center bg-blue-600/80 text-white text-[8px] font-bold z-10 pointer-events-none leading-none">
                            ▾ {selectionInfo.endTime}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Existing Schedule Event Cards Overlay */}
                  {daySchedules.map((item) => {
                    const pos = calculateCardPosition(item);
                    const isConflict = conflictingIds.has(item.id);
                    const categoryObj = CATEGORIES[item.category] || CATEGORIES.other;

                    return (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditSchedule(item);
                        }}
                        style={{
                          top: pos.top,
                          height: pos.height,
                          backgroundColor: categoryObj.bgLight,
                          borderColor: isConflict ? '#ef4444' : categoryObj.borderColor,
                        }}
                        className={`absolute left-1 right-1 rounded-xl p-2 border text-xs shadow-md transition-all hover:scale-[1.02] hover:z-30 cursor-pointer overflow-hidden flex flex-col justify-between ${
                          isConflict ? 'ring-2 ring-rose-500 animate-pulse' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <h4
                              className="font-bold truncate text-zinc-900 leading-snug"
                              style={{ color: categoryObj.textColor }}
                            >
                              {item.title}
                            </h4>
                            {isConflict && (
                              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            )}
                          </div>

                          <div className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400 mt-0.5">
                            {formatTime12h(item.startTime)} - {formatTime12h(item.endTime)}
                          </div>

                          {item.description && (
                            <p className="text-[10px] text-zinc-500 line-clamp-1 mt-0.5">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                          {getDurationString(item.startTime, item.endTime)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Confirmation Bar when boxes are highlighted */}
        {selectionInfo && (
          <div className="sticky bottom-0 left-0 right-0 p-4 bg-zinc-900/95 dark:bg-zinc-800/95 border-t border-zinc-700/80 text-white backdrop-blur-md z-40 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom-5 duration-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-600 text-white">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-blue-400">
                    {selectionInfo.dayName}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-bold border border-zinc-700">
                    {selectionInfo.startTime} – {selectionInfo.endTime}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                  Highlighted Duration: {selectionInfo.duration}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={clearSelection}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Clear Selection
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                Confirm Selection & Enter Details
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
