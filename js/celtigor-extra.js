/**
 * celtigor-extra.js
 * Módulo independiente para Celtigor OS:
 * - Backup y restauración del SO (localStorage -> JSON)
 * - Integración con carpetas locales (File System Access API)
 * - Utilidades para inyectar archivos locales en el contexto de la IA
 *
 * Uso: añadir <script src="celtigor-extra.js"></script> antes de </body>
 * en celtigor.html. Expone el objeto global `window.CeltigorExtra`.
 */

(function (global) {
  'use strict';

  const BACKUP_APP_ID = 'celtigor-os';
  const BACKUP_VERSION = 1;

  // Estado interno
  const state = {
    dirHandle: null,
    dirName: null,
  };

  /* ------------------------------------------------------------------
   * 1. BACKUP / RESTAURACIÓN (localStorage <-> JSON)
   * ------------------------------------------------------------------ */

  /**
   * Exporta el contenido de localStorage a un archivo JSON descargable.
   * @param {Object} [options]
   * @param {string} [options.prefix] - Si se indica, solo exporta claves con ese prefijo.
   * @param {string} [options.filename] - Nombre personalizado del archivo.
   * @returns {{ ok: boolean, count: number, filename: string }}
   */
  function exportBackup(options = {}) {
    const prefix = options.prefix || '';
    const data = {};
    let count = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!prefix || key.startsWith(prefix)) {
        data[key] = localStorage.getItem(key);
        count++;
      }
    }

    const payload = {
      app: BACKUP_APP_ID,
      version: BACKUP_VERSION,
      date: new Date().toISOString(),
      prefix: prefix || null,
      count,
      localStorage: data,
    };

    const dateStr = payload.date.slice(0, 10);
    const filename = options.filename || `celtigor-backup-${dateStr}.json`;

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    return { ok: true, count, filename };
  }

  /**
   * Abre un selector de archivo JSON y restaura localStorage.
   * @param {Object} [options]
   * @param {boolean} [options.clearBefore=true] - Limpia localStorage antes de restaurar.
   * @param {boolean} [options.reload=true] - Recarga la página tras restaurar.
   * @returns {Promise<{ ok: boolean, count: number, date?: string }>}
   */
  function importBackup(options = {}) {
    const clearBefore = options.clearBefore !== false;
    const reload = options.reload !== false;

    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';

      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) {
          resolve({ ok: false, count: 0 });
          return;
        }

        try {
          const text = await file.text();
          const json = JSON.parse(text);

          if (!json || typeof json.localStorage !== 'object' || json.localStorage === null) {
            throw new Error('Formato de backup no válido (falta localStorage).');
          }

          if (clearBefore) {
            localStorage.clear();
          }

          let count = 0;
          for (const [k, v] of Object.entries(json.localStorage)) {
            if (typeof v === 'string') {
              localStorage.setItem(k, v);
              count++;
            }
          }

          resolve({ ok: true, count, date: json.date });

          if (reload) {
            location.reload();
          }
        } catch (err) {
          reject(err);
        }
      };

      input.oncancel = () => resolve({ ok: false, count: 0 });
      input.click();
    });
  }

  /* ------------------------------------------------------------------
   * 2. CARPETAS LOCALES (File System Access API)
   * ------------------------------------------------------------------ */

  function isLocalFSSupported() {
    return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
  }

  function assertMounted(handle) {
    const target = handle || state.dirHandle;
    if (!target) {
      throw new Error('No hay ninguna carpeta local montada. Usa mountLocalFolder() primero.');
    }
    return target;
  }

  async function ensurePermission(handle, mode = 'readwrite') {
    if (!handle.queryPermission) return true;
    const opts = { mode };
    if ((await handle.queryPermission(opts)) === 'granted') return true;
    if ((await handle.requestPermission(opts)) === 'granted') return true;
    throw new Error('Permiso denegado para acceder a la carpeta local.');
  }

  /**
   * Pide al usuario elegir una carpeta local del PC.
   * @param {Object} [options]
   * @param {'read'|'readwrite'} [options.mode='readwrite']
   * @returns {Promise<{ ok: boolean, name?: string, handle?: FileSystemDirectoryHandle }>}
   */
  async function mountLocalFolder(options = {}) {
    if (!isLocalFSSupported()) {
      throw new Error('Tu navegador no soporta File System Access API. Usa Chrome, Edge o Brave.');
    }
    const mode = options.mode || 'readwrite';
    try {
      const handle = await window.showDirectoryPicker({ mode });
      state.dirHandle = handle;
      state.dirName = handle.name;
      return { ok: true, name: handle.name, handle };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { ok: false };
      }
      throw err;
    }
  }

  function unmountLocalFolder() {
    state.dirHandle = null;
    state.dirName = null;
    return { ok: true };
  }

  function getMountedInfo() {
    return state.dirHandle
      ? { mounted: true, name: state.dirName }
      : { mounted: false, name: null };
  }

  /**
   * Resuelve una ruta relativa tipo "subcarpeta/notas.txt" dentro del handle.
   */
  async function resolveDirAndName(relPath, rootHandle, createDirs = false) {
    const parts = relPath.split('/').filter(Boolean);
    if (parts.length === 0) {
      throw new Error('Ruta de archivo no válida.');
    }
    const filename = parts.pop();
    let dir = rootHandle;
    for (const part of parts) {
      dir = await dir.getDirectoryHandle(part, { create: createDirs });
    }
    return { dir, filename };
  }

  /**
   * Lista archivos y subcarpetas de la carpeta montada.
   * @param {string} [subPath=''] - Subruta opcional dentro de la carpeta montada.
   * @returns {Promise<Array<{ name: string, kind: 'file'|'directory', path: string }>>}
   */
  async function listLocalFolder(subPath = '') {
    const root = assertMounted();
    await ensurePermission(root, 'read');

    let dir = root;
    const cleanSub = subPath.split('/').filter(Boolean);
    for (const part of cleanSub) {
      dir = await dir.getDirectoryHandle(part, { create: false });
    }

    const items = [];
    for await (const [name, entry] of dir.entries()) {
      const path = cleanSub.length ? `${cleanSub.join('/')}/${name}` : name;
      items.push({ name, kind: entry.kind, path });
    }

    return items.sort(
      (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, 'es')
    );
  }

  /**
   * Lee un archivo de texto de la carpeta local.
   * @param {string} relPath - Nombre o ruta relativa (ej. "notas.txt" o "docs/idea.md").
   * @returns {Promise<string>}
   */
  async function readLocalTextFile(relPath) {
    const root = assertMounted();
    await ensurePermission(root, 'read');
    const { dir, filename } = await resolveDirAndName(relPath, root, false);
    const fileHandle = await dir.getFileHandle(filename);
    const file = await fileHandle.getFile();
    return await file.text();
  }

  /**
   * Escribe o crea un archivo de texto en la carpeta local.
   * @param {string} relPath - Nombre o ruta relativa.
   * @param {string} content - Contenido de texto.
   * @returns {Promise<{ ok: boolean, path: string }>}
   */
  async function writeLocalTextFile(relPath, content) {
    const root = assertMounted();
    await ensurePermission(root, 'readwrite');
    const { dir, filename } = await resolveDirAndName(relPath, root, true);
    const fileHandle = await dir.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    return { ok: true, path: relPath };
  }

  /**
   * Elimina un archivo de la carpeta local.
   * @param {string} relPath
   */
  async function deleteLocalFile(relPath) {
    const root = assertMounted();
    await ensurePermission(root, 'readwrite');
    const { dir, filename } = await resolveDirAndName(relPath, root, false);
    await dir.removeEntry(filename);
    return { ok: true, path: relPath };
  }

  /* ------------------------------------------------------------------
   * 3. UTILIDADES PARA IA / CONSOLA
   * ------------------------------------------------------------------ */

  /**
   * Lee uno o varios archivos locales y los formatea como bloque de contexto
   * listo para inyectar en un prompt de WebLLM.
   * @param {string[]} paths - Rutas relativas dentro de la carpeta montada.
   * @param {number} [maxChars=12000] - Límite total de caracteres.
   */
  async function buildContextFromLocalFiles(paths, maxChars = 12000) {
    const chunks = [];
    let used = 0;

    for (const p of paths) {
      if (used >= maxChars) break;
      const text = await readLocalTextFile(p);
      const remaining = maxChars - used;
      const slice = text.length > remaining ? text.slice(0, remaining) + '\n[...recortado]' : text;
      chunks.push(`--- ARCHIVO: ${p} ---\n${slice}`);
      used += slice.length;
    }

    return chunks.join('\n\n');
  }

  /**
   * Helper para enganchar comandos rápidos en la consola del SO.
   * Devuelve un string con la salida si el comando coincide, o `null` si no lo maneja.
   * @param {string} rawInput - Línea escrita por el usuario en la consola.
   */
  async function handleConsoleCommand(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) return null;
    const [cmd, ...rest] = trimmed.split(/\s+/);
    const arg = rest.join(' ');

    switch (cmd.toLowerCase()) {
      case 'backup': {
        const res = exportBackup();
        return `Backup exportado: ${res.filename} (${res.count} claves).`;
      }
      case 'restore': {
        const res = await importBackup({ reload: true });
        return res.ok ? `Backup restaurado (${res.count} claves).` : 'Restauración cancelada.';
      }
      case 'mount': {
        const res = await mountLocalFolder();
        if (!res.ok) return 'Selección de carpeta cancelada.';
        const items = await listLocalFolder();
        const list = items.map(i => (i.kind === 'directory' ? `[DIR] ${i.name}` : `      ${i.name}`)).join('\n');
        return `Carpeta montada: ${res.name}\n${list || '(vacía)'}`;
      }
      case 'unmount': {
        unmountLocalFolder();
        return 'Carpeta local desmontada.';
      }
      case 'lls': {
        const items = await listLocalFolder(arg);
        return items.length
          ? items.map(i => (i.kind === 'directory' ? `[DIR] ${i.path}` : `      ${i.path}`)).join('\n')
          : '(carpeta vacía)';
      }
      case 'lcat': {
        if (!arg) return 'Uso: lcat <archivo>';
        return await readLocalTextFile(arg);
      }
      case 'lwrite': {
        const firstSpace = arg.indexOf(' ');
        if (firstSpace === -1) return 'Uso: lwrite <archivo> <contenido>';
        const file = arg.slice(0, firstSpace);
        const content = arg.slice(firstSpace + 1);
        await writeLocalTextFile(file, content);
        return `Guardado en carpeta local: ${file}`;
      }
      case 'lrm': {
        if (!arg) return 'Uso: lrm <archivo>';
        await deleteLocalFile(arg);
        return `Eliminado de carpeta local: ${arg}`;
      }
      default:
        return null;
    }
  }

  // API pública
  global.CeltigorExtra = {
    // Backup
    exportBackup,
    importBackup,
    // Carpetas locales
    isLocalFSSupported,
    mountLocalFolder,
    unmountLocalFolder,
    getMountedInfo,
    listLocalFolder,
    readLocalTextFile,
    writeLocalTextFile,
    deleteLocalFile,
    // IA y consola
    buildContextFromLocalFiles,
    handleConsoleCommand,
  };
})(window);
