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

  // Export functionality removed (UI buttons deleted). Functions kept out to avoid unused dynamic imports.

  const activeDays = useMemo(() => {
    if (!gridConfig.selectedDays || gridConfig.selectedDays.length === 0) {
      return DAYS_OF_WEEK;
    }
    return DAYS_OF_WEEK.filter((d) => gridConfig.selectedDays.includes(d.id));
  }, [gridConfig.selectedDays]);

  // UI/UX Dynamic Row Heights:
  // 30 minute slot = 52px height
  // 60 minute slot = 84px height
  const slotHeight = gridConfig.intervalMinutes === 30 ? 52 : 84;
  const gridHeightValue = timeSlots.length * slotHeight;
  const headerHeight = 48;
  const totalTableHeight = gridHeightValue + headerHeight;
  const tableWidth = gridConfig.tableWidthPx || 960;
  const tableHeight = gridConfig.tableHeightPx || 600;
  const tableBackgroundColor = gridConfig.tableBackgroundColor || '#ffffff';
  const tableFontFamily =
    gridConfig.tableFontFamily === 'mono'
      ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
      : gridConfig.tableFontFamily === 'serif'
      ? 'ui-serif, Georgia, Cambria, serif'
      : 'Inter, ui-sans-serif, system-ui, sans-serif';
  const tableFontSize =
    gridConfig.tableFontSize === 'base' ? '13px' : gridConfig.tableFontSize === 'xs' ? '11px' : '12px';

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
    <div className="w-full flex flex-col gap-6 lg:flex-row items-start lg:pr-72">
      {/* Main Grid Visualizer */}
      <div
        ref={gridRef}
        id="timetable-capture-area"
        style={{
          width: `${tableWidth}px`,
          height: `${Math.min(tableHeight, totalTableHeight + 24)}px`,
          maxHeight: 'calc(100vh - 170px)',
          backgroundColor: tableBackgroundColor,
          fontFamily: tableFontFamily,
          fontSize: tableFontSize,
        }}
        className="min-w-0 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden flex flex-col relative select-none max-w-full mx-auto self-center"
      >
        {/* Header Row: Days of Week */}
        <div style={gridColumnsStyle} className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 sticky top-0 z-20">
          <div className="p-1.5 text-center text-xs font-bold uppercase tracking-wider text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 flex items-center justify-center gap-1.5 bg-zinc-50 dark:bg-zinc-900/90">
            {/* Export buttons removed as requested */}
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
                <div className="text-[10px] text-zinc-400 font-medium mt-0.5 font-mono">
                  {getSchedulesForDay(day.id).length} items
                </div>
              </div>
            );
          })}
        </div>

        {/* Timetable Body */}
        <div className="relative flex-1 overflow-y-auto flex flex-col min-h-0">
          <div style={{ ...gridColumnsStyle, height: `${gridHeightValue}px` }} className="relative flex-1 min-h-0 flex">
            {/* Time Slot Markers Column */}
            <div style={gridRowsStyle} className="border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 w-full">
              {timeSlots.map((slot) => (
                <div
                  key={slot.index}
                  className="h-full border-b border-zinc-100 dark:border-zinc-800/50 px-1.5 text-right text-[9px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center justify-end leading-none font-mono"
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

                      const cardColor = item.color || '#3b82f6';
                      const bgOpacity = item.styleOpacity !== undefined ? item.styleOpacity : 0.85;

                      const hexToRgba = (hex: string, opacity: number) => {
                        const r = parseInt(hex.slice(1, 3), 16);
                        const g = parseInt(hex.slice(3, 5), 16);
                        const b = parseInt(hex.slice(5, 7), 16);
                        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
                      };

                      const getContrastTextColor = (hexColor: string) => {
                        const r = parseInt(hexColor.slice(1, 3), 16);
                        const g = parseInt(hexColor.slice(3, 5), 16);
                        const b = parseInt(hexColor.slice(5, 7), 16);
                        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
                        return yiq >= 150 ? '#09090b' : '#ffffff';
                      };

                      const backgroundColor = hexToRgba(cardColor, bgOpacity);
                      const textColor = getContrastTextColor(cardColor);
                      const borderType = item.styleBorderType || 'left';
                      const borderRadius = item.styleBorderRadius || 'lg';

                      const radiusClass =
                        borderRadius === 'none'
                          ? 'rounded-none'
                          : borderRadius === 'sm'
                          ? 'rounded-sm'
                          : borderRadius === 'md'
                          ? 'rounded-md'
                          : 'rounded-xl';

                      let cardStyle: React.CSSProperties = {
                        top: pos.top,
                        height: pos.height,
                        backgroundColor,
                        color: textColor,
                        fontFamily:
                          item.styleFontFamily === 'mono'
                            ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
                            : item.styleFontFamily === 'serif'
                            ? 'ui-serif, Georgia, Cambria, serif'
                            : 'Inter, ui-sans-serif, system-ui, sans-serif',
                        fontSize:
                          item.styleFontSize === 'base'
                            ? '13px'
                            : item.styleFontSize === 'sm'
                            ? '11px'
                            : '9px',
                      };

                      const outlineColor = isConflict ? '#f43f5e' : 'rgba(156, 163, 175, 0.2)';

                      if (borderType === 'left') {
                        cardStyle.borderLeftWidth = '3px';
                        cardStyle.borderLeftColor = cardColor;
                        cardStyle.borderTopColor = outlineColor;
                        cardStyle.borderRightColor = outlineColor;
                        cardStyle.borderBottomColor = outlineColor;
                      } else if (borderType === 'full') {
                        cardStyle.borderWidth = '1px';
                        cardStyle.borderTopColor = isConflict ? '#f43f5e' : cardColor;
                        cardStyle.borderRightColor = isConflict ? '#f43f5e' : cardColor;
                        cardStyle.borderBottomColor = isConflict ? '#f43f5e' : cardColor;
                        cardStyle.borderLeftColor = isConflict ? '#f43f5e' : cardColor;
                      } else {
                        cardStyle.borderWidth = '0px';
                      }

                      return (
                        <div
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditSchedule(item);
                          }}
                          style={cardStyle}
                          className={`absolute inset-x-0 p-2 border text-xs shadow-sm hover:brightness-95 transition-all hover:z-30 cursor-pointer overflow-hidden flex flex-col justify-between pointer-events-auto ${radiusClass} ${
                            isConflict ? 'ring-2 ring-rose-500 animate-pulse' : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-1">
                              <h4 className="font-bold break-words whitespace-normal leading-snug tracking-tight">
                                {item.title}
                              </h4>
                              {isConflict && (
                                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              )}
                            </div>

                            <div
                              className="opacity-80 mt-0.5 leading-none"
                              style={{
                                fontFamily: cardStyle.fontFamily,
                                fontSize: cardStyle.fontSize === '13px' ? '10px' : cardStyle.fontSize === '11px' ? '9px' : '8px',
                                fontWeight: 700,
                              }}
                            >
                              {formatTime12h(item.startTime)} - {formatTime12h(item.endTime)}
                            </div>

                            {item.description && (
                              <p
                                className="opacity-75 break-words whitespace-normal mt-0.5"
                                style={{
                                  fontFamily: cardStyle.fontFamily,
                                  fontSize: cardStyle.fontSize === '13px' ? '10px' : cardStyle.fontSize === '11px' ? '9px' : '8px',
                                }}
                              >
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="text-[9px] font-bold opacity-75 uppercase tracking-wider">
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
      <div className="w-full lg:w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 shadow-xl flex flex-col h-full lg:h-[calc(100vh-3.5rem)] min-h-[450px] justify-start select-none lg:fixed lg:right-0 lg:top-[3.5rem] lg:shadow-2xl">
        {selectionInfo ? (
          <>
            <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Selection Active</h3>
            </div>

            <div className="space-y-3 py-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Selected Day</span>
                <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400 mt-1 block">
                  {selectionInfo.dayName}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Time Range</span>
                <span className="text-sm font-extrabold text-zinc-800 dark:text-zinc-200 mt-1 block font-mono">
                  {selectionInfo.startTime} – {selectionInfo.endTime}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Calculated Duration</span>
                <span className="text-[10px] font-bold px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/40 inline-block mt-1 font-mono">
                  {selectionInfo.duration}
                </span>
              </div>
            </div>

            <div className="mt-1 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <button
                onClick={handleConfirm}
                className="w-full py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Confirm Selection
              </button>
              <button
                onClick={clearSelection}
                className="w-full py-2.5 text-xs font-bold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Selection Panel</h3>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-3 flex-1">
              <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">No Selection</h4>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 max-w-[180px] leading-relaxed">
                Click and drag vertically on the timetable grid to highlight boxes and schedule an event.
              </p>
            </div>

            <div className="mt-2 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <button
                type="button"
                disabled
                className="w-full py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 cursor-not-allowed opacity-80"
              >
                Save as PNG
              </button>
              <button
                type="button"
                disabled
                className="w-full py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 cursor-not-allowed opacity-80"
              >
                Save as PDF
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
