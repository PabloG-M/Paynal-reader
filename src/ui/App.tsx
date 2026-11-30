import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_WPM } from '../core/timing.ts';
import { tokenize, type Token } from '../core/tokenizer.ts';
import { Reader } from './Reader.tsx';
import { TextInput } from './TextInput.tsx';
import { usePlayer } from './usePlayer.ts';

// Componente raíz: alterna entre la pantalla de pegar texto y el lector.
export function App() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const { index, toggle } = usePlayer(tokens, DEFAULT_WPM);

  const isReading = tokens !== null;

  const startReading = () => setTokens(tokenize(text));
  const exitReading = () => setTokens(null);

  useEffect(() => {
    if (!isReading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ' ') {
        event.preventDefault();
        toggle();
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
        <TextInput text={text} onTextChange={setText} onSubmit={startReading} />
      </main>
    );
  }

  return (
    <main class="app app--reading" onClick={toggle}>
      <Reader word={tokens[index]?.text ?? ''} />
    </main>
  );
}
