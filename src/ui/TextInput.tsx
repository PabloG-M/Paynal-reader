import { useState } from 'preact/hooks';
import { MAX_WPM, MIN_WPM, WPM_STEP } from '../core/timing.ts';
import type { FormulaMode } from '../storage/settings.ts';
import { FileLoader, loadFile } from './FileLoader.tsx';

interface TextInputProps {
  text: string;
  onTextChange: (text: string) => void;
  wpm: number;
  onWpmChange: (wpm: number) => void;
  formulaMode: FormulaMode;
  onFormulaModeChange: (mode: FormulaMode) => void;
  onSubmit: () => void;
}

/** Opciones del selector de modo de fórmulas. */
const FORMULA_MODES: readonly { value: FormulaMode; label: string }[] = [
  { value: 'extra', label: 'Más tiempo' },
  { value: 'stop', label: 'Parar' },
];

// Pantalla para pegar o abrir el texto que se va a leer y elegir la velocidad.
export function TextInput({
  text,
  onTextChange,
  wpm,
  onWpmChange,
  formulaMode,
  onFormulaModeChange,
  onSubmit,
}: TextInputProps) {
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const isEmpty = text.trim() === '';

  const openFile = async (file: File) => {
    setError(null);
    try {
      onTextChange(await loadFile(file));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    }
  };

  return (
    <form
      class={`text-input${dragging ? ' text-input--dragging' : ''}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onSubmit();
      }}
      // Arrastrar un archivo encima (escritorio)
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        // Solo al salir del formulario, no al pasar entre sus elementos
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer?.files[0];
        if (file) void openFile(file);
      }}
    >
      <h1 class="text-input__title">Paynal-reader</h1>
      <textarea
        class="text-input__area"
        value={text}
        onInput={(event) => onTextChange(event.currentTarget.value)}
        placeholder="Pega aquí el texto que quieres leer, o abre un archivo .txt o .md…"
        aria-label="Texto a leer"
        autoFocus
      />
      {error && (
        <p class="text-input__error" role="alert">
          {error}
        </p>
      )}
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
      <fieldset class="text-input__formulas">
        <legend>Fórmulas</legend>
        {FORMULA_MODES.map(({ value, label }) => (
          <label key={value} class={formulaMode === value ? 'is-selected' : undefined}>
            <input
              type="radio"
              name="formula-mode"
              value={value}
              checked={formulaMode === value}
              onChange={() => onFormulaModeChange(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <div class="text-input__actions">
        <FileLoader onFile={(file) => void openFile(file)} />
        <button class="text-input__button" type="submit" disabled={isEmpty}>
          Leer
        </button>
      </div>
    </form>
  );
}
