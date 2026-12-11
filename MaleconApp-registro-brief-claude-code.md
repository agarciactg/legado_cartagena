# MaleconApp · Registro de vendedores — Brief de implementación para Claude Code

> **Para Claude Code:** lee este documento completo antes de escribir código. Implementa la solución por fases (sección 14) y detente al final de cada fase para que la revise. Si algo no está definido aquí, **no lo inventes**: déjalo configurable y anótalo en `PENDIENTES.md`.

Referencia visual (mockups navegables): https://claude.ai/artifact/MwfTfqXpQtUSjuSBsprd6a
Archivos de apoyo, si te los paso junto con este documento: `maleconapp.css` (estilos del prototipo) y `malecon.svg` (ilustración provisional del Malecón).

---

## 1. Qué vamos a construir

Una **aplicación web responsive** para que los vendedores del **Malecón del Mar de Cartagena** se registren desde el celular o el computador. Esta primera entrega se centra **solo** en:

1. Registro de vendedor en **5 pasos** + pantalla de inicio.
2. Carga y revisión visual del **carnet de vendedor**.
3. **Pantallas de estado** de la solicitud después del envío.

**Fuera de alcance (no construir):** marketplace, catálogo de productos, compras, dashboard comercial, panel de administración, integraciones reales con la Alcaldía u otras entidades.

El nombre "MaleconApp" es **provisional**: debe vivir en una constante de configuración, no repetido a mano.

---

## 2. Stack recomendado

Usa esto salvo que el repositorio ya tenga otro stack definido (en ese caso, adáptate y avísame):

- **Vite + React 18 + TypeScript** (modo estricto).
- **React Router** para las rutas del flujo.
- **React Hook Form + Zod** para formularios y validación.
- **CSS con variables** (tokens de la sección 4) en CSS Modules o un archivo global. No uses Tailwind salvo que te lo pida.
- **Vitest + Testing Library** para pruebas; **Playwright** para un flujo completo de punta a punta.
- Fuente **Plus Jakarta Sans** (Google Fonts, pesos 400–800).
- Sin backend en esta fase: una **capa de servicios simulada** (sección 10) con interfaces listas para conectar una API real después.

---

## 3. Estructura sugerida

```
src/
  app/            router, layout raíz, providers
  config/         appConfig.ts (nombre, límites, textos configurables)
  styles/         tokens.css, base.css
  components/     Button, TextField, SelectField, PasswordField, PhoneField,
                  DateField, TextArea, ChipGroup, CategoryCard, Checkbox,
                  Alert, Badge, ProgressSteps, ProgressMobile, DocumentUpload,
                  StatusTimeline, BrandPanel, MapPlaceholder
  features/registro/
    steps/        Inicio, PasoPersonal, PasoComercial, PasoUbicacion,
                  PasoCarnet, PasoConfirmacion
    status/       EstadoSolicitud (5 variantes)
    schema.ts     esquemas Zod por paso
    store.ts      estado del borrador del registro
    catalogs.ts   listas de ejemplo (tipos de documento, categorías, sectores…)
  services/       registroService.ts, documentService.ts (mocks + interfaces)
  assets/         malecon.svg (provisional), logo
PENDIENTES.md
```

---

## 4. Sistema visual

### Paleta (tokens obligatorios)

```css
:root {
  --red: #D71920;        /* Rojo Cartagena: CTA principal, paso activo */
  --red-dark: #B3141B;   /* texto rojo sobre blanco, errores */
  --yellow: #FFD500;     /* Amarillo Caribe: acentos, anillo de foco */
  --green: #008C55;      /* Verde tropical: estados correctos (fondos/iconos) */
  --green-text: #007A4A; /* verde para TEXTO (contraste AA) */
  --sand: #FFF8E9;       /* Arena cálida: fondo */
  --paper: #FFFDF8;      /* superficie del formulario */
  --deep: #244B43;       /* Verde profundo: titulares */
  --ink: #242424;        /* Negro carbón: texto */
  --muted: #5B5F5C;      /* texto secundario */
  --line: #CFC6B0;       /* bordes de campos */
  --white: #FFFFFF;      /* campos */
}
```

