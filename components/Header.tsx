'use client';

import React from 'react';
import { GridConfig } from '@/lib/types';
import {
  Calendar,
  Plus,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Upload,
  Sliders,
  Clock,
} from 'lucide-react';
import { formatTime12h } from '@/utils/timeUtils';

interface HeaderProps {
  gridConfig: GridConfig;
  onOpenConfig: () => void;
  onToggleAddMode: () => void;
  isAddModeActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  redoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  onLoadDemo: () => void;
  onExport: () => void;
  onImport: (items: any[]) => void;
  scheduleCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  gridConfig,
  onOpenConfig,
  onToggleAddMode,
  isAddModeActive,
  canUndo,
  canRedo,
  historyCount,
  redoCount,
  onUndo,
  onRedo,
  onClearAll,
  onLoadDemo,
  onExport,
  onImport,
  scheduleCount,
}) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImport(parsed);
        } else {
          alert('Invalid schedule JSON file format.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-3 sm:px-6 lg:px-8 xl:px-12 py-3.5 shadow-sm">
      <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight leading-none">
                Weekly Schedule Maker
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
                {scheduleCount} {scheduleCount === 1 ? 'item' : 'items'} loaded
              </p>
            </div>
          </div>

          {/* Grid Settings Pill */}
          {gridConfig.isConfigured && (
            <button
              onClick={onOpenConfig}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition-colors cursor-pointer border border-zinc-200 dark:border-zinc-700"
            >
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              <span>
                {formatTime12h(gridConfig.startTime)} – {formatTime12h(gridConfig.endTime)} ({gridConfig.intervalMinutes}m)
              </span>
              <Sliders className="w-3 h-3 ml-1 text-zinc-400" />
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          {/* Undo / Redo */}
          <div className="flex items-center bg-zinc-100/80 dark:bg-zinc-800 p-0.5 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo last action (Ctrl+Z)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-zinc-900 transition-all cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
              {historyCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold">
                  {historyCount}
                </span>
              )}
            </button>

            <button
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo action (Ctrl+Y)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-zinc-900 transition-all cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
          </div>

          {/* Clear Schedule */}
          {scheduleCount > 0 && (
            <button
              onClick={onClearAll}
              title="Clear all schedules"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-450 bg-rose-50/60 hover:bg-rose-100/80 dark:bg-rose-950/40 border border-rose-200/50 dark:border-rose-900/60 transition-all cursor-pointer shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}

          {/* Export / Import */}
          <div className="flex items-center gap-1">
            <button
              onClick={onExport}
              title="Export schedules as JSON"
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 transition-all cursor-pointer shadow-sm bg-white dark:bg-zinc-900"
            >
              <Download className="w-4 h-4" />
            </button>

            <label
              title="Import JSON backup"
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 transition-all cursor-pointer shadow-sm bg-white dark:bg-zinc-900 inline-flex"
            >
              <Upload className="w-4 h-4" />
              <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          {/* Primary "+ Add Schedule" Button */}
          <button
            onClick={onToggleAddMode}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md ${
              isAddModeActive
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-blue-500/20 hover:scale-[1.01]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{isAddModeActive ? 'Selecting Boxes...' : 'Add Schedule'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
