/** Estructura de la aplicación: panel de marca (45 %) + columna del formulario (55 %). */
import { Link, Outlet, useLocation } from 'react-router-dom';
import { BrandPanel } from '@/components/BrandPanel';
import { useSession } from '@/features/auth/session';
import { AvisoNavegacion } from '@/features/auth/AuthNotices';

/** En móvil la cabecera es alta en Inicio y Paso 1, y compacta en el resto. */
const CABECERA_ALTA = ['/registro', '/registro/personal'];

export function AppShell() {
  const { pathname } = useLocation();
  const header = CABECERA_ALTA.includes(pathname) ? 'tall' : 'short';
  const { sesion, cargando } = useSession();
  const enAcceso = pathname === '/iniciar-sesion' || pathname === '/crear-cuenta';
  return (
    <div className="shell" data-header={header}>
      <a className="skip-link" href="#contenido">
        Saltar al formulario
      </a>
      <BrandPanel />
      <main className="shell-main" id="contenido">
        <div className="sheet">
          <div className="form-col">
            <div className="top-bar top-bar--end">
              {cargando ? null : sesion && !sesion.simulada ? (
                <span>
                  Hola, {sesion.nombre.split(' ')[0]} ·{' '}
                  <Link className="link" to="/cuenta">
                    Mi cuenta
                  </Link>
                </span>
              ) : enAcceso ? (
                <span>
                  <Link className="link" to="/explorar">
                    Explorar sin cuenta
                  </Link>
                </span>
              ) : (
                <span>
                  ¿Ya tienes cuenta?{' '}
                  <Link className="link" to="/iniciar-sesion">
                    Inicia sesión
                  </Link>
                </span>
              )}
            </div>
            {pathname !== '/cuenta' && <AvisoNavegacion />}
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
