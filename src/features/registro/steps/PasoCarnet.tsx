import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { DocumentUpload } from '@/components/DocumentUpload';
import { Alert, Checkbox } from '@/components/Feedback';
import { TextAreaField } from '@/components/fields';
import { Icon } from '@/components/Icon';
import { StepActions } from '@/components/StepActions';
import { SAVE_DELAY_MS } from '@/hooks/useStepForm';
import { faltantesCarnet } from '../schema';
import { textoFaltantes } from '../steps';
import { useRegistro } from '../store';
import { useStepNav } from '../useStepNav';

const MAX_SITUACION = 300;

export function PasoCarnet() {
  const { draft, setSinCarnet, setSituacion } = useRegistro();
  const { goNext, goBack } = useStepNav('carnet');
  const [saving, setSaving] = useState(false);
  const { sinCarnet, situacion } = draft.documentos;
  const missing = faltantesCarnet(draft.documentos);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (missing > 0) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, SAVE_DELAY_MS));
    setSaving(false);
    goNext();
  };

  const ayuda =
    missing > 0
      ? draft.documentos.frontal.fase === 'listo'
        ? 'Espera a que termine la foto posterior o elimínala'
        : 'Falta la foto frontal del carnet (o marca "No tengo carnet")'
      : textoFaltantes(0);

  return (
    <form className="pane" noValidate onSubmit={onSubmit}>
      <Alert tone="info" title="¿Por qué pedimos tu carnet?">
        <p>
          Nos ayuda a confirmar que eres vendedor en Cartagena. Leer el texto de la foto <b>no confirma que el carnet sea auténtico</b>:
          una persona autorizada revisará tu documento.
        </p>
      </Alert>

      {!sinCarnet && (
        <>
          <DocumentUpload lado="frontal" title="Foto frontal" required />
          <DocumentUpload lado="posterior" title="Foto posterior" />
        </>
      )}

      <div className={`except ${sinCarnet ? 'is-on' : ''}`}>
        <Checkbox id="sinCarnet" checked={sinCarnet} onChange={(e) => setSinCarnet(e.target.checked)}>
          <b>No tengo carnet / Necesito orientación</b>
          <br />
          Puedes continuar igual: tu solicitud pasará a revisión manual.
        </Checkbox>
        {sinCarnet && (
          <>
            <TextAreaField
              id="situacion"
              label="Cuéntanos tu situación"
              optional
              rows={3}
              maxLength={MAX_SITUACION}
              maxChars={MAX_SITUACION}
              length={situacion.length}
              value={situacion}
              onChange={(e) => setSituacion(e.target.value)}
              placeholder="Ej.: Mi carnet está en trámite / lo perdí / no sé cómo obtenerlo."
            />
            <p className="msg">
              <span className="pending-tag">Por confirmar</span>
              <span>Entidad emisora y requisitos del carnet por confirmar.</span>
            </p>
          </>
        )}
      </div>

      <p className="note">
        <Icon name="lock" width={16} height={16} className="note-ico" />
        Tus fotos se usan solo para revisar tu solicitud y no se comparten con terceros. Consulta la{' '}
        <Link className="link" to="/legal/datos">
          política de tratamiento de datos
        </Link>
        .
      </p>

      <StepActions onBack={goBack} missing={missing} missingText={ayuda} loading={saving} />
    </form>
  );
}
