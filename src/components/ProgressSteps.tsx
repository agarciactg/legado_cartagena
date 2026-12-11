/** Indicador de progreso: 5 segmentos en escritorio, versión compacta en móvil. */
import { Icon } from './Icon';

interface ProgressStepsProps {
  steps: { key: string; label: string }[];
  current: number;
}

export function ProgressSteps({ steps, current }: ProgressStepsProps) {
  const state = (i: number) => (i < current ? 'is-done' : i === current ? 'is-active' : '');
  const next = steps[current + 1];
  return (
    <nav aria-label="Progreso del registro">
      <div className="progress-desktop">
        <ol>
          {steps.map((s, i) => (
            <li key={s.key} className={`p-step ${state(i)}`} aria-current={i === current ? 'step' : undefined}>
              <span className="p-bar" aria-hidden="true" />
              <span className="p-label">
                <span className="p-num" aria-hidden="true">
                  {i < current ? <Icon name="check" strokeWidth={3.5} /> : i + 1}
                </span>
                {s.label}
                <span className="sr-only">{i < current ? ' (completado)' : i === current ? ' (paso actual)' : ''}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="progress-mobile">
        <p className="pm-text">
          <b>
            Paso {current + 1} de {steps.length} · {steps[current]?.label}
          </b>
          {next && <span>Sigue: {next.label}</span>}
        </p>
        <ol className="pm-bars" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s.key} className={`p-step ${state(i)}`}>
              <span className="p-bar" />
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
