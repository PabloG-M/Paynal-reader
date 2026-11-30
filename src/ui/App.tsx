import { useEffect, useState } from 'preact/hooks';
import { tokenize, type Token } from '../core/tokenizer.ts';
import { Reader } from './Reader.tsx';
import { TextInput } from './TextInput.tsx';

// Componente raíz: alterna entre la pantalla de pegar texto y el lector.
export function App() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const [index, setIndex] = useState(0);

  const isReading = tokens !== null;
  const lastIndex = tokens ? tokens.length - 1 : 0;

  const startReading = () => {
    setTokens(tokenize(text));
    setIndex(0);
  };
  const exitReading = () => setTokens(null);
  // Provisional (hasta la 1.3): avanzar a mano. En la 2.2 tocar/espacio pasará a pausar.
  const next = () => setIndex((i) => Math.min(i + 1, lastIndex));

  useEffect(() => {
    if (!isReading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        next();
      } else if (event.key === 'Escape') {
        exitReading();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isReading) {
    return (
      <main class="app">
        <TextInput text={text} onTextChange={setText} onSubmit={startReading} />
      </main>
    );
  }

  return (
    <main class="app app--reading" onClick={next}>
      <Reader word={tokens[index]?.text ?? ''} />
    </main>
  );
}
