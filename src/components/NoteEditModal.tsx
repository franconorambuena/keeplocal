import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  CheckSquare,
  Copy,
  Image as ImageIcon,
  Palette,
  Pin,
  Plus,
  Square,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { getNoteColorClass } from '../constants/colors';
import { createId } from '../services/localDb';
import { ChecklistItem, Label, Note, NoteColor, NoteImage } from '../types/keep';
import { ColorPickerPopover } from './ColorPickerPopover';
import { LabelPickerPopover } from './LabelPickerPopover';
import { ReminderPopover } from './ReminderPopover';

interface NoteEditModalProps {
  note: Note | null;
  allLabels: Label[];
  onClose: () => void;
  onUpdateNote: (updated: Note) => void;
  onCreateLabel: (name: string) => void;
  onDuplicate: (id: string) => void;
  onMoveToTrash: (id: string) => void;
}

export const NoteEditModal: React.FC<NoteEditModalProps> = ({
  note,
  allLabels,
  onClose,
  onUpdateNote,
  onCreateLabel,
  onDuplicate,
  onMoveToTrash,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isChecklist, setIsChecklist] = useState(false);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newItemText, setNewItemText] = useState('');
  const [color, setColor] = useState<NoteColor>('default');
  const [labels, setLabels] = useState<string[]>([]);
  const [pinned, setPinned] = useState(false);
  const [archived, setArchived] = useState(false);
  const [reminderAt, setReminderAt] = useState<number | null>(null);
  const [images, setImages] = useState<NoteImage[]>([]);
  const [activePopover, setActivePopover] = useState<
    'color' | 'label' | 'reminder' | null
  >(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!note) return;
    setTitle(note.title);
    setContent(note.content);
    setIsChecklist(note.isChecklist);
    setItems(note.items);
    setNewItemText('');
    setColor(note.color);
    setLabels(note.labels);
    setPinned(note.pinned);
    setArchived(note.archived);
    setReminderAt(note.reminderAt ?? null);
    setImages(note.images);
    setActivePopover(null);
  }, [note]);

  if (!note) return null;

  const commitAndClose = () => {
    const cleanItems = items.filter((i) => i.text.trim().length > 0);
    if (newItemText.trim()) {
      cleanItems.push({
        id: createId(),
        text: newItemText.trim(),
        checked: false,
      });
    }
    onUpdateNote({
      ...note,
      title: title.trim(),
      content: content.trim(),
      isChecklist,
      items: cleanItems,
      color,
      labels,
      pinned,
      archived,
      reminderAt,
      reminderNotified:
        reminderAt !== note.reminderAt ? false : note.reminderNotified,
      images,
      updatedAt: Date.now(),
    });
    onClose();
  };

  const handleToggleChecklistMode = () => {
    if (!isChecklist) {
      const lines = content
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      setItems(
        lines.map((line) => ({
          id: createId(),
          text: line,
          checked: false,
        }))
      );
      setContent('');
      setIsChecklist(true);
    } else {
      setContent(items.map((i) => i.text).join('\n'));
      setItems([]);
      setIsChecklist(false);
    }
  };

  const handleAddChecklistItem = () => {
    if (!newItemText.trim()) return;
    setItems((prev) => [
      ...prev,
      { id: createId(), text: newItemText.trim(), checked: false },
    ]);
    setNewItemText('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [
            ...prev,
            {
              id: createId(),
              dataUrl: reader.result as string,
              name: file.name,
              createdAt: Date.now(),
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const toggleLabel = (name: string) => {
    setLabels((prev) =>
      prev.includes(name) ? prev.filter((l) => l !== name) : [...prev, name]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={commitAndClose}
      role="dialog"
      aria-modal="true"
      aria-label="Editar nota"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border shadow-2xl transition-colors ${getNoteColorClass(
          color
        )}`}
      >
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-1 border-b border-black/5 p-1.5 dark:border-white/5">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="group relative aspect-video overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((i) => i.id !== img.id))
                    }
                    aria-label="Eliminar imagen"
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título"
                className="w-full bg-transparent font-display text-lg font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                title={pinned ? 'Desfijar' : 'Fijar'}
                aria-label={pinned ? 'Desfijar' : 'Fijar'}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  pinned
                    ? 'bg-amber-600/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400'
                    : 'text-slate-500 hover:bg-black/5 dark:text-slate-400 dark:hover:bg-white/10'
                }`}
              >
                <Pin className={`h-4 w-4 ${pinned ? 'fill-current' : ''}`} />
              </button>
            </div>

            {!isChecklist ? (
              <textarea
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escribe una nota..."
                className="mt-3 w-full resize-y bg-transparent text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
              />
            ) : (
              <div className="mt-4 space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === item.id
                              ? { ...it, checked: !it.checked }
                              : it
                          )
                        )
                      }
                      className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      aria-label="Alternar elemento"
                    >
                      {item.checked ? (
                        <CheckSquare className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === item.id
                              ? { ...it, text: e.target.value }
                              : it
                          )
                        )
                      }
                      className={`flex-1 bg-transparent text-sm focus:outline-none ${
                        item.checked
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((it) => it.id !== item.id))
                      }
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Eliminar elemento"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2.5 pt-1">
                  <Plus className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem();
                      }
                    }}
                    placeholder="Agregar elemento (Enter)"
                    className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {reminderAt && (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    <Bell className="h-3 w-3" />
                    {new Date(reminderAt).toLocaleString('es-ES', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
                {reminderAt && labels.length > 0 && (
                  <span aria-hidden="true">·</span>
                )}
                {labels.map((lbl, idx) => (
                  <React.Fragment key={lbl}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => toggleLabel(lbl)}
                      title="Quitar etiqueta"
                      className="font-medium hover:text-rose-600 hover:line-through dark:hover:text-rose-400"
                    >
                      #{lbl}
                    </button>
                  </React.Fragment>
                ))}
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
                Editado{' '}
                {new Date(note.updatedAt).toLocaleString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Footer toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 px-4 py-3 dark:border-white/10">
          <div className="relative flex flex-wrap items-center gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setActivePopover((p) => (p === 'reminder' ? null : 'reminder'))
                }
                title="Recordatorio"
                aria-label="Recordatorio"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Bell className="h-4 w-4" />
              </button>
              {activePopover === 'reminder' && (
                <ReminderPopover
                  reminderAt={reminderAt}
                  onSetReminder={setReminderAt}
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
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Palette className="h-4 w-4" />
              </button>
              {activePopover === 'color' && (
                <ColorPickerPopover
                  currentColor={color}
                  onSelect={setColor}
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
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Tag className="h-4 w-4" />
              </button>
              {activePopover === 'label' && (
                <LabelPickerPopover
                  allLabels={allLabels}
                  selectedLabels={labels}
                  onToggleLabel={toggleLabel}
                  onCreateLabel={onCreateLabel}
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Adjuntar imagen"
              aria-label="Adjuntar imagen"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <ImageIcon className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleChecklistMode}
              title={
                isChecklist ? 'Convertir a texto' : 'Convertir a lista'
              }
              aria-label="Alternar lista"
              className={`flex h-9 w-9 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 ${
                isChecklist
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckSquare className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setArchived((a) => !a)}
              title={archived ? 'Desarchivar' : 'Archivar'}
              aria-label={archived ? 'Desarchivar' : 'Archivar'}
              className={`flex h-9 w-9 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 ${
                archived
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {archived ? (
                <ArchiveRestore className="h-4 w-4" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onDuplicate(note.id);
                onClose();
              }}
              title="Duplicar nota"
              aria-label="Duplicar nota"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Copy className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                onMoveToTrash(note.id);
                onClose();
              }}
              title="Mover a papelera"
              aria-label="Mover a papelera"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={commitAndClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            Guardar y cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