### Reglas de color
- Rojo y amarillo son la marca. **Rojo** = botón "Continuar"/"Enviar" y paso activo. **Amarillo** = acentos y **anillo de foco** (`box-shadow: 0 0 0 4px rgba(255,213,0,.55)` + borde `--deep`).
- Verde solo para estados correctos y detalles de confianza. Nunca uses `#008C55` para texto pequeño: usa `--green-text`.
- Nada de morados, azules eléctricos ni degradados genéricos. Nada pastel dominante.
- El formulario va sobre superficie clara (`--paper`), campos en blanco.

### Tipografía
- Plus Jakarta Sans. H1 40 px/800 (26 px en móvil), H2 26 px/800 (22 px en móvil), cuerpo 16 px, etiquetas 14 px/700, ayudas 13 px. Ningún texto de interfaz por debajo de 12 px.

### Forma
- Campos de 52 px de alto, radio 12 px, borde 1.5 px. Botones de 54 px, radio 14 px. Targets táctiles ≥ 44 px.
- Tarjetas con borde suave, sin sombras pesadas, sin tarjetas dentro de tarjetas.

---

## 5. Layouts y breakpoints

| Ancho | Composición |
|---|---|
| **≥ 1024 px (escritorio)** | Dos paneles: **izquierda 45 %** foto del Malecón + marca (altura completa); **derecha 55 %** formulario (máx. 640 px de ancho, padding 48/72 px). Campos en 2 columnas. |
| **768–1023 px (tablet)** | Vertical: cabecera con foto (~320 px) y formulario debajo, centrado, en 2 columnas. |
| **< 768 px (móvil)** | Cabecera compacta con foto: **~220 px** en inicio y paso 1, **~148 px** en los demás pasos. El formulario sube 22 px sobre la foto con esquinas redondeadas. **Una columna**, botón principal a todo el ancho. |

- El móvil **no** es una versión encogida del escritorio.
- No uses botones inferiores fijos (pueden tapar campos y el teclado).
- Al cambiar de paso, desplaza la vista al inicio del formulario.

### Panel de marca (escritorio)
- Foto grande del Malecón (por ahora `malecon.svg`; debe ser reemplazable por una foto real). Overlay oscuro **solo arriba y abajo** para legibilidad.
- Logo tipográfico: cuadro rojo con estrella blanca y ola amarilla + "Malecon**App**" (App en amarillo).
- Chip amarillo "Malecón del Mar", título "¡Bienvenido al **Malecón!**" (Malecón en amarillo), subtítulo "Conecta tu negocio con Cartagena.", texto "Regístrate en pocos pasos y haz parte de nuestra comunidad de vendedores.", tres líneas onduladas (rojo, amarillo, verde) y pie "Cartagena se mueve contigo."

---

## 6. Flujo y rutas

```
/registro                 → Inicio
/registro/personal        → Paso 1
/registro/comercial       → Paso 2
/registro/ubicacion       → Paso 3
/registro/carnet          → Paso 4
/registro/confirmacion    → Paso 5
/registro/estado          → Estado de la solicitud
```

- No se puede saltar a un paso posterior si los anteriores no son válidos (redirige al primer paso incompleto).
- **Volver conserva los datos.** Guarda el borrador en un store (Zustand o Context) y en `sessionStorage` (nunca guardes contraseñas ni imágenes en `sessionStorage`).
- Encabezado común en los pasos 1–5: eyebrow "Vendedores del Malecón del Mar", H1 "Registro de vendedor", texto breve, **progreso** y título del paso.
- Escritorio: enlace "¿Ya tienes cuenta? **Inicia sesión**" arriba a la derecha (ruta placeholder).

### Indicador de progreso
- **Escritorio:** 5 segmentos con número y etiqueta: Personal, Negocio, Ubicación, Carnet, Confirmar. Completado = verde con ✓; activo = rojo; pendiente = gris. La barra se llena con animación (≈0.5 s).
- **Móvil:** "Paso 2 de 5 · Negocio" + "Sigue: Ubicación" + 5 barras.
- `aria-current="step"` en el paso activo y texto oculto para lectores de pantalla ("completado", "paso actual").

### Barra de acciones (pasos 1–5)
- Escritorio: [Volver] · texto de ayuda · [Continuar →]. Móvil: Continuar arriba, a todo el ancho; ayuda; Volver como botón de texto.
- **Continuar deshabilitado** mientras falten datos obligatorios. El texto de ayuda dice cuántos: "Faltan completar o corregir 3 datos".
- Al pulsar, el botón muestra un spinner ("Guardando…", ≈600 ms simulados). En el paso 5: "Enviar solicitud" → "Enviando…".

