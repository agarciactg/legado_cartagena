import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useConCuenta, useSession } from '@/features/auth/session';
import { avisoDeError, type AvisoAcceso } from '@/features/auth/useAccesoSocial';
import { AuthError, authService } from '@/services';
import { PasswordField, PhoneField, SelectField, TextField } from '@/components/fields';
import { StepActions } from '@/components/StepActions';
import { Alert } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { appConfig } from '@/config/appConfig';
import { useStepForm } from '@/hooks/useStepForm';
import { documentosAlfanumericos, tiposDocumento } from '../catalogs';
import type { ZodType } from 'zod';
import { esquemaPersonal, passwordRules } from '../schema';
import type { DatosPersonales } from '../types';
import { textoFaltantes } from '../steps';
import { useRegistro } from '../store';
import { useStepNav } from '../useStepNav';

const hoy = () => new Date().toISOString().slice(0, 10);

export function PasoPersonal() {
  const { draft, guardarPersonal } = useRegistro();
  const { goNext, goBack } = useStepNav('personal');
  const { sesion } = useSession();
  const conCuenta = useConCuenta();
  // Con cuenta: se reutiliza lo que entregó el proveedor (nombre y correo) y no se pide contraseña.
  const iniciales = conCuenta
    ? {
        ...draft.personal,
        nombreCompleto: draft.personal.nombreCompleto || sesion?.nombreProveedor || '',
        correo: sesion?.correo || draft.personal.correo,
      }
    : draft.personal;
  const { form, values, missing, status, submit, saving } = useStepForm(esquemaPersonal(conCuenta) as unknown as ZodType<DatosPersonales>, iniciales);
  const { register } = form;
  const redirigido = Boolean((useLocation().state as { redirigido?: boolean } | null)?.redirigido);
  const passwordPerdida = !conCuenta && Boolean(draft.personal.nombreCompleto) && !draft.personal.password;
  const correoDeCuenta = conCuenta && Boolean(sesion?.correo);
  const [aviso, setAviso] = useState<(AvisoAcceso & { correoEnUso?: boolean }) | null>(null);
  const alfanumerico = documentosAlfanumericos.includes(values.tipoDocumento);

  // Si cambia la contraseña después de confirmarla, revalida la confirmación.
  const confirmTocada = Boolean(form.formState.touchedFields.confirmarPassword);
  useEffect(() => {
    if (confirmTocada) void form.trigger('confirmarPassword');
  }, [values.password, confirmTocada, form]);

  return (
    <form className="pane" noValidate onSubmit={submit(async (data) => {
      setAviso(null);
      try {
        if (!conCuenta && authService.disponible) {
          // Sin cuenta: el acceso del vendedor se crea aquí, con estos mismos datos.
          await authService.crearCuentaConCorreo({ nombre: data.nombreCompleto, correo: data.correo, password: data.password, rol: 'vendedor' });
        } else if (conCuenta && sesion?.rol !== 'vendedor') {
          // Cuenta de consumidor (o sin perfil) que decide registrarse como vendedor.
          await authService.completarPerfil({ rol: 'vendedor', nombre: data.nombreCompleto });
        }
      } catch (e) {
        setAviso({ ...avisoDeError(e), titulo: 'No pudimos crear tu acceso', correoEnUso: e instanceof AuthError && e.codigo === 'correo-en-uso' });
        return;
      }
      // Con cuenta creada la contraseña ya no se guarda ni en memoria.
      guardarPersonal(conCuenta || authService.disponible ? { ...data, password: '', confirmarPassword: '' } : { ...data, password: data.password ?? '', confirmarPassword: data.confirmarPassword ?? '' });
      goNext();
    })}>
      {aviso && (
        <Alert tone={aviso.tono} title={aviso.titulo} role="alert">
          <p>{aviso.texto}</p>
          {aviso.correoEnUso && (
            <p>
              <Link className="link" to="/iniciar-sesion?tipo=vendedor&volver=/registro/personal">Inicia sesión</Link> y continúa tu registro con esa cuenta; tus datos se conservan.
            </p>
          )}
        </Alert>
      )}
      {(redirigido || passwordPerdida) && (
        <Alert tone="warn" title="Completa este paso para continuar">
          <p>
            {passwordPerdida
              ? 'Por seguridad no guardamos tu contraseña al recargar la página. Escríbela de nuevo; el resto de tus datos se conservan.'
              : 'Faltan datos de este paso antes de poder seguir.'}
          </p>
        </Alert>
      )}

      <div className="grid">
        <TextField id="nombreCompleto" label="Nombre completo" required autoComplete="name" placeholder="Ej.: María Fernanda Pérez Ruiz" {...status('nombreCompleto')} {...register('nombreCompleto')} />
        <SelectField id="tipoDocumento" label="Tipo de documento" required options={tiposDocumento} isEmpty={!values.tipoDocumento} hint="Opciones de ejemplo" {...status('tipoDocumento')} {...register('tipoDocumento')} />
        <TextField
          id="numeroDocumento"
          label="Número de documento"
          required
          className="span-2"
          inputMode={alfanumerico ? 'text' : 'numeric'}
          autoComplete="off"
          placeholder={alfanumerico ? 'Letras y números, sin espacios' : 'Ej.: 1234567890'}
          hint="Sin puntos ni espacios"
          maxLength={15}
          {...status('numeroDocumento')}
          {...register('numeroDocumento')}
        />
        <TextField
          id="fechaNacimiento"
          label="Fecha de nacimiento"
          required
          type="date"
          max={hoy()}
          autoComplete="bday"
          pending={appConfig.registro.edadMinima === null ? 'Edad mínima para registrarse' : undefined}
          {...status('fechaNacimiento')}
          {...register('fechaNacimiento')}
        />
        <PhoneField id="celular" label="Número de celular" required placeholder="300 123 4567" maxLength={14} hint="10 dígitos, empieza por 3" {...status('celular')} {...register('celular')} />
        <TextField
          id="correo"
          label="Correo electrónico"
          required
          className="span-2"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          hint={correoDeCuenta ? 'Es el correo de tu cuenta. Te avisaremos aquí sobre tu solicitud.' : 'Te avisaremos aquí sobre tu solicitud'}
          readOnly={correoDeCuenta}
          {...status('correo')}
          {...register('correo')}
        />
        {!conCuenta && (<>
        <PasswordField
          id="password"
          label="Contraseña"
          required
          autoComplete="new-password"
          {...status('password')}
          {...register('password')}
          after={
            <ul className="pw-reqs" aria-label="Requisitos de la contraseña">
              {passwordRules.map((r) => {
                const ok = r.test(values.password ?? '');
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
        <PasswordField id="confirmarPassword" label="Confirmar contraseña" required autoComplete="new-password" {...status('confirmarPassword')} {...register('confirmarPassword')} />
        </>)}
      </div>

      <StepActions onBack={goBack} missing={missing} missingText={textoFaltantes(missing)} loading={saving} />
    </form>
  );
}
