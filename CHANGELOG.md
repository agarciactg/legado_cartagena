# Historial de cambios · MareApp

Registro de lo que se construyó, las decisiones tomadas y su origen, para mantener la trazabilidad del proyecto.
Las decisiones abiertas están en [PENDIENTES.md](PENDIENTES.md); la especificación funcional del registro, en [MaleconApp-registro-brief-claude-code.md](MaleconApp-registro-brief-claude-code.md).

Formato: cada entrada indica la fecha, el commit, qué cambió, las decisiones tomadas y las pruebas que la respaldan.

---

## [0.5.4] · 2026-12-12 · Endpoints de administración (aprobación de vendedores)

**Commit:** pendiente.

### Añadido (backend)
- **`app/routes/admin.py`** — Rutas protegidas con header `X-Admin-Secret`:
  - `GET /api/v1/admin/solicitudes` — Lista solicitudes, filtrable por `?estado=`.
  - `GET /api/v1/admin/solicitudes/{numero}` — Detalle completo de una solicitud.
  - `PATCH /api/v1/admin/solicitudes/{numero}` — Cambia estado; si es `aprobada`, crea automáticamente el documento en `vendedores`.
- **`app/core/config.py`** — Nuevo campo `admin_secret`; función `get_settings()` con `lru_cache`.
- **`app/repositories/solicitud_repo.py`** — Métodos `listar()` y `actualizar_estado()` con soporte a observación.

---

## [0.5.3] · 2026-12-12 · Auth vía backend MongoDB (sin Firebase)

**Commit:** pendiente.

### Añadido
- **`src/services/httpAuthService.ts`** — `HttpAuthService`: implementa `AuthService` completo usando el backend FastAPI. Registro y login con email/contraseña vía `/api/v1/auth/registro` y `/api/v1/auth/login`. JWT guardado en `sessionStorage` (no localStorage). Social login deshabilitado temporalmente.

### Cambiado
- **`src/services/index.ts`** — Con `VITE_USE_MOCKS=false` se usa `HttpAuthService` (MongoDB) en lugar de Firebase. Firebase se mantiene como opción para mocks/desarrollo.
- **Backend `schemas/auth.py`** — `RegistroRequest` y `TokenResponse` incluyen campo `nombre`.
- **Backend `repositories/usuario_repo.py`** — `crear()` acepta y almacena `nombre`.
- **Backend `routes/auth.py`** — `/registro`, `/login` y `/me` retornan `nombre`.

### Decisión técnica
Firebase + Firestore requería configuración adicional (plan, reglas de seguridad, dominio). Se implementó auth directa contra el backend propio como solución más simple para el MVP. Firebase se re-integra en fase siguiente cuando sea necesario.

---

## [0.5.2] · 2026-12-12 · Google OAuth: popup → redirect

**Commit:** pendiente.

### Cambiado
- **`src/services/firebase/authFirebase.ts`** — `iniciarConProveedor` usa `signInWithRedirect` en lugar de `signInWithPopup`. Elimina el conflicto COOP con `accounts.google.com` que bloqueaba el popup silenciosamente. El flujo de vuelta ya existía en `procesarRedireccion()` y sigue igual.
- Eliminado import de `signInWithPopup` (ya sin uso en el flujo de inicio de sesión).

### Decisión técnica
`signInWithPopup` falla silenciosamente cuando el navegador envía `Cross-Origin-Opener-Policy: same-origin` desde Google. El error `auth/popup-blocked` no se dispara, así que el fallback a redirect nunca se activaba. La solución es usar redirect directamente como método primario.

---

## [0.5.1] · 2026-12-12 · Integración frontend ↔ backend

**Commit:** pendiente.

### Añadido
- **`src/services/httpRegistroService.ts`** — `RegistroService` real: `POST /api/v1/registro/solicitud` y `GET /solicitud/{numero}`. Convierte camelCase → snake_case al enviar.
- **`src/services/httpDocumentService.ts`** — `DocumentService` real: sube con `XMLHttpRequest` (progreso real de bytes), analiza con `GET /api/v1/documentos/{id}/analizar`.
- **`src/services/httpVendorDirectory.ts`** — `VendorDirectoryService` real: `GET /api/v1/vendedores` con filtros, por código y por id. Función `mapear()` convierte snake_case del backend a camelCase del frontend.