---

## 7. Pasos y validaciones

Regla general: **etiquetas siempre visibles encima del campo** (no solo placeholders). Validar al salir del campo (blur) y en vivo después. Error = borde rojo + icono + mensaje específico debajo del campo (`role="alert"`, `aria-invalid`). Válido = borde verde + ✓.

### Inicio
Eyebrow, H1 "Crea tu registro de vendedor", texto explicativo, lista de los 5 pasos, bloque "Ten a mano" (documento de identidad, carnet si lo tienes, celular y correo) y botón **Comenzar registro**.

### Paso 1 · Información personal
Distribución en escritorio: Nombre | Tipo de documento → Número de documento (ancho completo) → Fecha de nacimiento | Celular → Correo (ancho completo) → Contraseña | Confirmar.

| Campo | Tipo / teclado | Validación |
|---|---|---|
| Nombre completo | text, `autocomplete="name"` | Obligatorio, al menos nombre y apellido |
| Tipo de documento | select | Obligatorio. Opciones **de ejemplo**: Cédula de ciudadanía, Cédula de extranjería, Permiso por Protección Temporal, Pasaporte |
| Número de documento | `inputmode="numeric"` (texto para Pasaporte/PPT) | Obligatorio, 5–15 caracteres alfanuméricos, sin puntos ni espacios |
| Fecha de nacimiento | date, máx. hoy | Obligatorio. **Edad mínima: pendiente**, mostrar etiqueta "Por confirmar" |
| Celular | tel, prefijo fijo **+57** | Obligatorio, 10 dígitos que empiezan por 3 |
| Correo | email, `inputmode="email"` | Obligatorio, formato válido |
| Contraseña | password + botón Mostrar/Ocultar | Mín. 8 caracteres, una mayúscula, un número. Lista de requisitos visible que se marca en vivo |
| Confirmar contraseña | password + Mostrar/Ocultar | Debe coincidir |

### Paso 2 · Información comercial
- Nombre del negocio o cómo te conocen (obligatorio).
- Tiempo vendiendo (select: menos de 1 año, 1–3, 3–5, más de 5).
- Tipo de vendedor: chips (Puesto fijo, Ambulante, Temporada o fines de semana), con etiqueta "Ejemplo".
- Categoría: **tarjetas seleccionables con icono**, etiquetadas "Opciones de ejemplo": Alimentos y bebidas, Artesanías y recuerdos, Accesorios, Servicios, Otros. 3 columnas en escritorio, 2 en móvil.
- Descripción: textarea, máx. 240 caracteres con contador.
- Todas las listas salen de `catalogs.ts` (editables, no definitivas).

### Paso 3 · Ubicación
- **Mapa ilustrativo** (SVG estático, no una librería de mapas) con 3 marcadores de sectores de ejemplo, que se pueden pulsar y quedan sincronizados con el select. Leyenda: "Mapa ilustrativo con sectores de ejemplo. No usa tu ubicación." **No pidas geolocalización.**
- Sector o zona (select, obligatorio, incluye "No estoy seguro"), con nota "Sectores oficiales por definir".
- Punto de referencia (opcional).
- Ubicación o referencia del puesto (obligatorio).
- Tipo de puesto: chips (Carrito, Mesa o toldo, A pie o con canasta, Kiosco, Otro).

### Paso 4 · Carnet de vendedor (el paso más importante)
Inspiración: flujos de verificación de conductores (estilo inDrive), **sin copiar su interfaz**.

- Alerta informativa: por qué se pide el carnet y que **leer el texto no confirma que sea auténtico**.
- Dos bloques: **Foto frontal** (obligatoria) y **Foto posterior** (si el carnet tiene reverso).
- **Estado vacío:** marco guía con esquinas rojas para encuadrar el carnet (proporción 1.586:1).
  - Escritorio: arrastrar y soltar + "Seleccionar archivo".
  - Móvil: "Tomar foto" (`<input type="file" accept="image/*" capture="environment">`) y "Elegir de la galería".
  - Texto: "JPG o PNG · máximo [X] MB" (límite en `appConfig`).
