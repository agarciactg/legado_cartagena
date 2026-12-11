/**
 * Estado centralizado del borrador de registro (Context + reducer).
 *
 * Persistencia: el borrador se copia a sessionStorage para no perderlo al
 * recargar, EXCLUYENDO contraseñas e imágenes del carnet (solo viven en memoria).
 * Nada de esto es un servidor: el envío real pasa por `services/`.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type {
  DatosComerciales,
  DatosPersonales,
  DatosUbicacion,
  DocumentoCarnet,
  LadoCarnet,
  RegistroDraft,
  Solicitud,
} from './types';

const STORAGE_KEY = 'mareapp:registro:v1';

export const documentoVacio: DocumentoCarnet = { fase: 'vacio', progreso: 0 };

export const draftInicial: RegistroDraft = {
  personal: {
    nombreCompleto: '',
    tipoDocumento: '',
    numeroDocumento: '',
    fechaNacimiento: '',
    celular: '',
    correo: '',
    password: '',
    confirmarPassword: '',
  },
  comercial: { nombreNegocio: '', tiempoVendiendo: '', tipoVendedor: '', categoria: '', descripcion: '' },
  ubicacion: { sector: '', ubicacionPuesto: '', puntoReferencia: '', tipoPuesto: '' },
  documentos: { frontal: documentoVacio, posterior: documentoVacio, sinCarnet: false, situacion: '' },
};

export interface RegistroState {
  draft: RegistroDraft;
  solicitud: Solicitud | null;
}

type Action =
  | { type: 'personal'; data: DatosPersonales }
  | { type: 'comercial'; data: DatosComerciales }
  | { type: 'ubicacion'; data: DatosUbicacion }
  | { type: 'documento'; lado: LadoCarnet; patch: Partial<DocumentoCarnet>; reemplazar?: boolean }
  | { type: 'sinCarnet'; value: boolean }
  | { type: 'situacion'; value: string }
  | { type: 'solicitud'; value: Solicitud | null }
  | { type: 'reiniciar' };

function reducer(state: RegistroState, action: Action): RegistroState {
  const { draft } = state;
  switch (action.type) {
    case 'personal':
      return { ...state, draft: { ...draft, personal: action.data } };
    case 'comercial':
      return { ...state, draft: { ...draft, comercial: action.data } };
    case 'ubicacion':
      return { ...state, draft: { ...draft, ubicacion: action.data } };
    case 'documento': {
      const actual = action.reemplazar ? documentoVacio : draft.documentos[action.lado];
      return {
        ...state,
        draft: { ...draft, documentos: { ...draft.documentos, [action.lado]: { ...actual, ...action.patch } } },
      };
    }
    case 'sinCarnet':
      return { ...state, draft: { ...draft, documentos: { ...draft.documentos, sinCarnet: action.value } } };
    case 'situacion':
      return { ...state, draft: { ...draft, documentos: { ...draft.documentos, situacion: action.value } } };
    case 'solicitud':
      return { ...state, solicitud: action.value };
    case 'reiniciar':
      return { draft: draftInicial, solicitud: null };
  }
}

/** Lo que se guarda en sessionStorage: sin contraseñas ni imágenes. */
function serializar(state: RegistroState) {
  const { password: _p, confirmarPassword: _c, ...personal } = state.draft.personal;
  return JSON.stringify({
    draft: {
      personal,
      comercial: state.draft.comercial,
      ubicacion: state.draft.ubicacion,
      documentos: { sinCarnet: state.draft.documentos.sinCarnet, situacion: state.draft.documentos.situacion },
    },
    solicitud: state.solicitud,
  });
}

function cargarInicial(): RegistroState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { draft: draftInicial, solicitud: null };
    const saved = JSON.parse(raw);
    return {
      draft: {
        personal: { ...draftInicial.personal, ...saved.draft?.personal },
        comercial: { ...draftInicial.comercial, ...saved.draft?.comercial },
        ubicacion: { ...draftInicial.ubicacion, ...saved.draft?.ubicacion },
        documentos: { ...draftInicial.documentos, ...saved.draft?.documentos },
      },
      solicitud: saved.solicitud ?? null,
    };
  } catch {
    return { draft: draftInicial, solicitud: null };
  }
}

interface RegistroContextValue extends RegistroState {
  guardarPersonal: (d: DatosPersonales) => void;
  guardarComercial: (d: DatosComerciales) => void;
  guardarUbicacion: (d: DatosUbicacion) => void;
  actualizarDocumento: (lado: LadoCarnet, patch: Partial<DocumentoCarnet>, reemplazar?: boolean) => void;
  setSinCarnet: (v: boolean) => void;
  setSituacion: (v: string) => void;
  setSolicitud: (s: Solicitud | null) => void;
  reiniciar: () => void;
}

const RegistroContext = createContext<RegistroContextValue | null>(null);

export function RegistroProvider({ children, initial }: { children: ReactNode; initial?: RegistroState }) {
  const [state, dispatch] = useReducer(reducer, initial, (i) => i ?? cargarInicial());

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, serializar(state));
    } catch {
      /* almacenamiento no disponible: el flujo sigue en memoria */
    }
  }, [state]);

  // Libera las vistas previas (object URLs) al desmontar la aplicación.
  const docsRef = useRef(state.draft.documentos);
  docsRef.current = state.draft.documentos;
  useEffect(
    () => () => {
      [docsRef.current.frontal.previewUrl, docsRef.current.posterior.previewUrl].forEach(
        (u) => u && URL.revokeObjectURL(u),
      );
    },
    [],
  );

  const value = useMemo<RegistroContextValue>(
    () => ({
      ...state,
      guardarPersonal: (data) => dispatch({ type: 'personal', data }),
      guardarComercial: (data) => dispatch({ type: 'comercial', data }),
      guardarUbicacion: (data) => dispatch({ type: 'ubicacion', data }),
      actualizarDocumento: (lado, patch, reemplazar) => dispatch({ type: 'documento', lado, patch, reemplazar }),
      setSinCarnet: (value) => dispatch({ type: 'sinCarnet', value }),
      setSituacion: (value) => dispatch({ type: 'situacion', value }),
      setSolicitud: (value) => dispatch({ type: 'solicitud', value }),
      reiniciar: () => {
        [state.draft.documentos.frontal.previewUrl, state.draft.documentos.posterior.previewUrl].forEach(
          (u) => u && URL.revokeObjectURL(u),
        );
        dispatch({ type: 'reiniciar' });
      },
    }),
    [state],
  );

  return <RegistroContext.Provider value={value}>{children}</RegistroContext.Provider>;
}

export function useRegistro() {
  const ctx = useContext(RegistroContext);
  if (!ctx) throw new Error('useRegistro debe usarse dentro de <RegistroProvider>');
  return ctx;
}
