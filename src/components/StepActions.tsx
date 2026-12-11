/**
 * Barra de acciones de los pasos: Volver · ayuda · Continuar.
 * Continuar se deshabilita mientras falten datos y explica cuántos.
 */
import { Button } from './Button';
import { Icon } from './Icon';

interface StepActionsProps {
  onBack?: () => void;
  missing: number;
  missingText: string;
  loading?: boolean;
  submitLabel?: string;
  loadingLabel?: string;
}

export function StepActions({ onBack, missing, missingText, loading, submitLabel = 'Continuar', loadingLabel = 'Guardando…' }: StepActionsProps) {
  const hintId = 'acciones-ayuda';
  return (
    <div className="actions">
      {onBack && (
        <button type="button" className="btn btn-back" onClick={onBack} disabled={loading}>
          <Icon name="arrowLeft" />
          Volver
        </button>
      )}
      <p id={hintId} className={`actions-hint ${missing > 0 ? 'is-warn' : ''}`} aria-live="polite">
        {missingText}
      </p>
      <Button type="submit" arrow disabled={missing > 0} loading={loading} loadingText={loadingLabel} aria-describedby={hintId}>
        {submitLabel}
      </Button>
    </div>
  );
}