- **Subiendo:** barra de progreso con porcentaje.
- **Procesando:** barra indeterminada, "Revisando nitidez y leyendo el texto…".
- **Listo:** vista previa, medidor de nitidez (4 segmentos), checklist (carnet completo, texto legible, sin reflejos), panel **"Datos leídos del carnet"** con la etiqueta "Lectura simulada", y acciones Reemplazar/Repetir foto y Eliminar.
- **Error (ilegible/borrosa):** vista previa desenfocada, medidor en rojo, alerta con instrucciones y "Repetir foto".
- Casilla **"No tengo carnet / Necesito orientación"**: oculta las cargas, muestra un textarea opcional "Cuéntanos tu situación" y nota "Entidad emisora y requisitos por confirmar". **Permite continuar** y marca la solicitud para revisión manual. **Nunca rechaza automáticamente.**
- Aviso de privacidad junto a la carga, con enlace a la política de tratamiento de datos.
- Continuar se habilita con la foto frontal en estado "Listo" **o** con "No tengo carnet" marcado.
- Valida tipo y tamaño de archivo en el cliente. Libera las URLs (`URL.revokeObjectURL`) al reemplazar o desmontar.

#### ⚠️ Regla de honestidad (obligatoria)
Estados del documento **separados y nombrados así**, sin saltarse ninguno:
1. `imagen_cargada` → "Imagen cargada"
2. `datos_leidos` → "Datos leídos" (OCR = solo extracción de texto)
3. `pendiente_revision` → "Pendiente de revisión"
4. `aprobado_revision_autorizada` → "Aprobado por revisión autorizada" (solo lo asigna una persona o fuente autorizada; **nunca el cliente**)
5. `ilegible` → "No se pudo leer"

**Prohibido** mostrar "Carnet verificado", "Carnet válido" o similares. No inventes una API de la Alcaldía ni una base de datos de carnets. No uses logos de entidades oficiales.

### Paso 5 · Confirmación
- Cuatro tarjetas de resumen (Datos personales, Información comercial, Ubicación, Documentos), cada una con botón **Editar** que lleva a su paso. La contraseña se muestra enmascarada.
- Casillas obligatorias: términos y condiciones, y autorización de tratamiento de datos (con enlaces).
- Alerta: "Tu registro no se aprueba al enviarlo".
- **Enviar solicitud** → spinner → `/registro/estado`.

---

## 8. Pantallas de estado

Un solo componente con 5 variantes. Estructura común: icono, eyebrow, título, texto, **número de solicitud** (ficticio: `MDM-2026-000123`), badge, alerta opcional, **línea de tiempo** y acciones.

| Variante | Título | Notas |
|---|---|---|
| `recibida` | ¡Recibimos tu solicitud! | Alerta: te avisaremos por correo y celular. Línea de tiempo: Recibida ✓ → En revisión (actual, con pulso amarillo) → Resultado |
| `en_revision` | Estamos verificando tu información | "Te avisaremos cuando tengamos una actualización." |
| `aprobada` | ¡Ya haces parte de MaleconApp! | Badge "Aprobado por revisión autorizada". Icono estrella amarilla sobre rojo |
| `requiere_correcciones` | Revisa algunos datos | Indica **qué** documento o dato corregir; botón "Corregir ahora" que lleva al paso correspondiente conservando el resto |
| `no_aprobada` | No pudimos aprobar tu solicitud | Tono respetuoso, motivo configurable `[Motivo por definir]`, botón "Solicitar orientación" |

En desarrollo, permite ver cada variante con `?estado=...`. Tiempos de respuesta: "por definir".

---

## 9. Interacciones y animación

Sutiles y rápidas (150–350 ms), respetando `prefers-reduced-motion`:
- Transición de paso: fade + desplazamiento horizontal de 14 px.
- Barra de progreso que se llena.
- Botón con escala 0.97 al presionar y flecha que se mueve en hover.
- Mensajes de error que entran desde arriba (4 px) con fade.
- Icono de validación con pequeño "pop".
- Spinner en botones y en la carga de documentos.

---

## 10. Capa de servicios (simulada)

```ts
interface RegistroService {
  enviarSolicitud(borrador: RegistroDraft): Promise<{ numero: string; estado: EstadoSolicitud }>;
  obtenerEstado(numero: string): Promise<EstadoSolicitud>;
}
interface DocumentService {
  subir(file: File, lado: 'frontal' | 'posterior', onProgress: (pct: number) => void): Promise<{ id: string }>;
  analizar(id: string): Promise<{ nitidez: 0|1|2|3|4; legible: boolean; ocr?: { nombre?: string; numero?: string; vigencia?: string } }>;
}
```

