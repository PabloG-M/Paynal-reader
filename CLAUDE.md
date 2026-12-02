# Paynal-reader

App web personal para leer más rápido: muestra un texto palabra a palabra en el centro de la pantalla (RSVP, Rapid Serial Visual Presentation) para no mover la vista. Uso exclusivamente personal, en móvil y ordenador.

## Stack

- **PWA** (web app instalable, funciona offline), sin backend.
- **Vite + TypeScript**. UI con **Preact** (ligero) o TypeScript puro si la UI es simple.
- **KaTeX** para renderizar fórmulas LaTeX.
- **pdf.js** (`pdfjs-dist`) para PDF (fase posterior).
- **Vitest** para tests de la lógica (tokenizador, temporizador, detector de fórmulas).
- Persistencia local con `localStorage` / IndexedDB (posición de lectura, ajustes, textos recientes).
- Repositorio **público**, con licencia MIT (`LICENSE`). No subir nunca secretos, tokens ni datos personales.
- Despliegue en **Cloudflare Pages**: cada push a `main` publica https://paynal-reader.pages.dev y cada rama tiene su vista previa (configuración en el README).

## Comandos

```
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo
npm run test       # tests (Vitest)
npm run build      # build de producción
npm run lint       # linter
```

## Estructura

```
src/
  core/        # lógica pura, sin DOM: tokenizer, player, timing, orp, formula, navigation, gesture, documentId
  parsers/     # md/txt -> texto (markdown, decode, file); pdf -> texto (más adelante)
  ui/          # componentes Preact: App, Reader, Formula, PausePanel, TextInput, FileLoader, usePlayer
  storage/     # persistencia en localStorage (ajustes, posiciones, último texto)
  main.tsx
public/        # manifest, iconos, service worker (fase 5)
tests/
docs/          # guía para generar documentos con IA
```

Regla: la lógica de `core/` y `parsers/` no toca el DOM y debe tener tests.

## Funcionalidades

MVP:
- Cargar un `.md` o `.txt` y mostrarlo palabra a palabra, centrado.
- Resaltar la letra de reconocimiento óptimo (ORP) de cada palabra, para que el ojo no se mueva.
- Velocidad ajustable en palabras por minuto (WPM).
- Pausas extra tras signos de puntuación y en palabras largas.
- Tocar la pantalla / pulsar espacio para pausar y reanudar.
- Rebobinar (retroceder una frase o N palabras) y avanzar.
- Barra de progreso; guardar y recuperar la posición por documento.
- Funcionar bien en móvil (táctil, pantalla vertical) y en escritorio (atajos de teclado).

Después:
- Detección de fórmulas LaTeX (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`): se muestran enteras con KaTeX y se quedan en pantalla un tiempo mucho mayor (o hasta que yo continúe).
- Soporte de PDF. Limitación conocida: un PDF no contiene LaTeX, solo texto o glifos, así que la detección de fórmulas en PDF será heurística y limitada.
- Instalable como PWA y offline.

## Convenciones

- Código, nombres de variables y commits en **inglés**; comentarios y documentación en **español**.
- TypeScript estricto (`strict: true`). Nada de `any` sin justificarlo.
- Funciones pequeñas y puras cuando sea posible.
- Commits pequeños y descriptivos (Conventional Commits: `feat:`, `fix:`, `test:`, `docs:`).
- Una rama por tarea (`feat/...`, `fix/...`); nunca commitear directamente en `main`.

## Cómo trabajar conmigo

- Antes de cambios grandes o decisiones de diseño, explica brevemente la opción y espera mi confirmación.
- Avanza por tareas pequeñas del `ROADMAP.md`, una cada vez, y al terminar explícame qué hiciste y cómo probarlo.
- Añade tests para la lógica nueva en `core/` y `parsers/`.
- No añadas dependencias nuevas sin comentármelo.
- Si algo del enunciado es ambiguo, pregunta en vez de suponer.
