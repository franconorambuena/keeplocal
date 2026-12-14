import React, { useState } from 'react';
import { Archive, Palette, Pin, Trash2, X } from 'lucide-react';
import { NoteColor } from '../types/keep';
import { ColorPickerPopover } from './ColorPickerPopover';

interface BulkSelectionBarProps {
  selectedCount: number;
  isTrashView: boolean;
  onClearSelection: () => void;
  onBulkPin: () => void;
  onBulkColor: (color: NoteColor) => void;
  onBulkArchive: () => void;
  onBulkTrash: () => void;
}

export const BulkSelectionBar: React.FC<BulkSelectionBarProps> = ({
  selectedCount,
  isTrashView,
  onClearSelection,
  onBulkPin,
  onBulkColor,
  onBulkArchive,
  onBulkTrash,
}) => {
  const [showColor, setShowColor] = useState(false);

  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={onClearSelection}
        aria-label="Cancelar selección"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <X className="h-4 w-4" />
      </button>
      <span className="mr-2 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
        {selectedCount}{' '}
        {selectedCount === 1 ? 'seleccionada' : 'seleccionadas'}
      </span>

      {!isTrashView && (
        <>
          <button
            type="button"
            onClick={onBulkPin}
            title="Fijar o desfijar seleccionadas"
            aria-label="Fijar o desfijar seleccionadas"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Pin className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColor((s) => !s)}
              title="Cambiar color"
              aria-label="Cambiar color"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Palette className="h-4 w-4" />
            </button>
            {showColor && (
              <ColorPickerPopover
                currentColor="default"
                onSelect={(c) => onBulkColor(c)}
                onClose={() => setShowColor(false)}
              />
            )}
          </div>

          <button
            type="button"
            onClick={onBulkArchive}
            title="Archivar seleccionadas"
            aria-label="Archivar seleccionadas"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Archive className="h-4 w-4" />
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onBulkTrash}
        title={isTrashView ? 'Eliminar definitivamente' : 'Mover a papelera'}
        aria-label={isTrashView ? 'Eliminar definitivamente' : 'Mover a papelera'}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
};
