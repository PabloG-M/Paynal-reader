import { useEffect, useRef, useState } from 'preact/hooks';
import { documentId } from '../core/documentId.ts';
import { classifySwipe } from '../core/gesture.ts';
import {
  jumpWords,
  nextSentence,
  previousSentence,
  sentenceStart,
  WORD_JUMP,
} from '../core/navigation.ts';
import { clampWpm, formatRemaining, remainingMs, WPM_STEP } from '../core/timing.ts';
import { tokenize, type Token } from '../core/tokenizer.ts';
import { loadLastText, saveLastText } from '../storage/lastText.ts';
import { clearPosition, loadPosition, savePosition } from '../storage/positions.ts';
import { loadSettings, saveSettings, type FormulaMode } from '../storage/settings.ts';
import { browserStore } from '../storage/store.ts';
import { PausePanel } from './PausePanel.tsx';
import { Reader } from './Reader.tsx';
import { TextInput } from './TextInput.tsx';
import { loadKatex } from './katex.ts';
import { usePlayer } from './usePlayer.ts';

/** Almacenamiento del navegador (null si no se puede usar: la app funciona sin recordar). */
const store = browserStore();

/** Cada cuántas palabras se guarda la posición mientras se lee. */
const SAVE_EVERY_WORDS = 20;

/** Una lectura abierta: el texto ya dividido, su identificador y dónde se retomó. */
interface Session {
  tokens: Token[];
  docId: string;
  /** Palabra en la que se abrió en pausa por tener una posición guardada (0 = desde el principio). */
  resumeAt: number;
}

/** Dónde y cuándo empezó a tocar el dedo, para reconocer deslizamientos. */
interface TouchStart {
  x: number;
  y: number;
  time: number;
}

/** En pantallas táctiles las pistas dicen "Toca"; con ratón y teclado, "Pulsa Espacio". */
const touchScreen = (): boolean => window.matchMedia('(hover: none)').matches;

/** Porcentaje leído: 0 en la primera palabra, 100 en la última. */
const progressPercent = (index: number, total: number): number =>
  total > 1 ? (index / (total - 1)) * 100 : 100;

