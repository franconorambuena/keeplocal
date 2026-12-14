import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckSquare,
  Image as ImageIcon,
  Palette,
  Pin,
  Plus,
  Square,
  Tag,
  X,
} from 'lucide-react';
import { getNoteColorClass } from '../constants/colors';
import { createId } from '../services/localDb';
import { ChecklistItem, Label, NoteColor, NoteImage } from '../types/keep';
import { ColorPickerPopover } from './ColorPickerPopover';
import { LabelPickerPopover } from './LabelPickerPopover';
import { ReminderPopover } from './ReminderPopover';

interface NoteComposerProps {
  activeLabelFilter?: string | null;
  allLabels: Label[];
  forceOpenMode?: 'text' | 'checklist' | null;
  onClearForceOpen?: () => void;
  onCreateLabel: (name: string) => void;
  onSaveNote: (draft: {
    title: string;
    content: string;
    isChecklist: boolean;
    items: ChecklistItem[];
    color: NoteColor;
    labels: string[];
    pinned: boolean;
    reminderAt: number | null;
    images: NoteImage[];
  }) => void;
}

export const NoteComposer: React.FC<NoteComposerProps> = ({
  activeLabelFilter,
  allLabels,
  forceOpenMode,
  onClearForceOpen,
  onCreateLabel,
  onSaveNote,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isChecklist, setIsChecklist] = useState(false);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newItemText, setNewItemText] = useState('');
  const [color, setColor] = useState<NoteColor>('default');
  const [labels, setLabels] = useState<string[]>([]);
  const [pinned, setPinned] = useState(false);
  const [reminderAt, setReminderAt] = useState<number | null>(null);
  const [images, setImages] = useState<NoteImage[]>([]);
  const [activePopover, setActivePopover] = useState<
    'color' | 'label' | 'reminder' | null
  >(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const bodyInputRef = useRef<HTMLTextAreaElement>(null);

  const resetComposer = () => {
    setExpanded(false);
    setTitle('');
    setContent('');
    setIsChecklist(false);
    setItems([]);
    setNewItemText('');
    setColor('default');
    setLabels([]);
    setPinned(false);
    setReminderAt(null);
    setImages([]);
    setActivePopover(null);
  };

  const commitAndClose = () => {
    const cleanItems = items.filter((it) => it.text.trim().length > 0);
    if (newItemText.trim()) {
      cleanItems.push({
        id: createId(),
        text: newItemText.trim(),
        checked: false,
      });
    }

    const hasContent =
      title.trim().length > 0 ||
      content.trim().length > 0 ||
      cleanItems.length > 0 ||
      images.length > 0;

    if (hasContent) {
      onSaveNote({
        title: title.trim(),
        content: content.trim(),
        isChecklist,
        items: cleanItems,
        color,
        labels:
          activeLabelFilter && !labels.includes(activeLabelFilter)
            ? [...labels, activeLabelFilter]
            : labels,
        pinned,
        reminderAt,
        images,
      });
    }
    resetComposer();
  };

  useEffect(() => {
    if (forceOpenMode) {
      setExpanded(true);
      setIsChecklist(forceOpenMode === 'checklist');
      if (activeLabelFilter) {
        setLabels([activeLabelFilter]);
      }
      setTimeout(() => {
        if (forceOpenMode === 'text') {
          bodyInputRef.current?.focus();
        } else {
          titleInputRef.current?.focus();
        }
      }, 20);
      onClearForceOpen?.();
    }
  }, [forceOpenMode, activeLabelFilter, onClearForceOpen]);

  useEffect(() => {
    if (!expanded) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        commitAndClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  });

  const openAs = (checklistMode: boolean) => {
    setExpanded(true);
    setIsChecklist(checklistMode);
    if (activeLabelFilter && !labels.includes(activeLabelFilter)) {
      setLabels([activeLabelFilter]);
    }
    setTimeout(() => {
      if (checklistMode) {
        titleInputRef.current?.focus();
      } else {
        bodyInputRef.current?.focus();
      }
    }, 20);
  };

  const handleToggleChecklistMode = () => {
    if (!isChecklist) {
      const lines = content
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        setItems(
          lines.map((line) => ({
            id: createId(),
            text: line,
            checked: false,
          }))
        );
        setContent('');
      }
      setIsChecklist(true);
    } else {
      const text = items.map((i) => i.text).join('\n');
      setContent(text);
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
    if (files.length === 0) return;
    setExpanded(true);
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
    <div ref={containerRef} className="mx-auto w-full max-w-2xl">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {!expanded ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
          <button
            type="button"
            onClick={() => openAs(false)}
            className="flex-1 text-left text-sm font-medium text-slate-500 dark:text-slate-400"
          >
            Crear una nota...
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openAs(true)}
              title="Nueva lista de verificación (L)"
              aria-label="Nueva lista de verificación"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <CheckSquare className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Nueva nota con imagen"
              aria-label="Nueva nota con imagen"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-xl border shadow-md transition-colors ${getNoteColorClass(
            color
          )}`}
        >
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-t-xl border-b border-black/5 p-1 dark:border-white/5">
              {images.map((img) => (
                <div key={img.id} className="group relative aspect-video overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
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
                    className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título"
                className="w-full bg-transparent font-display text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                title={pinned ? 'Desfijar nota' : 'Fijar nota'}
                aria-label={pinned ? 'Desfijar nota' : 'Fijar nota'}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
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
                ref={bodyInputRef}
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escribe una nota..."
                className="mt-2.5 w-full resize-none bg-transparent text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
              />
            ) : (
              <div className="mt-3 space-y-1.5">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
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
                      aria-label="Quitar elemento"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-1">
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
                    placeholder="Elemento de la lista (Enter para agregar)"
                    className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>
            )}

            {(labels.length > 0 || reminderAt) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {reminderAt && (
                  <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    Recordatorio:{' '}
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
                      className="hover:text-rose-600 hover:line-through dark:hover:text-rose-400"
                    >
                      #{lbl}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2.5 dark:border-white/10">
              <div className="relative flex items-center gap-1">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setActivePopover((p) => (p === 'reminder' ? null : 'reminder'))
                    }
                    title="Agregar recordatorio"
                    aria-label="Agregar recordatorio"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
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
                    title="Cambiar color"
                    aria-label="Cambiar color"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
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
                    title="Etiquetar"
                    aria-label="Etiquetar"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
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
                  title="Adjuntar imagen local"
                  aria-label="Adjuntar imagen local"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleChecklistMode}
                  title={
                    isChecklist
                      ? 'Convertir a texto plano'
                      : 'Convertir a lista de verificación'
                  }
                  aria-label="Alternar lista de verificación"
                  className={`flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 ${
                    isChecklist
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <CheckSquare className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetComposer}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  Descartar
                </button>
                <button
                  type="button"
                  onClick={commitAndClose}
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
