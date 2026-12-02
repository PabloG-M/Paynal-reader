# Guía: documentos óptimos para Paynal-reader generados con IA

Flujo de trabajo:

```
apuntes (Moodle, PDF, web…)  →  IA con el prompt de abajo  →  archivo .md  →  Paynal-reader
```

Paynal-reader muestra el texto **palabra a palabra** en el centro de la pantalla. Todo lo que no sea prosa
(tablas, código, imágenes, esquemas) se pierde o se lee mal. Por eso conviene pedir a la IA que reescriba
los apuntes pensando en leerlos así.

## Cómo usarlo

1. Copia el **prompt** de la sección siguiente, entero.
2. Pégalo en la IA (ChatGPT, Claude, Gemini…) y, debajo, pega o adjunta tus apuntes.
3. Guarda la respuesta como archivo `.md` (por ejemplo `tema-3-derivadas.md`), con codificación UTF-8.
4. En la app, pulsa **Abrir archivo** y elige ese `.md`. Revisa el texto en el cuadro y pulsa **Leer**.

> **Pide siempre `.md`, no PDF.** Un PDF no guarda las fórmulas LaTeX (solo su dibujo), así que la app no
> puede mostrarlas bien. El soporte de PDF llegará más adelante y será limitado; el `.md` siempre será mejor.

## El prompt (copiar y pegar)

````text
Vas a convertir mis apuntes en un documento Markdown (.md) para leerlo en una app de lectura rápida
que muestra el texto PALABRA A PALABRA en el centro de la pantalla (lectura RSVP). No veré el documento
entero: solo una palabra cada vez, con pausas en la puntuación. Escribe pensando en eso.

OBJETIVO
- Conserva TODO el contenido importante de los apuntes: definiciones, teoremas, fórmulas, ejemplos,
  pasos de los razonamientos y conclusiones. No resumas en exceso ni inventes nada.
- Reescríbelo como prosa clara en español, que se entienda leyendo de corrido sin mirar atrás.

ESTRUCTURA
- Usa títulos con # (tema), ## (apartado) y ### (subapartado). Nada de índices ni tablas de contenidos.
- Separa SIEMPRE los párrafos con una línea en blanco. Párrafos cortos: de 2 a 5 frases, una idea cada uno.
- Frases completas, de longitud media (unas 10–25 palabras), terminadas siempre en punto, cierre de
  interrogación o de exclamación. La app hace pausas en . , ; : y entre párrafos: puntúa con cuidado.
- Listas: solo si de verdad son una enumeración. Cada elemento debe ser una frase completa que termine
  en punto (cada elemento se lee como un párrafo aparte). Nada de listas anidadas.
- No empieces nunca una línea con un número seguido de punto si no es una lista (por ejemplo, no
  escribas «2024. Fue un año…»; escribe «En 2024…»).

