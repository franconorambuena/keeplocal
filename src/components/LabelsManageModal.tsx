import React, { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { Label } from '../types/keep';

interface LabelsManageModalProps {
  isOpen: boolean;
  labels: Label[];
  onClose: () => void;
  onCreateLabel: (name: string) => void;
  onRenameLabel: (id: string, newName: string) => void;
  onDeleteLabel: (id: string) => void;
}

export const LabelsManageModal: React.FC<LabelsManageModalProps> = ({
  isOpen,
  labels,
  onClose,
  onCreateLabel,
  onRenameLabel,
  onDeleteLabel,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  if (!isOpen) return null;

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (!labels.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) {
      onCreateLabel(trimmed);
    }
    setNewName('');
  };

  const commitEdit = (id: string) => {
    const trimmed = editingValue.trim();
    if (trimmed) {
      onRenameLabel(id, trimmed);
    }
    setEditingId(null);
    setEditingValue('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Editar etiquetas"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Editar etiquetas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Crear etiqueta nueva"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleAdd}
            title="Agregar etiqueta"
            aria-label="Agregar etiqueta"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto">
          {labels.map((label) => {
            const isEditing = editingId === label.id;
            return (
              <div
                key={label.id}
                className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Tag className="h-4 w-4 shrink-0 text-slate-400" />
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(label.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="w-full rounded border border-amber-600 bg-white px-2 py-0.5 text-sm text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100"
                    />
                  ) : (
                    <span className="truncate text-sm text-slate-700 dark:text-slate-200">
                      {label.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {isEditing ? (
                    <button
                      type="button"
                      onClick={() => commitEdit(label.id)}
                      aria-label="Confirmar cambio"
                      className="flex h-7 w-7 items-center justify-center rounded text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(label.id);
                        setEditingValue(label.name);
                      }}
                      aria-label="Renombrar etiqueta"
                      className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteLabel(label.id)}
                    aria-label="Eliminar etiqueta"
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {labels.length === 0 && (
            <p className="py-4 text-center text-xs text-slate-400">
              Aún no tienes etiquetas creadas.
            </p>
          )}
        </div>

        <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
