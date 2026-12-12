/**
 * Mi cuenta: datos básicos, tipo de usuario y gestión de métodos de acceso
 * (vincular / quitar Google, Microsoft, Facebook y agregar contraseña).
 * Todos los métodos apuntan a la MISMA cuenta: nunca se crean duplicados.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Badge } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { PasswordField } from '@/components/fields';
import { Icon } from '@/components/Icon';
import { authService, NOMBRE_PROVEEDOR, PROVEEDOR_ID, type ProveedorId, type ProveedorSocial } from '@/services';
import { useSession } from './session';
import { PROVEEDORES } from './ProviderButtons';
import { avisoDeError, NOMBRE_SOCIAL, type AvisoAcceso } from './useAccesoSocial';
import { AvisoAccesoView, AvisoNavegacion } from './AuthNotices';
import { contrasenaSchema, type ContrasenaDatos } from './schemas';

export function CuentaPage() {
  const { sesion, cerrarSesion } = useSession();
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<AvisoAcceso | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [agregandoPw, setAgregandoPw] = useState(false);
  const form = useForm<ContrasenaDatos>({ resolver: zodResolver(contrasenaSchema), mode: 'onTouched', defaultValues: { password: '', confirmarPassword: '' } });

  if (!sesion) return null;
  const tiene = (id: ProveedorId) => sesion.proveedores.includes(id);
  const unico = sesion.proveedores.length <= 1;

  const accion = async (clave: string, fn: () => Promise<void>, exito: string) => {
    setOcupado(clave);
    setAviso(null);
    setOk(null);
    try {
      await fn();
      setOk(exito);
    } catch (e) {
      const a = avisoDeError(e);
      setAviso(a.tono === 'info' ? a : { ...a, titulo: 'No se pudo completar' });
    } finally {
      setOcupado(null);
    }
  };

  const vincular = (p: ProveedorSocial) => accion(p, () => authService.vincularProveedor(p), `Vinculamos ${NOMBRE_SOCIAL[p]}. Ya puedes entrar también con ese método.`);
  const quitar = (id: ProveedorId) => accion(id, () => authService.desvincularProveedor(id), `Quitamos ${NOMBRE_PROVEEDOR[id]} de tus métodos de acceso.`);
  const guardarPw = form.handleSubmit((d) =>
    accion('password', async () => {
      await authService.agregarContrasena(d.password);
      setAgregandoPw(false);
      form.reset();
    }, 'Contraseña agregada. Ya puedes entrar con tu correo y contraseña.'),
  );

  return (
    <div className="pane pane-anim auth">
      <AvisoNavegacion />
      <header>
        <p className="eyebrow">{sesion.rol === 'vendedor' ? 'Cuenta de vendedor' : 'Cuenta de consumidor'}</p>
        <h1 className="h1">Mi cuenta</h1>
        <p className="lead">Hola, {sesion.nombre}. Aquí gestionas cómo entras a MareApp.</p>
      </header>

      <dl className="acct-dl">
        <div><dt>Nombre</dt><dd>{sesion.nombre}</dd></div>
        <div>
          <dt>Correo</dt>
          <dd>
            {sesion.correo ?? 'Sin correo asociado'}{' '}
            {sesion.correo && (sesion.correoVerificado ? <Badge tone="ok" icon="check">Verificado</Badge> : <Badge tone="wait" icon="clock">Sin verificar</Badge>)}
          </dd>
        </div>
        <div><dt>Tipo de cuenta</dt><dd>{sesion.rol === 'vendedor' ? 'Vendedor' : 'Consumidor'}</dd></div>
      </dl>

      {sesion.correo && !sesion.correoVerificado && tiene('password') && (
        <div>
          <Button size="sm" variant="ghost" icon="refresh" loading={ocupado === 'verificar'} onClick={() => accion('verificar', () => authService.enviarVerificacionCorreo(), 'Te enviamos un nuevo correo de verificación.')}>
            Reenviar correo de verificación
          </Button>
        </div>
      )}

      {sesion.rol === 'vendedor' && (
        <Link className="gw-banner" to="/vendedor/panel">
          <Icon name="store" />
          <span><b>Panel de vendedor</b> {sesion.estadoRegistro === 'enviado' ? 'Consulta tu solicitud.' : 'Tu registro comercial está pendiente: complétalo para aparecer en el mapa.'}</span>
          <Icon name="arrowRight" />
        </Link>
      )}

      <section aria-labelledby="metodos" className="acct-sec">
        <h2 id="metodos" className="c-h2">Métodos de acceso</h2>
        <p className="note">Todos entran a esta misma cuenta. Vincula los que quieras usar; necesitas al menos uno.</p>
        {ok && <Alert tone="ok" role="status"><p>{ok}</p></Alert>}
        <AvisoAccesoView aviso={aviso} />
        <ul className="acct-methods">
          <li className="acct-method">
            <span className="sso-logo"><Icon name="lock" /></span>
            <span className="acct-name">Correo y contraseña</span>
            {tiene('password') ? (
              <>
                <Badge tone="ok" icon="check">Vinculado</Badge>
                <Button size="sm" variant="text" disabled={unico || ocupado !== null} loading={ocupado === 'password'} onClick={() => quitar('password')}>Quitar</Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" disabled={!sesion.correo || ocupado !== null} onClick={() => setAgregandoPw((v) => !v)} aria-expanded={agregandoPw}>
                Agregar contraseña
              </Button>
            )}
          </li>
          {agregandoPw && !tiene('password') && (
            <li>
              <form className="auth-form acct-pw" noValidate onSubmit={guardarPw} aria-label="Agregar contraseña">
                <p className="note">Podrás entrar con <b>{sesion.correo}</b> y esta contraseña.</p>
                <PasswordField id="nueva" label="Nueva contraseña" autoComplete="new-password" hint="Mínimo 8 caracteres, una mayúscula y un número" error={form.formState.errors.password?.message} {...form.register('password')} />
                <PasswordField id="confirmarNueva" label="Confirmar contraseña" autoComplete="new-password" error={form.formState.errors.confirmarPassword?.message} {...form.register('confirmarPassword')} />
                <Button type="submit" size="sm" loading={ocupado === 'password'}>Guardar contraseña</Button>
              </form>
            </li>
          )}
          {PROVEEDORES.map(({ id, nombre, Logo }) => {
            const vinculado = tiene(PROVEEDOR_ID[id]);
            return (
              <li key={id} className="acct-method">
                <span className={`sso-logo sso-logo--${id}`}><Logo /></span>
                <span className="acct-name">{nombre}</span>
                {vinculado ? (
                  <>
                    <Badge tone="ok" icon="check">Vinculado</Badge>
                    <Button size="sm" variant="text" disabled={unico || ocupado !== null} loading={ocupado === PROVEEDOR_ID[id]} onClick={() => quitar(PROVEEDOR_ID[id])}>Quitar</Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" disabled={ocupado !== null} loading={ocupado === id} onClick={() => vincular(id)}>Vincular</Button>
                )}
              </li>
            );
          })}
        </ul>
        {unico && <p className="note">Para quitar un método, primero vincula otro.</p>}
      </section>

      <div>
        <Button variant="ghost" icon="login" onClick={async () => { await cerrarSesion(); navigate('/', { replace: true }); }}>
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}