### Cambiado
- **`vite.config.ts`** — Proxy de desarrollo: `/api/v1` → `http://localhost:8000`. El frontend llama siempre a `/api/v1/...`; Vite redirige al backend en local sin CORS.
- **`src/config/appConfig.ts`** — Nueva propiedad `apiUrl` (lee `VITE_API_URL`, por defecto `'/api/v1'`).
- **`src/services/index.ts`** — `VITE_USE_MOCKS=true` → mocks; `false` → servicios HTTP reales. Eliminadas las clases `registroNoConfigurado` / `documentosNoConfigurado`.
- **`.env.development`** — Documenta `VITE_API_URL=/api/v1` y cómo activar el backend.
- **`.env.example`** — Sección "Backend FastAPI" con instrucciones para dev y producción.

### Cómo cambiar de modo

| Entorno | Configuración |
|---|---|
| Desarrollo con mocks (por defecto) | `VITE_USE_MOCKS=true` |
| Desarrollo con backend local | `VITE_USE_MOCKS=false` + `docker compose up` en `backend/` |
| Producción mismo origen | `VITE_USE_MOCKS=false`, `VITE_API_URL=/api/v1` |
| Producción origen distinto | `VITE_USE_MOCKS=false`, `VITE_API_URL=https://api.mareapp.co/api/v1` |

Para activar el backend en desarrollo, crear `.env.development.local` (ignorado por git):
```
VITE_USE_MOCKS=false
```

### Resuelto
- PENDIENTES #42: frontend conectado al backend.

---

## [0.5.0] · 2026-12-11 · Backend FastAPI + MongoDB

**Commit:** pendiente.

### Añadido — carpeta `backend/`
- **`app/main.py`** — Entrypoint FastAPI con lifespan (conecta/desconecta MongoDB), CORS y cuatro routers.
- **`app/core/`** — Configuración pydantic-settings, funciones JWT/bcrypt, dependencias FastAPI.
- **`app/database/`** — Cliente Motor async y creación de índices MongoDB (email único, código de vendedor, índice geoespacial).
- **`app/schemas/`** — Schemas Pydantic v2: auth, vendedor, solicitud, documento.
- **`app/repositories/`** — Acceso a MongoDB: usuario_repo, solicitud_repo, vendedor_repo.
- **`app/routes/auth.py`** — `POST /api/v1/auth/registro`, `/login`, `/recuperar`; `GET /me`.
- **`app/routes/vendedores.py`** — `GET /api/v1/vendedores`, `/codigo/{codigo}`, `/{id}`.
- **`app/routes/registro.py`** — `POST /api/v1/registro/solicitud`; `GET /solicitud/{numero}`.
- **`app/routes/documentos.py`** — `POST /api/v1/documentos/subir`; `GET /{id}/analizar`.
- **`app/middleware/cors.py`** — CORS configurable; en dev añade localhost:5173/4173/3000.
- **`Dockerfile`** + **`docker-compose.yml`** — Servicios `api` + `mongo:7.0` con healthcheck; volumen `mongo-data`; red interna.
- **`tests/`** — `conftest.py` con fixtures async (mongomock-motor o MongoDB local), `test_auth.py` (6 pruebas), `test_vendedores.py` (4 pruebas).
- **`pytest.ini`** — `asyncio_mode = auto`.

### Correcciones al levantar (2026-12-12)
- **`requirements.txt`** — `pymongo` bajado de `4.10.1` a `4.9.2` (motor 3.6.0 requiere `<4.10`).
- **`requirements.txt`** — Añadido `email-validator==2.2.0` (Pydantic `EmailStr` lo requiere en tiempo de ejecución).
- **`app/main.py`** — `crear_indices()` necesitaba recibir la instancia `db`; se le pasa `get_client()[settings.mongo_db]`.

