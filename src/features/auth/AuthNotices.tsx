/** Avisos honestos sobre el estado de la autenticación y mensajes tras navegar. */
import { useLocation } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { appConfig } from '@/config/appConfig';
import { authService } from '@/services';
import type { AvisoAcceso } from './useAccesoSocial';

/** Si no hay proveedor de autenticación configurado lo decimos (los botones quedan deshabilitados). */
export function AvisoAuthNoDisponible() {
  if (authService.disponible) return null;
  return (
    <Alert tone="warn" title="Inicio de sesión sin conectar">
      <p>
        Esta versión no tiene un proyecto de autenticación configurado, así que no es posible entrar ni crear cuentas.
        Puedes seguir explorando como invitado o completar el registro de vendedor de demostración.
      </p>
    </Alert>
  );
}

/** En desarrollo con el emulador local, recordamos cómo encenderlo. */
export function AvisoEmulador() {
  if (!authService.disponible || !appConfig.firebase.usarEmulador) return null;
  return (
    <p className="note dev-note">
      <span className="demo-tag">Desarrollo</span> Autenticación con el emulador local de Firebase (no son cuentas reales). Si no responde, ejecuta{' '}
      <code>npm run emulators</code>.
    </p>
  );
}

export function AvisoAccesoView({ aviso }: { aviso: AvisoAcceso | null }) {
  if (!aviso) return null;
  return (
    <Alert tone={aviso.tono} title={aviso.titulo} role={aviso.tono === 'err' ? 'alert' : 'status'}>
      <p>{aviso.texto}</p>
    </Alert>
  );
}

/** Mensaje de confirmación que una página deja a la siguiente (state.aviso). */
export function AvisoNavegacion() {
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  if (!aviso) return null;
  return (
    <Alert tone="ok" role="status" className="nav-aviso">
      <p>{aviso}</p>
    </Alert>
  );
}
