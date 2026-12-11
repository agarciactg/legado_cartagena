/** /dev/componentes — catálogo de componentes y estados (solo desarrollo). */
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/Choice';
import { Alert, Badge, Checkbox } from '@/components/Feedback';
import { PasswordField, PhoneField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ProgressSteps } from '@/components/ProgressSteps';
import { StatusTimeline } from '@/components/StatusTimeline';
import { categorias, tiposDocumento, tiposVendedor } from '@/features/registro/catalogs';
import { STEPS } from '@/features/registro/steps';

const colores = [
  ['--red', '#D71920', '#fff'], ['--red-dark', '#B3141B', '#fff'], ['--yellow', '#FFD500', '#242424'],
  ['--amber', '#EB4A12', '#fff'], ['--green', '#008C55', '#fff'], ['--deep', '#244B43', '#fff'],
  ['--ink', '#242424', '#fff'], ['--sand', '#FFF8E9', '#242424'], ['--paper', '#FFFDF8', '#242424'],
];

export function DevComponentes() {
  const [chip, setChip] = useState('fijo');
  const [cat, setCat] = useState('alimentos');
  const [step, setStep] = useState(1);
  return (
    <div className="pane">
      <header>
        <p className="eyebrow">Desarrollo</p>
        <h1 className="h1">Componentes</h1>
        <p className="lead">Todos los estados de los componentes base con los tokens de marca.</p>
      </header>

      <section className="cb-sec">
        <h2 className="cb-h">Color</h2>
        <div className="cb-swatches">
          {colores.map(([n, hex, fg]) => (
            <div key={n} className="cb-sw" style={{ background: hex, color: fg }}>{n}<br />{hex}</div>
          ))}
        </div>
      </section>

      <section className="cb-sec">
        <h2 className="cb-h">Botones</h2>
        <div className="cb-row">
          <Button arrow>Continuar</Button>
          <Button loading loadingText="Guardando…">Continuar</Button>
          <Button disabled>Deshabilitado</Button>
          <Button variant="ghost" icon="arrowLeft">Volver</Button>
          <Button variant="dark" icon="camera">Tomar foto</Button>
          <Button variant="text" size="sm" icon="trash">Eliminar</Button>
        </div>
      </section>

      <section className="cb-sec">
        <h2 className="cb-h">Campos</h2>
        <div className="grid">
          <TextField id="dev-a" label="Vacío" required placeholder="Escribe aquí" />
          <TextField id="dev-b" label="Válido" required defaultValue="María Pérez" valid />
          <TextField id="dev-c" label="Con error" required defaultValue="maria@" error="Revisa el correo. Ej.: nombre@correo.com" />
          <TextField id="dev-d" label="Deshabilitado" disabled defaultValue="No editable" />
          <SelectField id="dev-e" label="Selector" options={tiposDocumento} defaultValue="" isEmpty />
          <PhoneField id="dev-f" label="Celular" defaultValue="300 123 4567" valid />
          <PasswordField id="dev-g" label="Contraseña" defaultValue="Secreta123" />
          <TextField id="dev-h" label="Fecha" type="date" pending="Edad mínima para registrarse" />
          <TextAreaField id="dev-i" label="Descripción" className="span-2" maxChars={240} length={0} optional />
        </div>
      </section>

      <section className="cb-sec">
        <h2 className="cb-h">Selección</h2>
        <ChoiceGroup name="dev-chips" label="Chips" exampleTag="Ejemplo" options={tiposVendedor} value={chip} onChange={setChip} />
        <ChoiceGroup name="dev-cats" label="Tarjetas" variant="cards" options={categorias} value={cat} onChange={setCat} />
        <Checkbox id="dev-chk">Casilla de verificación</Checkbox>
        <Checkbox id="dev-chk2" error="Debes aceptar los términos y condiciones">Casilla con error</Checkbox>
      </section>

      <section className="cb-sec">
        <h2 className="cb-h">Progreso</h2>
        <ProgressSteps steps={STEPS} current={step} />
        <div className="cb-row">
          <Button size="sm" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>Anterior</Button>
          <Button size="sm" variant="ghost" onClick={() => setStep((s) => Math.min(4, s + 1))}>Siguiente</Button>
        </div>
      </section>

      <section className="cb-sec">
        <h2 className="cb-h">Feedback</h2>
        <div className="cb-row">
          <Badge tone="req">Obligatoria</Badge>
          <Badge tone="opt">Opcional</Badge>
          <Badge tone="wait" icon="clock">Pendiente de revisión</Badge>
          <Badge tone="ok">Aprobado por revisión autorizada</Badge>
          <Badge tone="err" icon="alert">No se pudo leer</Badge>
          <Badge tone="info">Lectura simulada</Badge>
        </div>
        <Alert tone="info" title="Información"><p>Mensaje informativo.</p></Alert>
        <Alert tone="warn" title="Atención"><p>Mensaje de advertencia.</p></Alert>
        <Alert tone="err" title="Error"><p>Mensaje de error.</p></Alert>
        <Alert tone="ok" title="Correcto"><p>Mensaje de confirmación.</p></Alert>
        <StatusTimeline items={[
          { title: 'Recibida', state: 'done' },
          { title: 'En revisión', text: 'Paso actual', state: 'cur' },
          { title: 'Resultado', state: 'todo' },
        ]} />
      </section>
    </div>
  );
}
