/**
 * Encabezado común de los pasos 1–5 + guarda de navegación:
 * no se puede saltar a un paso si los anteriores no son válidos.
 */
import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ProgressSteps } from '@/components/ProgressSteps';
import { useRegistro } from './store';
import { CargandoSesion, useConCuenta, useSession } from '@/features/auth/session';
import { STEPS, primerPasoIncompleto } from './steps';

export function StepsLayout() {
  const { pathname } = useLocation();
  const { draft } = useRegistro();
  const current = STEPS.findIndex((s) => s.path === pathname);
  const step = STEPS[current];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const prevPath = useRef(pathname);

  // Al cambiar de paso: vista al inicio y foco en el título del paso.
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const { cargando } = useSession();
  const conCuenta = useConCuenta();
  // Sin saber aún si hay cuenta no se puede decidir qué falta del paso 1.
  if (cargando) return <CargandoSesion />;
  const limite = primerPasoIncompleto(draft, conCuenta);
  if (current === -1) return <Navigate to={STEPS[0].path} replace />;
  if (current > limite) return <Navigate to={STEPS[limite].path} replace state={{ redirigido: true }} />;

  return (
    <>
      <header>
        <p className="eyebrow">Vendedores del Malecón del Mar</p>
        <h1 className="h1">Registro de vendedor</h1>
        <p className="lead">Completa los 5 pasos. Puedes volver atrás cuando quieras: tus datos se conservan.</p>
      </header>

      <ProgressSteps steps={STEPS} current={current} />

      <div key={pathname} className="pane pane-anim">
        <div className="step-title">
          <p className="step-kicker">
            Paso {current + 1} de {STEPS.length}
          </p>
          <h2 className="h2" ref={headingRef} tabIndex={-1}>
            {step.title}
          </h2>
          <p className="step-sub">{step.description}</p>
        </div>
        <Outlet />
      </div>
    </>
  );
}
