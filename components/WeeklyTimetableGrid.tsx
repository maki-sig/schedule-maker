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
import { Check, X, Plus, AlertCircle, Sparkles, Clock, MousePointer2, Camera, FileDown } from 'lucide-react';

interface WeeklyTimetableGridProps {
  gridConfig: GridConfig;
  schedules: ScheduleItem[];
  conflictingIds: Set<string>;
  isAddModeActive: boolean;
  onConfirmSelection: (selection: { daysOfWeek: number[]; startTime: string; endTime: string }) => void;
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
      daysOfWeek: [selectionInfo.dayOfWeek],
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
    return schedules.filter((s) => s.daysOfWeek.includes(dayId));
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

  const [isExporting, setIsExporting] = useState(false);

  const exportPNG = async () => {
    setIsExporting(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const element = document.getElementById('timetable-capture-area');
      if (!element) return;

      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#09090b' : '#ffffff',
      });

      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = `weekly_timetable_${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
    } catch (e) {
      console.error('Failed to export PNG', e);
    } finally {
      setIsExporting(false);
    }
  };

  const exportPDF = async () => {
    setIsExporting(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const element = document.getElementById('timetable-capture-area');
      if (!element) return;

      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#09090b' : '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width / 2.5, canvas.height / 2.5],
      });

      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2.5, canvas.height / 2.5);
      pdf.save(`weekly_timetable_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Failed to export PDF', e);
    } finally {
      setIsExporting(false);
    }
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

  const gridRowsStyle = {
    display: 'grid',
    gridTemplateRows: `repeat(${timeSlots.length}, minmax(0, 1fr))`,
    height: '100%',
  };

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
      {/* Main Grid Visualizer */}
      <div
        ref={gridRef}
        id="timetable-capture-area"
        className="flex-1 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-xl overflow-hidden flex flex-col relative select-none h-[calc(100vh-170px)] min-h-[450px] max-h-[750px]"
      >
        {/* Header Row: Days of Week */}
        <div style={gridColumnsStyle} className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 sticky top-0 z-20">
          <div className="p-1.5 text-center text-xs font-bold uppercase tracking-wider text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 flex items-center justify-center gap-1.5 bg-zinc-50 dark:bg-zinc-900/90">
            <button
              onClick={exportPNG}
              disabled={isExporting}
              title="Export as PNG image (table only)"
              className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={exportPDF}
              disabled={isExporting}
              title="Export as PDF file (table only)"
              className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
            </button>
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
        <div className="relative flex-1 overflow-hidden flex flex-col min-h-0">
          <div style={gridColumnsStyle} className="relative flex-1 h-full min-h-0 flex">
            {/* Time Slot Markers Column */}
            <div style={gridRowsStyle} className="border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 w-full">
              {timeSlots.map((slot) => (
                <div
                  key={slot.index}
                  className="h-full border-b border-zinc-100 dark:border-zinc-800/50 px-1.5 text-right text-[10px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center justify-end leading-none"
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
                  className="relative border-r border-zinc-200/80 dark:border-zinc-800/80 last:border-r-0 h-full flex flex-col min-h-0"
                >
                  {/* Slot Rows */}
                  <div style={gridRowsStyle} className="absolute inset-0 z-0">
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
                          className={`h-full border-b border-zinc-100 dark:border-zinc-800/40 transition-all cursor-pointer relative ${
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
                  </div>

                  {/* Existing Schedule Event Cards Overlay */}
                  <div className="absolute inset-0 z-10 pointer-events-none">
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
                          className={`absolute left-1 right-1 rounded-xl p-2 border text-xs shadow-md transition-all hover:scale-[1.02] hover:z-30 cursor-pointer overflow-hidden flex flex-col justify-between pointer-events-auto ${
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
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Permanent Selection Panel Side Panel */}
      <div className="w-full lg:w-72 shrink-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xl flex flex-col h-[calc(100vh-170px)] min-h-[450px] max-h-[750px] justify-between select-none">
        {selectionInfo ? (
          <>
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Selection Active</h3>
            </div>

            <div className="space-y-4 py-4 flex-1">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Selected Day</span>
                <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400 mt-1 block">
                  {selectionInfo.dayName}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Time Range</span>
                <span className="text-sm font-extrabold text-zinc-800 dark:text-zinc-200 mt-1 block">
                  {selectionInfo.startTime} – {selectionInfo.endTime}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Calculated Duration</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/40 inline-block mt-1">
                  {selectionInfo.duration}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <button
                onClick={handleConfirm}
                className="w-full py-3 rounded-2xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.01] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Confirm Selection
              </button>
              <button
                onClick={clearSelection}
                className="w-full py-2.5 rounded-2xl text-xs font-bold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="p-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-850 text-zinc-400">
                <MousePointer2 className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Selection Panel</h3>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-4 flex-1">
              <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-500 dark:text-blue-400 flex items-center justify-center mb-3 animate-pulse">
                <MousePointer2 className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">No Selection</h4>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 max-w-[180px] leading-relaxed">
                Click and drag vertically on the timetable grid to highlight boxes and schedule an event.
              </p>
            </div>

            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <div className="bg-zinc-50 dark:bg-zinc-850 p-3 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 text-center">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block">Timetable Helper</span>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 leading-normal">
                  💡 Double-click or click-drag to choose exactly which time slot to schedule.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
