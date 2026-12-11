import { SelectField, TextField } from '@/components/fields';
import { ChoiceGroup } from '@/components/Choice';
import { MapPlaceholder } from '@/components/MapPlaceholder';
import { StepActions } from '@/components/StepActions';
import { useStepForm } from '@/hooks/useStepForm';
import { sectores, tiposPuesto } from '../catalogs';
import { ubicacionSchema } from '../schema';
import { textoFaltantes } from '../steps';
import { useRegistro } from '../store';
import { useStepNav } from '../useStepNav';

export function PasoUbicacion() {
  const { draft, guardarUbicacion } = useRegistro();
  const { goNext, goBack } = useStepNav('ubicacion');
  const { form, values, missing, status, choose, submit, saving } = useStepForm(ubicacionSchema, draft.ubicacion);
  const { register } = form;

  return (
    <form className="pane" noValidate onSubmit={submit((data) => {
      guardarUbicacion(data);
      goNext();
    })}>
      <MapPlaceholder sectores={sectores} value={values.sector} onSelect={(v) => choose('sector', v)} />

      <div className="grid">
        <SelectField
          id="sector"
          label="Sector o zona donde trabajas"
          required
          className="span-2"
          options={sectores}
          isEmpty={!values.sector}
          pending="Sectores oficiales por definir"
          {...status('sector')}
          {...register('sector')}
        />
        <TextField
          id="ubicacionPuesto"
          label="Ubicación o referencia del puesto"
          required
          placeholder="Ej.: Frente a la tercera banca, junto a las palmeras"
          {...status('ubicacionPuesto')}
          {...register('ubicacionPuesto')}
        />
        <TextField
          id="puntoReferencia"
          label="Punto de referencia"
          optional
          placeholder="Ej.: Cerca del monumento"
          {...status('puntoReferencia')}
          {...register('puntoReferencia')}
        />
      </div>

      <ChoiceGroup
        name="tipoPuesto"
        label="Tipo de puesto o actividad"
        required
        exampleTag="Ejemplo"
        options={tiposPuesto}
        value={values.tipoPuesto}
        onChange={(v) => choose('tipoPuesto', v)}
        error={status('tipoPuesto').error}
      />

      <StepActions onBack={goBack} missing={missing} missingText={textoFaltantes(missing)} loading={saving} />
    </form>
  );
}
