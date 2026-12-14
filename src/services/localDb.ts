import { Label, LocalBackupData, Note } from '../types/keep';

const DB_NAME = 'KeepLocalDB';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';
const STORE_LABELS = 'labels';
const STORE_META = 'meta';

const LS_NOTES_KEY = 'keeplocal_notes_v1';
const LS_LABELS_KEY = 'keeplocal_labels_v1';
const LS_INIT_KEY = 'keeplocal_initialized_v1';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function getStarterData(): { notes: Note[]; labels: Label[] } {
  const now = Date.now();
  const labels: Label[] = [
    { id: 'lbl-personal', name: 'Personal', createdAt: now - 3000 },
    { id: 'lbl-trabajo', name: 'Trabajo', createdAt: now - 2000 },
    { id: 'lbl-ideas', name: 'Ideas', createdAt: now - 1000 },
  ];

  const notes: Note[] = [
    {
      id: 'note-welcome-1',
      title: 'Bienvenido a KeepLocal para Windows',
      content:
        'Todas tus notas, listas e imágenes se guardan exclusivamente en este dispositivo mediante IndexedDB. No requiere conexión a internet ni cuenta en la nube.\n\nPara usarlo como aplicación nativa de escritorio en Windows, haz clic en "Instalar en Windows" en la barra superior (o desde el menú de Edge/Chrome).',
      isChecklist: false,
      items: [],
      color: 'amber',
      labels: ['Personal'],
      pinned: true,
      archived: false,
      trashed: false,
      reminderAt: null,
      images: [],
      createdAt: now - 40000,
      updatedAt: now - 40000,
      order: 1,
    },
    {
      id: 'note-checklist-2',
      title: 'Lista de verificación rápida',
      content: '',
      isChecklist: true,
      items: [
        { id: 'chk-1', text: 'Crear tu primera nota con N', checked: true },
        { id: 'chk-2', text: 'Buscar al instante con Ctrl + K', checked: false },
        { id: 'chk-3', text: 'Vincular o exportar respaldo .json en Documentos', checked: false },
      ],
      color: 'sage',
      labels: ['Trabajo'],
      pinned: false,
      archived: false,
      trashed: false,
      reminderAt: null,
      images: [],
      createdAt: now - 30000,
      updatedAt: now - 30000,
      order: 2,
    },
    {
      id: 'note-shortcuts-3',
      title: 'Atajos de teclado en Windows',
      content:
        '• Ctrl + K o / — Buscar notas\n• N — Nueva nota de texto\n• L — Nueva lista de tareas\n• Esc — Cerrar editor o limpiar selección',
      isChecklist: false,
      items: [],
      color: 'mist',
      labels: ['Ideas'],
      pinned: false,
      archived: false,
      trashed: false,
      reminderAt: null,
      images: [],
      createdAt: now - 20000,
      updatedAt: now - 20000,
      order: 3,
    },
  ];

  return { notes, labels };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_LABELS)) {
        db.createObjectStore(STORE_LABELS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadInitialWorkspace(): Promise<{ notes: Note[]; labels: Label[] }> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_NOTES, STORE_LABELS, STORE_META], 'readonly');
    const [notes, labels, initMeta] = await Promise.all([
      txRequest<Note[]>(tx.objectStore(STORE_NOTES).getAll()),
      txRequest<Label[]>(tx.objectStore(STORE_LABELS).getAll()),
      txRequest<{ key: string; value: boolean } | undefined>(
        tx.objectStore(STORE_META).get('initialized')
      ),
    ]);

    if (!initMeta?.value && notes.length === 0 && labels.length === 0) {
      const starter = getStarterData();
      await saveAllWorkspace(starter.notes, starter.labels, true);
      return starter;
    }

    return { notes, labels };
  } catch {
    const initialized = localStorage.getItem(LS_INIT_KEY) === 'true';
    const rawNotes = localStorage.getItem(LS_NOTES_KEY);
    const rawLabels = localStorage.getItem(LS_LABELS_KEY);

    if (!initialized && !rawNotes && !rawLabels) {
      const starter = getStarterData();
      localStorage.setItem(LS_NOTES_KEY, JSON.stringify(starter.notes));
      localStorage.setItem(LS_LABELS_KEY, JSON.stringify(starter.labels));
      localStorage.setItem(LS_INIT_KEY, 'true');
      return starter;
    }

    return {
      notes: rawNotes ? (JSON.parse(rawNotes) as Note[]) : [],
      labels: rawLabels ? (JSON.parse(rawLabels) as Label[]) : [],
    };
  }
}

