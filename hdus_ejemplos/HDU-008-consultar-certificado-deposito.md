# HDU-008 — Consultar el vencimiento de un depósito a plazo

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Media · **Versión:** 1.0 · **Fecha:** 2026-12-22  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado titular de un depósito a plazo  
**Responsable de negocio:** Product Owner Ahorro e Inversiones Personas  
**Componentes involucrados:** `fe-mf-inversiones-personas` (frontend), `bff-inversiones-personas` (BFF), `ms-depositos-plazo` (microservicio dueño del depósito)  
**Referencias:** `base_conocimiento/01_plantilla_estandar_hdu.md`, `base_conocimiento/02_definition_of_ready.md`, `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, `base_conocimiento/04_estandares_no_funcionales.md`. Los contratos descritos en esta HDU son alcance propuesto para esta historia y requieren aprobación de los equipos responsables antes de implementar.

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente necesita conocer la fecha de vencimiento y las condiciones de renovación de su depósito a plazo sin contactar a una sucursal. Hoy debe buscar esa información entre sus productos o solicitarla a un ejecutivo. La experiencia permitirá consultar un depósito propio y presentar los datos vigentes informados por el servicio dueño, para que el cliente pueda planificar el uso de sus fondos.

El frontend muestra el detalle recibido del BFF. El BFF valida el contexto de sesión y titularidad, consulta el servicio dueño y adapta su respuesta. `ms-depositos-plazo` es la fuente autoritativa de estado, fecha, moneda, capital y modalidad de vencimiento. El frontend no calcula intereses, no altera esos datos y no ejecuta movimientos de fondos.

**Incluye:** listado paginado de depósitos propios activos y vencidos, consulta del detalle de un depósito y presentación de sus condiciones de vencimiento/renovación.  
**No incluye:** contratar, renovar, cancelar o rescatar depósitos; modificar instrucciones; mostrar productos de terceros; proyecciones de rentabilidad o asesoría de inversión.  
**Dependencias:** sesión autenticada, autorización del titular, disponibilidad de `ms-depositos-plazo` y contratos descritos en esta HDU aprobados antes del desarrollo.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas titular de uno o más depósitos a plazo,  
> **Quiero** consultar el estado, vencimiento y modalidad de renovación de mis depósitos,  
> **Para** planificar cuándo estarán disponibles mis fondos y qué instrucción de vencimiento tienen registrada.

## 3. Reglas de negocio y restricciones operativas

1. Cada consulta se autoriza en servidor usando la identidad de la sesión; el identificador recibido no concede acceso por sí solo. Solo se devuelven depósitos cuyo titular autorizado sea el cliente autenticado.
2. El servicio dueño es la fuente autoritativa de estado, fecha de vencimiento, moneda, capital y modalidad de renovación. El BFF conserva esos valores y el frontend no recalcula ni modifica datos financieros.
3. El listado incluye depósitos en estado `ACTIVE` o `MATURED`; excluye depósitos cancelados y productos de terceros. El detalle devuelve `404 NOT_FOUND` si el producto no existe o no es visible para ese cliente, sin revelar cuál de esas condiciones ocurrió.
4. La modalidad de vencimiento se muestra como `PAYOUT_TO_ACCOUNT` (abono a cuenta) o `RENEW_PRINCIPAL` (renovar capital). Si el servicio devuelve un valor no reconocido, se muestra “Instrucción no disponible” y no se infiere una instrucción.
5. La consulta es de solo lectura y no requiere desafío de seguridad reforzada. No se entregan números de cuenta completos, credenciales ni datos de otros titulares; cualquier cuenta asociada se muestra enmascarada según el esquema de respuesta.
6. **Contrato propuesto de lectura:** `GET /personas/depositos-plazo?cursor={cursor}&limit={limit}` en el BFF devuelve `200 OK` con `items`, `nextCursor` y `limit`. Cada elemento contiene `depositoId`, `referenciaEnmascarada`, `estado`, `fechaVencimiento`, `capital`, `moneda` y `modalidadVencimiento`.
7. **Contrato propuesto de detalle:** `GET /personas/depositos-plazo/{depositoId}` en el BFF devuelve `200 OK` con `depositoId`, `referenciaEnmascarada`, `estado`, `fechaInicio`, `fechaVencimiento`, `capital`, `moneda`, `modalidadVencimiento` y, solo para `PAYOUT_TO_ACCOUNT`, `cuentaAbonoEnmascarada`. El BFF obtiene los campos de `GET /v1/depositos-plazo` y `GET /v1/depositos-plazo/{depositoId}` de `ms-depositos-plazo`; los esquemas y permisos se formalizan en el contrato de API asociado antes de desarrollo.
8. Las rutas de BFF propuestas responden `401 Unauthorized` para sesión ausente o vencida, `503 Service Unavailable` cuando la dependencia no puede atender la consulta, y `400 Bad Request` cuando `limit` no es entero entre 1 y 50. Las respuestas de error incluyen código funcional y `correlationId`, nunca datos financieros parciales.
9. Las respuestas se marcan como información sensible y no se almacenan en caché compartida en CDN ni Gateway. Los logs guardan resultado y correlación, sin capital, cuenta, identificador del cliente ni credenciales.
10. Objetivo de rendimiento propuesto para validar con Plataforma: con 300 sesiones concurrentes durante 10 minutos, al menos 95% de consultas de listado y detalle completan en menos de 1 segundo, medido en servidor y excluyendo el tiempo de interacción del cliente.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Consultar depósitos propios

- **Dado** que el cliente tiene una sesión válida y es titular autorizado de dos depósitos activos
- **Cuando** el frontend invoca `GET /personas/depositos-plazo?cursor=&limit=20` al BFF
- **Y** el BFF consulta `GET /v1/depositos-plazo` en `ms-depositos-plazo` con la identidad autenticada
- **Entonces** el BFF responde `200 OK` según el esquema propuesto, con ambos depósitos y sus campos autoritativos
- **Y** el frontend muestra estado, vencimiento, capital, moneda y modalidad de renovación sin transformar valores financieros
- **Y** el resultado no incluye depósitos de otro titular ni números de cuenta completos

### Escenario 02: Consultar detalle de un depósito propio

- **Dado** que el cliente tiene una sesión válida y un depósito propio visible
- **Cuando** invoca `GET /personas/depositos-plazo/{depositoId}`
- **Y** el BFF valida titularidad y obtiene el detalle desde `ms-depositos-plazo`
- **Entonces** responde `200 OK` con los campos definidos en el contrato propuesto
- **Y** si la modalidad es `PAYOUT_TO_ACCOUNT`, presenta la cuenta de abono enmascarada
- **Y** la pantalla identifica el estado y la fecha de vencimiento recibidos del servicio dueño

### Escenario 03: Identificador inexistente o ajeno

- **Dado** que el identificador no existe o corresponde a un depósito no visible para la identidad autenticada
- **Cuando** el cliente solicita el detalle
- **Entonces** el BFF responde `404 Not Found` con código `DEPOSIT_NOT_FOUND`
- **Y** la respuesta no distingue entre producto inexistente y producto ajeno
- **Y** no revela campos financieros ni altera el depósito

### Escenario 04: Sesión ausente o vencida

- **Dado** que no existe sesión autenticada vigente
- **Cuando** el frontend solicita el listado o detalle
- **Entonces** el BFF responde `401 Unauthorized` según el contrato propuesto
- **Y** no consulta `ms-depositos-plazo` ni entrega información financiera
- **Y** el frontend informa que debe iniciar sesión nuevamente

### Escenario 05: Parámetro de paginación inválido

- **Dado** que el cliente está autenticado
- **Cuando** solicita el listado con `limit=0`, `limit=51` o un valor no entero
- **Entonces** el BFF responde `400 Bad Request` con código `INVALID_PAGE_SIZE`
- **Y** no consulta el servicio dueño
- **Y** el frontend conserva la pantalla y presenta un error recuperable

### Escenario 06: Servicio dueño no disponible o timeout

- **Dado** que `ms-depositos-plazo` está indisponible o supera el timeout configurado
- **Cuando** el BFF consulta listado o detalle
- **Entonces** responde `503 Service Unavailable` con `DEPENDENCY_UNAVAILABLE` y `correlationId`
- **Y** no presenta datos almacenados como si fueran actuales ni una respuesta parcial
- **Y** el frontend informa que la consulta no está disponible y permite reintentar

### Escenario 07: Modalidad de renovación desconocida

- **Dado** que el servicio dueño devuelve un valor de modalidad no incluido en el contrato
- **Cuando** se presenta el depósito
- **Entonces** el BFF conserva el estado y los campos financieros válidos, y registra una métrica de valor no reconocido sin datos personales
- **Y** el frontend muestra “Instrucción no disponible”
- **Y** no interpreta el valor desconocido como abono ni como renovación

### Escenario 08: Paginación estable

- **Dado** que el servicio dueño devuelve una página con `nextCursor` y elementos conforme al esquema propuesto
- **Cuando** el cliente solicita la página siguiente usando ese cursor
- **Entonces** el BFF reenvía el cursor al servicio dueño sin alterar el orden recibido
- **Y** el frontend agrega los resultados sin duplicar elementos ya presentados
- **Y** cuando `nextCursor` es `null`, no ofrece una página adicional

### Escenario 09: Rendimiento bajo carga acordada

- **Dado** un entorno de rendimiento con 300 sesiones concurrentes sostenidas durante 10 minutos
- **Cuando** se miden por separado las consultas de listado y detalle en servidor
- **Entonces** al menos 95% de cada tipo de consulta completa en menos de 1 segundo
- **Y** la medición excluye el tiempo de interacción del cliente y se correlaciona entre BFF y servicio dueño

## 5. Preguntas y decisiones pendientes

| Pregunta/decisión | Responsable sugerido | Fecha/estado |
|---|---|---|
| Aprobar y publicar los esquemas OpenAPI, nombres de campos, rutas y códigos funcionales propuestos en esta HDU. | Arquitectura / dueños de BFF y servicio | Pendiente antes de desarrollo |
| Confirmar autorización de titularidad y catálogo de estados/modalidades admitidos por el servicio dueño. | Negocio de Inversiones / Seguridad | Pendiente antes de desarrollo |
| Confirmar carga, región, ventanas de medición y umbral de rendimiento propuesto. | Plataforma / Operaciones | Pendiente antes de desarrollo |
| Confirmar reglas de enmascaramiento y política de no caché para datos de inversión. | Seguridad / Privacidad | Pendiente antes de desarrollo |