### Decisiones
- Números de solicitud `MAR-000001` y de vendedor `MAV-0001` se generan en los repositorios.
- Recuperación de contraseña responde `202` siempre (sin revelar si el correo existe); SMTP pendiente.
- Análisis de documentos: validación básica con Pillow; punto de extensión documentado para OCR real.

---

## [0.4.1] · 2026-12-11 · Backend Chatbase para Eva

**Commit:** pendiente.

### Añadido
- **`functions/src/chatbase.ts`** — Servicio Chatbase independiente y testeable:
  - Generador async `consultarChatbase()` que adapta el streaming SSE de Chatbase (`text-delta`) al formato NDJSON interno de Eva.
  - `leerConfigChatbase()` lee las variables de entorno `CHATBASE_BOT_ID`, `CHATBASE_ORIGIN`, `CHATBASE_REFERER` (y la opcional `CHATBASE_URL`).
  - Soporte de `AbortSignal` para cancelar la petición si el cliente cierra el chat.
  - Envía el historial completo: el último mensaje como `message` y los anteriores como `clientInitialMessages`.
  - Sin dependencias de Firebase: módulo puro, testeable de forma aislada.
- **`functions/src/chatbase.test.ts`** — 14 tests unitarios (cero peticiones reales):
  - Streaming correcto con eventos `text-delta` y terminación `[DONE]`.
  - Envío del historial y de los headers `Origin`/`Referer` configurados.
  - Errores HTTP (401 → `no-configurada`, 403 → `no-configurada`, 429 → `ocupada`, 5xx → `servidor`).
  - Error de red → `servidor`; líneas SSE malformadas → se ignoran; cancelación por AbortSignal → `null`.

### Cambiado
- **`functions/src/index.ts`** — Selección automática de backend:
  - Si `CHATBASE_BOT_ID` está configurado → usa Chatbase (prioritario).
  - Si no → usa Claude (comportamiento existente, intacto).
  - `iniciar()` y el estado `iniciado` se comparten entre ambos backends.
  - `AbortController` conectado a `res.on('close')` para cancelar el stream de Chatbase si el cliente desconecta.
- **`functions/.env.example`** — Documenta las cuatro variables de Chatbase.

### Configuración para activar Chatbase
En `functions/.env` (nunca en git):
```
CHATBASE_BOT_ID=<id del bot en Chatbase>
CHATBASE_ORIGIN=<dominio autorizado en el bot>
CHATBASE_REFERER=<URL de la página embed>
```
Si estas variables están vacías o ausentes, Eva sigue usando Claude.

### Pruebas
- `npx vitest run`: **69/69** pasan.
- `npm --prefix functions run build`: TypeScript sin errores.

---

## [0.4.0] · 2026-12-11 · Cartagena, portada de una pantalla con palenquera y chat Eva

**Commit:** pendiente.

### Cambiado
- **Alcance: de Malecón del Mar a toda Cartagena.** El Malecón queda como una zona más.
  - Textos de la app: Home, explorar, mapa, registro, acceso y panel.
  - Zonas de ejemplo en `catalogs.ts`: Bocagrande, Centro histórico, Getsemaní, Malecón del Mar, La Boquilla, "Otra zona" y "No estoy seguro".
  - Mapa centrado en Cartagena (10.4215, -75.5450; zoom 14).
  - Los 6 vendedores de **demostración** (todos pendientes y marcados "Ejemplo ficticio") se reubicaron junto a lugares públicos tomados de OpenStreetMap (Plaza de Santo Domingo, Plaza de la Trinidad, playa de Bocagrande, Av. Santander).
- **Home de una sola pantalla** (sin scroll en 390×844, 1440×900 ni 360×640):
  - Ilustración y dos caminos: «Soy vendedor» y «Soy consumidor».
  - Entrada a Eva y enlaces legales.
  - Se retiraron las secciones largas: marquesina, funcionalidades, pasos y confianza. Esa información sigue en `/vendedores` y `/explorar`.
  - Se eliminó el hook `useReveal`, que ya no se usaba.
- `appConfig.ciudad` = "Cartagena de Indias".

