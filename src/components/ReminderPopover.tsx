import React, { useState } from 'react';
import { BellOff, Clock } from 'lucide-react';

interface ReminderPopoverProps {
  reminderAt?: number | null;
  onSetReminder: (timestamp: number | null) => void;
  onClose: () => void;
}

function toLocalInputValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const ReminderPopover: React.FC<ReminderPopoverProps> = ({
  reminderAt,
  onSetReminder,
  onClose,
}) => {
  const [customDate, setCustomDate] = useState<string>(() =>
    reminderAt ? toLocalInputValue(reminderAt) : toLocalInputValue(Date.now() + 3600000)
  );

  const setTodayEvening = () => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    if (d.getTime() < Date.now()) {
      d.setDate(d.getDate() + 1);
    }
    onSetReminder(d.getTime());
    onClose();
  };

  const setTomorrowMorning = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    onSetReminder(d.getTime());
    onClose();
  };

  const setNextWeek = () => {
    const d = new Date();
    const day = d.getDay();
    const diff = (8 - day) % 7 || 7;
    d.setDate(d.getDate() + diff);
    d.setHours(9, 0, 0, 0);
    onSetReminder(d.getTime());
    onClose();
  };

  const handleSaveCustom = () => {
    if (!customDate) return;
    const parsed = new Date(customDate).getTime();
    if (!Number.isNaN(parsed)) {
      onSetReminder(parsed);
      onClose();
    }
  };

  return (
    <div
      className="absolute bottom-full left-0 z-30 mb-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="Configurar recordatorio local"
    >
      <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        Recordatorio local
      </p>
      <div className="space-y-1">
        <button
          type="button"
          onClick={setTodayEvening}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>Más tarde hoy</span>
          <span className="font-mono tabular-nums text-slate-400">18:00</span>
        </button>
        <button
          type="button"
          onClick={setTomorrowMorning}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>Mañana</span>
          <span className="font-mono tabular-nums text-slate-400">09:00</span>
        </button>
        <button
          type="button"
          onClick={setNextWeek}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>Próximo lunes</span>
          <span className="font-mono tabular-nums text-slate-400">09:00</span>
        </button>
      </div>

      <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
          Fecha y hora exacta
        </label>
        <input
          type="datetime-local"
          value={customDate}
          onChange={(e) => setCustomDate(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          {reminderAt ? (
            <button
              type="button"
              onClick={() => {
                onSetReminder(null);
                onClose();
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <BellOff className="h-3.5 w-3.5" />
              <span>Quitar</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleSaveCustom}
            className="flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Guardar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
