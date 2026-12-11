# Historial de cambios · MareApp

Registro de lo que se construyó, las decisiones tomadas y su origen, para mantener la trazabilidad del proyecto.
Las decisiones abiertas están en [PENDIENTES.md](PENDIENTES.md); la especificación funcional del registro, en [MaleconApp-registro-brief-claude-code.md](MaleconApp-registro-brief-claude-code.md).

Formato: cada entrada indica la fecha, el commit, qué cambió, las decisiones tomadas y las pruebas que la respaldan.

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
