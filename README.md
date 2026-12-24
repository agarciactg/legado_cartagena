# MareApp · Cartagena

Aplicación web responsive (React 18 + TypeScript + Vite) para los vendedores informales de **Cartagena** (Centro histórico, Getsemaní, Bocagrande, Malecón del Mar, La Boquilla…). La portada es una sola pantalla con una palenquera animada y dos caminos:

- **Vendedores:** cuenta (correo, Google, Microsoft o Facebook) + registro comercial obligatorio en 5 pasos, carga del carnet, estado de la solicitud y panel.
- **Consumidores:** acceso como invitado o con cuenta rápida: escáner de códigos QR, mapa de Google de Cartagena y ficha pública de cada vendedor.
- **Eva:** chat de preguntas sobre Cartagena (lugares, comida, precios aproximados, cómo usar la app), respondido por Claude a través de una función de servidor.

Historial de cambios y decisiones: [`CHANGELOG.md`](CHANGELOG.md) · Decisiones abiertas: [`PENDIENTES.md`](PENDIENTES.md)

Especificación del registro: [`MaleconApp-registro-brief-claude-code.md`](MaleconApp-registro-brief-claude-code.md)

## Ejecutar

```bash
npm install
npm run functions:install   # dependencias de la función de Eva (una vez)
npm run emulators    # Firebase Auth + Firestore + Functions locales (otra terminal; requiere Java 11+)
npm run dev          # http://localhost:5173
npm run build        # compilación de producción en dist/
npm test             # pruebas unitarias y de componentes (Vitest)
npm run test:e2e     # 390 px y 1440 px + axe (Playwright + Chrome del sistema; levanta los emuladores)
```

Variables: ver [`.env.example`](.env.example). Las claves van en `.env.local` o `.env.development.local` (ignorados por git), **nunca** en `.env.development` ni `.env.production`, que se versionan.

- `VITE_USE_MOCKS=true` — registro, documentos y directorio de vendedores simulados.
- `VITE_SHOW_DEV_TOOLS=true` — muestra "Usar imagen de ejemplo", "Simular foto borrosa", `?estado=...` en `/registro/estado` y `/dev/componentes`.
- `VITE_FIREBASE_*` — proyecto de Firebase (en desarrollo: emulador `demo-mareapp`). Sin ellas, el acceso aparece "sin conectar".
- `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_MAP_ID` — mapa real. Sin clave se usa el mapa ilustrativo.
- `VITE_EVA_API_URL` — URL pública de la función de Eva (en desarrollo: emulador). Sin ella, el chat dice que Eva aún no está conectada.

## Conectar las credenciales oficiales

Todo lo que lleva `VITE_` llega al navegador: son identificadores **públicos** del cliente web. Los **secretos** de Microsoft y Facebook se pegan solo en la consola de Firebase.

