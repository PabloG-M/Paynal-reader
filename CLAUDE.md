# Paynal-reader

App web personal para leer más rápido: muestra un texto palabra a palabra en el centro de la pantalla (RSVP, Rapid Serial Visual Presentation) para no mover la vista. Uso exclusivamente personal, en móvil y ordenador.

## Stack

- **PWA** (web app instalable, funciona offline), sin backend.
- **Vite + TypeScript**. UI con **Preact** (ligero) o TypeScript puro si la UI es simple.
- **KaTeX** para renderizar fórmulas LaTeX.
- **pdf.js** (`pdfjs-dist`) para PDF (fase posterior).
- **Vitest** para tests de la lógica (tokenizador, temporizador, detector de fórmulas).
- Persistencia local con `localStorage` / IndexedDB (posición de lectura, ajustes, textos recientes).
- Repositorio **privado**. Despliegue pendiente de decidir (ver roadmap 0.2): GitHub Pages con GitHub Actions si la cuenta tiene GitHub Pro (p. ej. por el Student Developer Pack), o Cloudflare Pages / Netlify en caso contrario.

## Comandos

```
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo
npm run test       # tests (Vitest)
npm run build      # build de producción
npm run lint       # linter
```

## Estructura prevista

```
src/
  core/        # lógica pura, sin DOM: tokenizer, scheduler (tiempos), orp, formula-detector
  parsers/     # md/txt -> tokens; pdf -> texto (más adelante)
  ui/          # componentes: Reader, Controls, Settings, FileLoader
  storage/     # persistencia (posición, ajustes)
  main.ts
public/        # manifest, iconos, service worker
tests/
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
