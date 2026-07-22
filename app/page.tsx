'use client';

import React, { useState, useEffect } from 'react';
import { useScheduleManager } from '@/hooks/useScheduleManager';
import { ScheduleItem, GridConfig } from '@/lib/types';
import { Header } from '@/components/Header';
import { ConfigPrompt } from '@/components/ConfigPrompt';
import { WeeklyTimetableGrid } from '@/components/WeeklyTimetableGrid';
import { ScheduleModal } from '@/components/ScheduleModal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Toast } from '@/components/Toast';

export default function Home() {
  const {
    schedules,
    gridConfig,
    isLoaded,
    historyLength,
    redoLength,
    canUndo,
    canRedo,
    conflictingIds,
    toast,
    saveGridConfig,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    clearAllSchedules,
    loadDemoData,
    importSchedules,
    exportSchedules,
    undo,
    redo,
    closeToast,
  } = useScheduleManager();

  const [isConfiguring, setIsConfiguring] = useState(false);
  const [isAddModeActive, setIsAddModeActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);
  const [prefilledTimeframe, setPrefilledTimeframe] = useState<{
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
  } | null>(null);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  // Keyboard shortcut listener for Undo (Ctrl+Z) and Redo (Ctrl+Y / Cmd+Shift+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          if (canRedo) {
            e.preventDefault();
            redo();
          }
        } else {
          if (canUndo) {
            e.preventDefault();
            undo();
          }
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (canRedo) {
          e.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo]);

  const handleSaveGridConfig = (config: GridConfig) => {
    saveGridConfig(config);
    setIsConfiguring(false);
  };

  const handleConfirmBoxSelection = (selection: {
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
  }) => {
    setEditingSchedule(null);
    setPrefilledTimeframe(selection);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (schedule: ScheduleItem) => {
    setEditingSchedule(schedule);
    setPrefilledTimeframe(null);
    setIsModalOpen(true);
  };

  const handleSaveSchedule = (itemData: Omit<ScheduleItem, 'id' | 'createdAt'> | ScheduleItem) => {
    if ('id' in itemData && itemData.id) {
      updateSchedule(itemData as ScheduleItem);
    } else {
      addSchedule(itemData);
    }
    setIsAddModeActive(false);
  };

  if (!isLoaded) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs font-semibold text-zinc-500">Loading your weekly timetable...</p>
      </div>
    );
  }

  // If grid is not configured yet or user opened config settings
  if (!gridConfig.isConfigured || isConfiguring) {
    return (
      <div className="min-h-screen flex flex-col bg-zinc-50/80 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 flex items-center justify-center">
          <ConfigPrompt
            initialConfig={gridConfig}
            onSaveConfig={handleSaveGridConfig}
            onLoadDemo={loadDemoData}
          />
        </main>
        <Toast toast={toast} onClose={closeToast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50/80 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-blue-500 selection:text-white">
      {/* Header Bar */}
      <Header
        gridConfig={gridConfig}
        onOpenConfig={() => setIsConfiguring(true)}
        onToggleAddMode={() => setIsAddModeActive(!isAddModeActive)}
        isAddModeActive={isAddModeActive}
        canUndo={canUndo}
        canRedo={canRedo}
        historyCount={historyLength}
        redoCount={redoLength}
        onUndo={undo}
        onRedo={redo}
        onClearAll={() => setIsConfirmClearOpen(true)}
        onLoadDemo={loadDemoData}
        onExport={exportSchedules}
        onImport={importSchedules}
        scheduleCount={schedules.length}
      />

      {/* Main Weekly Timetable Grid */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col justify-center items-center min-h-[calc(100vh-80px)]">
        <WeeklyTimetableGrid
          gridConfig={gridConfig}
          schedules={schedules}
          conflictingIds={conflictingIds}
          isAddModeActive={isAddModeActive}
          onConfirmSelection={handleConfirmBoxSelection}
          onEditSchedule={handleOpenEditModal}
          onToggleAddMode={setIsAddModeActive}
        />
      </main>

      {/* Schedule Form Modal */}
      <ScheduleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSchedule}
        onDelete={deleteSchedule}
        initialData={editingSchedule}
        prefilledTimeframe={prefilledTimeframe}
      />

      {/* Confirm Clear All Modal */}
      <ConfirmModal
        isOpen={isConfirmClearOpen}
        title="Clear All Weekly Schedules?"
        message={`Are you sure you want to clear all ${schedules.length} weekly schedule items?`}
        confirmLabel="Clear All Schedules"
        onConfirm={clearAllSchedules}
        onCancel={() => setIsConfirmClearOpen(false)}
      />

      {/* Notification Toast */}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