export async function saveAllWorkspace(
  notes: Note[],
  labels: Label[],
  markInitialized = true
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_NOTES, STORE_LABELS, STORE_META], 'readwrite');
    const notesStore = tx.objectStore(STORE_NOTES);
    const labelsStore = tx.objectStore(STORE_LABELS);
    const metaStore = tx.objectStore(STORE_META);

    notesStore.clear();
    for (const note of notes) {
      notesStore.put(note);
    }

    labelsStore.clear();
    for (const label of labels) {
      labelsStore.put(label);
    }

    if (markInitialized) {
      metaStore.put({ key: 'initialized', value: true });
    }

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(LS_NOTES_KEY, JSON.stringify(notes));
    localStorage.setItem(LS_LABELS_KEY, JSON.stringify(labels));
    if (markInitialized) {
      localStorage.setItem(LS_INIT_KEY, 'true');
    }
  }
}

export function buildBackupPayload(notes: Note[], labels: Label[]): LocalBackupData {
  return {
    version: 1,
    exportedAt: Date.now(),
    notes,
    labels,
  };
}

export function parseBackupPayload(raw: string): LocalBackupData {
  const parsed = JSON.parse(raw) as Partial<LocalBackupData>;
  if (!parsed || !Array.isArray(parsed.notes) || !Array.isArray(parsed.labels)) {
    throw new Error('El archivo no tiene el formato válido de KeepLocal.');
  }
  return {
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
    notes: parsed.notes,
    labels: parsed.labels,
  };
}

export async function estimateLocalStorageUsage(): Promise<{ usedMB: string; notesCount: number }> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      const mb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
      return { usedMB: mb, notesCount: 0 };
    }
  } catch {
    // Ignore
  }
  return { usedMB: '0.00', notesCount: 0 };
}

export interface LocalFileHandleLike {
  name: string;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

export function supportsFileSystemAccess(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window &&
    'showOpenFilePicker' in window
  );
}

export async function pickLocalBackupWriteHandle(): Promise<LocalFileHandleLike | null> {
  if (!supportsFileSystemAccess()) return null;
  const picker = (window as unknown as {
    showSaveFilePicker: (opts: unknown) => Promise<LocalFileHandleLike>;
  }).showSaveFilePicker;
  return picker({
    suggestedName: 'KeepLocal-Notas.json',
    types: [
      {
        description: 'Archivo de respaldo KeepLocal (JSON)',
        accept: { 'application/json': ['.json'] },
      },
    ],
  });
}

export async function writeBackupToHandle(
  handle: LocalFileHandleLike,
  payload: LocalBackupData
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(payload, null, 2));
  await writable.close();
}

export async function pickAndReadLocalBackupFile(): Promise<{
  data: LocalBackupData;
  fileName: string;
}> {
  if (!supportsFileSystemAccess()) {
    throw new Error('File System Access API no disponible');
  }
  const picker = (window as unknown as {
    showOpenFilePicker: (opts: unknown) => Promise<
      Array<{
        name: string;
        getFile: () => Promise<File>;
      }>
    >;
  }).showOpenFilePicker;
  const [handle] = await picker({
    multiple: false,
    types: [
      {
        description: 'Archivo de respaldo KeepLocal (JSON)',
        accept: { 'application/json': ['.json'] },
      },
    ],
  });
  const file = await handle.getFile();
  const text = await file.text();
  return {
    data: parseBackupPayload(text),
    fileName: file.name,
  };
}
