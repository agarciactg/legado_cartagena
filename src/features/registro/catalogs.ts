/**
 * Listas de ejemplo. NO son definitivas (ver PENDIENTES.md):
 * deben reemplazarse por los catálogos oficiales cuando existan.
 */
import type { IconName } from '@/components/Icon';

export interface Opcion {
  value: string;
  label: string;
}

export const tiposDocumento: Opcion[] = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'PPT', label: 'Permiso por Protección Temporal' },
  { value: 'PAS', label: 'Pasaporte' },
];
/** Documentos que pueden contener letras (teclado de texto en vez de numérico). */
export const documentosAlfanumericos = ['PPT', 'PAS'];

export const tiemposVendiendo: Opcion[] = [
  { value: 'menos-1', label: 'Menos de 1 año' },
  { value: '1-3', label: 'Entre 1 y 3 años' },
  { value: '3-5', label: 'Entre 3 y 5 años' },
  { value: 'mas-5', label: 'Más de 5 años' },
];

export const tiposVendedor: Opcion[] = [
  { value: 'fijo', label: 'Puesto fijo' },
  { value: 'ambulante', label: 'Ambulante' },
  { value: 'temporada', label: 'Temporada o fines de semana' },
];

export interface Categoria extends Opcion {
  descripcion: string;
  icon: IconName;
}

export const categorias: Categoria[] = [
  { value: 'alimentos', label: 'Alimentos y bebidas', descripcion: 'Frutas, fritos, jugos, cocteles', icon: 'food' },
  { value: 'artesanias', label: 'Artesanías y recuerdos', descripcion: 'Mochilas, sombreros, souvenirs', icon: 'craft' },
  { value: 'accesorios', label: 'Accesorios', descripcion: 'Gafas, bisutería, bolsos', icon: 'bag' },
  { value: 'servicios', label: 'Servicios', descripcion: 'Fotografía, trenzas, masajes', icon: 'hand' },
  { value: 'otros', label: 'Otros', descripcion: 'Cuéntanos en la descripción', icon: 'dots' },
];

export interface Sector extends Opcion {
  /** Posición del marcador en el mapa ilustrativo (porcentaje). */
  mapa?: { x: number; y: number };
}

export const SECTOR_NO_SEGURO = 'no-seguro';

export const sectores: Sector[] = [
  // Zonas de Cartagena de EJEMPLO (lista oficial pendiente, ver PENDIENTES #5). Posiciones en el mapa ilustrativo.
  { value: 'bocagrande', label: 'Bocagrande (ejemplo)', mapa: { x: 13, y: 58 } },
  { value: 'centro-historico', label: 'Centro histórico (ejemplo)', mapa: { x: 31, y: 46 } },
  { value: 'getsemani', label: 'Getsemaní (ejemplo)', mapa: { x: 46, y: 60 } },
  { value: 'malecon-del-mar', label: 'Malecón del Mar (ejemplo)', mapa: { x: 67, y: 42 } },
  { value: 'la-boquilla', label: 'La Boquilla (ejemplo)', mapa: { x: 87, y: 38 } },
  { value: 'otra-zona', label: 'Otra zona de Cartagena' },
  { value: SECTOR_NO_SEGURO, label: 'No estoy seguro' },
];

export const tiposPuesto: Opcion[] = [
  { value: 'carrito', label: 'Carrito' },
  { value: 'mesa', label: 'Mesa o toldo' },
  { value: 'a-pie', label: 'A pie o con canasta' },
  { value: 'kiosco', label: 'Kiosco' },
  { value: 'otro', label: 'Otro' },
];

export const labelDe = (lista: Opcion[], value: string) => lista.find((o) => o.value === value)?.label ?? '';
