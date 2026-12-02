import { useEffect, useState } from 'preact/hooks';
import { clampWpm, DEFAULT_WPM, WPM_STEP } from '../core/timing.ts';
import { tokenize, type Token } from '../core/tokenizer.ts';
import { PausePanel } from './PausePanel.tsx';
import { Reader } from './Reader.tsx';
import { TextInput } from './TextInput.tsx';
import { usePlayer } from './usePlayer.ts';

// Componente raíz: alterna entre la pantalla de pegar texto y el lector.
export function App() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const [wpm, setWpm] = useState(DEFAULT_WPM);
  // Cambia cada vez que se ajusta la velocidad leyendo: vuelve a lanzar el indicador.
  const [wpmBadgeKey, setWpmBadgeKey] = useState(0);
  const { index, playing, ended, toggle } = usePlayer(tokens, wpm);

  const isReading = tokens !== null;

  const startReading = () => {
    setWpmBadgeKey(0);
    setTokens(tokenize(text));
  };
  const exitReading = () => setTokens(null);
  const changeWpm = (value: number) => setWpm(clampWpm(value));
  const stepWpm = (delta: number) => setWpm((current) => clampWpm(current + delta));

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
      } else if (event.key === 'Escape') {
        exitReading();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReading, toggle]);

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
    <main class="app app--reading" onClick={toggle}>
      <Reader word={tokens[index]?.text ?? ''} dimmed={!playing} />
      {/* key: al cambiar, Preact crea otro elemento y la animación empieza de nuevo */}
      {wpmBadgeKey > 0 && playing && (
        <div key={wpmBadgeKey} class="wpm-badge" aria-live="polite">
          {wpm} WPM
        </div>
      )}
      {!playing && (
        <PausePanel
          ended={ended}
          wpm={wpm}
          onSlower={() => stepWpm(-WPM_STEP)}
          onFaster={() => stepWpm(WPM_STEP)}
          onExit={exitReading}
        />
      )}
    </main>
  );
}
