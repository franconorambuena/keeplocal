import React from 'react';
import { Check } from 'lucide-react';
import { NOTE_COLORS } from '../constants/colors';
import { NoteColor } from '../types/keep';

interface ColorPickerPopoverProps {
  currentColor: NoteColor;
  onSelect: (color: NoteColor) => void;
  onClose: () => void;
}

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  currentColor,
  onSelect,
  onClose,
}) => {
  return (
    <div
      className="absolute bottom-full left-0 z-30 mb-2 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="Seleccionar color de nota"
    >
      <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        Color de la nota
      </p>
      <div className="grid grid-cols-5 gap-2">
        {NOTE_COLORS.map((color) => {
          const isSelected = currentColor === color.id;
          return (
            <button
              key={color.id}
              type="button"
              title={color.label}
              aria-label={color.label}
              onClick={() => {
                onSelect(color.id);
                onClose();
              }}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${color.swatchClass} ${
                isSelected ? 'ring-2 ring-amber-600 ring-offset-1 dark:ring-amber-400 dark:ring-offset-slate-900' : ''
              }`}
            >
              {isSelected && (
                <Check className="h-3.5 w-3.5 text-slate-800 dark:text-slate-100" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
