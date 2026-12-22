# HDU-007 — Pagar la próxima cuota de un crédito hipotecario

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Alta · **Versión:** 1.0  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado titular de un crédito hipotecario  
**Responsable de negocio:** Product Owner Créditos Personas  
**Componentes involucrados:** `fe-mf-creditos-personas` (Frontend Angular), `bff-creditos-personas` (BFF), `ms-creditos-hipotecarios/v1.0`, `ms-cuentas/v1.0`, `ms-pagos/v1.0` (Microservicios de negocio)  
**Referencias:** `base_conocimiento/01_plantilla_estandar_hdu.md`, `base_conocimiento/02_definition_of_ready.md`, `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, `base_conocimiento/04_estandares_no_funcionales.md`

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente titular necesita pagar la próxima cuota vigente de su crédito hipotecario desde Banca Personas. La cuota, fecha de vencimiento y monto total a pagar se obtienen del sistema dueño del crédito. El cliente elige una cuenta propia habilitada para cargo y confirma el pago después de completar el desafío de seguridad requerido.

El microfrontend muestra detalle, selección de cuenta, resumen y resultado. `bff-creditos-personas` consulta el crédito y sus cuotas, valida el contexto del titular, obtiene las cuentas habilitadas y orquesta el pago con `ms-pagos`. La instrucción financiera y el estado de pago se confirman desde el servicio dueño; el frontend no calcula ni decide el monto.

**Incluye:** consulta de la próxima cuota pendiente, pago por el monto total informado, selección de cuenta propia, confirmación y comprobante.  
**No incluye:** pagos parciales, prepago, pago de cuotas vencidas, renegociación, cambios al calendario ni pago por terceros.  
**Dependencias:** crédito hipotecario activo del cliente, cuota próxima pendiente, cuenta propia elegible y disponibilidad del servicio de pagos.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas titular de un crédito hipotecario,  
> **Quiero** pagar la próxima cuota pendiente desde una cuenta propia,  
> **Para** mantener al día el pago de mi crédito.

## 3. Reglas de negocio y restricciones operativas

1. El cliente solo puede consultar y pagar créditos donde figure como titular autorizado.
2. El alcance admite créditos hipotecarios activos con una próxima cuota pendiente y no vencida. Si el crédito tiene cuotas vencidas, el flujo informa la condición y no ejecuta este pago.
3. El monto y vencimiento vienen de `ms-creditos-hipotecarios`. El pago es por el monto total de la cuota; el cliente no puede editarlo.
4. La cuenta de cargo debe pertenecer al cliente, estar activa y estar habilitada para pagos. El saldo disponible debe cubrir el monto total al momento de ejecutar la operación.
5. Cada pago requiere el desafío de seguridad reforzada configurado para la operación. El servidor verifica el desafío y vuelve a validar crédito, cuota y cuenta antes de debitar.
6. La solicitud usa `Idempotency-Key` asociada a crédito y número de cuota. Un reintento igual devuelve el resultado original; no se puede debitar dos veces la misma cuota.
   La clave se conserva durante la conciliación para consultar el estado de una operación cuyo resultado no haya quedado confirmado.
   `COMPLETED` es el único estado que confirma el débito y el pago. `NOT_APPLIED` confirma que no existe ninguna aplicación ni operación pendiente para esa clave y permite descartar el resultado incierto y reintentar con el mismo payload y clave.
   `IN_PROGRESS` significa que la operación está en curso y no permite descartar ni reintentar el cargo. `UNKNOWN` significa que el estado no pudo confirmarse por una falla parcial o timeout y tampoco permite descartar ni reintentar hasta obtener un estado definitivo.
7. El pago aceptado devuelve estado `COMPLETED`, identificador de pago, crédito enmascarado, número de cuota, monto, moneda y fecha/hora. No se incluyen credenciales ni datos financieros de otros clientes.
8. El BFF y los servicios registran identificador de correlación, resultado y referencias técnicas necesarias, sin incluir secretos o datos personales innecesarios en logs.
9. En el entorno de rendimiento, con 500 sesiones concurrentes sostenidas durante 15 minutos, al menos 95% de las consultas de crédito/cuota responden en menos de 800 ms y al menos 95% de las confirmaciones responden en menos de 3 segundos, sin contar el tiempo que toma al cliente completar el desafío.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Consultar crédito y próxima cuota

- **Dado** que el cliente tiene sesión válida y es titular autorizado de un crédito hipotecario activo
- **Cuando** el frontend solicita `GET /personas/creditos-hipotecarios/{creditoId}/proxima-cuota` al BFF
- **Y** el BFF consulta `GET /v1/creditos/{creditoId}/cuotas/proxima` en `ms-creditos-hipotecarios`
- **Entonces** el BFF responde `200 OK` con crédito enmascarado, `cuotaId`, número de cuota, fecha de vencimiento, monto total y moneda
- **Y** el monto y vencimiento corresponden a la respuesta del servicio de crédito
- **Y** el frontend presenta el resumen y permite elegir una cuenta propia habilitada

### Escenario 02: No hay cuota pagable en el alcance

- **Dado** que el crédito no está activo, ya no tiene cuota pendiente o tiene cuotas vencidas
- **Cuando** el cliente consulta la próxima cuota
- **Entonces** el BFF responde `200 OK` con código funcional `NO_PAYABLE_INSTALLMENT`, `PAST_DUE_INSTALLMENT` o `LOAN_NOT_ACTIVE`, según corresponda
- **Y** el frontend informa el estado y no muestra una acción de pago habilitada
- **Y** no se crea una orden de pago

### Escenario 03: Pagar el total de la próxima cuota

- **Dado** que la próxima cuota está pendiente y no vencida
- **Y** el cliente seleccionó una cuenta propia activa con saldo disponible suficiente
- **Y** completó el desafío de seguridad reforzada
- **Cuando** confirma el pago y el frontend envía `POST /personas/creditos-hipotecarios/{creditoId}/pagos-cuota` con `cuotaId`, `cuentaCargoId`, `challengeToken` e `Idempotency-Key`
- **Y** el BFF envía el comando a `POST /v1/pagos-cuota` en `ms-pagos`, con el monto autoritativo de `ms-creditos-hipotecarios`
- **Entonces** los servicios vuelven a validar titularidad, estado de cuota, elegibilidad de la cuenta y saldo disponible
- **Y** al completar el pago, el BFF responde `201 Created` con `pagoId`, estado `COMPLETED`, `cuotaId`, monto, moneda y fecha/hora
- **Y** el frontend presenta un comprobante con el resultado y referencias enmascaradas
- **Y** una consulta posterior confirma la cuota como pagada

### Escenario 04: Saldo insuficiente o cuenta no elegible

- **Dado** que el saldo disponible no cubre el total de la cuota o que la cuenta está inactiva/no habilitada
- **Cuando** el cliente intenta confirmar el pago
- **Entonces** el servicio responde `422 Unprocessable Entity` con `INSUFFICIENT_BALANCE` o `ACCOUNT_NOT_ELIGIBLE`
- **Y** no se debita la cuenta ni se registra la cuota como pagada
- **Y** el frontend muestra el motivo y permite seleccionar otra cuenta elegible, cuando exista

### Escenario 05: Cuota pagada o cambiada antes de confirmar

- **Dado** que la cuota fue pagada o su estado cambió después de mostrar el resumen
- **Cuando** el cliente intenta confirmar
- **Entonces** `ms-pagos` vuelve a consultar el estado con `ms-creditos-hipotecarios` antes de debitar
- **Y** responde `409 Conflict` con código `INSTALLMENT_STATE_CHANGED`
- **Y** no realiza el cargo
- **Y** el frontend actualiza el estado y solicita al cliente volver a revisar la información

### Escenario 06: Reintento sin doble cargo

- **Dado** que un pago con determinada `Idempotency-Key` ya fue completado
- **Cuando** el cliente reintenta la misma solicitud con igual payload y clave
- **Entonces** el BFF devuelve el mismo `pagoId` y resultado `COMPLETED`
- **Y** no se genera un segundo cargo
- **Y** una clave reutilizada con payload distinto responde `409 Conflict` con código `IDEMPOTENCY_KEY_REUSED`

### Escenario 07: Sesión, titularidad o desafío inválido

- **Dado** que la sesión es inválida, el cliente no es titular autorizado o el desafío reforzado falla
- **Cuando** consulta o confirma el pago
- **Entonces** el BFF responde `401 Unauthorized`, `403 Forbidden` o `403 Forbidden` con código `SECURITY_CHALLENGE_FAILED`, respectivamente
- **Y** no entrega información del crédito a un usuario no autorizado ni ejecuta el pago
- **Y** el frontend muestra el siguiente paso de autenticación o el rechazo correspondiente

### Escenario 08: Dependencia de pagos no disponible

- **Dado** que `ms-pagos` no está disponible o vence el timeout después de que el cliente confirmó el pago
- **Y** la solicitud conserva la misma `Idempotency-Key` usada en la confirmación
- **Cuando** la confirmación inicial no recibe una respuesta confirmada
- **Entonces** el BFF responde `503 Service Unavailable` con código `PAYMENT_SERVICE_UNAVAILABLE`, la misma `Idempotency-Key` y un identificador de correlación
- **Y** no informa el pago como exitoso ni permite un reintento del cargo sin verificar primero su estado
- **Y** el frontend conserva la operación pendiente y ofrece únicamente la acción “Verificar estado”
- **Cuando** el frontend ejecuta la acción contra `GET /personas/creditos-hipotecarios/{creditoId}/pagos-cuota/estado` con `cuotaId`, `cuentaCargoId` e `Idempotency-Key`
- **Y** el BFF consulta `ms-pagos` usando la misma clave para obtener el estado autoritativo
- **Entonces**, si `ms-pagos` devuelve `COMPLETED`, el BFF responde `200 OK` con `pagoId`, estado `COMPLETED` y comprobante; el frontend muestra el pago como exitoso y no ofrece volver a intentarlo
- **O**, si `ms-pagos` confirma de forma autoritativa que no existe pago aplicado ni operación pendiente para esa clave, el BFF responde `200 OK` con estado `NOT_APPLIED`; el frontend permite descartar el resultado incierto y reintentar el mismo payload conservando la clave
- **O**, si `ms-pagos` devuelve `IN_PROGRESS`, el BFF responde `202 Accepted` con ese estado; el frontend conserva la operación pendiente, no permite reintentar ni descartar la operación y permite volver a verificar después
- **O**, si el estado no puede confirmarse por una falla parcial o timeout al consultar `ms-pagos`, el BFF responde `202 Accepted` con estado `UNKNOWN`; el frontend indica que el resultado aún no está confirmado y permite volver a verificar sin crear una nueva operación
- **Y** una operación solo pasa a `NOT_APPLIED` después de la confirmación autoritativa anterior y nunca por simple vencimiento del timeout o ausencia temporal de respuesta
- **Y** ante cualquier respuesta `UNKNOWN`, el frontend no afirma que el pago fue exitoso ni rechazado y no muestra una segunda clave de idempotencia

### Escenario 09: Cumplir objetivo de rendimiento

- **Dado** el entorno de rendimiento con 500 sesiones concurrentes sostenidas durante 15 minutos
- **Cuando** se miden por separado la consulta de crédito/cuota y la confirmación de pago con desafío ya resuelto
- **Entonces** al menos 95% de las consultas completan en menos de 800 ms
- **Y** al menos 95% de las confirmaciones completan en menos de 3 segundos
- **Y** las mediciones usan tiempos de servidor correlacionados y no incluyen la interacción del cliente

## 5. Preguntas y decisiones pendientes

No hay decisiones funcionales pendientes para este alcance. Montos, vencimientos y estados del crédito son autoritativos en `ms-creditos-hipotecarios`; elegibilidad de cuenta y saldo son autoritativos en `ms-cuentas`; ejecución y resultado del cargo son autoritativos en `ms-pagos`.