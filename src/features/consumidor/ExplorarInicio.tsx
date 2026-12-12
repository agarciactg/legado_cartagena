import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';

export function ExplorarInicio() {
  return (
    <div className="c-page pane-anim">
      <header className="c-head">
        <p className="eyebrow">Consumidores · Acceso libre</p>
        <h1 className="h1">Explora Cartagena</h1>
        <p className="lead">Sin cuenta y sin registro. Elige cómo quieres conocer a los vendedores.</p>
      </header>

      <div className="c-options">
        <Link to="/explorar/escanear" className="c-option c-option--qr">
          <span className="c-option-ico"><Icon name="scan" /></span>
          <span className="c-option-t">Escanear código QR</span>
          <span className="c-option-d">Apunta la cámara al QR del puesto para ver quién es el vendedor y si está verificado.</span>
          <span className="c-option-go">Abrir escáner <Icon name="arrowRight" /></span>
        </Link>
        <Link to="/explorar/mapa" className="c-option c-option--map">
          <span className="c-option-ico"><Icon name="map" /></span>
          <span className="c-option-t">Mapa de Cartagena</span>
          <span className="c-option-d">Ubica los puestos por zona y distingue los verificados de los que están en trámite.</span>
          <span className="c-option-go">Ver mapa <Icon name="arrowRight" /></span>
        </Link>
      </div>

      <p className="note">
        <Icon name="lock" width={16} height={16} className="note-ico" />
        No pedimos tu ubicación ni tus datos para explorar.
      </p>
    </div>
  );
}
