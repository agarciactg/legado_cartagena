import { SelectField, TextAreaField, TextField } from '@/components/fields';
import { ChoiceGroup } from '@/components/Choice';
import { StepActions } from '@/components/StepActions';
import { appConfig } from '@/config/appConfig';
import { useStepForm } from '@/hooks/useStepForm';
import { categorias, tiemposVendiendo, tiposVendedor } from '../catalogs';
import { comercialSchema } from '../schema';
import { textoFaltantes } from '../steps';
import { useRegistro } from '../store';
import { useStepNav } from '../useStepNav';

export function PasoComercial() {
  const { draft, guardarComercial } = useRegistro();
  const { goNext, goBack } = useStepNav('comercial');
  const { form, values, missing, status, choose, submit, saving } = useStepForm(comercialSchema, draft.comercial);
  const { register } = form;
  const max = appConfig.registro.maxDescripcion;

  return (
    <form className="pane" noValidate onSubmit={submit((data) => {
      guardarComercial(data);
      goNext();
    })}>
      <div className="grid">
        <TextField id="nombreNegocio" label="Nombre del negocio o cómo te conocen" required autoComplete="organization" placeholder="Ej.: Frutas La Morena" {...status('nombreNegocio')} {...register('nombreNegocio')} />
        <SelectField id="tiempoVendiendo" label="Tiempo vendiendo" required options={tiemposVendiendo} isEmpty={!values.tiempoVendiendo} {...status('tiempoVendiendo')} {...register('tiempoVendiendo')} />
      </div>

      <ChoiceGroup
        name="tipoVendedor"
        label="Tipo de vendedor"
        required
        exampleTag="Ejemplo"
        options={tiposVendedor}
        value={values.tipoVendedor}
        onChange={(v) => choose('tipoVendedor', v)}
        error={status('tipoVendedor').error}
      />

      <ChoiceGroup
        name="categoria"
        variant="cards"
        label="Categoría"
        required
        exampleTag="Opciones de ejemplo"
        options={categorias}
        value={values.categoria}
        onChange={(v) => choose('categoria', v)}
        error={status('categoria').error}
      />

      <TextAreaField
        id="descripcion"
        label="Descripción de tus productos o servicios"
        required
        rows={4}
        maxLength={max}
        maxChars={max}
        length={values.descripcion?.length ?? 0}
        placeholder="Ej.: Vendo frutas picadas, jugos naturales y agua de coco."
        {...status('descripcion')}
        {...register('descripcion')}
      />

      <StepActions onBack={goBack} missing={missing} missingText={textoFaltantes(missing)} loading={saving} />
    </form>
  );
}
