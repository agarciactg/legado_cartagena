# Pendientes de negocio · Registro de vendedores

Decisiones que **no** se tomaron en el código. Cada punto está aislado en configuración o en un catálogo para cambiarlo sin tocar componentes.

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 1 | Entidad que expide el carnet y reglas oficiales de validación | `services/` (implementación real de `DocumentService`) | Sin validación oficial. El documento queda "Pendiente de revisión". |
| 2 | ¿Todos los vendedores tienen carnet? Orientación para quien no lo tiene | `PasoCarnet.tsx`, `PlaceholderPage` (`/ayuda`) | Opción "No tengo carnet" → revisión manual. Canales de orientación "por definir". |
| 3 | Edad mínima para registrarse | `appConfig.registro.edadMinima` | `null` (se muestra "Por confirmar"). |
| 4 | Tipos de documento aceptados | `catalogs.ts → tiposDocumento` | Lista de ejemplo. |
| 5 | Zonas oficiales de Cartagena donde opera la app | `catalogs.ts → sectores` | 5 zonas de ejemplo (Bocagrande, Centro histórico, Getsemaní, Malecón del Mar, La Boquilla) + "Otra zona" + "No estoy seguro" (0.4.0). |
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
- **Inicio de sesión (resuelto en 0.3.0):** Firebase Authentication con correo, Google, Microsoft y Facebook. Falta conectar las credenciales oficiales (ver #20–#23).
- **Notificaciones** por correo y celular: prometidas en la interfaz, sin servicio conectado.

## Integraciones que requieren backend

1. `RegistroService.enviarSolicitud / obtenerEstado` → API de solicitudes + base de datos.
2. `DocumentService.subir` → almacenamiento seguro de documentos (cifrado, acceso restringido).
3. `DocumentService.analizar` → OCR y evaluación de calidad reales.
4. Revisión documental humana / fuente autorizada (único origen de `aprobado_revision_autorizada`).
5. ~~Autenticación~~ → resuelto con Firebase Authentication (contraseñas gestionadas por Firebase, nunca por la app).
6. Notificaciones de cambio de estado.

## Home y consumidores (fase 2)

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 11 | Directorio real de vendedores publicados | `services/vendorDirectory.ts` (implementar `VendorDirectoryService`) | Modo demo: 6 vendedores **ficticios** marcados "Ejemplo ficticio". Sin mocks, el directorio queda vacío. |
| 12 | Integración con la Cámara de Comercio (quién verifica, cómo se consulta, fecha de verificación) | `appConfig.verificacion`, campo `verificacion` del vendedor | Solo se muestra lo que devuelve el directorio. El cliente nunca marca a nadie como verificado. |
| 13 | ¿Se muestran públicamente los vendedores con verificación pendiente? | `MapaMalecon.tsx` (filtro) | Se muestran, diferenciados con insignia amarilla "Verificación pendiente". |
| 14 | Formato oficial del código QR y su emisión al vendedor | `appConfig.qr` | Provisional: `mareapp:vendedor:MAV-0001`, URL `…/v/MAV-0001` o el código solo. |
| 15 | Ubicación en tiempo real (GPS) y mecanismo autorizado para publicarla | `services/ubicacion.ts`, `ubicacionesVendedor/{uid}` | **Preparado (0.3.0):** el vendedor comparte su posición al pulsar un botón y queda privada. Falta el backend que publique la posición de vendedores **aprobados** en el directorio. El consumidor puede usar su ubicación solo al pulsar «Usar mi ubicación» (no se guarda). |
| 16 | Mapa real (cartografía, lat/lng) | `features/consumidor/MapaGoogle.tsx`, `appConfig.mapa` | **Resuelto (0.3.0):** Google Maps con `VITE_GOOGLE_MAPS_API_KEY`. Falta: Map ID propio (hoy `DEMO_MAP_ID`) y las zonas oficiales de Cartagena para ajustar el centro y los límites (hoy aproximados con OpenStreetMap). |
| 17 | Panel comercial del vendedor | `features/vendedores/VendorPanel.tsx` | La autenticación ya es real (0.3.0). El panel muestra el estado del registro y la ubicación GPS; la gestión de productos y QR sigue pendiente. |
| 18 | Fotografías reales del Malecón | `appConfig.marca.imagenMalecon` | Ilustración provisional (sin edificios). |
| 19 | Publicación de productos por el vendedor | campo `productos` del vendedor | Solo lectura; el marketplace no está desarrollado. |

## Autenticación y mapas (fase 3)

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 20 | Proyecto de Firebase de producción | `.env.local` → `VITE_FIREBASE_*` | Desarrollo con emuladores (`demo-mareapp`). Sin estas variables, el acceso se muestra "sin conectar" y los botones quedan deshabilitados. |
| 21 | App de Google, Microsoft (Entra ID) y Facebook registradas y habilitadas en Firebase | Consola de Firebase → Authentication → Método de acceso | Pendiente de credenciales oficiales (ver la guía en README). |
| 22 | Dominios autorizados (producción) | Firebase → Authentication → Configuración → Dominios autorizados | Solo `localhost` en desarrollo. |
| 23 | Desplegar `firestore.rules` | `firebase deploy --only firestore:rules` | Probadas en el emulador; sin desplegar. |
| 24 | Backend con privilegios para aprobar vendedores y publicar el directorio real | Admin SDK / Cloud Functions | El cliente nunca escribe la aprobación ni la verificación. El directorio sigue en modo demostración. |
| 25 | ¿Exigir correo verificado? | `CuentaPage`, reglas | Se envía el correo de verificación y se muestra el estado, pero no bloquea. Firebase retira la contraseña de una cuenta con correo **no verificado** si alguien entra con un proveedor de confianza (Google) con ese correo: verificar el correo protege la cuenta. |
| 26 | Actualizar `firebase-tools` a 15.x | `package.json` (devDependency) | Fijado en 13.35 porque la 14+ exige Java 21 y el equipo tiene Java 17. Instalar un JDK 21+ y actualizar. |
| 27 | Restricciones de la clave de Google Maps | Google Cloud Console → Credenciales | Restringir por dominio (HTTP referrers) y solo a "Maps JavaScript API". |
| 28 | Tamaño del SDK de Firebase (≈ 580 KB, 174 KB gzip) | `vite.config.ts` | Se descarga aparte y solo con autenticación configurada. Evaluar si conviene separar Firestore de Auth. |
| 29 | Texto legal del consentimiento de consumidores | `CrearCuentaPage`, `CompletarPerfilPage` | Casilla de términos y datos enlazada a páginas con contenido "por definir" (#8). |

## Cartagena, portada y Eva (fase 4)

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 30 | Confirmar la referencia a **Eva Echenique** y el permiso para usar su nombre públicamente | `appConfig.eva.homenaje`, `functions/src/prompt.ts` | El texto público dice "homenaje a las palenqueras de Cartagena" sin nombrar a una persona real. Antes de citarla, confirmar los datos y el permiso de ella o de su familia. |
| 31 | Proyecto de Firebase con plan Blaze y secreto `ANTHROPIC_API_KEY` | `firebase functions:secrets:set`, `VITE_EVA_API_URL` | Probado con el emulador; sin desplegar. Sin URL, el chat muestra «Eva aún no está conectada». |
| 32 | Fuente de precios de referencia (si se quieren cifras) | `functions/src/prompt.ts` (o una herramienta con datos) | Eva no tiene precios verificados: da orientaciones aproximadas y pide confirmar con el vendedor. |
| 33 | App Check y límite de frecuencia compartido | Firebase App Check, Firestore/Redis | El límite actual (20 preguntas cada 10 min por IP) es por instancia y en memoria. El control de orígenes (CORS) solo frena a los navegadores. |
| 34 | Presupuesto y límite de gasto de Eva | Claude Console → Límites | Sin definir. `maxInstances: 5` y respuestas de máximo 2048 tokens. |
| 35 | Revisión de la ilustración de la palenquera con personas de la comunidad palenquera | `src/components/Palenquera.tsx` | Ilustración original en estilo plano. Validar que la representación sea respetuosa (vestido, ponchera, rasgos). |
| 36 | Alcance del nombre y la imagen de marca | `appConfig`, `malecon.svg` | Generalizado a Cartagena (0.4.0). La ilustración `malecon.svg` sigue en el panel lateral del registro y el acceso. |


## Backend FastAPI (fase 5 · iniciada 2026-12-11)

| # | Pendiente | Dónde se configura | Estado actual |
|---|---|---|---|
| 37 | Instalar dependencias y ejecutar las pruebas del backend | `backend/` → `pip install -r requirements.txt` + `pytest` | Creado pero sin ejecutar (requiere Python 3.12 y `mongomock-motor`). |
| 38 | Crear el archivo `.env` de desarrollo | `backend/.env` (desde `.env.example`) | Copiado manualmente; `JWT_SECRET` y `MONGO_URL` deben completarse. |
| 39 | Levantar con Docker Compose | `backend/` → `docker compose up --build` | Dockerfile y compose listos; no probado en la máquina del equipo. |
| 40 | OCR real de documentos | `app/routes/documentos.py → _analizar_imagen()` | Implementación mínima con Pillow (detecta tamaño). Punto de extensión documentado para Google Vision / Amazon Textract. |
| 41 | Envío de correo para recuperar contraseña | `app/routes/auth.py → /recuperar` | El endpoint responde 202 pero no envía ningún correo. Requiere configurar `SMTP_HOST/USER/PASSWORD` en `.env` e implementar el servicio. |
| 42 | ~~Conectar el frontend con este backend~~ | `fronted/src/services/` | **Resuelto (0.5.1):** `HttpRegistroService`, `HttpDocumentService`, `HttpVendorDirectory`. Proxy Vite `/api/v1` → `localhost:8000`. Activar con `VITE_USE_MOCKS=false`. |
| 43 | Autorización de vendedores (flujo de revisión manual) | `app/repositories/solicitud_repo.py → actualizar_estado()` | El campo `revision_manual` se guarda pero no hay endpoint de administración para aprobar/rechazar solicitudes. |
| 44 | Despliegue en producción | Variables de entorno, `APP_ENV=production` | Sin definir proveedor (Railway, Render, VPS). Swagger se oculta automáticamente en producción. |
| 45 | Restricción de CORS en producción | `app/middleware/cors.py` → `FRONTEND_ORIGIN` | En desarrollo permite `localhost:5173`. En producción solo el dominio real del frontend. |
