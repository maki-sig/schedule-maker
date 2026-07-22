'use client';

import React, { useState } from 'react';
import { GridConfig } from '@/lib/types';
import { Clock, Sliders, Calendar, Sparkles, Check } from 'lucide-react';
import { timeToMinutes, DAYS_OF_WEEK } from '@/utils/timeUtils';

interface ConfigPromptProps {
  initialConfig: GridConfig;
  onSaveConfig: (config: GridConfig) => void;
  onLoadDemo?: () => void;
}

export const ConfigPrompt: React.FC<ConfigPromptProps> = ({
  initialConfig,
  onSaveConfig,
  onLoadDemo,
}) => {
  const [startTime, setStartTime] = useState(initialConfig.startTime || '08:00');
  const [endTime, setEndTime] = useState(initialConfig.endTime || '18:00');
  const [intervalMinutes, setIntervalMinutes] = useState<30 | 60>(
    initialConfig.intervalMinutes || 30
  );
  const [selectedDays, setSelectedDays] = useState<number[]>(
    initialConfig.selectedDays && initialConfig.selectedDays.length > 0
      ? initialConfig.selectedDays
      : [1, 2, 3, 4, 5]
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleDay = (dayId: number) => {
    setSelectedDays((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length === 1) return prev; // Keep at least 1 day selected
        return prev.filter((d) => d !== dayId).sort((a, b) => a - b);
      } else {
        return [...prev, dayId].sort((a, b) => a - b);
      }
    });
    setErrorMsg(null);
  };

  const applyPreset = (preset: 'weekdays' | 'work_plus_sat' | 'full_week') => {
    if (preset === 'weekdays') {
      setSelectedDays([1, 2, 3, 4, 5]);
    } else if (preset === 'work_plus_sat') {
      setSelectedDays([1, 2, 3, 4, 5, 6]);
    } else {
      setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);

    if (endMin <= startMin) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    if (endMin - startMin < intervalMinutes) {
      setErrorMsg(`Time range must be at least ${intervalMinutes} minutes long.`);
      return;
    }

    if (selectedDays.length === 0) {
      setErrorMsg('Please select at least one day for your timetable.');
      return;
    }

    onSaveConfig({
      startTime,
      endTime,
      intervalMinutes,
      selectedDays,
      isConfigured: true,
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-12 text-center animate-in fade-in zoom-in-95 duration-300">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl p-8 relative overflow-hidden">
        {/* Header Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/25 mb-6">
          <Sliders className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
          Configure Weekly Timetable
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto">
          Choose your active days, daily timeframe range, and time slot interval.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6 text-left">
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-2xl text-xs font-semibold text-center">
              {errorMsg}
            </div>
          )}

          {/* Day Range Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-500" /> Active Days Range
              </label>

              {/* Quick Presets */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyPreset('weekdays')}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 cursor-pointer"
                >
                  Mon–Fri
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('full_week')}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 cursor-pointer"
                >
                  Full Week
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DAYS_OF_WEEK.map((day) => {
                const isSelected = selectedDays.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    className={`flex-1 py-2.5 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                        : 'bg-zinc-50 dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Time & End Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-500" /> Start Time
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full px-4 py-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold text-base focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500" /> End Time
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full px-4 py-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold text-base focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Time Slot Interval */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" /> Time Interval
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIntervalMinutes(30)}
                className={`py-3.5 px-4 rounded-2xl border text-sm font-bold flex items-center justify-between transition-all cursor-pointer ${
                  intervalMinutes === 30
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-600 dark:text-blue-300 ring-2 ring-blue-500/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300'
                }`}
              >
                <span>30 Minutes</span>
                {intervalMinutes === 30 && <Check className="w-4 h-4 text-blue-600" />}
              </button>

              <button
                type="button"
                onClick={() => setIntervalMinutes(60)}
                className={`py-3.5 px-4 rounded-2xl border text-sm font-bold flex items-center justify-between transition-all cursor-pointer ${
                  intervalMinutes === 60
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-600 dark:text-blue-300 ring-2 ring-blue-500/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300'
                }`}
              >
                <span>1 Hour</span>
                {intervalMinutes === 60 && <Check className="w-4 h-4 text-blue-600" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-2xl text-base font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-xl shadow-blue-500/25 transition-all hover:scale-[1.01] cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            Build Timetable Grid
          </button>
        </form>

        {onLoadDemo && (
          <div className="mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800">
            <button
              onClick={onLoadDemo}
              className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
            >
              Or load demo weekly schedule (Mon-Fri, 08:00 - 20:00)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
