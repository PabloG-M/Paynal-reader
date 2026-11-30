# Roadmap

Cada punto es una tarea pequeña pensada para una rama y, si quieres, un issue de GitHub.

## Fase 0: Base
- [ ] 0.1 Scaffold: Vite + TypeScript + Preact, ESLint, Vitest, `.gitignore`
- [ ] 0.2 Despliegue automático desde `main` (GitHub Pages si hay GitHub Pro; si no, Cloudflare Pages o Netlify), para poder abrir la app en el móvil

## Fase 1: Lector RSVP mínimo (texto pegado)
- [ ] 1.1 Tokenizador: texto -> lista de palabras (con tests)
- [ ] 1.2 Pantalla del lector: palabra centrada en el centro de la pantalla, fondo oscuro
- [ ] 1.3 Reproducción a WPM fijo con temporizador
- [ ] 1.4 ORP: resaltar la letra de reconocimiento y alinear la palabra sobre ella
- [ ] 1.5 Pausas extra tras puntuación y en palabras largas (con tests)
- [ ] 1.6 Control de velocidad (WPM)

## Fase 2: Controles y archivos
- [ ] 2.1 Cargar archivo `.txt` y `.md` (limpiando la sintaxis markdown)
- [ ] 2.2 Tocar la pantalla / espacio para pausar y reanudar
- [ ] 2.3 Rebobinar y avanzar (por palabras y por frase); gestos en móvil, flechas en escritorio
- [ ] 2.4 Barra de progreso y salto a un punto del texto
- [ ] 2.5 Guardar y recuperar la posición por documento y los ajustes

## Fase 3: Fórmulas LaTeX
- [ ] 3.1 Detector de fórmulas en el texto (`$`, `$$`, `\(\)`, `\[\]`) como tokens especiales (con tests)
- [ ] 3.2 Render con KaTeX de la fórmula completa
- [ ] 3.3 Tiempo extra configurable, o pausa automática hasta tocar para continuar

## Fase 4: PDF
- [ ] 4.1 Extraer texto de un PDF con pdf.js
- [ ] 4.2 Limpiar el texto (guiones de fin de línea, cabeceras, números de página)
- [ ] 4.3 Evaluar detección de fórmulas en PDF (heurística; decidir si merece la pena)

## Fase 5: PWA y pulido
- [ ] 5.1 Manifest, iconos y service worker (instalable y offline)
- [ ] 5.2 Ajustes: tamaño de fuente, tema, tiempos de pausa
- [ ] 5.3 Lista de textos recientes
