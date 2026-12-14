import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Palette,
  Pin,
  RotateCcw,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import { getNoteColorClass } from '../constants/colors';
import { Label, Note, NoteColor } from '../types/keep';
import { ColorPickerPopover } from './ColorPickerPopover';
import { LabelPickerPopover } from './LabelPickerPopover';
import { ReminderPopover } from './ReminderPopover';

interface NoteCardProps {
  note: Note;
  allLabels: Label[];
  isSelected: boolean;
  isTrashView: boolean;
  onSelectToggle: (id: string) => void;
  onOpenEdit: (note: Note) => void;
  onTogglePin: (id: string) => void;
  onChangeColor: (id: string, color: NoteColor) => void;
  onToggleLabel: (id: string, labelName: string) => void;
  onCreateLabel: (name: string) => void;
  onSetReminder: (id: string, timestamp: number | null) => void;
  onToggleChecklistItem: (noteId: string, itemId: string) => void;
  onToggleArchive: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMoveToTrash: (id: string) => void;
  onRestoreFromTrash: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onFilterByLabel: (labelName: string) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  allLabels,
  isSelected,
  isTrashView,
  onSelectToggle,
  onOpenEdit,
  onTogglePin,
  onChangeColor,
  onToggleLabel,
  onCreateLabel,
  onSetReminder,
  onToggleChecklistItem,
  onToggleArchive,
  onDuplicate,
  onMoveToTrash,
  onRestoreFromTrash,
  onDeleteForever,
  onFilterByLabel,
}) => {
  const [activePopover, setActivePopover] = useState<
    'color' | 'label' | 'reminder' | null
  >(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const uncheckedItems = note.items.filter((i) => !i.checked);
  const checkedItems = note.items.filter((i) => i.checked);
  const isOverdue =
    typeof note.reminderAt === 'number' && note.reminderAt < Date.now();

  return (
    <article
      onClick={() => onOpenEdit(note)}
      className={`group relative flex cursor-pointer flex-col rounded-xl border transition-all duration-150 ${getNoteColorClass(
        note.color
      )} ${
        isSelected
          ? 'ring-2 ring-amber-600 dark:ring-amber-400'
          : 'hover:border-slate-300 hover:shadow-sm dark:hover:border-slate-700'
      }`}
    >
      {/* Multi-select button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelectToggle(note.id);
        }}
        title={isSelected ? 'Quitar selección' : 'Seleccionar nota'}
        aria-label={isSelected ? 'Quitar selección' : 'Seleccionar nota'}
        className={`absolute -top-2 -left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border transition-opacity ${
          isSelected
            ? 'border-amber-600 bg-amber-600 text-white opacity-100 dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
            : 'border-slate-300 bg-white text-slate-600 opacity-0 shadow-sm group-hover:opacity-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
        }`}
      >
        <Check className="h-3.5 w-3.5" />
      </button>

      {/* Pin button */}
      {!isTrashView && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(note.id);
          }}
          title={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
          aria-label={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
          className={`absolute top-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-lg transition-opacity ${
            note.pinned
              ? 'bg-amber-600/15 text-amber-700 opacity-100 dark:bg-amber-400/15 dark:text-amber-400'
              : 'text-slate-500 opacity-0 hover:bg-black/5 group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-white/10'
          }`}
        >
          <Pin className={`h-4 w-4 ${note.pinned ? 'fill-current' : ''}`} />
        </button>
      )}

      {/* Images */}
      {note.images.length > 0 && (
        <div
          className={`grid gap-0.5 overflow-hidden rounded-t-xl border-b border-black/5 dark:border-white/5 ${
            note.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {note.images.slice(0, 4).map((img) => (
            <div
              key={img.id}
              className="aspect-video overflow-hidden bg-slate-200 dark:bg-slate-800"
            >
              <img
                src={img.dataUrl}
                alt={img.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        {note.title && (
          <h3 className="pr-7 font-display text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {note.title}
          </h3>
        )}

        {!note.isChecklist && note.content && (
          <p
            className={`${
              note.title ? 'mt-2' : 'pr-6'
            } whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 line-clamp-10 dark:text-slate-300`}
          >
            {note.content}
          </p>
        )}

        {note.isChecklist && (
          <div className={`${note.title ? 'mt-2.5' : 'pr-6'} space-y-1.5`}>
            {uncheckedItems.slice(0, 8).map((item) => (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleChecklistItem(note.id, item.id);
                }}
                className="flex items-start gap-2 rounded py-0.5 text-sm text-slate-800 hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/5"
              >
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span className="break-words leading-snug">{item.text}</span>
              </div>
            ))}
            {uncheckedItems.length > 8 && (
              <p className="text-xs text-slate-400">
                +{uncheckedItems.length - 8} elementos más
              </p>
            )}

            {checkedItems.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCompleted((s) => !s);
                  }}
                  className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {showCompleted ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  <span className="tabular-nums">
                    {checkedItems.length}{' '}
                    {checkedItems.length === 1 ? 'completado' : 'completados'}
                  </span>
                </button>
                {showCompleted && (
                  <div className="mt-1 space-y-1">
                    {checkedItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleChecklistItem(note.id, item.id);
                        }}
                        className="flex items-start gap-2 rounded py-0.5 text-sm text-slate-400 line-through hover:bg-black/5 dark:text-slate-500 dark:hover:bg-white/5"
                      >
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-amber-600/80 dark:text-amber-400/80" />
                        <span className="break-words leading-snug">
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Metadata row (unboxed inline typography per zero-pill discipline) */}
        {(note.reminderAt || note.labels.length > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-black/5 pt-2.5 text-xs text-slate-500 dark:border-white/5 dark:text-slate-400">
            {note.reminderAt && (
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  isOverdue
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                <Bell className="h-3 w-3 shrink-0" />
                {new Date(note.reminderAt).toLocaleString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            {note.reminderAt && note.labels.length > 0 && (
              <span aria-hidden="true">·</span>
            )}
            {note.labels.map((lbl, index) => (
              <React.Fragment key={lbl}>
                {index > 0 && <span aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilterByLabel(lbl);
                  }}
                  className="font-medium text-slate-600 hover:text-amber-700 hover:underline dark:text-slate-300 dark:hover:text-amber-400"
                >
                  #{lbl}
                </button>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Action toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex items-center justify-between gap-1 px-2 pb-2 transition-opacity ${
          activePopover
            ? 'opacity-100'
            : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
        }`}
      >
        {!isTrashView ? (
          <>
            <div className="relative flex items-center gap-0.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover((p) =>
                      p === 'reminder' ? null : 'reminder'
                    )
                  }
                  title="Recordatorio"
                  aria-label="Recordatorio"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <Bell className="h-3.5 w-3.5" />
                </button>
                {activePopover === 'reminder' && (
                  <ReminderPopover
                    reminderAt={note.reminderAt}
                    onSetReminder={(ts) => onSetReminder(note.id, ts)}
                    onClose={() => setActivePopover(null)}
                  />
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover((p) => (p === 'color' ? null : 'color'))
                  }
                  title="Color"
                  aria-label="Color"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <Palette className="h-3.5 w-3.5" />
                </button>
                {activePopover === 'color' && (
                  <ColorPickerPopover
                    currentColor={note.color}
                    onSelect={(c) => onChangeColor(note.id, c)}
                    onClose={() => setActivePopover(null)}
                  />
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover((p) => (p === 'label' ? null : 'label'))
                  }
                  title="Etiquetas"
                  aria-label="Etiquetas"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <Tag className="h-3.5 w-3.5" />
                </button>
                {activePopover === 'label' && (
                  <LabelPickerPopover
                    allLabels={allLabels}
                    selectedLabels={note.labels}
                    onToggleLabel={(lbl) => onToggleLabel(note.id, lbl)}
                    onCreateLabel={onCreateLabel}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggleArchive(note.id)}
                title={note.archived ? 'Desarchivar' : 'Archivar'}
                aria-label={note.archived ? 'Desarchivar' : 'Archivar'}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {note.archived ? (
                  <ArchiveRestore className="h-3.5 w-3.5" />
                ) : (
                  <Archive className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onDuplicate(note.id)}
                title="Duplicar nota"
                aria-label="Duplicar nota"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onMoveToTrash(note.id)}
              title="Mover a la papelera"
              aria-label="Mover a la papelera"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex w-full items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onRestoreFromTrash(note.id)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restaurar</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteForever(note.id)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Eliminar</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
