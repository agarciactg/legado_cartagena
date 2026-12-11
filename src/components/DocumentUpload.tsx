/**
 * Carga de una cara del carnet: cámara/galería en móvil, arrastrar y soltar en
 * escritorio, progreso, análisis y estados HONESTOS (nunca "carnet verificado").
 */
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { appConfig } from '@/config/appConfig';
import { useDocumentUpload } from '@/features/registro/useDocumentUpload';
import { crearCarnetDeEjemplo } from '@/features/registro/sampleCarnet';
import type { DocumentoCarnet, EstadoDocumento, LadoCarnet } from '@/features/registro/types';
import { Button } from './Button';
import { Alert, Badge } from './Feedback';
import { Icon, StatusDot } from './Icon';

interface DocumentUploadProps {
  lado: LadoCarnet;
  title: string;
  required?: boolean;
}

const nitidezTexto = ['Muy baja', 'Baja', 'Aceptable', 'Buena', 'Excelente'];

export const estadoDocumentoTexto: Record<EstadoDocumento, string> = {
  imagen_cargada: 'Imagen cargada',
  datos_leidos: 'Datos leídos',
  pendiente_revision: 'Pendiente de revisión',
  aprobado_revision_autorizada: 'Aprobado por revisión autorizada',
  ilegible: 'No se pudo leer',
};

function HeaderBadge({ doc, required }: { doc: DocumentoCarnet; required?: boolean }) {
  switch (doc.fase) {
    case 'vacio':
      return required ? <Badge tone="req">Obligatoria</Badge> : <Badge tone="opt">Si tu carnet tiene reverso</Badge>;
    case 'subiendo':
    case 'procesando':
      return <Badge tone="wait" icon="clock">Procesando</Badge>;
    case 'listo':
      return <Badge tone="wait" icon="clock">{estadoDocumentoTexto.pendiente_revision}</Badge>;
    case 'error':
      return <Badge tone="err" icon="alert">{doc.motivoError === 'archivo' ? 'Archivo no válido' : estadoDocumentoTexto.ilegible}</Badge>;
  }
}

/** Secuencia de estados del documento, sin saltarse ninguno. */
function EstadosFlujo({ doc }: { doc: DocumentoCarnet }) {
  const error = doc.estado === 'ilegible';
  const items: { k: EstadoDocumento; cls: string }[] = error
    ? [
        { k: 'imagen_cargada', cls: 'f-done' },
        { k: 'ilegible', cls: 'f-err' },
      ]
    : [
        { k: 'imagen_cargada', cls: 'f-done' },
        { k: 'datos_leidos', cls: 'f-done' },
        { k: 'pendiente_revision', cls: 'f-cur' },
        { k: 'aprobado_revision_autorizada', cls: 'f-todo' },
      ];
  return (
    <ol className="flow" aria-label="Estado del documento">
      {items.map(({ k, cls }) => (
        <li key={k} className={cls} aria-current={cls === 'f-cur' ? 'step' : undefined}>
          {cls === 'f-done' && <Icon name="check" strokeWidth={3} />}
          {cls === 'f-cur' && <Icon name="clock" strokeWidth={2.5} />}
          {cls === 'f-err' && <Icon name="x" strokeWidth={3} />}
          {estadoDocumentoTexto[k]}
        </li>
      ))}
    </ol>
  );
}

function Medidor({ nivel }: { nivel: number }) {
  const bajo = nivel < 2;
  return (
    <div className="quality">
      <div className="q-head">
        <span>Nitidez</span>
        <b className={bajo ? 'is-low' : ''}>{nitidezTexto[nivel]}</b>
      </div>
      <div className={`meter ${bajo ? 'is-low' : ''}`} role="meter" aria-label="Nitidez de la foto" aria-valuemin={0} aria-valuemax={4} aria-valuenow={nivel} aria-valuetext={nitidezTexto[nivel]}>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={i <= nivel ? 'on' : ''} />
        ))}
      </div>
    </div>
  );
}

