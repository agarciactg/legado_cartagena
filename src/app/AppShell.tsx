/** Estructura de la aplicación: panel de marca (45 %) + columna del formulario (55 %). */
import { Link, Outlet, useLocation } from 'react-router-dom';
import { BrandPanel } from '@/components/BrandPanel';

/** En móvil la cabecera es alta en Inicio y Paso 1, y compacta en el resto. */
const CABECERA_ALTA = ['/registro', '/registro/personal'];

export function AppShell() {
  const { pathname } = useLocation();
  const header = CABECERA_ALTA.includes(pathname) ? 'tall' : 'short';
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
              <span>
                ¿Ya tienes cuenta?{' '}
                <Link className="link" to="/iniciar-sesion">
                  Inicia sesión
                </Link>
              </span>
            </div>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
