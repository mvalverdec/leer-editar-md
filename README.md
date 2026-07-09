# Lectura Markdown

Editor de Markdown con dos paneles sincronizados: a la izquierda el código
Markdown y a la derecha la vista formateada, **editable**. Escribas en el
panel que escribas, el otro se actualiza solo.

## Cómo usarla en la Mac

**Opción 1 — doble clic:** abre `Lectura Markdown.app` (está en
`~/Applications`). Abre el editor en tu navegador.

**Opción 2 — directo:** haz doble clic en `index.html` de esta carpeta.

Una vez abierta:

- **Abrir** (⌘O): elige un archivo `.md`. También puedes **arrastrar un
  archivo** a la ventana.
- **Guardar** (⌘S): en Chrome o Edge guarda directamente sobre el archivo.
  En Safari o Firefox se descarga el archivo (limitación de esos navegadores).
- **Cerrar**: limpia el editor; avisa si hay cambios sin guardar.

> Consejo: en Chrome, con la mejor experiencia de guardado, puedes ir a
> menú ⋮ → «Enviar, guardar y compartir» → «Crear acceso directo…» y marcarla
> como ventana propia: tendrás la app con su icono en el Dock.

## Subirla a internet después

Es un sitio 100% estático (HTML + CSS + JS, sin servidor), así que se puede
publicar tal cual:

- **Vercel:** `npx vercel` dentro de esta carpeta, o arrastra la carpeta en
  vercel.com/new.
- **VPS:** copia la carpeta a tu servidor y sírvela con nginx/Apache o
  `python3 -m http.server`.

Nota: publicada en internet, «Guardar» escribe en archivos de la computadora
de quien la usa (o los descarga), no en el servidor.

## Estructura

- `index.html` — la página (barra de menú + dos paneles)
- `styles.css` — estilos, con modo claro y oscuro automático
- `app.js` — sincronización y manejo de archivos
- `vendor/` — librerías locales: [marked](https://marked.js.org) (Markdown → HTML)
  y [turndown](https://github.com/mixmark-io/turndown) (HTML → Markdown, con tablas)

Funciona sin internet: las librerías están incluidas en `vendor/`.
