import { useEffect, useRef, useState } from 'preact/hooks';
import { classifySwipe } from '../core/gesture.ts';
import {
  jumpWords,
  nextSentence,
  previousSentence,
  sentenceStart,
  WORD_JUMP,
} from '../core/navigation.ts';
import {
  clampWpm,
  DEFAULT_WPM,
  formatRemaining,
  remainingMs,
  WPM_STEP,
} from '../core/timing.ts';
import { tokenize, type Token } from '../core/tokenizer.ts';
import { PausePanel } from './PausePanel.tsx';
import { Reader } from './Reader.tsx';
import { TextInput } from './TextInput.tsx';
import { usePlayer } from './usePlayer.ts';

/** Dónde y cuándo empezó a tocar el dedo, para reconocer deslizamientos. */
interface TouchStart {
  x: number;
  y: number;
  time: number;
}

/** Porcentaje leído: 0 en la primera palabra, 100 en la última. */
const progressPercent = (index: number, total: number): number =>
  total > 1 ? (index / (total - 1)) * 100 : 100;

// Componente raíz: alterna entre la pantalla de pegar texto y el lector.
export function App() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const [wpm, setWpm] = useState(DEFAULT_WPM);
  // Cambia cada vez que se ajusta la velocidad leyendo: vuelve a lanzar el indicador.
  const [wpmBadgeKey, setWpmBadgeKey] = useState(0);
  const { index, playing, ended, durations, toggle, seekWith } = usePlayer(tokens, wpm);

  const touchStart = useRef<TouchStart | null>(null);
  // Tras un deslizamiento el navegador también lanza un clic: hay que ignorarlo.
  const ignoreNextClick = useRef(false);

  const isReading = tokens !== null;

  const startReading = () => {
    setWpmBadgeKey(0);
    setTokens(tokenize(text));
  };
  const exitReading = () => setTokens(null);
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

  if (!isReading) {
    return (
      <main class="app">
        <TextInput
          text={text}
          onTextChange={setText}
          wpm={wpm}
          onWpmChange={changeWpm}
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
        touchStart.current = touch && !onPanel
          ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp }
          : null;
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
        <div class="progress__fill" style={{ width: `${progressPercent(index, tokens.length)}%` }} />
      </div>
      {/* Ocupa el espacio libre: en pausa, la palabra se centra por encima del panel */}
      <div class="reader-area">
        <Reader word={tokens[index]?.text ?? ''} dimmed={!playing} />
      </div>
      {/* key: al cambiar, Preact crea otro elemento y la animación empieza de nuevo */}
      {wpmBadgeKey > 0 && playing && (
        <div key={wpmBadgeKey} class="wpm-badge" aria-live="polite">
          {wpm} WPM
        </div>
      )}
      {!playing && (
        <PausePanel
          ended={ended}
          index={index}
          total={tokens.length}
          remaining={formatRemaining(remainingMs(durations, index))}
          onSeekPreview={previewAt}
          onSeekCommit={commitAt}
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
