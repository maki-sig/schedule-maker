'use client';

import React, { useEffect } from 'react';
import { ActionToast } from '@/lib/types';
import { CheckCircle2, AlertCircle, Info, X, Undo2 } from 'lucide-react';

interface ToastProps {
  toast: ActionToast | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4500);

    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-amber-400" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-rose-400" />;
      default:
        return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-center gap-3 bg-zinc-900/95 dark:bg-zinc-800/95 border border-zinc-700/80 text-zinc-100 px-4 py-3 rounded-lg shadow-2xl backdrop-blur-md max-w-md">
        {getIcon()}
        <span className="text-sm font-medium text-zinc-200">{toast.message}</span>

        {toast.actionLabel && toast.onAction && (
          <button
            onClick={() => {
              toast.onAction?.();
              onClose();
            }}
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-zinc-700 hover:bg-zinc-600 text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            {toast.actionLabel}
          </button>
        )}

        <button
          onClick={onClose}
          className="text-zinc-400 hover:text-zinc-200 p-1 rounded-md transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
