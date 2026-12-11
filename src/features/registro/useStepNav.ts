import { useNavigate } from 'react-router-dom';
import { BASE, STEPS, stepIndex } from './steps';
import type { StepKey } from './types';

/** Navegación entre pasos: Continuar avanza, Volver regresa (los datos viven en el store). */
export function useStepNav(key: StepKey) {
  const navigate = useNavigate();
  const i = stepIndex(key);
  return {
    index: i,
    goNext: () => navigate(STEPS[i + 1]?.path ?? `${BASE}/estado`),
    goBack: () => navigate(i > 0 ? STEPS[i - 1].path : BASE),
    goTo: (k: StepKey) => navigate(STEPS[stepIndex(k)].path),
  };
}