// Componente raíz: alterna entre la pantalla de pegar texto y el lector.
export function App() {
  const [text, setText] = useState(() => loadLastText(store));
  const [session, setSession] = useState<Session | null>(null);
  const [wpm, setWpm] = useState(() => loadSettings(store).wpm);
  const [formulaMode, setFormulaMode] = useState<FormulaMode>(
    () => loadSettings(store).formulaMode,
  );
  // Cambia cada vez que se ajusta la velocidad leyendo: vuelve a lanzar el indicador.
  const [wpmBadgeKey, setWpmBadgeKey] = useState(0);

  const tokens = session?.tokens ?? null;
  const { index, playing, ended, stopped, durations, toggle, seekWith } = usePlayer(
    tokens,
    wpm,
    session?.resumeAt ?? 0,
    formulaMode === 'stop',
  );

  const touchStart = useRef<TouchStart | null>(null);
  // Tras un deslizamiento el navegador también lanza un clic: hay que ignorarlo.
  const ignoreNextClick = useRef(false);

  const isReading = tokens !== null;

  // --- Persistencia ---

  useEffect(() => saveSettings(store, { wpm, formulaMode }), [wpm, formulaMode]);

  // Último estado de la lectura, para poder guardarlo desde cualquier sitio (al salir, al cerrar…).
  const latest = useRef({ docId: '', index: 0, total: 0, ended: false });
  latest.current = {
    docId: session?.docId ?? '',
    index,
    total: tokens?.length ?? 0,
    ended,
  };
  const persistPosition = () => {
    const { docId, index: current, total, ended: finished } = latest.current;
    if (!docId) return;
    // Al terminar o al volver al principio no hay nada que retomar.
    if (finished || current <= 0) clearPosition(store, docId);
    else savePosition(store, docId, current, total);
  };

  // Al pausar, al terminar y cada SAVE_EVERY_WORDS palabras mientras se lee.
  useEffect(() => {
    if (session && (!playing || ended || index % SAVE_EVERY_WORDS === 0)) persistPosition();
  }, [session, index, playing, ended]);

  // Al cambiar de app o cerrar la pestaña (en el móvil puede no haber otro aviso).
  useEffect(() => {
    if (!isReading) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') persistPosition();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', persistPosition);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', persistPosition);
    };
  }, [isReading]);

  // --- Acciones ---

  const startReading = () => {
    const newTokens = tokenize(text);
    const docId = documentId(text);
    saveLastText(store, text);
    const saved = loadPosition(store, docId, newTokens.length);
    // Si el texto tiene fórmulas, empieza a descargar KaTeX ya, antes de llegar a la primera.
    if (newTokens.some((token) => token.formula)) void loadKatex().catch(() => undefined);
    setWpmBadgeKey(0);
    setSession({
      tokens: newTokens,
      docId,
      // Se retoma al principio de la frase donde se dejó, para no empezar a medias.
      resumeAt: saved === null ? 0 : sentenceStart(newTokens, saved),
    });
  };
  const exitReading = () => {
    persistPosition();
    setSession(null);
  };
  const changeWpm = (value: number) => setWpm(clampWpm(value));
  const stepWpm = (delta: number) => setWpm((current) => clampWpm(current + delta));

  // Saltos por el texto
  const goTo = (move: (tokens: Token[], index: number) => number) => {
    if (tokens) seekWith((current) => move(tokens, current));
  };
  const toPreviousSentence = () => goTo(previousSentence);
  const toNextSentence = () => goTo(nextSentence);
  const backWords = () => goTo((t, i) => jumpWords(t, i, -WORD_JUMP));
  const forwardWords = () => goTo((t, i) => jumpWords(t, i, WORD_JUMP));
  const toStart = () => goTo(() => 0);
  const toLastSentence = () => goTo((t) => sentenceStart(t, t.length - 1));
  // Barra de progreso: al arrastrar se ve la palabra exacta; al soltar, el principio de su frase.
  const previewAt = (target: number) => goTo((t) => jumpWords(t, target, 0));
  const commitAt = (target: number) => goTo((t) => sentenceStart(t, target));

  useEffect(() => {
    if (!isReading) return;
    const adjustWpm = (delta: number) => {
      stepWpm(delta);
      setWpmBadgeKey((key) => key + 1);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ' ') {
        event.preventDefault();
        toggle();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        adjustWpm(WPM_STEP);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        adjustWpm(-WPM_STEP);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.shiftKey) backWords();
        else toPreviousSentence();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.shiftKey) forwardWords();
        else toNextSentence();
      } else if (event.key === 'Home') {
        event.preventDefault();
        toStart();
      } else if (event.key === 'End') {
        event.preventDefault();
        toLastSentence();
      } else if (event.key === 'Escape') {
        exitReading();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReading, tokens, toggle]);

  if (!isReading || !session) {
    return (
      <main class="app">
        <TextInput
          text={text}
          onTextChange={setText}
          wpm={wpm}
          onWpmChange={changeWpm}
          formulaMode={formulaMode}
          onFormulaModeChange={setFormulaMode}
          onSubmit={startReading}
        />
      </main>
    );
  }

  return (
    <main
      class="app app--reading"
      onClick={() => {
        if (ignoreNextClick.current) {
          ignoreNextClick.current = false;
          return;
        }
        toggle();
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        // Los gestos que empiezan en el panel de pausa son para sus botones, no para navegar.
        const onPanel = (event.target as Element | null)?.closest('.pause-panel') != null;
        touchStart.current =
          touch && !onPanel ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp } : null;
        ignoreNextClick.current = false;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const touch = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !touch) return;
        const swipe = classifySwipe(
          touch.clientX - start.x,
          touch.clientY - start.y,
          event.timeStamp - start.time,
        );
        if (!swipe) return;
        ignoreNextClick.current = true;
        // Como pasar página: deslizar hacia la derecha vuelve atrás.
        if (swipe === 'right') toPreviousSentence();
        else toNextSentence();
      }}
    >
      <div class="progress" aria-hidden="true">
        <div
          class="progress__fill"
          style={{ width: `${progressPercent(index, session.tokens.length)}%` }}
        />
      </div>
      {/* Ocupa el espacio libre: en pausa, la palabra se centra por encima del panel */}
      <div class="reader-area">
        {/* Detenida sola en una fórmula: se ve entera, sin atenuar */}
        <Reader token={session.tokens[index]} dimmed={!playing && !stopped} />
      </div>
      {/* key: al cambiar, Preact crea otro elemento y la animación empieza de nuevo */}
      {wpmBadgeKey > 0 && playing && (
        <div key={wpmBadgeKey} class="wpm-badge" aria-live="polite">
          {wpm} WPM
        </div>
      )}
      {stopped && (
        <p class="stop-hint" aria-live="polite">
          {touchScreen() ? 'Toca' : 'Pulsa Espacio'} para continuar
        </p>
      )}
      {!playing && !stopped && (
        <PausePanel
          ended={ended}
          index={index}
          total={session.tokens.length}
          remaining={formatRemaining(remainingMs(durations, index))}
          onSeekPreview={previewAt}
          onSeekCommit={commitAt}
          // Solo al retomar un documento guardado, y mientras no se esté ya al principio
          onRestart={session.resumeAt > 0 && index > 0 ? toStart : undefined}
          wpm={wpm}
          onSlower={() => stepWpm(-WPM_STEP)}
          onFaster={() => stepWpm(WPM_STEP)}
          onPreviousSentence={toPreviousSentence}
          onBackWords={backWords}
          onForwardWords={forwardWords}
          onNextSentence={toNextSentence}
          onExit={exitReading}
        />
      )}
    </main>
  );
}
