import { useRef } from 'preact/hooks';
import { parseFile, SUPPORTED_EXTENSIONS, UnsupportedFileError } from '../parsers/file.ts';

/** Lee un archivo del usuario y lo convierte en texto. Si falla, el error ya va en español. */
export async function loadFile(file: File): Promise<string> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return parseFile(file.name, bytes);
  } catch (error) {
    if (error instanceof UnsupportedFileError) {
      throw new Error(`«${file.name}» no es un archivo .txt ni .md.`, { cause: error });
    }
    throw new Error(`No se pudo leer «${file.name}».`, { cause: error });
  }
}

interface FileLoaderProps {
  onFile: (file: File) => void;
}

// Botón "Abrir archivo": abre el selector de archivos del sistema.
export function FileLoader({ onFile }: FileLoaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <button
        class="text-input__secondary"
        type="button"
        onClick={() => inputRef.current?.click()}
      >
        Abrir archivo
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={SUPPORTED_EXTENSIONS.join(',')}
        hidden
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          // Se vacía para que volver a elegir el mismo archivo también dispare onChange.
          input.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}
