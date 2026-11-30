interface TextInputProps {
  text: string;
  onTextChange: (text: string) => void;
  onSubmit: () => void;
}

// Pantalla para pegar el texto que se va a leer.
export function TextInput({ text, onTextChange, onSubmit }: TextInputProps) {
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
      <button class="text-input__button" type="submit" disabled={isEmpty}>
        Leer
      </button>
    </form>
  );
}
