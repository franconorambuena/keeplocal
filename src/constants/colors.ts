import { NoteColor } from '../types/keep';

export interface NoteColorOption {
  id: NoteColor;
  label: string;
  cardClass: string;
  swatchClass: string;
}

export const NOTE_COLORS: NoteColorOption[] = [
  {
    id: 'default',
    label: 'Predeterminado',
    cardClass:
      'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800',
    swatchClass:
      'bg-white border-slate-300 dark:bg-slate-900 dark:border-slate-600',
  },
  {
    id: 'coral',
    label: 'Coral',
    cardClass:
      'bg-[#FEF2F2] border-[#FECACA] dark:bg-[#2A1617] dark:border-[#5C2629]',
    swatchClass:
      'bg-[#FCA5A5] border-[#EF4444]/40 dark:bg-[#991B1B] dark:border-[#F87171]/40',
  },
  {
    id: 'amber',
    label: 'Ámbar',
    cardClass:
      'bg-[#FFFBEB] border-[#FDE68A] dark:bg-[#292012] dark:border-[#5E4518]',
    swatchClass:
      'bg-[#FCD34D] border-[#D97706]/40 dark:bg-[#92400E] dark:border-[#FBBF24]/40',
  },
  {
    id: 'sand',
    label: 'Arena',
    cardClass:
      'bg-[#FEFCE8] border-[#FEF08A] dark:bg-[#262413] dark:border-[#544F1C]',
    swatchClass:
      'bg-[#FDE047] border-[#CA8A04]/40 dark:bg-[#854D0E] dark:border-[#FACC15]/40',
  },
  {
    id: 'sage',
    label: 'Salvia',
    cardClass:
      'bg-[#F0FDF4] border-[#BBF7D0] dark:bg-[#13261C] dark:border-[#214D35]',
    swatchClass:
      'bg-[#86EFAC] border-[#16A34A]/40 dark:bg-[#166534] dark:border-[#4ADE80]/40',
  },
  {
    id: 'mint',
    label: 'Menta',
    cardClass:
      'bg-[#ECFDF5] border-[#A7F3D0] dark:bg-[#102621] dark:border-[#1E4D42]',
    swatchClass:
      'bg-[#6EE7B7] border-[#059669]/40 dark:bg-[#065F46] dark:border-[#34D399]/40',
  },
  {
    id: 'mist',
    label: 'Niebla',
    cardClass:
      'bg-[#F0F9FF] border-[#BAE6FD] dark:bg-[#112230] dark:border-[#1E425E]',
    swatchClass:
      'bg-[#7DD3FC] border-[#0284C7]/40 dark:bg-[#075985] dark:border-[#38BDF8]/40',
  },
  {
    id: 'lavender',
    label: 'Lavanda',
    cardClass:
      'bg-[#F5F3FF] border-[#DDD6FE] dark:bg-[#1E1A2E] dark:border-[#3D3366]',
    swatchClass:
      'bg-[#C4B5FD] border-[#7C3AED]/40 dark:bg-[#5B21B6] dark:border-[#A78BFA]/40',
  },
  {
    id: 'blush',
    label: 'Rosa',
    cardClass:
      'bg-[#FDF2F8] border-[#FBCFE8] dark:bg-[#2B1724] dark:border-[#5E284B]',
    swatchClass:
      'bg-[#F9A8D4] border-[#DB2777]/40 dark:bg-[#9D174D] dark:border-[#F472B6]/40',
  },
  {
    id: 'slate',
    label: 'Grafito',
    cardClass:
      'bg-slate-100 border-slate-300 dark:bg-slate-800/90 dark:border-slate-700',
    swatchClass:
      'bg-slate-300 border-slate-400/50 dark:bg-slate-600 dark:border-slate-500',
  },
];

export function getNoteColorClass(color: NoteColor): string {
  return (
    NOTE_COLORS.find((c) => c.id === color)?.cardClass ??
    NOTE_COLORS[0].cardClass
  );
}