### Añadido
- **Palenquera animada** (`src/components/Palenquera.tsx`):
  - Ilustración original en SVG, en estilo plano con la paleta de marca: pollera de vuelos, blusa con vuelos, pañoleta y ponchera de frutas.
  - Escena de Cartagena sin edificios: mar, sol, isla, palmeras, velero y aves.
  - Animación solo con CSS (balanceo, falda, carga, parpadeo, olas y palmeras). Se detiene con `prefers-reduced-motion`.
- **Eva, chat sobre Cartagena:**
  - Interfaz (`src/features/eva/EvaChat.tsx`): diálogo accesible, respuesta en streaming, sugerencias, reintento y estado honesto «aún no está conectada». Aparece en la Home y como botón flotante en `/explorar`.
  - Cliente (`src/services/eva.ts`). La conversación no se guarda en el navegador.
  - **Función de servidor** `functions/` (Firebase Functions v2, Node 22): proxy hacia Claude (`claude-opus-5-5`, esfuerzo `low`, respaldo del servidor ante rechazos activado).
    - La clave es un secreto de Functions y nunca llega al frontend.
    - Valida el historial, limita la frecuencia por IP y solo acepta los orígenes permitidos.
    - Los registros guardan solo el tipo de error, nunca la conversación.
  - Emulador de Functions incluido en `npm run emulators`. Scripts nuevos: `functions:install` y `functions:build`.
- Variables: `VITE_EVA_API_URL` (pública), `functions/.env` → `EVA_ORIGENES` y el secreto `ANTHROPIC_API_KEY` (ver README → Eva).

