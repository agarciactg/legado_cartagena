# Pendientes de negocio · Registro de vendedores

Decisiones que **no** se tomaron en el código. Cada punto está aislado en configuración o en un catálogo para cambiarlo sin tocar componentes.

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 1 | Entidad que expide el carnet y reglas oficiales de validación | `services/` (implementación real de `DocumentService`) | Sin validación oficial. El documento queda "Pendiente de revisión". |
| 2 | ¿Todos los vendedores tienen carnet? Orientación para quien no lo tiene | `PasoCarnet.tsx`, `PlaceholderPage` (`/ayuda`) | Opción "No tengo carnet" → revisión manual. Canales de orientación "por definir". |
| 3 | Edad mínima para registrarse | `appConfig.registro.edadMinima` | `null` (se muestra "Por confirmar"). |
| 4 | Tipos de documento aceptados | `catalogs.ts → tiposDocumento` | Lista de ejemplo. |
| 5 | Sectores oficiales del Malecón del Mar | `catalogs.ts → sectores` | 3 zonas de ejemplo + "No estoy seguro". |
| 6 | Formatos y tamaño máximo de archivo | `appConfig.documentos` | JPG/PNG, 8 MB (provisional). |
| 7 | Tiempos de respuesta de la revisión | `appConfig.registro.tiempoRespuesta` | "por definir". |
| 8 | Términos y condiciones, y política de tratamiento de datos | `app/PlaceholderPage.tsx` | `[Texto legal por definir]`. |
| 9 | Nombre, logo y eslogan definitivos | `appConfig.appName`, `appConfig.marca` | Logo aprobado "MareApp" (archivos originales). El brief usa "MaleconApp": confirmar el nombre final. |
| 10 | Foto real del Malecón | `appConfig.marca.imagenMalecon` | Ilustración provisional `malecon.svg` (marcada como tal en pantalla). |

## Nuevos (encontrados durante la implementación)

- **Paleta (resuelto):** se usa la identidad confirmada: Rojo Cartagena `#D71920`, Amarillo Caribe `#FFD500`, Verde tropical `#008C55`, Arena `#FFF8E9`, Verde profundo `#244B43`.
- **Logo con fondo:** los JPEG del logo tienen fondo blanco; se muestran sobre una placa blanca. Un PNG/SVG con transparencia permitiría usarlo directamente sobre la foto.
- **Descripción del negocio:** se definió obligatoria (10–240 caracteres). Confirmar si debe ser opcional.
- **Tipo de puesto:** se definió obligatorio. Confirmar.
- **Motivo de "no aprobada" y dato a corregir:** hoy son textos de ejemplo en `status/variants.ts`; deben venir del backend.
- **Inicio de sesión:** la ruta `/iniciar-sesion` existe pero el servicio de autenticación no está conectado.
- **Notificaciones** por correo y celular: prometidas en la interfaz, sin servicio conectado.

## Integraciones que requieren backend

1. `RegistroService.enviarSolicitud / obtenerEstado` → API de solicitudes + base de datos.
2. `DocumentService.subir` → almacenamiento seguro de documentos (cifrado, acceso restringido).
3. `DocumentService.analizar` → OCR y evaluación de calidad reales.
4. Revisión documental humana / fuente autorizada (único origen de `aprobado_revision_autorizada`).
5. Autenticación (las contraseñas deben enviarse solo por HTTPS y guardarse con hash en el servidor).
6. Notificaciones de cambio de estado.

## Home y consumidores (fase 2)

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 11 | Directorio real de vendedores publicados | `services/vendorDirectory.ts` (implementar `VendorDirectoryService`) | Modo demo: 6 vendedores **ficticios** marcados "Ejemplo ficticio". Sin mocks, el directorio queda vacío. |
| 12 | Integración con la Cámara de Comercio (quién verifica, cómo se consulta, fecha de verificación) | `appConfig.verificacion`, campo `verificacion` del vendedor | Solo se muestra lo que devuelve el directorio. El cliente nunca marca a nadie como verificado. |
| 13 | ¿Se muestran públicamente los vendedores con verificación pendiente? | `MapaMalecon.tsx` (filtro) | Se muestran, diferenciados con insignia amarilla "Verificación pendiente". |
| 14 | Formato oficial del código QR y su emisión al vendedor | `appConfig.qr` | Provisional: `mareapp:vendedor:MAV-0001`, URL `…/v/MAV-0001` o el código solo. |
| 15 | Ubicación en tiempo real (GPS) y mecanismo autorizado para actualizarla | `UbicacionVendedor.fuente` (`'declarada' \| 'gps'`) | Solo ubicación declarada y aproximada sobre un mapa ilustrativo. No se pide la ubicación del consumidor. |
| 16 | Mapa real (cartografía, lat/lng) | `components/MaleconMap.tsx` | Mapa ilustrativo SVG; mismo contrato (`marcadores`, `seleccionado`, `onSelect`) para sustituirlo. |
| 17 | Autenticación de vendedores y panel comercial | `services/auth.ts`, `features/vendedores/VendorPanel.tsx` | Sin backend nunca hay sesión real; `/vendedor/panel` está protegido por rol. En desarrollo se puede simular una sesión. |
| 18 | Fotografías reales del Malecón | `appConfig.marca.imagenMalecon` | Ilustración provisional (sin edificios). |
| 19 | Publicación de productos por el vendedor | campo `productos` del vendedor | Solo lectura; el marketplace no está desarrollado. |
