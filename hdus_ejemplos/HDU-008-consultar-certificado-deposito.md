# HDU-008 — Consultar el vencimiento de un depósito a plazo

**Estado de preparación:** Preparada para revisión de riesgo y refinamiento; las decisiones de integración de la sección 5 deben resolverse según su impacto acordado · **Prioridad:** Media · **Versión:** 1.5 · **Fecha:** 2026-12-22  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado titular de un depósito a plazo  
**Responsable de negocio:** Product Owner Ahorro e Inversiones Personas  
**Componentes involucrados:** `fe-mf-inversiones-personas` (frontend), `bff-inversiones-personas` (BFF), `ms-depositos-plazo` (microservicio dueño del depósito)  
**Referencias:** `base_conocimiento/01_plantilla_estandar_hdu.md`, `base_conocimiento/02_definition_of_ready.md`, `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, `base_conocimiento/04_estandares_no_funcionales.md`. No se adjuntó contrato OpenAPI, matriz de autorización ni política de protección aprobados. Las rutas y esquemas de esta HDU son una propuesta de trabajo, no evidencia de contratos vigentes. Producto y Seguridad/Negocio deben valorar las decisiones pendientes y determinar qué debe resolverse antes de refinar, estimar o desarrollar.

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente necesita conocer la fecha de vencimiento y las condiciones de renovación de su depósito a plazo sin contactar a una sucursal. Hoy debe buscar esa información entre sus productos o solicitarla a un ejecutivo. La experiencia permitirá consultar un depósito propio y presentar los datos vigentes informados por el servicio dueño, para que el cliente pueda planificar el uso de sus fondos.

El frontend muestra el estado, la fecha de vencimiento y la modalidad recibidos del BFF. El BFF obtiene la identidad del contexto autenticado de servidor y consulta al servicio dueño; no acepta del cliente una identidad o titularidad para autorizar la consulta. `ms-depositos-plazo` es la fuente autoritativa del estado, fecha y modalidad, y debe limitar la respuesta a depósitos asociados a la identidad autenticada. La historia no presenta capital ni cuenta de abono. El frontend no calcula ni modifica datos y no ejecuta movimientos de fondos.

**Incluye:** listado paginado de depósitos propios activos y vencidos, consulta del detalle de un depósito y presentación de sus condiciones de vencimiento/renovación.  
**No incluye:** contratar, renovar, cancelar o rescatar depósitos; modificar instrucciones; mostrar productos de terceros; proyecciones de rentabilidad o asesoría de inversión.  
**Dependencias:** sesión autenticada y disponibilidad del servicio dueño. La regla funcional de acceso de esta historia limita la consulta a depósitos que el servicio dueño asocie a la identidad autenticada; el contrato debe hacer verificable esa restricción. Se requiere cotejar los estados y modalidades con el catálogo oficial y formalizar las interfaces. No se exponen capital ni cuentas, por lo que esos campos quedan fuera del alcance.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas titular de uno o más depósitos a plazo,  
> **Quiero** consultar el estado, vencimiento y modalidad de renovación de mis depósitos,  
> **Para** planificar cuándo estarán disponibles mis fondos y qué instrucción de vencimiento tienen registrada.

## 3. Reglas de negocio y restricciones operativas

1. El BFF obtiene la identidad del contexto de sesión validado en servidor; no usa identidad, clienteId ni titularidad enviados en parámetros o cuerpo por el navegador. El servicio dueño recibe la identidad autenticada mediante el mecanismo que establezca el contrato aprobado y solo devuelve depósitos asociados a ella. Si no puede verificar la asociación, no devuelve datos del depósito. El mecanismo de propagación sigue pendiente de contrato; la regla funcional de acceso descrita aquí es requisito de la historia.
2. El servicio dueño es fuente autoritativa de estado, fecha de vencimiento y modalidad de renovación. El BFF conserva esos valores y el frontend no recalcula ni modifica datos. Capital y cuenta de abono están fuera del alcance y no se devuelven.
3. El alcance funcional incluye los depósitos asociados a la identidad autenticada que estén vigentes o vencidos y excluye cancelados y productos ajenos. `ACTIVE` y `MATURED` son valores de contrato propuestos, pendientes de cotejo con el catálogo oficial. Para detalle inexistente o no asociado al usuario, el BFF devuelve el mismo `404 NOT_FOUND` y código `DEPOSIT_NOT_FOUND`, sin revelar cuál condición ocurrió.
4. La modalidad de vencimiento se muestra como `PAYOUT_TO_ACCOUNT` (abono a cuenta) o `RENEW_PRINCIPAL` (renovación de capital), sin exponer cuenta ni monto. Estos valores son propuestos y deben cotejarse con el catálogo oficial. Si llega un valor no reconocido, se muestra “Instrucción no disponible” y no se infiere una instrucción. Un valor desconocido es una cadena no vacía con formato válido que no pertenece al catálogo reconocido. Un valor ausente, nulo cuando es obligatorio, de tipo incorrecto o incompatible con las reglas del contrato es inválido y se trata según la regla 11.
5. La consulta es de solo lectura. La respuesta contiene solo identificador del depósito, estado, fecha de vencimiento y modalidad; no incluye capital, cuenta de abono ni datos de otros titulares. La consulta no realiza una operación financiera. La aplicabilidad de un desafío reforzado no se presupone y queda en decisión de Seguridad/Negocio.
6. **Contrato propuesto de lectura:** `GET /personas/depositos-plazo?cursor={cursor}&limit={limit}` en el BFF devuelve `200 OK` con `items`, `nextCursor` y `limit`. Cada elemento contiene `depositoId`, `estado`, `fechaVencimiento` y `modalidadVencimiento`.
7. **Contrato propuesto de detalle:** `GET /personas/depositos-plazo/{depositoId}` en el BFF devuelve `200 OK` con `depositoId`, `estado`, `fechaVencimiento` y `modalidadVencimiento`. El BFF obtiene los campos de `GET /v1/depositos-plazo` y `GET /v1/depositos-plazo/{depositoId}` de `ms-depositos-plazo`; los esquemas y permisos se formalizan en el contrato de API asociado antes de desarrollo.
8. Las rutas de BFF propuestas responden `401 Unauthorized` para sesión ausente o vencida, `503 Service Unavailable` cuando la dependencia no puede atender la consulta, y `400 Bad Request` cuando `limit` no es entero entre 1 y 50. Las respuestas de error incluyen código funcional y `correlationId`, nunca datos financieros parciales.
9. Estas respuestas no se almacenan en caché en CDN, Gateway, BFF ni navegador; el contrato debe especificar los encabezados que hacen cumplir esta regla. Los logs guardan solo resultado y correlación, sin datos de depósitos, identificadores de cliente ni credenciales.
10. La respuesta ante indisponibilidad se verifica con el escenario 07. Los objetivos cuantificados de rendimiento y resiliencia requieren que Plataforma/Operaciones apruebe carga, región, ventana, punto de medición, objetivo, timeout y reintentos. Producto acordará el hito de resolución según el impacto antes de comprometer objetivos operativos.
11. El contrato aprobado debe definir si `estado`, `fechaVencimiento` y `modalidadVencimiento` son obligatorios para cada producto devuelto. Si un campo declarado obligatorio está ausente, tiene tipo o formato inválido o contradice el estado, el BFF no presenta un detalle parcial ni inventa un valor; responde `502 Bad Gateway` con código `DEPENDENCY_RESPONSE_INVALID` y `correlationId`. El frontend informa que el detalle no está disponible e invita a reintentar.
12. Una lista sin depósitos se representa con `items: []` y `nextCursor: null`; el frontend muestra un estado vacío informativo y no presenta acción de página siguiente. Esta representación forma parte del contrato propuesto y requiere ratificación en el contrato aprobado.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Consultar depósitos propios

- **Dado** que el cliente tiene una sesión válida y es titular autorizado de un depósito vigente y uno vencido, además de un depósito cancelado
- **Cuando** el frontend invoca `GET /personas/depositos-plazo?cursor=&limit=20` al BFF
- **Y** el BFF consulta `GET /v1/depositos-plazo` en `ms-depositos-plazo` con la identidad autenticada
- **Entonces** el BFF responde `200 OK` según el esquema propuesto, con los dos depósitos incluidos y sus campos autoritativos; excluye el cancelado
- **Y** el frontend muestra cada depósito con la etiqueta “Vigente” o “Vencido”, su fecha de vencimiento y su modalidad, según los valores recibidos
- **Y** el resultado no incluye depósitos de otro titular ni campos fuera del alcance, como capital o cuenta de abono

### Escenario 02: Listado sin depósitos

- **Dado** que la consulta autorizada no encuentra depósitos que cumplan los estados incluidos
- **Cuando** el BFF consulta la primera página
- **Entonces** responde `200 OK` con `items: []` y `nextCursor: null`, según el contrato propuesto
- **Y** el frontend muestra “No tienes depósitos para consultar” y no muestra filas
- **Y** no presenta error ni ofrece cargar una página siguiente
### Escenario 03: Consultar detalle de un depósito propio

- **Dado** que el cliente tiene una sesión válida y un depósito propio visible
- **Cuando** invoca `GET /personas/depositos-plazo/{depositoId}`
- **Y** el BFF valida titularidad y obtiene el detalle desde `ms-depositos-plazo`
- **Entonces** responde `200 OK` con los campos definidos en el contrato propuesto
- **Y** presenta únicamente estado, vencimiento y modalidad, sin capital ni cuenta de abono
- **Y** la pantalla identifica el estado y la fecha de vencimiento recibidos del servicio dueño

### Escenario 04: Identificador inexistente o ajeno

- **Dado** que el identificador no existe o corresponde a un depósito no visible para la identidad autenticada
- **Cuando** el cliente solicita el detalle
- **Entonces** el BFF responde `404 Not Found` con código `DEPOSIT_NOT_FOUND`
- **Y** la respuesta no distingue entre producto inexistente y producto ajeno
- **Y** no revela campos financieros ni altera el depósito

### Escenario 05: Sesión ausente o vencida

- **Dado** que no existe sesión autenticada vigente
- **Cuando** el frontend solicita el listado o detalle
- **Entonces** el BFF responde `401 Unauthorized` según el contrato propuesto
- **Y** no consulta `ms-depositos-plazo` ni entrega información financiera
- **Y** el frontend informa que debe iniciar sesión nuevamente

### Escenario 06: Parámetro de paginación inválido

- **Dado** que el cliente está autenticado
- **Cuando** solicita el listado con `limit=0`, `limit=51` o un valor no entero
- **Entonces** el BFF responde `400 Bad Request` con código `INVALID_PAGE_SIZE`
- **Y** no consulta el servicio dueño
- **Y** el frontend conserva la pantalla, muestra “No se pudo cargar la página” y permite volver a la primera página con el límite predeterminado de 20

### Escenario 07: Servicio dueño no disponible o timeout

- **Dado** que `ms-depositos-plazo` está indisponible o supera el timeout configurado
- **Cuando** el BFF consulta listado o detalle
- **Entonces** responde `503 Service Unavailable` con `DEPENDENCY_UNAVAILABLE` y `correlationId`
- **Y** no presenta datos almacenados como si fueran actuales ni una respuesta parcial
- **Y** el frontend muestra “Consulta no disponible” con la acción “Reintentar” para repetir la solicitud; al recibir una respuesta válida reemplaza el mensaje por los resultados o el estado vacío

### Escenario 08: Modalidad de renovación desconocida

- **Dado** que el servicio dueño devuelve un valor de modalidad no incluido en el contrato
- **Cuando** se presenta el depósito
- **Entonces** el valor es una cadena no vacía de formato válido que no figura en el catálogo reconocido, y el BFF conserva el estado y los demás campos incluidos en el alcance
- **Y** el frontend muestra “Instrucción no disponible”
- **Y** no interpreta el valor desconocido como abono ni como renovación

### Escenario 09: Paginación y elementos repetidos

- **Dado** que el servicio dueño devuelve la primera página ordenada ascendentemente por `depositoId` y un cursor opaco que representa el corte de lectura y la última clave entregada
- **Cuando** el cliente solicita la página siguiente con ese cursor y el conjunto cambia entre solicitudes
- **Entonces** el servicio mantiene el corte de lectura inicial: depósitos añadidos después no aparecen y depósitos eliminados después se omiten sin reintroducirse. El corte fija la pertenencia inicial y el orden; una eliminación posterior reduce las filas disponibles
- **Y** el cursor es opaco para el frontend y el BFF lo reenvía sin modificar
- **Y** el frontend compara `depositoId` y conserva una sola entrada si la respuesta repite un elemento
- **Y** cuando `nextCursor` es `null`, no ofrece una página adicional

### Escenario 10: Campo obligatorio ausente o inválido

- **Dado** que el servicio dueño devuelve un campo requerido ausente, inválido o inconsistente con el estado
- **Cuando** el BFF adapta la respuesta
- **Entonces** no presenta datos financieros parciales ni sustituye el campo con un valor inferido
- **Y** responde `502 Bad Gateway` con código `DEPENDENCY_RESPONSE_INVALID` y `correlationId`
- **Y** el frontend muestra “Detalle no disponible” con la acción “Reintentar”; al recibir un detalle válido reemplaza el mensaje por sus campos


### Escenario 11: Cursor inválido o vencido

- **Dado** que el cliente tiene una sesión válida y dispone de un cursor inválido o vencido
- **Cuando** solicita la página siguiente con ese cursor
- **Entonces** el BFF responde `400 Bad Request` con código propuesto `INVALID_CURSOR` y `correlationId`
- **Y** el frontend muestra “La página venció. Vuelve al inicio” con la acción “Volver al inicio”
- **Y** al seleccionar la acción solicita la primera página sin cursor y reemplaza la lista anterior

### Escenario 12: Modalidad con formato inválido

- **Dado** que el contrato declara obligatoria la modalidad y el servicio devuelve un valor nulo, vacío o de tipo incorrecto
- **Cuando** el BFF adapta la respuesta
- **Entonces** responde `502 Bad Gateway` con `DEPENDENCY_RESPONSE_INVALID` y `correlationId`
- **Y** el frontend muestra “Detalle no disponible” y ofrece “Reintentar” sin presentar una modalidad inferida

### Escenario 13: Continuar después de una página válida

- **Dado** que la página visible contiene depósitos y `nextCursor` no es nulo
- **Cuando** el cliente selecciona “Cargar más”
- **Entonces** el frontend solicita el cursor recibido y agrega los depósitos nuevos sin duplicar identificadores
- **Y** si la solicitud falla conserva las filas visibles y muestra “No se pudo cargar la página” con “Reintentar”
- **Y** si la respuesta contiene `nextCursor: null` oculta “Cargar más”
## 5. Preguntas y decisiones pendientes

Conforme a `base_conocimiento/02_definition_of_ready.md` v1.1, la falta de contratos o políticas no bloquea automáticamente la HDU. Producto y Seguridad/Negocio deben registrar y valorar los riesgos, y decidir el hito de resolución. El requisito funcional de acceso de esta HDU sí queda definido: el servicio dueño limita resultados a la identidad autenticada; el mecanismo técnico de propagación requiere formalización.

| Decisión pendiente | Responsable sugerido | Riesgo/impacto a valorar | Estado |
|---|---|---|---|
| Publicar contrato OpenAPI versionado de BFF y servicio, con rutas, esquemas, errores, propagación de identidad, compatibilidad y semántica de cursor/orden propuesta en el escenario 09. | Arquitectura / dueños de BFF y servicio | La integración y sus pruebas no pueden verificarse contra una interfaz vigente. | Sin contrato aportado; Producto/Arquitectura decide el hito de resolución. |
| Cotejar el catálogo oficial de estados/modalidades y decidir si el flujo de consulta requiere desafío reforzado. La regla funcional definida aquí limita resultados a depósitos asociados por el servicio dueño a la identidad autenticada. | Negocio de Inversiones / Seguridad / dueño del servicio | Puede afectar la verificación de autorización y el comportamiento de los escenarios 01, 03 y 04. | La regla funcional está en esta HDU; falta formalizar el mecanismo de identidad en contrato y cotejar catálogo. Producto/Seguridad deciden el hito según el riesgo. |
| Confirmar los encabezados y controles técnicos que implementan la regla de no caché de respuestas en CDN, Gateway, BFF y navegador. | Seguridad / Privacidad / Plataforma | Puede afectar la vigencia de los datos; el alcance ya excluye capital y cuenta de abono. | Requisito de no caché definido en regla 9; Plataforma/Seguridad especifican su implementación. |
| Definir carga, región, ventana, punto de medición, objetivo, timeout y reintentos para un compromiso operativo verificable. | Plataforma / Operaciones | El rendimiento y resiliencia no tienen umbrales cuantificados para planificación. | Pendiente; no forma parte de los criterios funcionales obligatorios actuales. |