### Decisiones
- **No se integró el endpoint de Chatbase de Visit Cartagena** (`test_chatbase.py`). Ese script usa el chatbot y la cuota de otra organización falsificando los encabezados `Origin` y `Referer`. Eva usa un servicio propio y cambiable: un bot propio, por ejemplo en Chatbase, se conecta cambiando solo la función de servidor.
- El texto público de Eva rinde homenaje a las palenqueras sin nombrar a una persona real hasta confirmar la referencia y el permiso (PENDIENTES #30).
- Eva no inventa precios exactos ni afirma estados de verificación: remite al mapa y al QR.

### Pruebas
- Vitest **55/55**: incluye el protocolo de la función (validación, orígenes y frecuencia), el cliente NDJSON y el widget (streaming, error sin respuesta parcial, reintento, no configurada, foco y Escape).
- Playwright **32 pruebas en 390 y 1440 px**: incluye la Home sin scroll, el chat con servidor **simulado solo dentro de la prueba** y axe sin fallos graves.
  - Primera pasada: 31 de 32 en verde. Falló una prueba de autenticación ya existente porque axe midió el contraste del botón de Facebook a mitad de una transición. Al repetirla 2 veces, pasó.
- La función se probó en el emulador sin credenciales de IA:
  - origen ajeno → 403;
  - preflight → 204;
  - historial inválido → 400;
  - GET → 405;
  - pregunta válida sin clave → 503 `no-configurada`.
- `tsc` (app y funciones) y `vite build` en verde.

---

## [0.3.0] · 2026-12-11 · Autenticación social, cuentas vinculadas y Google Maps

**Commit:** `35b3331` (configuración y servicios) y `dbef521` (resto).

### Añadido
- **Autenticación real con Firebase Authentication** (SDK oficial `firebase` 13, cargado bajo demanda):
  - Inicio de sesión con **correo y contraseña**, **Google**, **Microsoft** (OAuth `microsoft.com`) y **Facebook**.
  - Ventana emergente del proveedor; si el navegador la bloquea, se continúa por redirección.
  - Cancelaciones, errores de red, credenciales incorrectas, proveedor no habilitado y dominio no autorizado se muestran con mensajes claros.
- **Páginas nuevas:**
  - `/iniciar-sesion`: correo, contraseña, "¿Olvidaste tu contraseña?", botón de acceso, los 3 proveedores y enlace a crear cuenta.
  - `/crear-cuenta?tipo=consumidor|vendedor`: primero se elige el tipo de usuario.
  - `/recuperar-contrasena`: enlace oficial de restablecimiento. No revela si el correo existe.
  - `/completar-perfil`: tras un proveedor, pide **solo lo que falta**: el tipo de usuario, el nombre si el proveedor no lo dio, y los términos (consumidores).
  - `/cuenta`: datos, verificación del correo, vincular o quitar Google/Microsoft/Facebook y agregar contraseña.
- **Vinculación de cuentas (sin duplicados).**
  - Con "una cuenta por correo", si un proveedor devuelve `account-exists-with-different-credential`, su credencial queda **solo en memoria**. Se pide entrar con el método anterior y luego se vincula con `linkWithCredential`, únicamente si el correo coincide.
  - Crear una cuenta con un correo ya registrado se rechaza con un enlace para iniciar sesión.
- **Perfiles y roles en Firestore** (`usuarios/{uid}`): `rol` vendedor o consumidor, `estadoRegistro` (`incompleto` | `enviado`) y número de solicitud.
- **Reglas de seguridad** (`firestore.rules`):
  - Cada persona lee y escribe solo su perfil.
  - El cliente no puede escribir campos de aprobación ni de verificación.
  - El rol solo puede pasar de consumidor a vendedor.
- **Vendedores:**
  - El acceso social o con correo NO sustituye el registro de 5 pasos. El panel muestra "Registro incompleto" hasta enviar la solicitud, y la aprobación sigue dependiendo de la verificación.
  - Con correo, la cuenta se crea en el **paso 1** con esos mismos datos.
  - Con cuenta existente, el paso 1 **no pide contraseña** y precarga el nombre y el correo del proveedor (el correo queda de solo lectura).
- **Consumidores:** registro rápido con proveedor o correo, y se mantiene el acceso **como invitado**. La cabecera muestra "Entrar" o el nombre con acceso a "Mi cuenta".
- **Google Maps real** (`@vis.gl/react-google-maps`, API oficial Maps JavaScript) en `/explorar/mapa`:
  - Centrado en el Malecón del Mar (Av. Santander), con zoom y desplazamiento nativos, límites en Cartagena e interfaz en español.
  - Marcadores MareApp (`AdvancedMarker`): sello verde = verificado por la Cámara de Comercio · reloj amarillo = pendiente · borde punteado + "DEMO" = ejemplo ficticio.
  - Al tocar un marcador aparece una tarjeta con nombre, categoría, verificación y enlace al negocio.
  - **"Usar mi ubicación"**: solo al pulsar y con permiso del navegador; la ubicación no se guarda.
  - Si falta la clave o Google la rechaza, se usa el mapa ilustrativo con un aviso.
- **Preparación GPS del vendedor.**
  - `VendorLocationService` y el botón "Compartir mi ubicación actual" en el panel.
  - La ubicación se guarda en `ubicacionesVendedor/{uid}`, de forma privada y sin seguimiento en segundo plano.
  - Las reglas exigen rol vendedor y coordenadas dentro de Cartagena.
- **Configuración:**
  - `.env.example` documenta todas las variables.
  - `firebase.json` y `.firebaserc` configuran la Firebase Emulator Suite (Auth 9099, Firestore 8085, UI 4000).
  - Script `npm run emulators`.
  - Playwright levanta los emuladores automáticamente.

### Cambiado
- **Ningún vendedor ficticio aparece como verificado:** los 6 de demostración pasan a "pendiente" y tienen coordenadas de demostración sobre la Av. Santander.
- La clave de Google Maps salió de `.env.development` (versionado) y pasó a `.env.development.local` (ignorado por git). Nunca llegó al historial.
- `SolicitudPayload` envía `cuentaId` en lugar de la contraseña cuando la cuenta ya existe.
- Dependencia de desarrollo `firebase-tools` fijada en **13.35** porque la 14+ exige Java 21 y el equipo tiene Java 17 (ver PENDIENTES #26).
- Vitest `testTimeout` 15 s y Playwright `expect.timeout` 15 s: el paso 1 ahora crea una cuenta real.

### Decisiones
| Decisión | Motivo |
|---|---|
| Firebase Authentication como proveedor de identidad | OAuth oficial para Google, Microsoft y Facebook. Los secretos de Microsoft y Facebook quedan en la consola de Firebase, nunca en el frontend; el SDK gestiona tokens y sesión |
| Configuración de Firebase y clave de Maps en variables `VITE_*` | Son identificadores **públicos** del cliente web por diseño. La seguridad la dan las reglas de Firestore, los dominios autorizados y las restricciones de la clave por dominio y API |
| Credencial pendiente de vinculación solo en memoria | Contiene tokens del proveedor: nunca se guarda en sessionStorage ni en localStorage |
| Rol en Firestore con reglas, no en el cliente | Permisos por tipo de usuario verificables en el servidor; la aprobación solo la escribe un backend con privilegios |
| Términos para consumidores en "completar perfil"; para vendedores, en el paso 5 | Pedir solo lo que falta sin duplicar la aceptación |
| Coordenadas del Malecón tomadas de OpenStreetMap | No inventar ubicaciones. Referencias: Playas de Las Tenazas (10.4333, -75.5429), Playa de Marbella (10.4352, -75.5391), Crespo (10.4459, -75.5186) y el trazado de la Av. Santander. Centro aproximado y configurable en `appConfig.mapa` |
| Mapa ilustrativo como respaldo | La app funciona sin clave de Maps y ante fallos de la API, diciéndolo |

### Pruebas
- `tsc --noEmit` y `npm run build`: OK.
- **Vitest: 44/44.** Nuevas:
  - destinos seguros sin redirecciones abiertas;
  - páginas de acceso honestas sin configuración;
  - esquema del paso 1 con cuenta;
  - el directorio demo no contiene vendedores verificados;
  - vinculación con `account-exists-with-different-credential`, correo distinto que no vincula, cancelaciones, redirección por ventana bloqueada y credenciales incorrectas.
- **Playwright: 26/26** en 390 px y 1440 px, con axe, contra los emuladores y Google Maps real:
  - cuenta de consumidor con correo, cierre de sesión, nuevo acceso y rechazo de duplicados;
  - recuperación de contraseña;
  - Google con perfil mínimo y contraseña agregada;
  - mismo correo con Google que entra a la misma cuenta;
  - vendedor con Microsoft sin registro completo, más ubicación GPS guardada;
  - vendedor con correo creado en el paso 1;
  - mapa con tarjeta y "Usar mi ubicación";
  - los flujos de registro previos siguen pasando.
- **Límite del emulador:** su ventana de proveedor marca siempre el correo como verificado, así que el caso "cuenta existente con otro método" se prueba con el SDK simulado (unitarias), no en e2e.

---

## [0.2.0] · 2026-12-11 · Página principal y experiencia del consumidor

**Commit:** `b1ee759` (rama `develop`, primer commit del repositorio; incluye también la versión 0.1.0)

### Añadido
- **Página principal** (`/`): hero con la ilustración del Malecón, logotipo original y los dos caminos de la plataforma: **Soy vendedor** y **Soy consumidor**. Secciones para consumidores, para vendedores y de insignias de verificación. Pie de página común.
- **Área de consumidores** (`/explorar`), sin cuenta ni sesión:
  - Escáner QR (`/explorar/escanear`): cámara, foto del código o código escrito. Usa `BarcodeDetector` nativo cuando existe y `jsQR` en el resto.
  - Mapa interactivo (`/explorar/mapa`): marcadores de vendedores verificados (sello verde) y en trámite (reloj amarillo), filtros, ficha del vendedor y lista accesible. En móvil el mapa se desliza en horizontal.
  - Ficha pública del vendedor (`/explorar/vendedor/:id`).
- **Entrada de vendedores** (`/vendedores`): registrarse o iniciar sesión; con sesión de vendedor redirige al panel.
- **Panel del vendedor** (`/vendedor/panel`): protegido por rol `vendedor`; contenido pendiente de una fase posterior.
- **Servicios** preparados para backend: `VendorDirectoryService` (directorio público) y `AuthService` (sesión), con implementación de demostración.
- Dependencia `jsqr` (lectura de QR en iOS y Firefox), cargada solo al abrir el escáner.

### Cambiado
- **Paleta:** se reemplazó la paleta extraída del logotipo por la identidad confirmada por el equipo: Rojo Cartagena `#D71920`, Amarillo Caribe `#FFD500`, Verde tropical `#008C55`, Arena `#FFF8E9`, Verde profundo `#244B43` (`src/styles/tokens.css`). El módulo de registro hereda el cambio sin modificar su lógica.
- **Ilustración del Malecón:** se eliminaron los edificios del fondo a pedido del equipo (`src/assets/malecon.svg`). El archivo original `malecon.svg` de la raíz se conserva intacto como respaldo.
- El logotipo del panel de marca enlaza a la página principal; las rutas desconocidas redirigen a `/` (antes a `/registro`).
- Las pruebas e2e se ejecutan con `prefers-reduced-motion: reduce`.

### Decisiones
| Decisión | Motivo |
|---|---|
| Los vendedores de demostración llevan la etiqueta "Ejemplo ficticio" y un aviso de "Modo demostración" | No presentar datos inventados como información verificada |
| Sin el modo demostración, el directorio queda vacío | Nunca mostrar vendedores, ubicaciones ni verificaciones inventadas |
| Ubicaciones aproximadas, "declaradas" por el vendedor, sobre un mapa ilustrativo | No hay GPS ni mecanismo autorizado de actualización todavía; el modelo ya admite `fuente: 'gps'` |
| El contenido de un QR nunca se abre como enlace | Seguridad: solo se extrae un código de vendedor válido |
| La insignia "Verificado" usa `#007A4A` de fondo | Blanco sobre `#008C55` no alcanza el contraste AA (4.5:1) en texto pequeño |
| Se muestran también los vendedores con verificación pendiente, diferenciados | Pedido explícito de diferenciar visualmente ambos estados (confirmar en PENDIENTES #13) |
| Botón "Simular sesión de vendedor" solo en desarrollo | Permite probar el camino "vendedor autenticado" sin backend |

### Pruebas
- Vitest: 32 pruebas (esquemas, lectura de códigos QR, rutas y accesos).
- Playwright: 12 pruebas en 390 px y 1440 px con axe sin violaciones serias (registro completo, Home, mapa, perfil, escáner con QR real por foto).
- Verificación manual: lectura de un QR real con cámara simulada de Chrome; la cámara se libera tras la lectura.

---

## [0.1.0] · 2026-12-11 · Registro de vendedores

**Commit:** incluido en `b1ee759`

### Añadido
- Proyecto Vite + React 18 + TypeScript (estricto), React Router, React Hook Form + Zod, Vitest y Playwright.
- Estructura con panel de marca (45 %) y formulario (55 %) en escritorio; cabecera adaptada en tablet y móvil.
- Registro en 5 pasos: información personal, comercial, ubicación, carnet y confirmación, con validación por campo, conteo de datos faltantes y conservación de datos al volver.
- Carga del carnet: cámara o galería, arrastrar y soltar, progreso, análisis simulado, estados honestos (`imagen_cargada` → `datos_leidos` → `pendiente_revision`) y opción "No tengo carnet" hacia revisión manual.
- Pantalla de estado de la solicitud con 5 variantes.
- Capa de servicios simulada (`RegistroService`, `DocumentService`).
- `README.md` y `PENDIENTES.md`.

### Decisiones
| Decisión | Motivo |
|---|---|
| Se usan los logotipos originales (`logo_y_slogan.jpeg`, `logo_tipo.jpeg`) sobre una placa blanca | No recrear ni reemplazar el logo aprobado; los JPEG tienen fondo blanco |
| Nombre en `appConfig.appName` = "MareApp" | Coincide con el logotipo aprobado; el brief usa "MaleconApp" (por confirmar) |
| Contraseñas e imágenes nunca se guardan en `sessionStorage` | Datos sensibles; las imágenes solo viven en memoria |
| Nunca se muestra "Carnet verificado" | Regla de honestidad del brief: solo una revisión autorizada puede aprobar |
| Descripción del negocio y tipo de puesto como obligatorios | No definido en el brief (por confirmar en PENDIENTES) |

### Pruebas
- Vitest: 26 pruebas. Playwright: 6 pruebas en 390 px y 1440 px con axe.
