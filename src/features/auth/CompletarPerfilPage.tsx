/**
 * Completar perfil tras entrar con un proveedor externo por primera vez.
 * Solo pide lo que falta: el tipo de usuario (si no se eligió antes), el nombre
 * (si el proveedor no lo entregó) y, para consumidores, la aceptación de términos.
 * Los vendedores aceptan términos en el paso 5 del registro comercial.
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Feedback';
import { ChoiceGroup } from '@/components/Choice';
import { TextField } from '@/components/fields';
import { authService, destinoPorSesion, NOMBRE_PROVEEDOR, type Rol } from '@/services';
import { CargandoSesion, useSession } from './session';
import { avisoDeError, type AvisoAcceso } from './useAccesoSocial';
import { AvisoAccesoView } from './AuthNotices';
import { nombreSchema } from './schemas';

const TIPOS = [
  { value: 'consumidor', label: 'Quiero comprar', descripcion: 'Encuentra vendedores en Cartagena.', icon: 'bag' as const },
  { value: 'vendedor', label: 'Vendo en Cartagena', descripcion: 'Registra tu negocio (5 pasos).', icon: 'store' as const },
];

export function CompletarPerfilPage() {
  const { cargando, sesion, cerrarSesion } = useSession();
  const navigate = useNavigate();
  const [rol, setRol] = useState<Rol | ''>(() => authService.rolDeseado() ?? '');
  const [nombre, setNombre] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState<{ rol?: string; nombre?: string; acepta?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<AvisoAcceso | null>(null);

  if (cargando) return <CargandoSesion />;
  if (!sesion) return <Navigate to="/iniciar-sesion" replace />;
  if (sesion.rol && !enviando) return <Navigate to={destinoPorSesion(sesion)} replace />;

  const faltaNombre = !sesion.nombreProveedor;
  const proveedor = sesion.proveedores.find((p) => p !== 'password');

  const guardar = async () => {
    const e: typeof errores = {};
    if (!rol) e.rol = 'Elige cómo vas a usar MareApp';
    const n = faltaNombre ? nombreSchema.safeParse(nombre) : null;
    if (n && !n.success) e.nombre = n.error.issues[0].message;
    if (rol === 'consumidor' && !acepta) e.acepta = 'Debes aceptar los términos y el tratamiento de datos';
    setErrores(e);
    if (Object.keys(e).length || !rol) return;
    setEnviando(true);
    setAviso(null);
    try {
      await authService.completarPerfil({ rol, nombre: faltaNombre ? nombre : sesion.nombreProveedor! });
      navigate(rol === 'vendedor' ? '/registro/personal' : '/explorar', {
        replace: true,
        state: { aviso: rol === 'vendedor' ? 'Tu acceso está listo. Ahora completa el registro comercial: es obligatorio para aparecer en el mapa.' : 'Tu cuenta está lista.' },
      });
    } catch (err) {
      setAviso({ ...avisoDeError(err), titulo: 'No pudimos guardar tu perfil' });
      setEnviando(false);
    }
  };

  return (
    <div className="pane pane-anim auth">
      <header>
        <p className="eyebrow">Un último detalle</p>
        <h1 className="h1">Completa tu perfil</h1>
        <p className="lead">
          Entraste{proveedor ? ` con ${NOMBRE_PROVEEDOR[proveedor]}` : ''}{sesion.correo ? ` como ${sesion.correo}` : ''}. Solo necesitamos lo que falta.
        </p>
      </header>
      <AvisoAccesoView aviso={aviso} />
      <ChoiceGroup name="rol" label="¿Cómo vas a usar MareApp?" variant="cards" required options={TIPOS} value={rol} onChange={(v) => setRol(v as Rol)} error={errores.rol} />
      {faltaNombre ? (
        <TextField id="nombre" label="Nombre" required autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} hint="Tu proveedor no nos compartió tu nombre." />
      ) : (
        <p className="note">Nombre: <b>{sesion.nombreProveedor}</b> (de tu cuenta{proveedor ? ` de ${NOMBRE_PROVEEDOR[proveedor]}` : ''}).</p>
      )}
      {rol === 'vendedor' && (
        <p className="note">Después completarás los 5 pasos del registro comercial (datos, negocio, ubicación y carnet). La aprobación depende de la verificación.</p>
      )}
      {rol === 'consumidor' && (
        <Checkbox id="acepta" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} error={errores.acepta}>
          Acepto los <Link className="link" to="/legal/terminos">términos</Link> y la <Link className="link" to="/legal/datos">política de tratamiento de datos</Link>.
        </Checkbox>
      )}
      <Button block loading={enviando} loadingText="Guardando…" onClick={guardar} arrow>
        {rol === 'vendedor' ? 'Continuar al registro' : 'Continuar'}
      </Button>
      <p className="auth-alt">
        ¿No eres tú? <button type="button" className="link link-btn" onClick={() => void cerrarSesion()}>Cerrar sesión</button>
      </p>
    </div>
  );
}
