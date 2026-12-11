/**
 * Escáner de QR para consumidores: cámara, foto del código o código escrito a mano.
 */
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { appConfig } from '@/config/appConfig';
import { useQrScanner, type ErrorEscaner } from '@/hooks/useQrScanner';
import { vendorDirectory } from '@/services';
import { leerQrDeArchivo, parseCodigoVendedor } from './qr';

const MENSAJES_CAMARA: Record<ErrorEscaner, { t: string; d: string }> = {
  permiso: { t: 'No tenemos permiso para usar la cámara', d: 'Actívalo en la configuración del navegador, o sube una foto del código.' },
  'sin-camara': { t: 'No encontramos una cámara', d: 'Sube una foto del código QR o escribe el código del vendedor.' },
  'no-soportado': { t: 'Este navegador no permite usar la cámara aquí', d: 'Prueba con otro navegador, sube una foto del código o escríbelo.' },
  'en-uso': { t: 'La cámara está siendo usada por otra aplicación', d: 'Ciérrala e inténtalo de nuevo.' },
  otro: { t: 'No pudimos abrir la cámara', d: 'Inténtalo de nuevo o usa una de las otras opciones.' },
};

type Resultado = { tipo: 'buscando' } | { tipo: 'no-plataforma' } | { tipo: 'no-encontrado'; codigo: string } | { tipo: 'error-imagen' };

export function EscanearQR() {
  const navigate = useNavigate();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [codigoManual, setCodigoManual] = useState('');
  const [errorManual, setErrorManual] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resolver = async (codigo: string) => {
    setResultado({ tipo: 'buscando' });
    const vendedor = await vendorDirectory.obtenerPorCodigo(codigo).catch(() => null);
    if (vendedor) navigate(`/explorar/vendedor/${vendedor.id}`, { state: { origen: 'qr' } });
    else setResultado({ tipo: 'no-encontrado', codigo });
  };

  const procesarTexto = (texto: string) => {
    const codigo = parseCodigoVendedor(texto);
    if (codigo) void resolver(codigo);
    else setResultado({ tipo: 'no-plataforma' });
  };

  const { videoRef, estado, error, iniciar, detener } = useQrScanner(procesarTexto);

  const onFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    detener();
    setResultado({ tipo: 'buscando' });
    try {
      const texto = await leerQrDeArchivo(file);
      if (texto) procesarTexto(texto);
      else setResultado({ tipo: 'error-imagen' });
    } catch {
      setResultado({ tipo: 'error-imagen' });
    }
  };

  const onManual = (e: FormEvent) => {
    e.preventDefault();
    const codigo = parseCodigoVendedor(codigoManual);
    if (!codigo) {
      setErrorManual(`Escribe un código válido. Ej.: ${appConfig.qr.ejemploCodigo}`);
      return;
    }
    setErrorManual(null);
    void resolver(codigo);
  };

  const activo = estado === 'escaneando' || estado === 'solicitando';

  return (
    <div className="c-page pane-anim">
      <header className="c-head">
        <p className="eyebrow">Escáner</p>
        <h1 className="h1">Escanea el QR del vendedor</h1>
        <p className="lead">Encuadra el código dentro del marco. La lectura es automática.</p>
      </header>

      <div className="scanner-grid">
        <section className="scanner" aria-label="Cámara">
          <div className={`viewfinder ${activo ? 'is-on' : ''}`}>
            <video ref={videoRef} playsInline muted aria-label="Vista de la cámara" />
            <span className="vf-frame" aria-hidden="true"><i /><i /><i /><i />{estado === 'escaneando' && <span className="vf-line" />}</span>
            {!activo && (
              <div className="vf-idle">
                <Icon name="qr" strokeWidth={1.4} />
                <p>La cámara se usa solo para leer el código. No guardamos imágenes.</p>
              </div>
            )}
            {estado === 'solicitando' && <p className="vf-status"><span className="spinner" aria-hidden="true" /> Abriendo la cámara…</p>}
          </div>
          <p className="sr-only" aria-live="polite">{estado === 'escaneando' ? 'Cámara activa, buscando un código QR' : ''}</p>
          {activo ? (
            <Button variant="ghost" block icon="x" onClick={detener}>Detener cámara</Button>
          ) : (
            <Button block icon="camera" onClick={() => { setResultado(null); void iniciar(); }}>Activar cámara</Button>
          )}

          {estado === 'error' && error && (
            <Alert tone="err" title={MENSAJES_CAMARA[error].t} role="alert"><p>{MENSAJES_CAMARA[error].d}</p></Alert>
          )}
        </section>

        <aside className="scanner-side">
          <div aria-live="polite">
            {resultado?.tipo === 'buscando' && <p className="loading-line"><span className="spinner spinner--dark" aria-hidden="true" /> Buscando al vendedor…</p>}
            {resultado?.tipo === 'no-plataforma' && (
              <Alert tone="warn" title={`Este código no es de ${appConfig.appName}`}>
                <p>Por seguridad no abrimos enlaces de otros códigos. Busca el QR oficial del puesto.</p>
              </Alert>
            )}
            {resultado?.tipo === 'no-encontrado' && (
              <Alert tone="warn" title="No encontramos a este vendedor">
                <p>El código {resultado.codigo} no corresponde a ningún vendedor publicado. Puede que aún no esté registrado.</p>
              </Alert>
            )}
            {resultado?.tipo === 'error-imagen' && (
              <Alert tone="err" title="No pudimos leer un QR en esa foto">
                <p>Intenta con una foto más cercana, nítida y con buena luz.</p>
              </Alert>
            )}
          </div>

          <div className="alt-card">
            <h2 className="alt-title"><Icon name="image" /> Subir foto del código</h2>
            <p className="note">¿El QR está lejos o tu cámara no funciona? Usa una foto.</p>
            <input ref={fileRef} type="file" accept="image/*" className="file-input" onChange={onFoto} tabIndex={-1} aria-hidden="true" />
            <Button variant="ghost" icon="upload" onClick={() => fileRef.current?.click()}>Elegir foto</Button>
          </div>

          <form className="alt-card" onSubmit={onManual} noValidate>
            <h2 className="alt-title"><Icon name="keyboard" /> Escribir el código</h2>
            <div className={`field ${errorManual ? 'is-err' : ''}`}>
              <label htmlFor="codigo-manual" className="label">Código del vendedor</label>
              <div className="manual-row">
                <input
                  id="codigo-manual"
                  className="input"
                  value={codigoManual}
                  onChange={(e) => setCodigoManual(e.target.value)}
                  placeholder={`Ej.: ${appConfig.qr.ejemploCodigo}`}
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-invalid={errorManual ? true : undefined}
                  aria-describedby={errorManual ? 'codigo-manual-error' : 'codigo-manual-hint'}
                />
                <Button type="submit" variant="dark">Buscar</Button>
              </div>
              {errorManual ? (
                <p id="codigo-manual-error" className="msg is-err" role="alert">{errorManual}</p>
              ) : (
                <p id="codigo-manual-hint" className="msg">Está impreso debajo del QR del puesto.</p>
              )}
            </div>
          </form>

          {appConfig.showDevTools && (
            <div className="demo-tools demo-tools--left">
              <span className="demo-tag">Demo</span>
              <button type="button" onClick={() => procesarTexto('mareapp:vendedor:MAV-0001')}>QR de vendedor verificado</button>
              <button type="button" onClick={() => procesarTexto('mareapp:vendedor:MAV-0003')}>QR de vendedor pendiente</button>
              <button type="button" onClick={() => procesarTexto('https://ejemplo.com/promo')}>QR ajeno</button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