- Implementa `MockRegistroService` y `MockDocumentService` con demoras realistas (progreso cada ~170 ms, análisis ~1.5 s).
- En modo desarrollo, incluye controles "Usar imagen de ejemplo" y "Simular foto borrosa" (ocúltalos en producción con una variable de entorno).
- El OCR simulado devuelve datos **ficticios** y la interfaz lo etiqueta como "Lectura simulada".
- Selecciona la implementación con `VITE_USE_MOCKS=true`.

---

## 11. Accesibilidad (criterios mínimos)

- Contraste AA en todo el texto (atención al verde y al amarillo: el amarillo nunca va como texto sobre blanco).
- Errores con icono + texto, nunca solo color. `aria-invalid`, `aria-describedby` y `role="alert"`.
- Orden de tabulación lógico; todo usable con teclado; foco siempre visible (anillo amarillo).
- Chips y tarjetas con `aria-pressed`; grupos con `role="group"` y `aria-labelledby`.
- Botón de contraseña con `aria-pressed` y `aria-label` que cambia.
- `lang="es"`. Targets ≥ 44 px.
- Pasa `axe` sin violaciones serias.

---

## 12. Datos y privacidad

- Usa solo **datos ficticios** (María Fernanda Pérez Ruiz, `maria.perez@ejemplo.com`, `300 123 4567`, documento `1234567890`).
- No envíes datos personales en URLs ni los registres en la consola.
- Las imágenes del carnet solo viven en memoria (object URLs) en esta fase.

---

## 13. Pendientes de negocio (no decidir; dejar configurables)

Crea `PENDIENTES.md` con esto y con cualquier cosa nueva que encuentres:
- Entidad que expide el carnet y reglas oficiales de validación.
- Si todos los vendedores tienen carnet y qué orientación dar a quien no lo tiene.
- Edad mínima para registrarse.
- Tipos de documento aceptados.
- Sectores oficiales del Malecón del Mar.
- Formatos y tamaño máximo de archivo.
- Tiempos de respuesta de la revisión.
- Textos legales: términos y condiciones, y política de tratamiento de datos.
- Nombre, logo y eslogan definitivos (hoy son provisionales).
- Foto real del Malecón para reemplazar la ilustración.

---

## 14. Plan por fases

1. **Base:** proyecto, tokens, fuente, layout responsive (dos paneles / cabecera móvil), panel de marca, router. → *Detente para revisión.*
2. **Componentes:** campos (todos los estados), botones, progreso, alertas, chips, tarjetas, checkbox. Una página `/dev/componentes` que muestre todos los estados.
3. **Pasos 0–3** con validación Zod, store del borrador y navegación que conserva datos.
4. **Paso 4** completo: carga, cámara/galería, arrastrar y soltar, progreso, análisis simulado, error, excepción "No tengo carnet".
5. **Paso 5 y pantallas de estado** (5 variantes).
6. **Calidad:** pruebas unitarias de esquemas, pruebas de componentes, prueba Playwright del flujo completo en 390 px y 1440 px, revisión con axe y `prefers-reduced-motion`.

---

## 15. Criterios de aceptación

- [ ] A primera vista se reconoce una identidad de Cartagena; rojo y amarillo son protagonistas sin saturar.
- [ ] Escritorio: foto a la izquierda (45 %) y formulario a la derecha (55 %).
- [ ] Móvil: una columna cómoda, cabecera compacta, teclado correcto en cada campo y cámara o galería en el paso 4.
- [ ] El registro se entiende como un proceso de 5 pasos; Volver conserva los datos.
- [ ] Continuar está deshabilitado mientras falten datos y explica cuántos faltan.
- [ ] La carga del carnet se percibe seria y segura, y sus estados son honestos (nunca "Carnet verificado").
- [ ] "No tengo carnet" permite continuar hacia revisión manual.
- [ ] Las 5 pantallas de estado existen y ninguna implica una aprobación automática.
- [ ] Las pruebas pasan y axe no reporta violaciones serias.
- [ ] No se construyó nada del marketplace.