1. **Firebase** ([console.firebase.google.com](https://console.firebase.google.com)): crea un proyecto → *Configuración del proyecto → General → Tus apps → Web*. Copia `apiKey`, `authDomain`, `projectId` y `appId` en `VITE_FIREBASE_*` (con `VITE_FIREBASE_USE_EMULATOR=false`). Activa **Firestore** y despliega las reglas: `npx firebase deploy --only firestore:rules --project <id>`.
2. **Authentication → Método de acceso**: habilita **Correo electrónico/contraseña**. En *Configuración → Dominios autorizados* agrega tus dominios de producción. Deja activa la opción "Vincular cuentas que usan el mismo correo" (una cuenta por correo).
3. **Google**: habilítalo en Firebase (solo pide el correo de asistencia). Configura la pantalla de consentimiento OAuth en Google Cloud.
4. **Microsoft**: en [Entra ID → Registros de aplicaciones](https://entra.microsoft.com) crea una app con cuentas "de cualquier organización y personales". Usa como URI de redirección (Web) la que muestra Firebase (`https://<proyecto>.firebaseapp.com/__/auth/handler`). Copia el **ID de aplicación (cliente)** y crea un **secreto de cliente**; pega ambos en Firebase → Microsoft.
5. **Facebook**: en [developers.facebook.com](https://developers.facebook.com) crea una app con "Inicio de sesión con Facebook". Agrega como URI de redirección OAuth válida la de Firebase. Copia el **App ID** y el **App Secret** en Firebase → Facebook, y publica la app (modo activo) para usuarios reales.
6. **Google Maps** ([Google Cloud Console](https://console.cloud.google.com)): habilita **Maps JavaScript API** y crea una **clave de API** restringida a *Sitios web* (tus dominios y `localhost:5173`) y solo a esa API → `VITE_GOOGLE_MAPS_API_KEY`. En *Google Maps Platform → Administración de mapas* crea un **Map ID** (JavaScript, vectorial) → `VITE_GOOGLE_MAPS_MAP_ID` (necesario para los marcadores personalizados en producción).

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Página principal: "Soy vendedor" / "Soy consumidor" |
| `/explorar` | Inicio del consumidor (sin cuenta) |
| `/explorar/escanear` | Escáner QR (cámara, foto o código escrito) |
| `/explorar/mapa` | Mapa interactivo (`?vendedor=id`, `?filtro=verificado\|pendiente`) |
| `/explorar/vendedor/:id` | Ficha pública del vendedor |
| `/vendedores` | Entrada de vendedores: registrarse o iniciar sesión (con sesión → panel) |
| `/vendedor/panel` | Panel del vendedor: estado del registro y ubicación GPS (rol vendedor) |
| `/iniciar-sesion` | Correo/contraseña, recuperación, Google, Microsoft, Facebook (`?volver=`, `?tipo=`) |
| `/crear-cuenta?tipo=consumidor\|vendedor` | Crear cuenta (proveedor o correo) |
| `/recuperar-contrasena` | Enlace de restablecimiento |
| `/completar-perfil` | Tras un proveedor: solo los datos que faltan |
| `/cuenta` | Mi cuenta: métodos de acceso vinculados (requiere sesión) |
| `/registro` | Inicio del registro |
| `/registro/personal` … `/registro/confirmacion` | Pasos 1–5 |
| `/registro/estado` | Estado de la solicitud (5 variantes) |
| `/legal/terminos`, `/legal/datos`, `/ayuda` | Contenido pendiente de definir |
| `/dev/componentes` | Catálogo de componentes (solo con dev tools) |

## Arquitectura (monolito modular)

```
src/
  app/                 Router, estructura (AppShell), páginas auxiliares
  config/appConfig.ts  Nombre, marca, límites y textos provisionales
  styles/              tokens.css (paleta) · base · layout · components · registro
  components/          UI reutilizable: Button, campos, Choice, Feedback, ProgressSteps,
                       StepActions, BrandPanel, MapPlaceholder, DocumentUpload, StatusTimeline, Icon
  hooks/useStepForm.ts React Hook Form + Zod + conteo de datos faltantes
  features/registro/
    types.ts           Modelos (personal, comercial, ubicación, documentos, solicitud)
    catalogs.ts        Listas de ejemplo
    schema.ts          Validaciones Zod por paso
    store.tsx          Estado centralizado (Context + reducer, sessionStorage sin contraseñas ni imágenes)
    steps.ts           Metadatos de pasos y guarda de navegación
    steps/             Inicio y pasos 1–5
    status/            Pantalla de estado y sus 5 variantes
    useDocumentUpload.ts  Carga/validación/análisis del carnet
  features/home/       Página principal
  features/consumidor/ Área de consumidores: layout, escáner, mapa (Google Maps + ilustrativo), perfil, QR
  features/vendedores/ Entrada de vendedores y panel (protegido por rol, GPS)
  features/auth/       Sesión, guarda por rol, páginas de acceso, botones de proveedores, vinculación
  services/            Interfaces + implementaciones (registro, documentos, directorio, auth, ubicación)
    firebase/          Firebase Auth + Firestore (perfiles, ubicación), cargado bajo demanda
firestore.rules        Reglas de seguridad (perfil propio, sin campos de aprobación)
firebase.json          Emuladores locales (Auth 9099 · Firestore 8085 · UI 4000)
  assets/              Copias de los logos originales y la ilustración del Malecón
```

Para conectar un backend: implementar `RegistroService` y `DocumentService` (`src/services/types.ts`) y devolverlos en `src/services/index.ts` cuando `VITE_USE_MOCKS=false`.

## Honestidad del flujo documental

El cliente nunca marca un carnet como verificado. Estados: `imagen_cargada` → `datos_leidos` → `pendiente_revision` → `aprobado_revision_autorizada` (solo backend/revisión humana) · `ilegible`. El OCR actual es simulado y está etiquetado como "Lectura simulada".

## Lectura de QR

`BarcodeDetector` nativo cuando existe (Chrome/Android) y `jsQR` en el resto (iOS, Firefox). El contenido del QR nunca se abre como enlace: solo se extrae un código de vendedor válido (`src/features/consumidor/qr.ts`). La cámara se libera al leer el código, al detenerla o al salir de la pantalla.

## Autenticación y cuentas

- **Proveedores:** correo/contraseña, Google, Microsoft y Facebook vía Firebase Authentication (`src/services/firebase/authFirebase.ts`).
- **Sin duplicados:** una cuenta por correo. Si un proveedor devuelve `account-exists-with-different-credential`, se pide entrar con el método anterior y se vincula automáticamente. La credencial pendiente vive solo en memoria.
- **Roles:** perfil `usuarios/{uid}` en Firestore con `rol` (vendedor | consumidor). `RequireRole` protege `/vendedor/panel` (vendedor) y `/cuenta` (cualquier cuenta).
- **Vendedores:** la cuenta no reemplaza el registro de 5 pasos. Con cuenta, el paso 1 no pide contraseña y precarga lo que dio el proveedor. Con correo, la cuenta se crea en el paso 1. La aprobación solo la da la verificación (nunca el cliente).
- **Consumidores:** acceso como invitado sin cuenta, o cuenta rápida.

## Mapa

`/explorar/mapa` usa Google Maps (Maps JavaScript API) centrado en Cartagena, de Bocagrande y el Centro histórico al Malecón del Mar (Av. Santander); centro y límites configurables en `appConfig.mapa`. Los vendedores de demostración llevan "DEMO" y **ninguno aparece como verificado**. «Usar mi ubicación» solo se activa al pulsar. Sin clave, o si Google la rechaza, se usa el mapa ilustrativo.

## Eva (chat sobre Cartagena)

- **Arquitectura:** el navegador habla solo con la función HTTP `eva` de Firebase Functions (`functions/src/index.ts`). La función guarda la clave, valida el historial (máximo 16 mensajes y 600 caracteres por pregunta), limita la frecuencia por IP, solo acepta orígenes permitidos y responde en streaming (NDJSON). La conversación vive en memoria: no se guarda en el navegador ni en los registros del servidor.
- **Modelo:** `claude-opus-5-5` con esfuerzo `low` (respuestas de chat rápidas). Está activado el **respaldo del servidor ante rechazos** (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`): si el modelo declina por política, la API reintenta en un modelo de respaldo dentro de la misma llamada. Si toda la cadena declina, el chat lo dice.
- **Honestidad:** las instrucciones (`functions/src/prompt.ts`) prohíben inventar precios exactos (solo referencias aproximadas, con aviso de confirmarlas), afirmar el estado de verificación de un vendedor o hacerse pasar por una persona real. Eva es un asistente virtual y su nombre es un homenaje a las palenqueras.
- **Probar en local:**
  1. `npm run functions:install`.
  2. Credencial: ejecuta `ant auth login` (o exporta `ANTHROPIC_API_KEY`), o copia `functions/.secret.local.example` como `functions/.secret.local` y pon ahí la clave. Ese archivo está en `.gitignore`.
  3. `npm run emulators` y `npm run dev`. Sin credencial, Eva responde «aún no está conectada».
- **Producción** (plan Blaze de Firebase):
  1. Crea una clave en [Claude Console](https://platform.claude.com) → *API Keys*.
  2. Guárdala como secreto: `npx firebase functions:secrets:set ANTHROPIC_API_KEY --project <id>`.
  3. Copia `functions/.env.example` como `functions/.env` y pon en `EVA_ORIGENES` tus dominios.
  4. Despliega: `npx firebase deploy --only functions --project <id>`.
  5. Pon la URL resultante (`https://us-central1-<id>.cloudfunctions.net/eva`) en `VITE_EVA_API_URL`.
  6. Recomendado: activa App Check (PENDIENTES #33) y define un límite de gasto en la consola de Claude.
- **Otro proveedor:** el chat solo depende del protocolo de `functions/src/protocolo.ts`. Para usar un bot propio (por ejemplo, una cuenta de Chatbase **propia**), basta con cambiar la llamada dentro de la función, sin tocar el frontend.

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/7dec5c28-5836-4ee2-85b3-6a72e4c515a2" />

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/4b040f72-e869-4148-ac47-11163aa75827" />

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/c932da3f-6220-4624-beb5-e0adbf7a15c8" />

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/366c2e40-0cfd-4b66-97e2-2a757fc8fa01" />

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/379f0850-e897-4eb3-9ffd-45025c211e25" />

<img width="1884" height="963" alt="image" src="https://github.com/user-attachments/assets/88ef613b-1baa-4f4a-98df-c3cd563277a9" />