PROHIBIDO (la app lo borra o lo lee mal)
- Tablas: conviértelas en frases («El método A es más rápido que el B, pero consume más memoria.»).
- Bloques de código (```): la app los elimina por completo. Si el código importa, explica en palabras
  qué hace. Tampoco uses `código en línea` salvo para nombres muy cortos.
- Imágenes, diagramas, esquemas ASCII y emojis: describe en una frase lo que mostraban.
- Notas al pie, HTML, enlaces y direcciones web: integra la información en el texto.
- Negritas y cursivas: la app las ignora; no las uses para transmitir información.
- Abreviaturas con punto (p. ej., etc., Sr., aprox., fig.): escríbelas completas («por ejemplo»,
  «etcétera», «aproximadamente»), porque el punto provoca una pausa como de fin de frase.
- Símbolos sueltos en la prosa (→, ⇒, ≈, ∴, ±) fuera de una fórmula: escríbelos con palabras o mételos
  en una fórmula.

FÓRMULAS (LaTeX)
- Fórmula dentro de una frase: entre un solo dólar, sin espacio después del primer $ ni antes del
  segundo. Correcto: $E = mc^2$. Incorrecto: $ E = mc^2 $.
- Fórmula importante o larga: en su propio párrafo, entre $$ y $$, con una línea en blanco antes y
  después:

  $$
  \int_0^1 x^2 \, dx = \frac{1}{3}
  $$

- Cada fórmula de bloque debe ir precedida de una frase que diga qué es y seguida de otra que la
  interprete. Nunca pongas dos fórmulas de bloque seguidas sin texto entre medias.
- Fórmulas cortas y legibles de un vistazo. Si una derivación es larga, divídela en varios pasos, cada uno
  en su propia fórmula de bloque con una frase que explique el paso. Para alinear igualdades usa
  \begin{aligned} … \end{aligned} DENTRO de $$ … $$, con un máximo de 3 o 4 líneas.
- Usa solo LaTeX matemático estándar compatible con KaTeX: \frac, \sqrt, \sum, \int, \lim, \vec,
  \mathbb, \mathrm, \text{…}, matrices con \begin{pmatrix}. NO uses \newcommand, \label, \ref, \eqref,
  \begin{align}, \begin{equation}, tikz ni paquetes.
- No uses los delimitadores \( \) ni \[ \]: usa siempre $ y $$.
- El símbolo de dólar se reserva para fórmulas. Para dinero escribe «5 dólares» o «5 USD», nunca $5.
- Cada $ o $$ que abras debe cerrarse. Comprueba que el número de $ es par.

FORMATO DE SALIDA
- Devuelve SOLO el contenido del archivo .md, dentro de un único bloque de código de tipo markdown,
  sin comentarios antes ni después, para que pueda copiarlo y guardarlo tal cual.
- Empieza con un título # con el nombre del tema.
- Si los apuntes son muy largos, divídelos en varios documentos (uno por tema o por unas 3.000–5.000
  palabras) y dime cómo has hecho la división.

Antes de responder, revisa tu documento contra todas estas reglas y corrige lo que no las cumpla.

MIS APUNTES:
[pega aquí los apuntes o adjunta el archivo]
````

## Por qué estas reglas

Cada regla responde a cómo funciona la app por dentro:

| Regla | Motivo |
| --- | --- |
| Párrafos separados por línea en blanco | La app hace una pausa larga al final de cada párrafo. |
| Frases completas y bien puntuadas | Las pausas extra dependen de `.` `,` `;` `:`; además, ← / → saltan por frases. |
| Sin abreviaturas con punto | La app no distingue «p. ej.» de un fin de frase y hace pausa. |
| Sin tablas, código ni imágenes | Al limpiar el Markdown, el código y las imágenes se eliminan y las tablas se aplanan. |
| Elementos de lista como frases | Cada elemento se convierte en un párrafo aparte. |
| Fórmulas con `$…$` y `$$…$$` | La app muestra cada fórmula entera, de una vez, en lugar de partirla en palabras. |
| Sin espacios junto a los `$` y sin `$5` | Son las reglas que usa la app para distinguir una fórmula de un importe en dólares. |
| LaTeX compatible con KaTeX | Las fórmulas se dibujan con KaTeX, que no admite macros propias ni paquetes. |
| Fórmulas cortas, con texto entre medias | Cada fórmula se ve sola en pantalla; si es enorme no cabe y si van seguidas se pierde el hilo. |

> **Estado de las fórmulas en la app:** la detección (cada fórmula como una sola «palabra») es la tarea
> 3.1; el dibujo con KaTeX y el tiempo extra en pantalla son las tareas 3.2 y 3.3 del
> [ROADMAP](../ROADMAP.md). Los documentos escritos con esta guía ya están preparados para ellas.

## Ejemplo de documento óptimo

```markdown
# Derivadas

## Definición

La derivada mide cómo cambia una función cuando cambia su variable. Se define como un límite del
cociente incremental.

La derivada de $f$ en el punto $a$ es la siguiente:

$$
f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}
$$

Si este límite existe, decimos que $f$ es derivable en $a$. Geométricamente, $f'(a)$ es la pendiente de
la recta tangente a la gráfica en ese punto.

## Reglas básicas

Hay tres reglas que se usan constantemente.

- La derivada de una constante es cero.
- La derivada de $x^n$ es $n x^{n-1}$, para cualquier número real $n$.
- La derivada de una suma es la suma de las derivadas.

Por ejemplo, la derivada de $x^3 + 5$ es $3x^2$, porque la constante desaparece.
```

## Lista de comprobación rápida

Antes de leer un documento nuevo, échale un vistazo:

- [ ] Es un archivo `.md` en UTF-8, no un PDF.
- [ ] Hay una línea en blanco entre párrafos.
- [ ] No hay tablas, bloques de código, imágenes ni enlaces.
- [ ] No hay abreviaturas con punto («p. ej.», «etc.»).
- [ ] Las fórmulas van entre `$…$` o `$$…$$`, sin espacios junto a los `$`, y todas están cerradas.
- [ ] No hay `$` usados para dinero.
