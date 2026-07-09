/* Lectura Markdown — editor de dos paneles sincronizados */
(function () {
  "use strict";

  const source = document.getElementById("source");
  const preview = document.getElementById("preview");
  const fileNameEl = document.getElementById("file-name");
  const dirtyDot = document.getElementById("dirty-dot");
  const statusMsg = document.getElementById("status-msg");
  const fileInput = document.getElementById("file-input");

  marked.setOptions({ gfm: true, breaks: false });

  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
  });
  turndown.use(turndownPluginGfm.gfm);

  let fileHandle = null;   // FileHandle cuando se abre con File System Access API
  let fileName = null;     // nombre del archivo abierto
  let dirty = false;
  let statusTimer = null;

  const supportsFS = "showOpenFilePicker" in window;

  /* ---------- Estado de la interfaz ---------- */

  function setDirty(value) {
    dirty = value;
    dirtyDot.hidden = !dirty;
  }

  function setFileName(name) {
    fileName = name;
    fileNameEl.textContent = name || "Sin título";
    document.title = (name ? name + " — " : "") + "Lectura Markdown";
  }

  function showStatus(msg, ms = 3000) {
    statusMsg.textContent = msg;
    clearTimeout(statusTimer);
    if (ms) statusTimer = setTimeout(() => (statusMsg.textContent = ""), ms);
  }

  /* ---------- Sincronización bidireccional ---------- */

  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  function renderPreview() {
    preview.innerHTML = marked.parse(source.value);
  }

  function updateSourceFromPreview() {
    source.value = turndown.turndown(preview.innerHTML);
  }

  const syncFromSource = debounce(() => {
    // No pisar el panel derecho si el usuario está escribiendo en él
    if (document.activeElement === preview) return;
    renderPreview();
  }, 150);

  const syncFromPreview = debounce(() => {
    if (document.activeElement === source) return;
    updateSourceFromPreview();
  }, 300);

  source.addEventListener("input", () => {
    setDirty(true);
    syncFromSource();
  });

  preview.addEventListener("input", () => {
    setDirty(true);
    syncFromPreview();
  });

  // Al salir del panel, forzar la sincronización pendiente inmediatamente
  source.addEventListener("blur", () => {
    if (dirty) renderPreview();
  });
  preview.addEventListener("blur", () => {
    if (dirty) updateSourceFromPreview();
  });

  // Pegar en la vista formateada como texto plano (evita HTML sucio de otras apps)
  preview.addEventListener("paste", (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
  });

  /* ---------- Abrir ---------- */

  function loadContent(text, name, handle) {
    source.value = text;
    renderPreview();
    fileHandle = handle || null;
    setFileName(name);
    setDirty(false);
    showStatus("Archivo abierto");
  }

  async function openFile() {
    if (!(await confirmDiscard())) return;
    if (supportsFS) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{
            description: "Markdown",
            accept: { "text/markdown": [".md", ".markdown"], "text/plain": [".txt"] },
          }],
        });
        const file = await handle.getFile();
        loadContent(await file.text(), file.name, handle);
      } catch (err) {
        if (err.name !== "AbortError") showStatus("No se pudo abrir el archivo");
      }
    } else {
      fileInput.click();
    }
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    loadContent(await file.text(), file.name, null);
    fileInput.value = "";
  });

  /* ---------- Guardar ---------- */

  function currentMarkdown() {
    // Si el último cambio fue en la vista formateada, asegurar que el fuente esté al día
    if (document.activeElement === preview) updateSourceFromPreview();
    return source.value;
  }

  async function saveFile() {
    const text = currentMarkdown();
    if (fileHandle) {
      try {
        const writable = await fileHandle.createWritable();
        await writable.write(text);
        await writable.close();
        setDirty(false);
        showStatus("Guardado ✓");
        return;
      } catch (err) {
        showStatus("Sin permiso de escritura; se descargará el archivo");
      }
    }
    if (supportsFS && !fileHandle) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: fileName || "documento.md",
          types: [{ description: "Markdown", accept: { "text/markdown": [".md"] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(text);
        await writable.close();
        fileHandle = handle;
        setFileName(handle.name);
        setDirty(false);
        showStatus("Guardado ✓");
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    downloadFile(text);
  }

  function downloadFile(text) {
    const blob = new Blob([text], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName || "documento.md";
    a.click();
    URL.revokeObjectURL(a.href);
    setDirty(false);
    showStatus("Archivo descargado");
  }

  /* ---------- Cerrar ---------- */

  async function confirmDiscard() {
    if (!dirty) return true;
    return confirm("Hay cambios sin guardar. ¿Descartarlos?");
  }

  async function closeFile() {
    if (!(await confirmDiscard())) return;
    source.value = "";
    preview.innerHTML = "";
    fileHandle = null;
    setFileName(null);
    setDirty(false);
    showStatus("Archivo cerrado");
  }

  /* ---------- Arrastrar y soltar ---------- */

  let dragCounter = 0;
  document.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragCounter++;
    document.body.classList.add("dragging");
  });
  document.addEventListener("dragleave", () => {
    if (--dragCounter <= 0) {
      dragCounter = 0;
      document.body.classList.remove("dragging");
    }
  });
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", async (e) => {
    e.preventDefault();
    dragCounter = 0;
    document.body.classList.remove("dragging");
    if (!(await confirmDiscard())) return;
    const item = e.dataTransfer.items && e.dataTransfer.items[0];
    if (item && supportsFS && item.getAsFileSystemHandle) {
      const handle = await item.getAsFileSystemHandle();
      if (handle && handle.kind === "file") {
        const file = await handle.getFile();
        loadContent(await file.text(), file.name, handle);
        return;
      }
    }
    const file = e.dataTransfer.files[0];
    if (file) loadContent(await file.text(), file.name, null);
  });

  /* ---------- Menú y atajos ---------- */

  document.getElementById("btn-open").addEventListener("click", openFile);
  document.getElementById("btn-save").addEventListener("click", saveFile);
  document.getElementById("btn-close").addEventListener("click", closeFile);

  document.addEventListener("keydown", (e) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === "o") {
      e.preventDefault();
      openFile();
    } else if (e.key === "s") {
      e.preventDefault();
      saveFile();
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (dirty) e.preventDefault();
  });
})();
