import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Checkbox } from '@/components/Feedback';
import { Icon, type IconName } from '@/components/Icon';
import { StepActions } from '@/components/StepActions';
import { estadoDocumentoTexto } from '@/components/DocumentUpload';
import { useStepForm } from '@/hooks/useStepForm';
import { authService, NOMBRE_PROVEEDOR, registroService, usandoServiciosSimulados, type SolicitudPayload } from '@/services';
import { useConCuenta, useSession } from '@/features/auth/session';
import { categorias, labelDe, sectores, tiemposVendiendo, tiposDocumento, tiposPuesto, tiposVendedor } from '../catalogs';
import { confirmacionSchema, normalizarCelular } from '../schema';
import { BASE } from '../steps';
import { useRegistro } from '../store';
import { useStepNav } from '../useStepNav';
import type { DocumentoCarnet, StepKey } from '../types';

const formatoCelular = (v: string) => {
  const d = normalizarCelular(v);
  return `+57 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
};
const formatoFecha = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

function Resumen({ title, icon, step, children }: { title: string; icon: IconName; step: StepKey; children: ReactNode }) {
  const { goTo } = useStepNav(step);
  const id = `resumen-${step}`;
  return (
    <section className="summary" aria-labelledby={id}>
      <div className="summary-head">
        <h3 className="summary-title" id={id}>
          <span className="summary-ico"><Icon name={icon} /></span>
          {title}
        </h3>
        <button type="button" className="edit-btn" onClick={() => goTo(step)} aria-label={`Editar ${title.toLowerCase()}`}>
          <Icon name="pencil" />
          Editar
        </button>
      </div>
      <dl className="dl">{children}</dl>
    </section>
  );
}

const Dato = ({ k, v, full }: { k: string; v: ReactNode; full?: boolean }) => (
  <div className={full ? 'full' : undefined}>
    <dt>{k}</dt>
    <dd>{v || '—'}</dd>
  </div>
);

const estadoFoto = (d: DocumentoCarnet) => (d.fase === 'listo' && d.estado ? estadoDocumentoTexto[d.estado] : 'No cargada');

export function PasoConfirmacion() {
  const navigate = useNavigate();
  const { draft, setSolicitud } = useRegistro();
  const { goBack } = useStepNav('confirmacion');
  const { form, missing, status, submit, saving } = useStepForm(confirmacionSchema, {
    aceptaTerminos: false,
    aceptaDatos: false,
  } as never);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const { personal: p, comercial: c, ubicacion: u, documentos: d } = draft;
  const conCuenta = useConCuenta();
  const { sesion } = useSession();

  const enviar = submit(async () => {
    setErrorEnvio(null);
    const { confirmarPassword: _omit, password, ...personal } = p;
    const payload: SolicitudPayload = {
      personal: { ...personal, celular: normalizarCelular(p.celular), ...(conCuenta ? {} : { password }) },
      cuentaId: conCuenta ? sesion?.usuarioId : undefined,
      comercial: c,
      ubicacion: u,
      documentos: {
        sinCarnet: d.sinCarnet,
        situacion: d.sinCarnet ? d.situacion : '',
        frontalId: d.sinCarnet ? undefined : d.frontal.idServicio,
        posteriorId: d.sinCarnet || d.posterior.fase !== 'listo' ? undefined : d.posterior.idServicio,
      },
      aceptaTerminos: true,
      aceptaDatos: true,
    };
    try {
      const r = await registroService.enviarSolicitud(payload);
      setSolicitud({
        numero: r.numero,
        estado: r.estado,
        revisionManual: r.revisionManual,
        enviadaEn: new Date().toISOString(),
        simulada: usandoServiciosSimulados,
      });
      // El perfil del vendedor pasa a "solicitud enviada" (la aprobación solo la da la verificación).
      if (conCuenta) await authService.marcarSolicitudEnviada(r.numero).catch(() => undefined);
      navigate(`${BASE}/estado`);
    } catch {
      setErrorEnvio('No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo; tus datos siguen aquí.');
    }
  });

  return (
    <form className="pane" noValidate onSubmit={enviar}>
      <Resumen title="Datos personales" icon="user" step="personal">
        <Dato k="Nombre completo" v={p.nombreCompleto} full />
        <Dato k="Documento" v={`${labelDe(tiposDocumento, p.tipoDocumento)} · ${p.numeroDocumento}`} />
        <Dato k="Fecha de nacimiento" v={formatoFecha(p.fechaNacimiento)} />
        <Dato k="Celular" v={formatoCelular(p.celular)} />
        <Dato k="Correo" v={p.correo} />
        {conCuenta ? (
          <Dato k="Acceso" v={sesion?.proveedores.length ? sesion.proveedores.map((x) => NOMBRE_PROVEEDOR[x]).join(' · ') : 'Cuenta creada'} />
        ) : (
          <Dato k="Contraseña" v={<span aria-label="Contraseña oculta">••••••••</span>} />
        )}
      </Resumen>

      <Resumen title="Información comercial" icon="store" step="comercial">
        <Dato k="Negocio" v={c.nombreNegocio} />
        <Dato k="Tiempo vendiendo" v={labelDe(tiemposVendiendo, c.tiempoVendiendo)} />
        <Dato k="Tipo de vendedor" v={labelDe(tiposVendedor, c.tipoVendedor)} />
        <Dato k="Categoría" v={labelDe(categorias, c.categoria)} />
        <Dato k="Descripción" v={c.descripcion} full />
      </Resumen>

      <Resumen title="Ubicación" icon="mapPin" step="ubicacion">
        <Dato k="Sector" v={labelDe(sectores, u.sector)} />
        <Dato k="Tipo de puesto" v={labelDe(tiposPuesto, u.tipoPuesto)} />
        <Dato k="Ubicación del puesto" v={u.ubicacionPuesto} />
        <Dato k="Punto de referencia" v={u.puntoReferencia} />
      </Resumen>

      <Resumen title="Documentos" icon="idCard" step="carnet">
        {d.sinCarnet ? (
          <>
            <Dato k="Carnet" v="No tengo carnet · revisión manual" full />
            <Dato k="Tu situación" v={d.situacion} full />
          </>
        ) : (
          <>
            <Dato k="Foto frontal" v={estadoFoto(d.frontal)} />
            <Dato k="Foto posterior" v={estadoFoto(d.posterior)} />
          </>
        )}
      </Resumen>

      <Alert tone="warn" title="Tu registro no se aprueba al enviarlo">
        <p>Una persona revisará tus datos y tu carnet. Te avisaremos por correo y celular cuando haya una respuesta.</p>
      </Alert>

      {usandoServiciosSimulados && (
        <Alert tone="demo" title="Modo demostración">
          <p>Aún no hay un servidor conectado: la solicitud no se guardará en ningún sistema y el número que verás es ficticio.</p>
        </Alert>
      )}

      <div>
        <Checkbox id="aceptaTerminos" error={status('aceptaTerminos').error} {...form.register('aceptaTerminos')}>
          Acepto los{' '}
          <Link to="/legal/terminos">términos y condiciones</Link>
          <span className="req" aria-hidden="true"> *</span>
        </Checkbox>
        <Checkbox id="aceptaDatos" error={status('aceptaDatos').error} {...form.register('aceptaDatos')}>
          Autorizo el{' '}
          <Link to="/legal/datos">tratamiento de mis datos personales</Link>
          <span className="req" aria-hidden="true"> *</span>
        </Checkbox>
      </div>

      {errorEnvio && (
        <Alert tone="err" role="alert" title="No se envió la solicitud">
          <p>{errorEnvio}</p>
        </Alert>
      )}

      <StepActions
        onBack={goBack}
        missing={missing}
        missingText={missing === 0 ? 'Todo listo para enviar' : missing === 1 ? 'Falta aceptar 1 autorización' : `Faltan aceptar ${missing} autorizaciones`}
        loading={saving}
        submitLabel="Enviar solicitud"
        loadingLabel="Enviando…"
      />
    </form>
  );
}
