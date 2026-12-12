/**
 * Iniciar sesión (vendedores y consumidores): correo y contraseña, recuperación,
 * y Google / Microsoft / Facebook. Gestiona la vinculación cuando el correo ya
 * tiene cuenta con otro método.
 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { PasswordField, TextField } from '@/components/fields';
import { authService, destinoPorSesion, destinoSeguro } from '@/services';
import { CargandoSesion, useSession } from './session';
import { ProviderButtons, Separador } from './ProviderButtons';
import { avisoDeError, NOMBRE_SOCIAL, useAccesoSocial, type AvisoAcceso } from './useAccesoSocial';
import { AvisoAccesoView, AvisoAuthNoDisponible, AvisoEmulador } from './AuthNotices';
import { loginSchema, type LoginDatos } from './schemas';

export function LoginPage() {
  const { cargando, sesion } = useSession();
  const [params] = useSearchParams();
  const volver = destinoSeguro(params.get('volver'));
  const social = useAccesoSocial();
  const [enviando, setEnviando] = useState(false);
  const [avisoCorreo, setAvisoCorreo] = useState<AvisoAcceso | null>(null);
  const v = social.vinculacion;

  const form = useForm<LoginDatos>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { correo: v?.correo ?? '', password: '' },
  });
  const { errors } = form.formState;
  // Al pedir vinculación, proponemos el correo de la cuenta existente.
  useEffect(() => {
    if (v?.correo && !form.getValues('correo')) form.setValue('correo', v.correo);
  }, [v?.correo, form]);

  const ocupado = enviando || social.cargando !== null;
  if (cargando) return <CargandoSesion />;
  if (sesion && !sesion.simulada && !ocupado) {
    const aviso = social.vinculado ? `Listo: vinculamos ${NOMBRE_SOCIAL[social.vinculado]} a tu cuenta. Ya puedes entrar con cualquiera de los dos métodos.` : undefined;
    return <Navigate to={destinoPorSesion(sesion, volver)} replace state={{ aviso }} />;
  }

  const onSubmit = form.handleSubmit(async ({ correo, password }) => {
    setEnviando(true);
    setAvisoCorreo(null);
    social.setAviso(null);
    try {
      const r = await authService.iniciarConCorreo(correo, password);
      social.procesar(r);
    } catch (e) {
      setAvisoCorreo(avisoDeError(e));
      form.setValue('password', '');
    } finally {
      setEnviando(false);
    }
  });

  const deshabilitado = !authService.disponible;
  const crearHref = `/crear-cuenta${params.get('tipo') ? `?tipo=${params.get('tipo')}` : ''}`;

  return (
    <div className="pane pane-anim auth">
      <header>
        <p className="eyebrow">Vendedores y consumidores</p>
        <h1 className="h1">Inicia sesión</h1>
        <p className="lead">Entra con tu correo o con la cuenta que ya usas. ¿Solo quieres mirar? <Link className="link" to="/explorar">Explora sin cuenta</Link>.</p>
      </header>

      <AvisoAuthNoDisponible />

      {v && (
        <Alert tone="warn" title={`Ya tienes una cuenta${v.correo ? ` con ${v.correo}` : ''}`} role="status">
          <p>
            Para no crear una cuenta duplicada, entra con el método que usaste antes (correo y contraseña u otro proveedor).
            Después vincularemos {NOMBRE_SOCIAL[v.proveedor]} a esa misma cuenta automáticamente.
          </p>
          <Button size="sm" variant="ghost" onClick={social.descartarVinculacion}>No vincular</Button>
        </Alert>
      )}

      <AvisoAccesoView aviso={social.aviso ?? avisoCorreo} />

      <form className="auth-form" noValidate onSubmit={onSubmit} aria-label="Iniciar sesión con correo">
        <TextField
          id="correo"
          label="Correo electrónico"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          error={errors.correo?.message}
          disabled={deshabilitado}
          {...form.register('correo')}
        />
        <PasswordField
          id="password"
          label="Contraseña"
          autoComplete="current-password"
          error={errors.password?.message}
          disabled={deshabilitado}
          {...form.register('password')}
        />
        <p className="auth-forgot">
          <Link className="link" to="/recuperar-contrasena" state={{ correo: form.getValues('correo') }}>¿Olvidaste tu contraseña?</Link>
        </p>
        <Button type="submit" block loading={enviando} loadingText="Entrando…" disabled={deshabilitado || ocupado}>
          Iniciar sesión
        </Button>
      </form>

      <Separador texto="o continúa con" />
      <ProviderButtons onSelect={social.entrar} cargando={social.cargando} deshabilitado={deshabilitado || enviando} />

      <p className="auth-alt">
        ¿No tienes cuenta? <Link className="link" to={crearHref}>Crear una cuenta</Link>
      </p>
      <AvisoEmulador />
    </div>
  );
}