export function DocumentUpload({ lado, title, required }: DocumentUploadProps) {
  const { doc, cargar, eliminar } = useDocumentUpload(lado);
  const [over, setOver] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const titleId = `doc-${lado}-title`;
  const { extensionesTexto, maxSizeMB } = appConfig.documentos;

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (file) void cargar(file);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void cargar(file);
  };

  const abrirGaleria = () => galleryRef.current?.click();
  const abrirCamara = () => cameraRef.current?.click();
  const usarEjemplo = async (borrosa = false) => cargar(await crearCarnetDeEjemplo({ borrosa, lado }));

  const anuncio =
    doc.fase === 'subiendo'
      ? 'Subiendo imagen'
      : doc.fase === 'procesando'
        ? 'Revisando nitidez y leyendo el texto'
        : doc.fase === 'listo'
          ? `${title}: imagen cargada, pendiente de revisión`
          : doc.fase === 'error'
            ? `${title}: ${doc.error}`
            : '';

  return (
    <section className="doc" aria-labelledby={titleId}>
      <div className="doc-head">
        <h3 className="doc-title" id={titleId}>
          <Icon name="idCard" />
          {title}
        </h3>
        <HeaderBadge doc={doc} required={required} />
      </div>
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>

      {/* Entradas ocultas: cámara trasera y galería */}
      <input ref={cameraRef} className="file-input" type="file" accept="image/*" capture="environment" onChange={onPick} tabIndex={-1} aria-hidden="true" />
      <input ref={galleryRef} className="file-input" type="file" accept="image/jpeg,image/png" onChange={onPick} tabIndex={-1} aria-hidden="true" />

      {doc.fase === 'vacio' && (
        <div
          className={`drop ${over ? 'is-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <div className="frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <Icon name="idCard" strokeWidth={1.5} />
          </div>
          <div>
            <p className="drop-title">Encuadra el carnet dentro del marco</p>
            <p className="drop-sub">
              Buena luz, sin reflejos y con las cuatro esquinas visibles. {extensionesTexto} · máximo {maxSizeMB} MB.
            </p>
            <p className="drop-sub drop-desk-hint">También puedes arrastrar la imagen aquí.</p>
          </div>
          <div className="drop-btns">
            <Button variant="dark" icon="camera" className="only-touch" onClick={abrirCamara}>
              Tomar foto
            </Button>
            <Button variant="ghost" icon="image" className="only-touch" onClick={abrirGaleria}>
              Elegir de la galería
            </Button>
            <Button variant="dark" icon="upload" className="only-pointer" onClick={abrirGaleria}>
              Seleccionar archivo
            </Button>
            <Button variant="ghost" icon="camera" className="only-pointer" onClick={abrirCamara}>
              Usar cámara
            </Button>
          </div>
          {appConfig.showDevTools && (
            <div className="demo-tools">
              <span className="demo-tag">Demo</span>
              <button type="button" onClick={() => void usarEjemplo(false)}>
                Usar imagen de ejemplo
              </button>
              <button type="button" onClick={() => void usarEjemplo(true)}>
                Simular foto borrosa
              </button>
            </div>
          )}
        </div>
      )}

      {doc.fase === 'subiendo' && (
        <div className="uploading">
          <div className="up-row">
            <span className="spinner spinner--dark" aria-hidden="true" />
            <span>Subiendo {doc.nombreArchivo}</span>
            <span className="up-pct">{doc.progreso}%</span>
          </div>
          <div className="bar" role="progressbar" aria-label="Progreso de carga" aria-valuemin={0} aria-valuemax={100} aria-valuenow={doc.progreso}>
            <span style={{ width: `${doc.progreso}%` }} />
          </div>
        </div>
      )}

      {doc.fase === 'procesando' && (
        <div className="uploading">
          <div className="up-row">
            <span className="spinner spinner--dark" aria-hidden="true" />
            <span>Revisando nitidez y leyendo el texto…</span>
          </div>
          <div className="bar bar--ind" role="progressbar" aria-label="Analizando la imagen">
            <span />
          </div>
        </div>
      )}

      {doc.fase === 'listo' && doc.analisis && (
        <>
          <div className="preview">
            <div className="shot">
              <img src={doc.previewUrl} alt={`Vista previa: ${title.toLowerCase()}`} />
              <span className="shot-tag">Vista previa</span>
            </div>
            <div className="quality">
              <Medidor nivel={doc.analisis.nitidez} />
              <ul className="checks">
                <li><StatusDot kind="ok" size={16} /> Carnet completo en la foto</li>
                <li><StatusDot kind="ok" size={16} /> Texto legible</li>
                <li><StatusDot kind="ok" size={16} /> Sin reflejos fuertes</li>
              </ul>
              {doc.analisis.simulado && <Badge tone="opt">Revisión automática simulada</Badge>}
            </div>
          </div>
          <EstadosFlujo doc={doc} />
          {doc.analisis.ocr && (
            <div className="ocr">
              <div className="ocr-head">
                <b>Datos leídos del carnet</b>
                {doc.analisis.simulado && <Badge tone="info">Lectura simulada</Badge>}
              </div>
              <dl>
                {doc.analisis.ocr.nombre && (
                  <div><dt>Nombre</dt><dd>{doc.analisis.ocr.nombre}</dd></div>
                )}
                {doc.analisis.ocr.numero && (
                  <div><dt>Número</dt><dd>{doc.analisis.ocr.numero}</dd></div>
                )}
                {doc.analisis.ocr.vigencia && (
                  <div><dt>Vigencia</dt><dd>{doc.analisis.ocr.vigencia}</dd></div>
                )}
              </dl>
              <p>
                Leer el texto no confirma que el carnet sea auténtico. Una persona autorizada revisará tu documento.
                {doc.analisis.simulado && ' Estos datos son ficticios: el lector de texto aún no está conectado.'}
              </p>
            </div>
          )}
          <div className="doc-actions">
            <Button variant="ghost" size="sm" icon="refresh" onClick={abrirGaleria}>
              Reemplazar foto
            </Button>
            <Button variant="text" size="sm" icon="trash" onClick={eliminar}>
              Eliminar
            </Button>
          </div>
        </>
      )}

      {doc.fase === 'error' && (
        <>
          {doc.motivoError === 'ilegible' && doc.previewUrl && doc.analisis && (
            <div className="preview">
              <div className="shot is-blur">
                <img src={doc.previewUrl} alt={`Vista previa borrosa: ${title.toLowerCase()}`} />
                <span className="shot-tag">Vista previa</span>
              </div>
              <Medidor nivel={doc.analisis.nitidez} />
            </div>
          )}
          {doc.motivoError === 'ilegible' && <EstadosFlujo doc={doc} />}
          <Alert tone="err" className="doc-alert" title={doc.motivoError === 'ilegible' ? 'No pudimos leer la foto' : 'No pudimos usar esta imagen'}>
            <p>{doc.error}</p>
            {doc.motivoError !== 'archivo' && (
              <p>Busca buena luz, evita reflejos, apoya el carnet sobre una superficie plana y enfoca antes de tomar la foto.</p>
            )}
          </Alert>
          <div className="doc-actions">
            <Button variant="dark" size="sm" icon="camera" className="only-touch" onClick={abrirCamara}>
              Repetir foto
            </Button>
            <Button variant="ghost" size="sm" icon="image" onClick={abrirGaleria}>
              Elegir otra imagen
            </Button>
            <Button variant="text" size="sm" icon="trash" onClick={eliminar}>
              Eliminar
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
