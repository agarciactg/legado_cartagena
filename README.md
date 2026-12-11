# MareApp · Malecón del Mar

Aplicación web responsive (React 18 + TypeScript + Vite) con dos caminos:

- **Vendedores:** registro en 5 pasos, carga del carnet, estado de la solicitud y (pendiente de backend) inicio de sesión y panel.
- **Consumidores:** acceso libre, sin cuenta: escáner de códigos QR, mapa interactivo del Malecón y ficha pública de cada vendedor.

Historial de cambios y decisiones: [`CHANGELOG.md`](CHANGELOG.md) · Decisiones abiertas: [`PENDIENTES.md`](PENDIENTES.md)

Especificación del registro: [`MaleconApp-registro-brief-claude-code.md`](MaleconApp-registro-brief-claude-code.md)

## Ejecutar

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # compilación de producción en dist/
npm test             # pruebas unitarias y de componentes (Vitest)
npm run test:e2e     # flujo completo en 390 px y 1440 px + axe (Playwright, usa Google Chrome del sistema)
```

Variables (`.env.development` / `.env.production`):

- `VITE_USE_MOCKS=true` — usa los servicios simulados (no hay backend todavía).
- `VITE_SHOW_DEV_TOOLS=true` — muestra "Usar imagen de ejemplo", "Simular foto borrosa", `?estado=...` en `/registro/estado` y `/dev/componentes`.

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Página principal: "Soy vendedor" / "Soy consumidor" |
| `/explorar` | Inicio del consumidor (sin cuenta) |
| `/explorar/escanear` | Escáner QR (cámara, foto o código escrito) |
| `/explorar/mapa` | Mapa interactivo (`?vendedor=id`, `?filtro=verificado\|pendiente`) |
| `/explorar/vendedor/:id` | Ficha pública del vendedor |
| `/vendedores` | Entrada de vendedores: registrarse o iniciar sesión (con sesión → panel) |
| `/vendedor/panel` | Panel del vendedor (requiere sesión con rol vendedor) |
| `/registro` | Inicio del registro |
| `/registro/personal` … `/registro/confirmacion` | Pasos 1–5 |
| `/registro/estado` | Estado de la solicitud (5 variantes) |
| `/iniciar-sesion`, `/legal/terminos`, `/legal/datos`, `/ayuda` | Contenido pendiente de definir |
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
  features/consumidor/ Área de consumidores: layout, escáner, mapa, perfil, lectura de QR
  features/vendedores/ Entrada de vendedores y panel (protegido por rol)
  features/auth/       Sesión y guarda por rol
  services/            Interfaces + implementaciones simuladas (registro, documentos, directorio, auth)
  assets/              Copias de los logos originales y la ilustración del Malecón
```

Para conectar un backend: implementar `RegistroService` y `DocumentService` (`src/services/types.ts`) y devolverlos en `src/services/index.ts` cuando `VITE_USE_MOCKS=false`.

## Honestidad del flujo documental

El cliente nunca marca un carnet como verificado. Estados: `imagen_cargada` → `datos_leidos` → `pendiente_revision` → `aprobado_revision_autorizada` (solo backend/revisión humana) · `ilegible`. El OCR actual es simulado y está etiquetado como "Lectura simulada".

## Lectura de QR

`BarcodeDetector` nativo cuando existe (Chrome/Android) y `jsQR` en el resto (iOS, Firefox). El contenido del QR nunca se abre como enlace: solo se extrae un código de vendedor válido (`src/features/consumidor/qr.ts`). La cámara se libera al leer el código, al detenerla o al salir de la pantalla.
