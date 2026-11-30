import { MAX_WPM, MIN_WPM, WPM_STEP } from '../core/timing.ts';

interface TextInputProps {
  text: string;
  onTextChange: (text: string) => void;
  wpm: number;
  onWpmChange: (wpm: number) => void;
  onSubmit: () => void;
}

// Pantalla para pegar el texto que se va a leer y elegir la velocidad.
export function TextInput({ text, onTextChange, wpm, onWpmChange, onSubmit }: TextInputProps) {
  const isEmpty = text.trim() === '';

  return (
    <form
      class="text-input"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onSubmit();
      }}
    >
      <h1 class="text-input__title">Paynal-reader</h1>
      <textarea
        class="text-input__area"
        value={text}
        onInput={(event) => onTextChange(event.currentTarget.value)}
        placeholder="Pega aquí el texto que quieres leer…"
        aria-label="Texto a leer"
        autoFocus
      />
      <label class="text-input__wpm">
        <span>Velocidad</span>
        <input
          type="range"
          min={MIN_WPM}
          max={MAX_WPM}
          step={WPM_STEP}
          value={wpm}
          onInput={(event) => onWpmChange(event.currentTarget.valueAsNumber)}
        />
        <output>{wpm} WPM</output>
      </label>
      <button class="text-input__button" type="submit" disabled={isEmpty}>
        Leer
      </button>
    </form>
  );
}
