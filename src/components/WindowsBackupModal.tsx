import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FolderSync,
  HardDrive,
  MonitorDown,
  Upload,
  X,
} from 'lucide-react';
import {
  estimateLocalStorageUsage,
  supportsFileSystemAccess,
} from '../services/localDb';

interface WindowsBackupModalProps {
  isOpen: boolean;
  notesCount: number;
  labelsCount: number;
  linkedFileName: string | null;
  autoSyncEnabled: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onClose: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File, mode: 'merge' | 'replace') => void;
  onLinkLocalFile: () => void;
  onUnlinkLocalFile: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onOpenFromLocalFile: () => void;
  onInstallPWA: () => Promise<boolean>;
}

export const WindowsBackupModal: React.FC<WindowsBackupModalProps> = ({
  isOpen,
  notesCount,
  labelsCount,
  linkedFileName,
  autoSyncEnabled,
  isInstallable,
  isInstalled,
  onClose,
  onExportJson,
  onImportJsonFile,
  onLinkLocalFile,
  onUnlinkLocalFile,
  onToggleAutoSync,
  onOpenFromLocalFile,
  onInstallPWA,
}) => {
  const [usedMB, setUsedMB] = useState('0.00');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fsSupported = supportsFileSystemAccess();

  useEffect(() => {
    if (!isOpen) return;
    estimateLocalStorageUsage().then((res) => setUsedMB(res.usedMB));
  }, [isOpen, notesCount]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Almacenamiento local y app de Windows"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onImportJsonFile(file, importMode);
          }
          e.target.value = '';
        }}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Almacenamiento local y Windows
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tus notas viven exclusivamente en este equipo sin servidores externos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary row */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-slate-100 py-4 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Notas guardadas</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {notesCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Etiquetas</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {labelsCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Uso IndexedDB</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {usedMB} MB
            </p>
          </div>
        </div>

        {/* Section 1: Windows Native App Install */}
        <div className="mt-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <MonitorDown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h3>Usar como aplicación de Windows</h3>
          </div>
          {isInstalled ? (
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-700 dark:text-emerald-400">
              Ya estás ejecutando KeepLocal en modo aplicación independiente de escritorio. Funciona sin conexión a internet.
            </p>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Instálala en Windows para abrirla desde el Menú Inicio o la Barra de tareas en su propia ventana sin pestañas de navegador y 100% sin conexión.
              </p>
              {isInstallable ? (
                <button
                  type="button"
                  onClick={onInstallPWA}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  <MonitorDown className="h-4 w-4" />
                  <span>Instalar en Windows ahora</span>
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    Pasos en Microsoft Edge o Google Chrome (Windows 10/11):
                  </p>
                  <p className="mt-1">
                    1. Haz clic en el icono de instalar en la barra de direcciones (o abre el menú <span className="font-mono">⋯</span> / <span className="font-mono">⋮</span>).<br />
                    2. Elige <strong>Aplicaciones → Instalar KeepLocal</strong> y márcala para anclar a la barra de tareas.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 2: Direct Windows Disk File Sync */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FolderSync className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h3>Sincronizar con un archivo en tu disco (.json)</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Guarda una copia directa en una carpeta de Windows (por ejemplo en <span className="font-mono">Documentos</span>) para tener respaldo físico inmediato en tu PC.
          </p>

          {fsSupported ? (
            <div className="mt-3 space-y-3">
              {linkedFileName ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-emerald-900 dark:text-emerald-200">
                      Archivo vinculado: {linkedFileName}
                    </p>
                    <label className="mt-1 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={autoSyncEnabled}
                        onChange={(e) => onToggleAutoSync(e.target.checked)}
                        className="rounded border-emerald-400 text-amber-600 focus:ring-amber-500"
                      />
                      <span>Guardar automáticamente cada cambio en este archivo</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={onUnlinkLocalFile}
                    className="rounded-lg border border-emerald-300 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                  >
                    Desvincular
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onLinkLocalFile}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <HardDrive className="h-3.5 w-3.5" />
                    <span>Crear o vincular archivo .json en disco</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenFromLocalFile}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Abrir archivo .json existente</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Usa Exportar e Importar abajo para guardar copias manuales en tu disco (la vinculación directa requiere Edge o Chrome fuera de vista restringida).
            </p>
          )}
        </div>

        {/* Section 3: Manual Export / Import */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Exportar e importar copia de seguridad
          </h3>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              <span>Descargar respaldo (.json)</span>
            </button>

            <div className="flex items-center gap-2">
              <select
                value={importMode}
                onChange={(e) =>
                  setImportMode(e.target.value as 'merge' | 'replace')
                }
                aria-label="Modo de importación"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="merge">Combinar con actuales</option>
                <option value="replace">Reemplazar todo</option>
              </select>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <Upload className="h-4 w-4" />
                <span>Importar .json</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
