# HDU-003 — Bloquear y reactivar clave MultiPass

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Alta  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado  
**Componentes involucrados:** `fe-mf-seguridad` (Frontend), `bff-personas` (BFF), `ms-credenciales/v1.0` (Microservicio de negocio)

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente necesita bloquear una clave MultiPass cuando sospecha que está comprometida y reactivarla cuando recupera el control de su mecanismo de seguridad. Esta HDU cubre el bloqueo y la reactivación de una clave ya enrolada; no cubre enrolamiento inicial, cambio del dispositivo enrolado ni recuperación de identidad.

El microfrontend presenta el estado de la clave y confirma la acción. El BFF valida sesión y contexto del cliente; `ms-credenciales` valida la autorización reforzada definida por la política de seguridad del flujo y cambia el estado de la credencial.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas con MultiPass enrolado,  
> **Quiero** bloquear o reactivar mi clave MultiPass,  
> **Para** proteger el acceso y recuperar su uso cuando corresponda.

## 3. Reglas de negocio y restricciones operativas

1. Solo puede modificarse la credencial MultiPass asociada al cliente autenticado.
2. Antes de cada cambio, el cliente debe completar el desafío de seguridad reforzada configurado para esta operación. El desafío se verifica en servidor y el frontend no puede declararlo exitoso por sí mismo.
3. El bloqueo cambia el estado de la credencial a `BLOCKED`; la reactivación cambia el estado a `ACTIVE` únicamente si el desafío fue validado.
4. Una credencial ya bloqueada no genera un segundo cambio al volver a solicitar bloqueo; una credencial activa no genera cambio al volver a solicitar reactivación.
5. La operación registra fecha/hora, tipo de acción y resultado en la auditoría de seguridad. No registra ni devuelve secretos de autenticación.
6. Un error o rechazo no cambia el estado vigente.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Consultar estado actual

- **Dado** que el cliente tiene sesión válida
- **Cuando** el frontend consulta `GET /personas/seguridad/multipass` en `bff-personas`
- **Entonces** el BFF responde `200 OK` con el estado (`ACTIVE` o `BLOCKED`) y la fecha de última modificación
- **Y** no incluye secretos, códigos ni material de autenticación

### Escenario 02: Bloquear la clave

- **Dado** que la clave está `ACTIVE` y el cliente completó correctamente el desafío de seguridad requerido
- **Cuando** confirma “Bloquear” y el frontend envía `POST /personas/seguridad/multipass/bloqueo` al BFF
- **Y** `ms-credenciales` acepta la transición
- **Entonces** el BFF responde `200 OK` con estado `BLOCKED` y la fecha de modificación
- **Y** las operaciones que requieren esa clave rechazan su uso mientras siga bloqueada
- **Y** el frontend confirma el bloqueo

### Escenario 03: Reactivar la clave

- **Dado** que la clave está `BLOCKED` y el cliente completó correctamente el desafío de seguridad requerido
- **Cuando** confirma “Reactivar” y el frontend envía `POST /personas/seguridad/multipass/reactivacion` al BFF
- **Y** `ms-credenciales` acepta la transición
- **Entonces** el BFF responde `200 OK` con estado `ACTIVE` y la fecha de modificación
- **Y** el frontend confirma la reactivación

### Escenario 04: Desafío rechazado o vencido

- **Dado** que el desafío no se completó, fue rechazado o venció
- **Cuando** el cliente solicita bloquear o reactivar la clave
- **Entonces** el BFF responde `403 Forbidden` con código funcional `SECURITY_CHALLENGE_REQUIRED`
- **Y** el estado de la clave permanece sin cambios
- **Y** el frontend permite iniciar el flujo de seguridad correspondiente sin exponer detalles sensibles

### Escenario 05: Solicitud repetida o conflicto de estado

- **Dado** que la clave ya tiene el estado solicitado
- **Cuando** el cliente repite la acción
- **Entonces** el BFF responde `200 OK` con el estado vigente
- **Y** el sistema no duplica la transición ni genera un evento de cambio adicional

### Escenario 06: Error de dependencia

- **Dado** que `ms-credenciales` no está disponible
- **Cuando** el cliente confirma la acción
- **Entonces** el BFF responde `503 Service Unavailable` con código `CREDENTIAL_SERVICE_UNAVAILABLE`
- **Y** el frontend informa que no se pudo completar la operación y permite reintentar
- **Y** la credencial conserva su estado previo