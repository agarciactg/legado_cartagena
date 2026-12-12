/**
 * Crear cuenta. Primero se elige el tipo de usuario:
 * - Consumidor: registro rápido con proveedor o con correo (o seguir como invitado).
 * - Vendedor: el proveedor o el correo solo crean el ACCESO; después siempre hay
 *   que completar los 5 pasos del registro comercial (datos, negocio, ubicación y carnet).
 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Feedback';
import { ChoiceGroup } from '@/components/Choice';
import { PasswordField, TextField } from '@/components/fields';
import { Icon } from '@/components/Icon';
import { passwordRules } from '@/features/registro/schema';
import { authService, destinoPorSesion, type Rol } from '@/services';
import { CargandoSesion, useSession } from './session';
import { ProviderButtons, Separador } from './ProviderButtons';
import { avisoDeError, useAccesoSocial, type AvisoAcceso } from './useAccesoSocial';
import { AvisoAccesoView, AvisoAuthNoDisponible, AvisoEmulador } from './AuthNotices';
import { cuentaConsumidorSchema, type CuentaConsumidorDatos } from './schemas';
import { Alert } from '@/components/Feedback';

const TIPOS = [
  { value: 'consumidor', label: 'Quiero comprar', descripcion: 'Encuentra vendedores en Cartagena.', icon: 'bag' as const },
  { value: 'vendedor', label: 'Vendo en Cartagena', descripcion: 'Registra tu negocio para que te encuentren.', icon: 'store' as const },
];

export function CrearCuentaPage() {
  const { cargando, sesion } = useSession();
  const [params, setParams] = useSearchParams();
  const tipoParam = params.get('tipo');
  const tipo: Rol | null = tipoParam === 'vendedor' || tipoParam === 'consumidor' ? tipoParam : null;
  const social = useAccesoSocial(tipo ?? undefined);
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [avisoCorreo, setAvisoCorreo] = useState<AvisoAcceso | null>(null);

  const form = useForm<CuentaConsumidorDatos>({
    resolver: zodResolver(cuentaConsumidorSchema),
    mode: 'onTouched',
    defaultValues: { nombre: '', correo: '', password: '', confirmarPassword: '', aceptaDatos: false as unknown as true },
  });
  const { errors, touchedFields } = form.formState;
  const password = form.watch('password') ?? '';
  useEffect(() => {
    if (touchedFields.confirmarPassword) void form.trigger('confirmarPassword');
  }, [password, touchedFields.confirmarPassword, form]);

  const ocupado = enviando || social.cargando !== null;
  if (cargando) return <CargandoSesion />;
  // Con un proveedor puede que la cuenta ya existiera: se entra igual (nunca se duplica).
  if (sesion && !sesion.simulada && !ocupado) return <Navigate to={destinoPorSesion(sesion)} replace />;

  const deshabilitado = !authService.disponible;

  const onSubmit = form.handleSubmit(async ({ nombre, correo, password }) => {
    setEnviando(true);
    setAvisoCorreo(null);
    try {
      await authService.crearCuentaConCorreo({ nombre, correo, password, rol: 'consumidor' });
      navigate('/explorar', { replace: true, state: { aviso: `¡Bienvenido, ${nombre.split(' ')[0]}! Tu cuenta está lista. Te enviamos un correo para verificar tu dirección.` } });
    } catch (e) {
      const a = avisoDeError(e);
      setAvisoCorreo({ ...a, titulo: 'No pudimos crear tu cuenta' });
    } finally {
      setEnviando(false);
    }
  });

  return (
    <div className="pane pane-anim auth">
      <header>
        <p className="eyebrow">Crear cuenta</p>
        <h1 className="h1">{tipo === 'vendedor' ? 'Crea tu acceso de vendedor' : tipo === 'consumidor' ? 'Crea tu cuenta' : 'Únete a MareApp'}</h1>
        <p className="lead">
          {tipo === 'vendedor'
            ? 'Con cualquier método solo creas tu acceso: después completarás los 5 pasos del registro (datos, negocio, ubicación y carnet). La aprobación depende de la verificación.'
            : tipo === 'consumidor'
              ? 'Es rápido. Usaremos lo que te entregue el proveedor y solo te pediremos lo que falte.'
              : '¿Cómo vas a usar MareApp?'}
        </p>
      </header>

      <ChoiceGroup
        name="tipo"
        label="Tipo de cuenta"
        variant="cards"
        options={TIPOS}
        value={tipo ?? ''}
        onChange={(v) => {
          social.setAviso(null);
          setParams({ tipo: v }, { replace: true });
        }}
      />

      <AvisoAuthNoDisponible />

      {tipo && (
        <>
          <AvisoAccesoView aviso={social.aviso} />
          {social.vinculacion && (
            <Alert tone="warn" title="Ese correo ya tiene una cuenta" role="status">
              <p>
                No crearemos otra. <Link className="link" to="/iniciar-sesion">Inicia sesión con tu método anterior</Link> y vincularemos el nuevo automáticamente.
              </p>
            </Alert>
          )}
          <ProviderButtons onSelect={social.entrar} cargando={social.cargando} deshabilitado={deshabilitado || enviando} verbo="Registrarme con" />
          <Separador texto="o con tu correo" />

          {tipo === 'vendedor' ? (
            <div className="auth-vendor">
              <p className="note">
                <Icon name="info" width={16} height={16} className="note-ico" />
                Con correo, tu cuenta se crea en el primer paso del registro, junto con tus datos personales.
              </p>
              <Link className="btn btn--primary btn--block" to="/registro">
                Registrarme con mi correo <Icon name="arrowRight" className="arrow" />
              </Link>
            </div>
          ) : (
            <form className="auth-form" noValidate onSubmit={onSubmit} aria-label="Crear cuenta con correo">
              <AvisoAccesoView aviso={avisoCorreo} />
              <TextField id="nombre" label="Nombre" autoComplete="name" placeholder="¿Cómo te llamas?" error={errors.nombre?.message} disabled={deshabilitado} {...form.register('nombre')} />
              <TextField id="correo" label="Correo electrónico" type="email" inputMode="email" autoComplete="email" placeholder="nombre@correo.com" error={errors.correo?.message} disabled={deshabilitado} {...form.register('correo')} />
              <PasswordField
                id="password"
                label="Contraseña"
                autoComplete="new-password"
                error={errors.password?.message}
                disabled={deshabilitado}
                {...form.register('password')}
                after={
                  <ul className="pw-reqs" aria-label="Requisitos de la contraseña">
                    {passwordRules.map((r) => {
                      const ok = r.test(password);
                      return (
                        <li key={r.id} className={ok ? 'is-met' : ''}>
                          {ok ? <Icon name="check" strokeWidth={3} width={16} height={16} /> : <span className="dot" aria-hidden="true" />}
                          {r.label}
                          <span className="sr-only">{ok ? ' (cumplido)' : ' (pendiente)'}</span>
                        </li>
                      );
                    })}
                  </ul>
                }
              />
              <PasswordField id="confirmarPassword" label="Confirmar contraseña" autoComplete="new-password" error={errors.confirmarPassword?.message} disabled={deshabilitado} {...form.register('confirmarPassword')} />
              <Checkbox id="aceptaDatos" error={errors.aceptaDatos?.message} disabled={deshabilitado} {...form.register('aceptaDatos')}>
                Acepto los <Link className="link" to="/legal/terminos">términos</Link> y la <Link className="link" to="/legal/datos">política de tratamiento de datos</Link>.
              </Checkbox>
              <Button type="submit" block loading={enviando} loadingText="Creando tu cuenta…" disabled={deshabilitado || ocupado}>
                Crear cuenta
              </Button>
            </form>
          )}
        </>
      )}

      <p className="auth-alt">
        ¿Ya tienes cuenta? <Link className="link" to={`/iniciar-sesion${tipo ? `?tipo=${tipo}` : ''}`}>Inicia sesión</Link>
        {tipo !== 'vendedor' && (
          <>
            {' · '}
            <Link className="link" to="/explorar">Seguir como invitado</Link>
          </>
        )}
      </p>
      <AvisoEmulador />
    </div>
  );
}
