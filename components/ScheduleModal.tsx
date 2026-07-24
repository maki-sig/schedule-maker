'use client';

import React, { useState, useEffect } from 'react';
import { ScheduleItem, CategoryId } from '@/lib/types';
import { CATEGORIES, DAYS_OF_WEEK, getDurationString, timeToMinutes } from '@/utils/timeUtils';
import { X, Clock, Calendar, Tag, FileText, Check, Trash2, AlertCircle, Paintbrush } from 'lucide-react';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (schedule: Omit<ScheduleItem, 'id' | 'createdAt'> | ScheduleItem) => void;
  onDelete?: (id: string) => void;
  initialData?: ScheduleItem | null;
  prefilledTimeframe?: { daysOfWeek: number[]; startTime: string; endTime: string } | null;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialData,
  prefilledTimeframe,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1]); // Default Monday
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<CategoryId>('work');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Styling properties states
  const [activeTab, setActiveTab] = useState<'details' | 'style'>('details');
  const [customColor, setCustomColor] = useState('#3b82f6');
  const [styleBorderType, setStyleBorderType] = useState<'left' | 'full' | 'none'>('left');
  const [styleBorderRadius, setStyleBorderRadius] = useState<'none' | 'sm' | 'md' | 'lg'>('lg');
  const [styleOpacity, setStyleOpacity] = useState<number>(100);
  const [styleFontFamily, setStyleFontFamily] = useState<string>('inter');
  const [styleFontSize, setStyleFontSize] = useState<'xs' | 'sm' | 'base'>('xs');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setDaysOfWeek(initialData.daysOfWeek || [1]);
      setStartTime(initialData.startTime);
      setEndTime(initialData.endTime);
      setCategory(initialData.category || 'work');
      setCustomColor(initialData.color || '#3b82f6');
      setStyleBorderType(initialData.styleBorderType || 'left');
      setStyleBorderRadius(initialData.styleBorderRadius || 'lg');
      setStyleOpacity(initialData.styleOpacity !== undefined ? initialData.styleOpacity * 100 : 100);
      setStyleFontFamily(initialData.styleFontFamily || 'inter');
      setStyleFontSize(initialData.styleFontSize || 'xs');
    } else if (prefilledTimeframe) {
      setTitle('');
      setDescription('');
      setDaysOfWeek(prefilledTimeframe.daysOfWeek || [1]);
      setStartTime(prefilledTimeframe.startTime);
      setEndTime(prefilledTimeframe.endTime);
      setCategory('work');
      setCustomColor('#3b82f6');
      setStyleBorderType('left');
      setStyleBorderRadius('lg');
      setStyleOpacity(100);
      setStyleFontFamily('inter');
      setStyleFontSize('xs');
    } else {
      setTitle('');
      setDescription('');
      setDaysOfWeek([1]);
      setStartTime('09:00');
      setEndTime('10:00');
      setCategory('work');
      setCustomColor('#3b82f6');
      setStyleBorderType('left');
      setStyleBorderRadius('lg');
      setStyleOpacity(100);
      setStyleFontFamily('inter');
      setStyleFontSize('xs');
    }
    setActiveTab('details');
    setErrorMsg(null);
  }, [initialData, prefilledTimeframe, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (dayId: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length === 1) return prev; // Keep at least one day selected
        return prev.filter((d) => d !== dayId).sort((a, b) => a - b);
      } else {
        return [...prev, dayId].sort((a, b) => a - b);
      }
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorMsg('Please enter a schedule name.');
      return;
    }

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);

    if (endMin <= startMin) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    if (daysOfWeek.length === 0) {
      setErrorMsg('Please select at least one day.');
      return;
    }

    const payload = {
      ...(initialData ? { id: initialData.id, createdAt: initialData.createdAt } : {}),
      title: title.trim(),
      description: description.trim() || undefined,
      daysOfWeek,
      startTime,
      endTime,
      category,
      color: customColor,
      styleBorderType,
      styleBorderRadius,
      styleOpacity: styleOpacity / 100,
      styleFontFamily,
      styleFontSize,
    };

    onSave(payload as any);
    onClose();
  };

  const durationStr = getDurationString(startTime, endTime);
  const selectedDaysLabels = DAYS_OF_WEEK.filter((d) => daysOfWeek.includes(d.id))
    .map((d) => d.short)
    .join(', ');

  const presetColors = [
    '#3b82f6', // Blue
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#ef4444', // Red
    '#8b5cf6', // Violet
    '#ec4899', // Pink
    '#14b8a6', // Teal
    '#6366f1', // Indigo
    '#f43f5e', // Rose
    '#71717a', // Zinc
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-none">
                {initialData ? 'Edit Schedule Item' : 'New Timetable Entry'}
              </h2>
              {prefilledTimeframe && !initialData && (
                <p className="text-[10px] text-blue-650 dark:text-blue-400 font-semibold mt-0.5">
                  {selectedDaysLabels} · {startTime} – {endTime}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-4 border-b border-zinc-100 dark:border-zinc-800 flex gap-3 bg-zinc-50/20 dark:bg-zinc-900/20">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`py-2 text-[11px] font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1 ${
              activeTab === 'details'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            <FileText className="w-3 h-3" />
            Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className={`py-2 text-[11px] font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1 ${
              activeTab === 'style'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            <Paintbrush className="w-3 h-3" />
            Style
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleFormSubmit} className="p-4 overflow-y-auto flex-1 flex flex-col min-h-0">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold mb-3">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'details' ? (
            <div className="space-y-3.5 flex-1">
              {/* Schedule Name */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Event Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. CS101 Lecture, Gym Workout"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/80 focus:border-transparent transition-all text-xs font-medium"
                />
              </div>

              {/* Day Selection */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Days of Week
                </label>
                <div className="flex gap-1">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = daysOfWeek.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className={`flex-1 py-1.5 text-[10px] font-bold border transition-all cursor-pointer ${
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

              {/* Timeframe Selection */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-500" /> Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-indigo-500" /> End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Duration badge */}
              {durationStr && (
                <div className="text-center">
                  <span className="text-[10px] font-bold px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/40 inline-block font-mono">
                    {durationStr}
                  </span>
                </div>
              )}

              {/* Description / Notes */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Add details, locations, links..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs placeholder-zinc-400 focus:ring-2 focus:ring-blue-500 focus:outline-none font-medium resize-none"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {/* Live Preview Card */}
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200/60 dark:border-zinc-700/60 flex flex-col items-center">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Card Preview</span>
                <div
                  style={{
                    borderLeftColor: customColor,
                    backgroundColor: customColor + (styleOpacity < 100 ? Math.round(styleOpacity * 2.55).toString(16).padStart(2, '0') : ''),
                    borderTopColor: styleBorderType === 'full' ? customColor : 'rgba(228, 228, 231, 0.5)',
                    borderRightColor: styleBorderType === 'full' ? customColor : 'rgba(228, 228, 231, 0.5)',
                    borderBottomColor: styleBorderType === 'full' ? customColor : 'rgba(228, 228, 231, 0.5)',
                    opacity: styleOpacity / 100,
                    borderRadius: styleBorderRadius === 'none' ? '0' : styleBorderRadius === 'sm' ? '4px' : styleBorderRadius === 'md' ? '8px' : '12px',
                    borderLeftWidth: styleBorderType === 'left' ? '3px' : '1px',
                    borderWidth: styleBorderType === 'none' ? '0' : styleBorderType === 'left' ? '1px border-y border-r' : '1px',
                    fontFamily: styleFontFamily === 'mono' ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : styleFontFamily === 'serif' ? 'ui-serif, Georgia, Cambria, serif' : 'Inter, ui-sans-serif, system-ui, sans-serif',
                    fontSize: styleFontSize === 'base' ? '13px' : styleFontSize === 'sm' ? '11px' : '9px',
                    color: (() => {
                      const hex = customColor.replace('#', '');
                      const r = parseInt(hex.slice(0, 2), 16) || 0;
                      const g = parseInt(hex.slice(2, 4), 16) || 0;
                      const b = parseInt(hex.slice(4, 6), 16) || 0;
                      const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
                      return yiq >= 150 ? '#09090b' : '#ffffff';
                    })()
                  }}
                  className="w-full max-w-[200px] p-2 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <h4 className="font-bold break-words whitespace-normal leading-snug tracking-tight">
                      {title || 'Sample Event'}
                    </h4>
                    <div className="font-bold opacity-80 mt-0.5 leading-none">
                      {startTime} - {endTime}
                    </div>
                  </div>
                </div>
              </div>

              {/* Event Color Picker */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Color
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {presetColors.map((colorVal) => (
                    <button
                      key={colorVal}
                      type="button"
                      onClick={() => setCustomColor(colorVal)}
                      style={{ backgroundColor: colorVal }}
                      className={`w-5 h-5 rounded-full border transition-all cursor-pointer flex items-center justify-center hover:scale-110 ${
                        customColor === colorVal
                          ? 'border-zinc-900 dark:border-white ring-2 ring-blue-500/30'
                          : 'border-transparent'
                      }`}
                    >
                      {customColor === colorVal && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                  <div className="flex items-center gap-1 ml-auto border border-zinc-200 dark:border-zinc-700/80 px-1.5 py-0.5 bg-zinc-50 dark:bg-zinc-800/40">
                    <span className="text-[9px] text-zinc-500 font-semibold uppercase font-mono">HEX</span>
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      className="w-4 h-4 border-0 p-0 cursor-pointer overflow-hidden bg-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Borders Selector */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Border
                </label>
                <div className="flex gap-1">
                  {(['left', 'full', 'none'] as const).map((bType) => (
                    <button
                      key={bType}
                      type="button"
                      onClick={() => setStyleBorderType(bType)}
                      className={`flex-1 py-1.5 text-[10px] font-bold border transition-all cursor-pointer ${
                        styleBorderType === bType
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {bType === 'left' ? 'Left' : bType === 'full' ? 'Outline' : 'None'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Border Radius (Rounding) */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Corners
                </label>
                <div className="flex gap-1">
                  {(['none', 'sm', 'md', 'lg'] as const).map((radiusVal) => (
                    <button
                      key={radiusVal}
                      type="button"
                      onClick={() => setStyleBorderRadius(radiusVal)}
                      className={`flex-1 py-1.5 text-[10px] font-bold border transition-all cursor-pointer ${
                        styleBorderRadius === radiusVal
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {radiusVal === 'none' ? 'Sharp' : radiusVal.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opacity Range Slider */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Opacity
                  </label>
                  <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 font-mono">
                    {styleOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="100"
                  step="5"
                  value={styleOpacity}
                  onChange={(e) => setStyleOpacity(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-850 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              {/* Font Family */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Font Family
                </label>
                <div className="flex gap-1">
                  {([
                    { id: 'inter',  label: 'Sans',  preview: 'Aa' },
                    { id: 'mono',   label: 'Mono',  preview: 'Aa' },
                    { id: 'serif',  label: 'Serif', preview: 'Aa' },
                  ] as const).map(({ id, label, preview }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStyleFontFamily(id)}
                      style={{
                        fontFamily:
                          id === 'mono'
                            ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
                            : id === 'serif'
                            ? 'ui-serif, Georgia, Cambria, serif'
                            : 'Inter, ui-sans-serif, system-ui, sans-serif',
                      }}
                      className={`flex-1 py-1.5 flex flex-col items-center gap-0.5 text-[10px] font-bold border transition-all cursor-pointer ${
                        styleFontFamily === id
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className="text-xs leading-none">{preview}</span>
                      <span className="text-[8px] uppercase tracking-widest opacity-80">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Font Size
                </label>
                <div className="flex gap-1">
                  {([
                    { id: 'xs',   label: 'Small'  },
                    { id: 'sm',   label: 'Medium' },
                    { id: 'base', label: 'Large'  },
                  ] as const).map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStyleFontSize(id)}
                      className={`flex-1 py-1.5 text-[10px] font-bold border transition-all cursor-pointer ${
                        styleFontSize === id
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Submit & Action Buttons */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 mt-4">
            {initialData && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialData.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            ) : <div />}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                {initialData ? 'Save Changes' : 'Create Entry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
