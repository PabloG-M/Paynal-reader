import { WORD_JUMP } from '../core/navigation.ts';
import { MAX_WPM, MIN_WPM } from '../core/timing.ts';

interface PausePanelProps {
  /** La lectura ha terminado (en vez de estar en pausa). */
  ended: boolean;
  wpm: number;
  onSlower: () => void;
  onFaster: () => void;
  onPreviousSentence: () => void;
  onBackWords: () => void;
  onForwardWords: () => void;
  onNextSentence: () => void;
  onExit: () => void;
}

/** En pantallas táctiles la pista dice "Toca"; con ratón y teclado, "Espacio". */
const isTouchScreen = (): boolean => window.matchMedia('(hover: none)').matches;

/**
 * Panel que aparece abajo al pausar: estado, saltos por el texto, velocidad y botón
 * para salir. Pulsar sus botones no reanuda la lectura; tocar en cualquier otro sitio sí.
 */
export function PausePanel(props: PausePanelProps) {
  const { ended, wpm } = props;
  const touch = isTouchScreen();
  const action = touch ? 'Toca' : 'Pulsa Espacio';
  const hint = ended ? `${action} para volver a empezar` : `${action} para continuar`;

  // Los botones no dejan pasar el clic al lector, que lo tomaría como "reanudar".
  const only = (handler: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    handler();
  };

  return (
    <section class="pause-panel" aria-label="Lectura en pausa">
      <p class="pause-panel__status">{ended ? 'Fin del texto' : 'En pausa'}</p>

      <div class="pause-panel__nav">
        <button type="button" onClick={only(props.onPreviousSentence)} aria-label="Frase anterior">
          « Frase
        </button>
        <button
          type="button"
          onClick={only(props.onBackWords)}
          aria-label={`Retroceder ${WORD_JUMP} palabras`}
        >
          −{WORD_JUMP}
        </button>
        <button
          type="button"
          onClick={only(props.onForwardWords)}
          aria-label={`Avanzar ${WORD_JUMP} palabras`}
        >
          +{WORD_JUMP}
        </button>
        <button type="button" onClick={only(props.onNextSentence)} aria-label="Frase siguiente">
          Frase »
        </button>
      </div>

      <div class="pause-panel__wpm">
        <button
          type="button"
          class="pause-panel__step"
          onClick={only(props.onSlower)}
          disabled={wpm <= MIN_WPM}
          aria-label="Bajar velocidad"
        >
          −
        </button>
        <output class="pause-panel__wpm-value" aria-live="polite">
          {wpm} WPM
        </output>
        <button
          type="button"
          class="pause-panel__step"
          onClick={only(props.onFaster)}
          disabled={wpm >= MAX_WPM}
          aria-label="Subir velocidad"
        >
          +
        </button>
      </div>

      <button type="button" class="pause-panel__exit" onClick={only(props.onExit)}>
        Volver
      </button>

      <p class="pause-panel__hint">
        {hint}
        {touch ? ' · desliza para cambiar de frase' : ' · ←/→ frase, Shift+←/→ 10 palabras'}
      </p>
    </section>
  );
}
