# HDU-006 — Realizar transferencia desde Banca Personas

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Alta · **Versión:** 1.0  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado  
**Responsable de negocio:** Product Owner Transferencias Personas  
**Componentes involucrados:** `fe-mf-transferencias` (Frontend Angular), `bff-transferencias-personas` (BFF), `ms-transferencias/v1.0`, `ms-cuentas/v1.0`, `ms-destinatarios-pago/v1.0` (Microservicios de negocio)  
**Referencias:** `base_conocimiento/01_plantilla_estandar_hdu.md`, `base_conocimiento/02_definition_of_ready.md`, `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, `base_conocimiento/04_estandares_no_funcionales.md`

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente necesita transferir fondos desde una cuenta propia elegible a un destinatario previamente registrado. Esta HDU cubre la consulta de cuentas y destinatarios disponibles, ingreso y revisión de la transferencia, desafío de seguridad, confirmación y consulta del resultado. Solo se consideran transferencias en pesos chilenos a destinatarios inscritos y activos; no cubre pagos de cuentas, transferencias internacionales ni inscripción de nuevos destinatarios.

El frontend presenta y valida el flujo, pero la autorización y las reglas monetarias se verifican en el servidor. `bff-transferencias-personas` compone la información de cuentas y destinatarios mediante los microservicios dueños y envía la orden a `ms-transferencias`. El servicio de transferencias registra el resultado autoritativo de la operación.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas,  
> **Quiero** transferir pesos chilenos desde una cuenta propia a un destinatario activo que ya tengo inscrito,  
> **Para** enviarle fondos y confirmar el resultado de la operación.

## 3. Reglas de negocio y restricciones operativas

1. El cliente solo puede operar sobre cuentas propias, activas y habilitadas para transferir.
2. El destinatario debe estar inscrito, activo y asociado al cliente autenticado.
3. El monto se expresa como entero en CLP y debe ser mayor que cero. No se permiten decimales ni valores negativos.
4. El servidor valida que el saldo disponible cubra el monto y que este no exceda el límite diario remanente devuelto por `ms-cuentas` para esa cuenta. El frontend puede mostrar las reglas, pero no determina su cumplimiento.
5. Cada transferencia requiere completar el desafío de seguridad reforzada configurado para la operación. El desafío se valida en servidor y el resultado no se puede falsificar desde el frontend.
6. La solicitud lleva `Idempotency-Key`. Repetir la misma clave para la misma operación devuelve el resultado original y no genera un segundo débito. Reutilizar la clave con un payload diferente responde `409 Conflict`.
7. Una transferencia aceptada se registra con estado `COMPLETED` y un `transferId`. La respuesta y la consulta posterior usan ese estado como resultado autoritativo.
8. El recibo muestra cuentas y destinatario enmascarados; logs y métricas usan correlación y no incluyen credenciales ni referencias completas.
9. En el entorno de rendimiento, con 500 sesiones concurrentes sostenidas durante 15 minutos, al menos 95% de las solicitudes de datos iniciales del formulario responden en menos de 800 ms y al menos 95% de las confirmaciones responden en menos de 3 segundos, sin contar el tiempo que toma al cliente completar el desafío.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Cargar datos iniciales del formulario

- **Dado** que el cliente tiene una sesión válida
- **Cuando** el frontend solicita `GET /personas/transferencias/datos-iniciales` a `bff-transferencias-personas`
- **Y** el BFF obtiene cuentas propias elegibles desde `ms-cuentas` y destinatarios activos desde `ms-destinatarios-pago`
- **Entonces** responde `200 OK` con las listas de cuentas y destinatarios con identificadores, nombres/alias, saldos permitidos para mostrar y referencias enmascaradas según contrato
- **Y** el frontend presenta el formulario responsivo sin datos de otros clientes

### Escenario 02: Revisar y confirmar transferencia válida

- **Dado** que el cliente seleccionó una cuenta propia elegible, un destinatario inscrito activo y un monto entero válido
- **Y** el monto no excede el saldo disponible ni el límite diario remanente informado por los servicios
- **Cuando** el cliente solicita revisar la transferencia
- **Entonces** el frontend muestra cuenta de origen enmascarada, destinatario, monto, moneda, comisión informada por el servicio si corresponde y total a debitar
- **Y** esos valores se obtienen de la respuesta del BFF y no se modifican localmente después de la validación

### Escenario 03: Ejecutar transferencia después del desafío

- **Dado** que el cliente confirmó el resumen y completó el desafío de seguridad reforzada
- **Cuando** el frontend envía `POST /personas/transferencias` al BFF con `cuentaOrigenId`, `destinatarioId`, `monto`, `moneda: "CLP"`, `challengeToken` e `Idempotency-Key`
- **Y** el BFF envía la operación a `POST /v1/transferencias` de `ms-transferencias`
- **Entonces** `ms-transferencias` vuelve a validar propiedad, elegibilidad, saldo, límite y desafío antes de registrar el débito
- **Y** el BFF responde `201 Created` con `transferId`, estado `COMPLETED`, monto, moneda, fecha/hora y referencias enmascaradas
- **Y** el frontend presenta el comprobante con esos datos y permite consultar el resultado por `GET /personas/transferencias/{transferId}`

### Escenario 04: Monto inválido, saldo insuficiente o límite excedido

- **Dado** que el monto es cero, negativo, decimal, supera el saldo disponible o excede el límite diario remanente
- **Cuando** el cliente revisa o confirma la transferencia
- **Entonces** el servidor responde `422 Unprocessable Entity` con un código específico: `INVALID_AMOUNT`, `INSUFFICIENT_BALANCE` o `DAILY_LIMIT_EXCEEDED`
- **Y** no se registra transferencia ni débito
- **Y** el frontend presenta el mensaje correspondiente y mantiene el formulario para corregirlo

### Escenario 05: Desafío de seguridad no válido

- **Dado** que el desafío no se completó, venció o fue rechazado
- **Cuando** el cliente confirma la transferencia
- **Entonces** el servidor responde `403 Forbidden` con código `SECURITY_CHALLENGE_FAILED`
- **Y** no se registra la transferencia ni se debita la cuenta
- **Y** el frontend ofrece volver a iniciar el desafío según el flujo de seguridad vigente

### Escenario 06: Evitar una transferencia duplicada

- **Dado** que una solicitud con una `Idempotency-Key` ya se procesó satisfactoriamente
- **Cuando** el cliente reintenta exactamente el mismo payload con esa clave
- **Entonces** el BFF devuelve el `transferId` y resultado originales
- **Y** no crea un nuevo débito ni una nueva transferencia
- **Y** si la clave se reutiliza con un payload distinto, responde `409 Conflict` y código `IDEMPOTENCY_KEY_REUSED`

### Escenario 07: Sesión inválida o servicio indisponible

- **Dado** que la sesión no es válida o que un servicio requerido está indisponible
- **Cuando** se carga o confirma el flujo
- **Entonces** el BFF responde `401 Unauthorized` para sesión inválida o `503 Service Unavailable` con código `TRANSFER_SERVICE_UNAVAILABLE` para indisponibilidad
- **Y** no informa una transferencia como completada sin confirmación de `ms-transferencias`
- **Y** el frontend muestra una acción comprensible y no pierde la posibilidad de consultar una solicitud cuyo resultado aún no esté confirmado

### Escenario 08: Cumplir objetivo de rendimiento

- **Dado** el entorno de rendimiento con 500 sesiones concurrentes sostenidas durante 15 minutos
- **Cuando** se miden por separado las solicitudes de datos iniciales y confirmaciones con un desafío ya resuelto
- **Entonces** al menos 95% de respuestas de datos iniciales completan en menos de 800 ms
- **Y** al menos 95% de confirmaciones completan en menos de 3 segundos
- **Y** los resultados se calculan con tiempos del servidor correlacionados y no incluyen el tiempo de interacción del cliente

## 5. Preguntas y decisiones pendientes

No hay decisiones funcionales pendientes para el alcance descrito. Los valores de saldo, límite remanente y comisión provienen de servicios dueños; no se fijan montos globales en esta historia.