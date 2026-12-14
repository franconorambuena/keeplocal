export type NoteColor =
  | 'default'
  | 'coral'
  | 'amber'
  | 'sand'
  | 'sage'
  | 'mint'
  | 'mist'
  | 'lavender'
  | 'blush'
  | 'slate';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface NoteImage {
  id: string;
  dataUrl: string;
  name: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  isChecklist: boolean;
  items: ChecklistItem[];
  color: NoteColor;
  labels: string[];
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  trashedAt?: number;
  reminderAt?: number | null;
  reminderNotified?: boolean;
  images: NoteImage[];
  createdAt: number;
  updatedAt: number;
  order: number;
}

export interface Label {
  id: string;
  name: string;
  createdAt: number;
}

export type ViewMode = 'notes' | 'reminders' | 'archive' | 'trash' | 'label';
export type LayoutMode = 'grid' | 'list';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface LocalBackupData {
  version: 1;
  exportedAt: number;
  notes: Note[];
  labels: Label[];
}
