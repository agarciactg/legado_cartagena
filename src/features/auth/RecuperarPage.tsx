/** Recuperar contraseña: envía el enlace oficial de Firebase sin revelar si el correo existe. */
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { TextField } from '@/components/fields';
import { authService } from '@/services';
import { avisoDeError, type AvisoAcceso } from './useAccesoSocial';
import { AvisoAccesoView, AvisoAuthNoDisponible, AvisoEmulador } from './AuthNotices';
import { recuperarSchema, type RecuperarDatos } from './schemas';

export function RecuperarPage() {
  const inicial = (useLocation().state as { correo?: string } | null)?.correo ?? '';
  const [enviado, setEnviado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<AvisoAcceso | null>(null);
  const [enviando, setEnviando] = useState(false);
  const form = useForm<RecuperarDatos>({ resolver: zodResolver(recuperarSchema), mode: 'onTouched', defaultValues: { correo: inicial } });

  const onSubmit = form.handleSubmit(async ({ correo }) => {
    setEnviando(true);
    setAviso(null);
    try {
      await authService.recuperarContrasena(correo);
      setEnviado(correo);
    } catch (e) {
      setAviso({ ...avisoDeError(e), titulo: 'No pudimos enviar el enlace' });
    } finally {
      setEnviando(false);
    }
  });

  return (
    <div className="pane pane-anim auth">
      <header>
        <p className="eyebrow">Recuperar acceso</p>
        <h1 className="h1">¿Olvidaste tu contraseña?</h1>
        <p className="lead">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.</p>
      </header>
      <AvisoAuthNoDisponible />
      {enviado ? (
        <Alert tone="ok" title="Revisa tu correo" role="status">
          <p>
            Si existe una cuenta con <b>{enviado}</b>, te enviamos un enlace para restablecer la contraseña. Revisa también la carpeta de spam.
            Si entraste con Google, Microsoft o Facebook, usa ese mismo botón para iniciar sesión.
          </p>
        </Alert>
      ) : (
        <form className="auth-form" noValidate onSubmit={onSubmit} aria-label="Recuperar contraseña">
          <AvisoAccesoView aviso={aviso} />
          <TextField id="correo" label="Correo electrónico" type="email" inputMode="email" autoComplete="email" placeholder="nombre@correo.com" error={form.formState.errors.correo?.message} disabled={!authService.disponible} {...form.register('correo')} />
          <Button type="submit" block loading={enviando} loadingText="Enviando…" disabled={!authService.disponible}>
            Enviar enlace
          </Button>
        </form>
      )}
      <p className="auth-alt">
        <Link className="link" to="/iniciar-sesion">Volver a iniciar sesión</Link>
      </p>
      <AvisoEmulador />
    </div>
  );
}
