import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  CheckSquare,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  Lightbulb,
  List,
  Menu,
  MonitorDown,
  Moon,
  Pencil,
  Search,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { BulkSelectionBar } from './components/BulkSelectionBar';
import { LabelsManageModal } from './components/LabelsManageModal';
import { NoteCard } from './components/NoteCard';
import { NoteComposer } from './components/NoteComposer';
import { NoteEditModal } from './components/NoteEditModal';
import { WindowsBackupModal } from './components/WindowsBackupModal';
import { NOTE_COLORS } from './constants/colors';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  buildBackupPayload,
  createId,
  loadInitialWorkspace,
  LocalFileHandleLike,
  parseBackupPayload,
  pickAndReadLocalBackupFile,
  pickLocalBackupWriteHandle,
  saveAllWorkspace,
  writeBackupToHandle,
} from './services/localDb';
import {
  ChecklistItem,
  Label,
  LayoutMode,
  Note,
  NoteColor,
  NoteImage,
  ViewMode,
} from './types/keep';

const THEME_STORAGE_KEY = 'keeplocal_theme_v1';
const LAYOUT_STORAGE_KEY = 'keeplocal_layout_v1';

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>('notes');
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'checklist' | 'images'>('all');
  const [colorFilter, setColorFilter] = useState<NoteColor | 'all'>('all');

  const [layoutMode, setLayoutMode] = useState<LayoutMode>(() => {
    const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
    return saved === 'list' ? 'list' : 'grid';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [labelsModalOpen, setLabelsModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [forceComposerMode, setForceComposerMode] = useState<'text' | 'checklist' | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [linkedFileHandle, setLinkedFileHandle] =
    useState<LocalFileHandleLike | null>(null);
  const [autoSyncDisk, setAutoSyncDisk] = useState(true);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Load local IndexedDB workspace on mount
  useEffect(() => {
    loadInitialWorkspace().then(({ notes: loadedNotes, labels: loadedLabels }) => {
      setNotes(loadedNotes);
      setLabels(loadedLabels);
      setIsLoaded(true);
    });
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDark]);

  // Persist layout mode
  useEffect(() => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, layoutMode);
  }, [layoutMode]);

  // Auto-save to IndexedDB and optional linked local Windows file
  useEffect(() => {
    if (!isLoaded) return;
    saveAllWorkspace(notes, labels, true);
    if (linkedFileHandle && autoSyncDisk) {
      writeBackupToHandle(
        linkedFileHandle,
        buildBackupPayload(notes, labels)
      ).catch(() => {
        // Silent if session write permission expired
      });
    }
  }, [notes, labels, isLoaded, linkedFileHandle, autoSyncDisk]);

  // Local reminder notification poller
  useEffect(() => {
    if (!isLoaded) return;
    const checkReminders = () => {
      const now = Date.now();
      let triggered = false;
      setNotes((prev) =>
        prev.map((note) => {
          if (
            !note.trashed &&
            note.reminderAt &&
            note.reminderAt <= now &&
            !note.reminderNotified
          ) {
            triggered = true;
            showToast(
              `Recordatorio: ${note.title || note.content.slice(0, 40) || 'Nota sin título'}`
            );
            if (
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted'
            ) {
              new Notification(note.title || 'Recordatorio de KeepLocal', {
                body: note.content || 'Tienes una nota programada.',
                icon: '/pwa-192x192.png',
              });
            }
            return { ...note, reminderNotified: true };
          }
          return note;
        })
      );
      if (triggered) {
        // State updated
      }
    };
    checkReminders();
    const interval = window.setInterval(checkReminders, 15000);
    return () => window.clearInterval(interval);
  }, [isLoaded, showToast]);

  // Windows desktop keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (editingNote) {
          setEditingNote(null);
        } else if (labelsModalOpen) {
          setLabelsModalOpen(false);
        } else if (backupModalOpen) {
          setBackupModalOpen(false);
        } else if (selectedIds.length > 0) {
          setSelectedIds([]);
        } else if (searchQuery) {
          setSearchQuery('');
        }
        return;
      }

      if (isTyping || editingNote || labelsModalOpen || backupModalOpen) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (viewMode === 'archive' || viewMode === 'trash') {
          setViewMode('notes');
        }
        setForceComposerMode('text');
      } else if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (viewMode === 'archive' || viewMode === 'trash') {
          setViewMode('notes');
        }
        setForceComposerMode('checklist');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingNote, labelsModalOpen, backupModalOpen, selectedIds, searchQuery, viewMode]);

  const handleSaveNewNote = (draft: {
    title: string;
    content: string;
    isChecklist: boolean;
    items: ChecklistItem[];
    color: NoteColor;
    labels: string[];
    pinned: boolean;
    reminderAt: number | null;
    images: NoteImage[];
  }) => {
    const now = Date.now();
    const newNote: Note = {
      id: createId(),
      title: draft.title,
      content: draft.content,
      isChecklist: draft.isChecklist,
      items: draft.items,
      color: draft.color,
      labels: draft.labels,
      pinned: draft.pinned,
      archived: false,
      trashed: false,
      reminderAt: draft.reminderAt,
      reminderNotified: false,
      images: draft.images,
      createdAt: now,
      updatedAt: now,
      order: now,
    };
    if (
      draft.reminderAt &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
    setNotes((prev) => [newNote, ...prev]);
    showToast('Nota guardada localmente');
  };

  const handleUpdateNote = (updated: Note) => {
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  };

  const handleCreateLabel = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLabels((prev) => {
      if (prev.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return [...prev, { id: createId(), name: trimmed, createdAt: Date.now() }];
    });
  };

  const handleRenameLabel = (id: string, newName: string) => {
    const target = labels.find((l) => l.id === id);
    if (!target) return;
    const oldName = target.name;
    setLabels((prev) =>
      prev.map((l) => (l.id === id ? { ...l, name: newName } : l))
    );
    setNotes((prev) =>
      prev.map((n) => ({
        ...n,
        labels: n.labels.map((lbl) => (lbl === oldName ? newName : lbl)),
      }))
    );
    if (activeLabel === oldName) {
      setActiveLabel(newName);
    }
  };

  const handleDeleteLabel = (id: string) => {
    const target = labels.find((l) => l.id === id);
    if (!target) return;
    setLabels((prev) => prev.filter((l) => l.id !== id));
    setNotes((prev) =>
      prev.map((n) => ({
        ...n,
        labels: n.labels.filter((lbl) => lbl !== target.name),
      }))
    );
    if (activeLabel === target.name) {
      setActiveLabel(null);
      setViewMode('notes');
    }
  };

  const handleTogglePin = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, pinned: !n.pinned, archived: false, updatedAt: Date.now() }
          : n
      )
    );
  };

  const handleChangeColor = (id: string, color: NoteColor) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, color, updatedAt: Date.now() } : n
      )
    );
  };

  const handleToggleNoteLabel = (id: string, labelName: string) => {
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const exists = n.labels.includes(labelName);
        return {
          ...n,
          labels: exists
            ? n.labels.filter((l) => l !== labelName)
            : [...n.labels, labelName],
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleSetReminder = (id: string, reminderAt: number | null) => {
    if (
      reminderAt &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              reminderAt,
              reminderNotified: false,
              updatedAt: Date.now(),
            }
          : n
      )
    );
    showToast(reminderAt ? 'Recordatorio programado' : 'Recordatorio quitado');
  };

  const handleToggleChecklistItem = (noteId: string, itemId: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              items: n.items.map((it) =>
                it.id === itemId ? { ...it, checked: !it.checked } : it
              ),
              updatedAt: Date.now(),
            }
          : n
      )
    );
  };

  const handleToggleArchive = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const nextArchived = !n.archived;
        showToast(nextArchived ? 'Nota archivada' : 'Nota restaurada a Notas');
        return {
          ...n,
          archived: nextArchived,
          pinned: nextArchived ? false : n.pinned,
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleDuplicate = (id: string) => {
    const source = notes.find((n) => n.id === id);
    if (!source) return;
    const now = Date.now();
    const copy: Note = {
      ...source,
      id: createId(),
      title: source.title ? `${source.title} (copia)` : '',
      pinned: false,
      archived: false,
      trashed: false,
      createdAt: now,
      updatedAt: now,
      order: now,
      items: source.items.map((i) => ({ ...i, id: createId() })),
      images: source.images.map((im) => ({ ...im, id: createId() })),
    };
    setNotes((prev) => [copy, ...prev]);
    showToast('Nota duplicada');
  };

  const handleMoveToTrash = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              trashed: true,
              pinned: false,
              archived: false,
              trashedAt: Date.now(),
            }
          : n
      )
    );
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    showToast('Nota movida a la papelera');
  };

  const handleRestoreFromTrash = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, trashed: false, trashedAt: undefined, updatedAt: Date.now() }
          : n
      )
    );
    showToast('Nota restaurada');
  };

  const handleDeleteForever = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    showToast('Nota eliminada definitivamente');
  };

  const handleEmptyTrash = () => {
    setNotes((prev) => prev.filter((n) => !n.trashed));
    setSelectedIds([]);
    showToast('Papelera vaciada');
  };

  // Bulk handlers
  const handleBulkPin = () => {
    const selectedNotes = notes.filter((n) => selectedIds.includes(n.id));
    const allPinned = selectedNotes.every((n) => n.pinned);
    setNotes((prev) =>
      prev.map((n) =>
        selectedIds.includes(n.id)
          ? { ...n, pinned: !allPinned, archived: false, updatedAt: Date.now() }
          : n
      )
    );
    setSelectedIds([]);
  };

  const handleBulkColor = (color: NoteColor) => {
    setNotes((prev) =>
      prev.map((n) =>
        selectedIds.includes(n.id) ? { ...n, color, updatedAt: Date.now() } : n
      )
    );
    setSelectedIds([]);
  };

  const handleBulkArchive = () => {
    setNotes((prev) =>
      prev.map((n) =>
        selectedIds.includes(n.id)
          ? { ...n, archived: true, pinned: false, updatedAt: Date.now() }
          : n
      )
    );
    setSelectedIds([]);
    showToast('Notas archivadas');
  };

  const handleBulkTrash = () => {
    if (viewMode === 'trash') {
      setNotes((prev) => prev.filter((n) => !selectedIds.includes(n.id)));
      showToast('Notas eliminadas definitivamente');
    } else {
      setNotes((prev) =>
        prev.map((n) =>
          selectedIds.includes(n.id)
            ? {
                ...n,
                trashed: true,
                pinned: false,
                archived: false,
                trashedAt: Date.now(),
              }
            : n
        )
      );
      showToast('Notas movidas a la papelera');
    }
    setSelectedIds([]);
  };

  // Export / Import / Disk Sync
  const handleExportJson = () => {
    const payload = buildBackupPayload(notes, labels);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `KeepLocal-Respaldo-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo .json descargado');
  };

  const applyImportedBackup = (
    data: ReturnType<typeof parseBackupPayload>,
    mode: 'merge' | 'replace'
  ) => {
    if (mode === 'replace') {
      setNotes(data.notes);
      setLabels(data.labels);
      showToast(`Respaldo restaurado (${data.notes.length} notas)`);
      return;
    }

    setLabels((prev) => {
      const existingNames = new Set(prev.map((l) => l.name.toLowerCase()));
      const additions = data.labels.filter(
        (l) => !existingNames.has(l.name.toLowerCase())
      );
      return [...prev, ...additions];
    });

    setNotes((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const additions = data.notes.filter((n) => !existingIds.has(n.id));
      return [...additions, ...prev];
    });
    showToast('Notas combinadas correctamente');
  };

  const handleImportJsonFile = (file: File, mode: 'merge' | 'replace') => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = parseBackupPayload(String(reader.result ?? ''));
        applyImportedBackup(data, mode);
      } catch {
        showToast('El archivo JSON no es válido');
      }
    };
    reader.readAsText(file);
  };

  const handleLinkLocalFile = async () => {
    try {
      const handle = await pickLocalBackupWriteHandle();
      if (!handle) return;
      await writeBackupToHandle(handle, buildBackupPayload(notes, labels));
      setLinkedFileHandle(handle);
      setAutoSyncDisk(true);
      showToast(`Vinculado a ${handle.name}`);
    } catch {
      // User cancelled picker
    }
  };

  const handleOpenFromLocalFile = async () => {
    try {
      const { data, fileName } = await pickAndReadLocalBackupFile();
      applyImportedBackup(data, 'merge');
      showToast(`Cargado desde ${fileName}`);
    } catch {
      // Cancelled or invalid
    }
  };

  // Filtered notes calculation
  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (viewMode === 'trash') return note.trashed;
        if (note.trashed) return false;
        if (viewMode === 'archive') return note.archived;
        if (note.archived) return false;
        if (viewMode === 'reminders') return Boolean(note.reminderAt);
        if (viewMode === 'label' && activeLabel) {
          return note.labels.includes(activeLabel);
        }
        return true;
      })
      .filter((note) => {
        if (typeFilter === 'checklist' && !note.isChecklist) return false;
        if (typeFilter === 'images' && note.images.length === 0) return false;
        if (colorFilter !== 'all' && note.color !== colorFilter) return false;
        if (!q) return true;
        const inTitle = note.title.toLowerCase().includes(q);
        const inContent = note.content.toLowerCase().includes(q);
        const inItems = note.items.some((i) => i.text.toLowerCase().includes(q));
        const inLabels = note.labels.some((l) => l.toLowerCase().includes(q));
        return inTitle || inContent || inItems || inLabels;
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, viewMode, activeLabel, searchQuery, typeFilter, colorFilter]);

  const pinnedNotes = useMemo(
    () =>
      viewMode === 'notes' || viewMode === 'label' || viewMode === 'reminders'
        ? filteredNotes.filter((n) => n.pinned)
        : [],
    [filteredNotes, viewMode]
  );

  const otherNotes = useMemo(
    () =>
      viewMode === 'notes' || viewMode === 'label' || viewMode === 'reminders'
        ? filteredNotes.filter((n) => !n.pinned)
        : filteredNotes,
    [filteredNotes, viewMode]
  );

  const counts = useMemo(() => {
    let active = 0;
    let reminders = 0;
    let archive = 0;
    let trash = 0;
    for (const n of notes) {
      if (n.trashed) trash++;
      else if (n.archived) archive++;
      else {
        active++;
        if (n.reminderAt) reminders++;
      }
    }
    return { active, reminders, archive, trash };
  }, [notes]);

  const selectView = (mode: ViewMode, labelName: string | null = null) => {
    setViewMode(mode);
    setActiveLabel(labelName);
    setSelectedIds([]);
    setMobileMenuOpen(false);
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    typeFilter !== 'all' ||
    colorFilter !== 'all';

  const currentSectionTitle =
    viewMode === 'notes'
      ? 'Notas'
      : viewMode === 'reminders'
      ? 'Recordatorios'
      : viewMode === 'archive'
      ? 'Archivo'
      : viewMode === 'trash'
      ? 'Papelera'
      : activeLabel ?? 'Etiqueta';

  const renderGridClass =
    layoutMode === 'list'
      ? 'mx-auto flex w-full max-w-2xl flex-col gap-3'
      : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 items-start';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Clean single-row Top Workspace Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 lg:px-6">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileMenuOpen((o) => !o);
              } else {
                setSidebarOpen((o) => !o);
              }
            }}
            aria-label="Alternar menú lateral"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => selectView('notes')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
              <Lightbulb className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              KeepLocal
            </span>
          </button>
        </div>

        {/* Central Search Input */}
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en notas locales... (Ctrl + K)"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-100/80 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setLayoutMode((m) => (m === 'grid' ? 'list' : 'grid'))
            }
            title={
              layoutMode === 'grid' ? 'Vista de lista' : 'Vista de cuadrícula'
            }
            aria-label={
              layoutMode === 'grid' ? 'Vista de lista' : 'Vista de cuadrícula'
            }
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {layoutMode === 'grid' ? (
              <List className="h-4 w-4" />
            ) : (
              <LayoutGrid className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? 'Modo claro' : 'Modo oscuro'}
            aria-label={isDark ? 'Modo claro' : 'Modo oscuro'}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setBackupModalOpen(true)}
            title="Respaldo local y Windows"
            aria-label="Respaldo local y Windows"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:px-3"
          >
            <HardDrive className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">Respaldo local</span>
          </button>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <MonitorDown className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Instalar en Windows</span>
              <span className="md:hidden">Instalar</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          />
        )}

        {/* Sidebar Navigation */}
        <aside
          className={`fixed top-16 bottom-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-slate-200 bg-slate-50 p-3 transition-transform duration-150 dark:border-slate-800 dark:bg-slate-950 lg:static lg:z-0 ${
            mobileMenuOpen
              ? 'translate-x-0'
              : '-translate-x-full lg:translate-x-0'
          } ${sidebarOpen ? 'lg:flex' : 'lg:hidden'}`}
        >
          <nav className="space-y-1 overflow-y-auto" aria-label="Navegación principal">
            <button
              type="button"
              onClick={() => selectView('notes')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                viewMode === 'notes'
                  ? 'bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-3">
                <Lightbulb className="h-4 w-4" />
                <span>Notas</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {counts.active}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectView('reminders')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                viewMode === 'reminders'
                  ? 'bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="h-4 w-4" />
                <span>Recordatorios</span>
              </span>
              {counts.reminders > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {counts.reminders}
                </span>
              )}
            </button>

            <div className="my-2 border-t border-slate-200 pt-2 dark:border-slate-800">
              <div className="flex items-center justify-between px-3.5 py-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Etiquetas
                </span>
                <button
                  type="button"
                  onClick={() => setLabelsModalOpen(true)}
                  title="Editar etiquetas"
                  aria-label="Editar etiquetas"
                  className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-1 space-y-0.5">
                {labels.map((lbl) => (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => selectView('label', lbl.name)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                      viewMode === 'label' && activeLabel === lbl.name
                        ? 'bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                        : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Tag className="h-4 w-4 shrink-0" />
                    <span className="truncate">{lbl.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setLabelsModalOpen(true)}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/70"
                >
                  <Pencil className="h-4 w-4 shrink-0" />
                  <span>Editar etiquetas</span>
                </button>
              </div>
            </div>

            <div className="my-2 border-t border-slate-200 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => selectView('archive')}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  viewMode === 'archive'
                    ? 'bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Archive className="h-4 w-4" />
                  <span>Archivo</span>
                </span>
                {counts.archive > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {counts.archive}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => selectView('trash')}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  viewMode === 'trash'
                    ? 'bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Trash2 className="h-4 w-4" />
                  <span>Papelera</span>
                </span>
                {counts.trash > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {counts.trash}
                  </span>
                )}
              </button>
            </div>
          </nav>

          {/* Local Windows Footer Info */}
          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBackupModalOpen(true)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/70"
            >
              <span>Modo 100% local</span>
              <span className="font-mono tabular-nums text-slate-400">
                {linkedFileHandle ? linkedFileHandle.name : 'IndexedDB'}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Section Title & Quick Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-baseline gap-3">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {currentSectionTitle}
                </h1>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {filteredNotes.length}{' '}
                  {filteredNotes.length === 1 ? 'nota' : 'notas'}
                </span>
              </div>

              {/* Interactive segmented type & color filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setTypeFilter('all')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      typeFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Todas
                  </button>
                  <button
                    type="button"
                    onClick={() => setTypeFilter('checklist')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      typeFilter === 'checklist'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Listas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTypeFilter('images')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      typeFilter === 'images'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Imágenes</span>
                  </button>
                </div>

                <select
                  value={colorFilter}
                  onChange={(e) =>
                    setColorFilter(e.target.value as NoteColor | 'all')
                  }
                  aria-label="Filtrar por color"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-amber-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="all">Todos los colores</option>
                  {NOTE_COLORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Capture Composer */}
            {viewMode !== 'archive' && viewMode !== 'trash' && (
              <NoteComposer
                activeLabelFilter={viewMode === 'label' ? activeLabel : null}
                allLabels={labels}
                forceOpenMode={forceComposerMode}
                onClearForceOpen={() => setForceComposerMode(null)}
                onCreateLabel={handleCreateLabel}
                onSaveNote={handleSaveNewNote}
              />
            )}

            {/* Trash Action Bar */}
            {viewMode === 'trash' && filteredNotes.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-slate-600 dark:text-slate-300">
                  Las notas en la papelera se guardan localmente hasta que decidas eliminarlas.
                </p>
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                >
                  Vaciar papelera
                </button>
              </div>
            )}

            {/* Notes Sections */}
            {!isLoaded ? (
              <div className={renderGridClass}>
                {[1, 2, 3, 4].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900">
                  {viewMode === 'archive' ? (
                    <Archive className="h-6 w-6" />
                  ) : viewMode === 'trash' ? (
                    <Trash2 className="h-6 w-6" />
                  ) : viewMode === 'reminders' ? (
                    <Bell className="h-6 w-6" />
                  ) : (
                    <Lightbulb className="h-6 w-6" />
                  )}
                </div>
                <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {hasActiveFilters
                    ? 'No hay notas que coincidan con tu búsqueda'
                    : viewMode === 'archive'
                    ? 'No tienes notas archivadas'
                    : viewMode === 'trash'
                    ? 'La papelera está vacía'
                    : viewMode === 'reminders'
                    ? 'No hay recordatorios pendientes'
                    : 'Aún no hay notas aquí'}
                </h2>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  {hasActiveFilters
                    ? 'Prueba limpiando los filtros o escribiendo otro término.'
                    : 'Crea una nota rápida arriba o presiona la tecla N en tu teclado.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setTypeFilter('all');
                      setColorFilter('all');
                    }}
                    className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Limpiar filtros
                  </button>
                ) : (
                  viewMode !== 'archive' &&
                  viewMode !== 'trash' && (
                    <button
                      type="button"
                      onClick={() => setForceComposerMode('text')}
                      className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                    >
                      Crear primera nota
                    </button>
                  )
                )}
              </div>
            ) : (
              <div className="space-y-8">
                {pinnedNotes.length > 0 && (
                  <section>
                    <h2 className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Fijadas
                    </h2>
                    <div className={renderGridClass}>
                      {pinnedNotes.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          allLabels={labels}
                          isSelected={selectedIds.includes(note.id)}
                          isTrashView={viewMode === 'trash'}
                          onSelectToggle={(id) =>
                            setSelectedIds((prev) =>
                              prev.includes(id)
                                ? prev.filter((sid) => sid !== id)
                                : [...prev, id]
                            )
                          }
                          onOpenEdit={setEditingNote}
                          onTogglePin={handleTogglePin}
                          onChangeColor={handleChangeColor}
                          onToggleLabel={handleToggleNoteLabel}
                          onCreateLabel={handleCreateLabel}
                          onSetReminder={handleSetReminder}
                          onToggleChecklistItem={handleToggleChecklistItem}
                          onToggleArchive={handleToggleArchive}
                          onDuplicate={handleDuplicate}
                          onMoveToTrash={handleMoveToTrash}
                          onRestoreFromTrash={handleRestoreFromTrash}
                          onDeleteForever={handleDeleteForever}
                          onFilterByLabel={(lbl) => selectView('label', lbl)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {otherNotes.length > 0 && (
                  <section>
                    {pinnedNotes.length > 0 && (
                      <h2 className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Otras
                      </h2>
                    )}
                    <div className={renderGridClass}>
                      {otherNotes.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          allLabels={labels}
                          isSelected={selectedIds.includes(note.id)}
                          isTrashView={viewMode === 'trash'}
                          onSelectToggle={(id) =>
                            setSelectedIds((prev) =>
                              prev.includes(id)
                                ? prev.filter((sid) => sid !== id)
                                : [...prev, id]
                            )
                          }
                          onOpenEdit={setEditingNote}
                          onTogglePin={handleTogglePin}
                          onChangeColor={handleChangeColor}
                          onToggleLabel={handleToggleNoteLabel}
                          onCreateLabel={handleCreateLabel}
                          onSetReminder={handleSetReminder}
                          onToggleChecklistItem={handleToggleChecklistItem}
                          onToggleArchive={handleToggleArchive}
                          onDuplicate={handleDuplicate}
                          onMoveToTrash={handleMoveToTrash}
                          onRestoreFromTrash={handleRestoreFromTrash}
                          onDeleteForever={handleDeleteForever}
                          onFilterByLabel={(lbl) => selectView('label', lbl)}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals & Floating Bars */}
      <NoteEditModal
        note={editingNote}
        allLabels={labels}
        onClose={() => setEditingNote(null)}
        onUpdateNote={handleUpdateNote}
        onCreateLabel={handleCreateLabel}
        onDuplicate={handleDuplicate}
        onMoveToTrash={handleMoveToTrash}
      />

      <LabelsManageModal
        isOpen={labelsModalOpen}
        labels={labels}
        onClose={() => setLabelsModalOpen(false)}
        onCreateLabel={handleCreateLabel}
        onRenameLabel={handleRenameLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      <WindowsBackupModal
        isOpen={backupModalOpen}
        notesCount={notes.length}
        labelsCount={labels.length}
        linkedFileName={linkedFileHandle?.name ?? null}
        autoSyncEnabled={autoSyncDisk}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onClose={() => setBackupModalOpen(false)}
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
        onLinkLocalFile={handleLinkLocalFile}
        onUnlinkLocalFile={() => setLinkedFileHandle(null)}
        onToggleAutoSync={setAutoSyncDisk}
        onOpenFromLocalFile={handleOpenFromLocalFile}
        onInstallPWA={install}
      />

      <BulkSelectionBar
        selectedCount={selectedIds.length}
        isTrashView={viewMode === 'trash'}
        onClearSelection={() => setSelectedIds([])}
        onBulkPin={handleBulkPin}
        onBulkColor={handleBulkColor}
        onBulkArchive={handleBulkArchive}
        onBulkTrash={handleBulkTrash}
      />

      {/* Action Toast */}
      {toastMessage && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
