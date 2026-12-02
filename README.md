# Paynal-reader
Lector RSVP personal (PWA): muestra el texto palabra a palabra para leer más rápido, con pausa táctil, rebobinado y soporte de fórmulas LaTeX.

**Pruébalo:** https://paynal-reader.pages.dev — todo se procesa en tu navegador; los textos no se envían a ningún servidor.

## Preparar documentos con IA

La app lee archivos `.md` y `.txt`. Para convertir apuntes (Moodle, PDF, web…) en documentos óptimos, dale a la IA el prompt de **[docs/GUIA-DOCUMENTOS-IA.md](docs/GUIA-DOCUMENTOS-IA.md)**, pega tus apuntes debajo y guarda la respuesta como `.md`. La guía explica también por qué cada regla y trae un ejemplo y una lista de comprobación.

## Desarrollo

```
npm install
npm run dev        # http://localhost:5173  (en PowerShell con scripts bloqueados: npm.cmd run dev)
npm run test
npm run lint
npm run build
```

## Despliegue (Cloudflare Pages)

Cloudflare Pages está conectado al repositorio y despliega solo:

- Cada push a `main` publica la versión de producción.
- Cada push a otra rama genera una URL de vista previa (útil para probar una rama en el móvil antes de fusionarla).
- Si fallan el lint o los tests, no se despliega nada.

Configuración del proyecto en Cloudflare (Workers & Pages → Create → Pages → Connect to Git):

| Ajuste | Valor |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `npm run lint && npm run test && npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (vacío) |

La versión de Node la fija el archivo `.node-version`.

## Licencia

[MIT](LICENSE).
