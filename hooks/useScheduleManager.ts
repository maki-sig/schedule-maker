'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ScheduleItem, ActionToast, GridConfig } from '@/lib/types';
import { DEMO_SCHEDULES, DEFAULT_GRID_CONFIG, findConflictingScheduleIds } from '@/utils/timeUtils';

const STORAGE_KEY_SCHEDULES = 'calendar_schedules_v1';
const STORAGE_KEY_CONFIG = 'calendar_grid_config_v1';
const MAX_HISTORY = 30;

export function useScheduleManager() {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [gridConfig, setGridConfig] = useState<GridConfig>(DEFAULT_GRID_CONFIG);
  const [history, setHistory] = useState<ScheduleItem[][]>([]);
  const [redoStack, setRedoStack] = useState<ScheduleItem[][]>([]);
  const [toast, setToast] = useState<ActionToast | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load initial grid config & schedules from LocalStorage
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (savedConfig) {
        const parsedConfig = JSON.parse(savedConfig);
        if (parsedConfig && typeof parsedConfig === 'object') {
          setGridConfig(parsedConfig);
        }
      }

      const savedSchedules = localStorage.getItem(STORAGE_KEY_SCHEDULES);
      if (savedSchedules) {
        const parsedSchedules = JSON.parse(savedSchedules);
        if (Array.isArray(parsedSchedules)) {
          setSchedules(parsedSchedules);
        }
      }
    } catch (e) {
      console.error('Failed to load data from localStorage', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save schedules & config to LocalStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(schedules));
    } catch (e) {
      console.error('Failed to save schedules', e);
    }
  }, [schedules, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(gridConfig));
    } catch (e) {
      console.error('Failed to save grid config', e);
    }
  }, [gridConfig, isLoaded]);

  const saveGridConfig = useCallback((newConfig: GridConfig) => {
    setGridConfig(newConfig);
  }, []);

  const showToast = useCallback(
    (msg: string, type: ActionToast['type'] = 'info', actionLabel?: string, onAction?: () => void) => {
      setToast({
        id: Date.now().toString(),
        message: msg,
        type,
        actionLabel,
        onAction,
      });
    },
    []
  );

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  const pushHistory = useCallback((currentList: ScheduleItem[]) => {
    setHistory((prev) => {
      const next = [...prev, currentList];
      if (next.length > MAX_HISTORY) return next.slice(next.length - MAX_HISTORY);
      return next;
    });
    setRedoStack([]);
  }, []);

  const undo = useCallback(() => {
    if (history.length === 0) return;

    setHistory((prevHistory) => {
      const previousState = prevHistory[prevHistory.length - 1];
      const newHistory = prevHistory.slice(0, prevHistory.length - 1);

      setRedoStack((prevRedo) => [...prevRedo, schedules]);
      setSchedules(previousState);

      return newHistory;
    });

    showToast('Action undone', 'info');
  }, [history, schedules, showToast]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;

    setRedoStack((prevRedo) => {
      const nextState = prevRedo[prevRedo.length - 1];
      const newRedo = prevRedo.slice(0, prevRedo.length - 1);

      setHistory((prevHistory) => [...prevHistory, schedules]);
      setSchedules(nextState);

      return newRedo;
    });

    showToast('Action redone', 'info');
  }, [redoStack, schedules, showToast]);

  const addSchedule = useCallback(
    (itemData: Omit<ScheduleItem, 'id' | 'createdAt'>) => {
      const newItem: ScheduleItem = {
        ...itemData,
        id: 'sch-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        createdAt: Date.now(),
      };

      setSchedules((prev) => {
        pushHistory(prev);
        return [...prev, newItem];
      });

      showToast(`Added "${newItem.title}" to schedule`, 'success', 'Undo', () => undo());
      return newItem;
    },
    [pushHistory, showToast, undo]
  );

  const updateSchedule = useCallback(
    (updatedItem: ScheduleItem) => {
      setSchedules((prev) => {
        pushHistory(prev);
        return prev.map((item) => (item.id === updatedItem.id ? updatedItem : item));
      });

      showToast(`Updated "${updatedItem.title}"`, 'success', 'Undo', () => undo());
    },
    [pushHistory, showToast, undo]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      const target = schedules.find((s) => s.id === id);
      if (!target) return;

      setSchedules((prev) => {
        pushHistory(prev);
        return prev.filter((item) => item.id !== id);
      });

      showToast(`Deleted "${target.title}"`, 'info', 'Undo', () => undo());
    },
    [schedules, pushHistory, showToast, undo]
  );

  const clearAllSchedules = useCallback(() => {
    if (schedules.length === 0) return;

    const count = schedules.length;
    setSchedules((prev) => {
      pushHistory(prev);
      return [];
    });

    showToast(`Cleared ${count} schedule items`, 'warning', 'Undo', () => undo());
  }, [schedules, pushHistory, showToast, undo]);

  const loadDemoData = useCallback(() => {
    setGridConfig({
      startTime: '08:00',
      endTime: '20:00',
      intervalMinutes: 30,
      selectedDays: [1, 2, 3, 4, 5],
      isConfigured: true,
    });

    setSchedules((prev) => {
      pushHistory(prev);
      return DEMO_SCHEDULES;
    });

    showToast('Loaded demo weekly schedules', 'success', 'Undo', () => undo());
  }, [pushHistory, showToast, undo]);

  const importSchedules = useCallback(
    (jsonItems: ScheduleItem[]) => {
      setSchedules((prev) => {
        pushHistory(prev);
        return jsonItems;
      });
      showToast(`Imported ${jsonItems.length} schedule items`, 'success');
    },
    [pushHistory, showToast]
  );

  const exportSchedules = useCallback(() => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(schedules, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `weekly_schedules_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Schedule data exported to JSON', 'info');
  }, [schedules, showToast]);

  const conflictingIds = useMemo(() => {
    return findConflictingScheduleIds(schedules);
  }, [schedules]);

  return {
    schedules,
    gridConfig,
    isLoaded,
    historyLength: history.length,
    redoLength: redoStack.length,
    canUndo: history.length > 0,
    canRedo: redoStack.length > 0,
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
  };
}
