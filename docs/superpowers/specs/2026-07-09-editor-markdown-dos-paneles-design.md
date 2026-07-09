# Editor Markdown de dos paneles — Diseño

**Fecha:** 2026-07-09

## Objetivo

App web para leer y editar archivos Markdown en la Mac, con dos paneles
sincronizados: a la izquierda el código Markdown y a la derecha la vista
formateada (editable). El cambio hecho en cualquiera de los dos paneles se
refleja en el otro. Menú mínimo: Abrir, Guardar, Cerrar.

Debe funcionar hoy abriendo un archivo local en el navegador y, sin cambios,
poder subirse después a Vercel o a un VPS como sitio estático (decisión del
usuario: opción "página web" para convertirla en editor online más adelante).

## Arquitectura

Sitio 100% estático, sin build ni servidor:

- `index.html` — estructura: barra de herramientas + dos paneles.
- `styles.css` — estilos, incluye modo claro/oscuro por `prefers-color-scheme`.
- `app.js` — toda la lógica.
- `vendor/` — librerías locales (funcionan sin internet):
  - `marked.min.js` (Markdown → HTML, con GFM para tablas),
  - `turndown.js` + `turndown-plugin-gfm.js` (HTML → Markdown, con tablas).

## Sincronización bidireccional

- Panel izquierdo: `<textarea>` con el Markdown fuente.
- Panel derecho: `<div contenteditable>` con el HTML renderizado.
- Al escribir a la izquierda (debounce ~150 ms) se re-renderiza el derecho.
- Al escribir a la derecha (debounce ~300 ms) se convierte con Turndown y se
  actualiza el izquierdo.
- Regla anti-bucle: nunca se reescribe el panel que tiene el foco; solo se
  actualiza el panel contrario. Un flag interno evita eco de eventos.
- La conversión HTML→Markdown puede normalizar el formato original (p. ej.
  `*` vs `-` en listas); se acepta como limitación conocida.

## Archivos (Abrir / Guardar / Cerrar)

- **Abrir:** File System Access API (`showOpenFilePicker`) en Chrome/Edge;
  fallback `<input type="file">` en Safari/Firefox. También arrastrar y
  soltar un `.md` sobre la ventana.
- **Guardar:** si hay `FileHandle`, escribe directo al archivo (⌘S). Si no
  (Safari o archivo nuevo), descarga el `.md`.
- **Cerrar:** limpia el editor; pide confirmación si hay cambios sin guardar.
- Indicador de "sin guardar" (•) junto al nombre del archivo y aviso
  `beforeunload`.
- Atajos: ⌘O abrir, ⌘S guardar.

## Errores

- Archivo no legible o tipo no soportado → aviso no bloqueante en la barra.
- Permiso de escritura denegado → cae a descarga del archivo.

## Verificación

Servir la carpeta localmente, escribir Markdown a la izquierda y comprobar el
render; editar texto a la derecha y comprobar que el Markdown se actualiza;
probar tablas GFM en ambas direcciones; probar abrir/cerrar con el fallback.

## Fuera de alcance (por ahora)

- PWA / icono en el Dock, resaltado de sintaxis, exportar a PDF,
  multi-pestaña, colaboración online.
