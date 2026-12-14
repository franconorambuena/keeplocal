import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Label } from '../types/keep';

interface LabelPickerPopoverProps {
  allLabels: Label[];
  selectedLabels: string[];
  onToggleLabel: (labelName: string) => void;
  onCreateLabel: (name: string) => void;
}

export const LabelPickerPopover: React.FC<LabelPickerPopoverProps> = ({
  allLabels,
  selectedLabels,
  onToggleLabel,
  onCreateLabel,
}) => {
  const [query, setQuery] = useState('');

  const trimmed = query.trim();
  const filtered = allLabels.filter((l) =>
    l.name.toLowerCase().includes(trimmed.toLowerCase())
  );
  const exactExists = allLabels.some(
    (l) => l.name.toLowerCase() === trimmed.toLowerCase()
  );

  const handleCreate = () => {
    if (!trimmed || exactExists) return;
    onCreateLabel(trimmed);
    onToggleLabel(trimmed);
    setQuery('');
  };

  return (
    <div
      className="absolute bottom-full left-0 z-30 mb-2 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="Etiquetar nota"
    >
      <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        Etiquetar nota
      </p>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleCreate();
          }
        }}
        placeholder="Buscar o crear etiqueta..."
        className="mb-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      />
      <div className="max-h-40 space-y-1 overflow-y-auto">
        {filtered.map((label) => {
          const checked = selectedLabels.includes(label.name);
          return (
            <button
              key={label.id}
              type="button"
              onClick={() => onToggleLabel(label.name)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  checked
                    ? 'border-amber-600 bg-amber-600 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {checked && <Check className="h-3 w-3" />}
              </span>
              <span className="truncate">{label.name}</span>
            </button>
          );
        })}
        {filtered.length === 0 && !trimmed && (
          <p className="px-2 py-2 text-xs text-slate-400">
            No hay etiquetas aún.
          </p>
        )}
      </div>
      {trimmed && !exactExists && (
        <button
          type="button"
          onClick={handleCreate}
          className="mt-2 flex w-full items-center gap-1.5 rounded-md border-t border-slate-100 pt-2 text-xs font-medium text-amber-700 hover:text-amber-800 dark:border-slate-800 dark:text-amber-400"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="truncate">Crear &ldquo;{trimmed}&rdquo;</span>
        </button>
      )}
    </div>
  );
};
