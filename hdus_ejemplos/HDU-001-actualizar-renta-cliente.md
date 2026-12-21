# HDU-001 — Actualizar renta del cliente en Banca Personas

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Alta  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado  
**Componentes involucrados:** `fe-mf-perfil-personas` (Frontend), `bff-personas` (BFF), `ms-perfil-cliente/v1.0` (Microservicio de negocio)

## 1. Contexto y justificación

### 1.1 Descripción general

El cliente debe poder actualizar la renta mensual declarada en su perfil desde el portal de Banca Personas. El flujo reemplaza el valor declarado anteriormente y debe dejar trazabilidad de la modificación para su consulta por los procesos autorizados que consumen el perfil.

El microfrontend de perfil presenta el formulario y las validaciones de experiencia. El BFF valida el contexto de sesión, adapta el contrato para el frontend y envía la operación al microservicio dueño del perfil. El microservicio valida las reglas de dominio, persiste el nuevo valor y registra la fecha de actualización.

**Alcance incluido:** consultar la renta vigente, ingresar y confirmar un nuevo monto en pesos chilenos, guardar el cambio y mostrar su resultado.  
**Fuera de alcance:** adjuntar documentos de respaldo, cambiar datos de contacto y usar esta HDU para aprobar una solicitud de crédito.  
**Dependencia:** el cliente debe tener una sesión válida y un perfil persona activo.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas,  
> **Quiero** actualizar la renta mensual que tengo declarada en mi perfil,  
> **Para** mantener mis antecedentes financieros vigentes.

## 3. Reglas de negocio y restricciones operativas

1. La operación requiere una sesión autenticada y autorización sobre el perfil asociado a esa sesión.
2. El monto se expresa en pesos chilenos enteros y debe ser mayor que cero.
3. No se aceptan valores negativos, cero, decimales, texto ni separadores de miles en el valor enviado al servicio.
4. Al guardar, el servicio reemplaza el valor vigente y registra la fecha/hora de actualización.
5. El frontend no muestra como guardado un cambio hasta recibir confirmación satisfactoria del BFF.
6. El servicio no modifica el perfil si la validación falla o si la solicitud no está autorizada.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Consultar la renta vigente

- **Dado** que el cliente tiene una sesión válida y un perfil activo
- **Cuando** el frontend consulta `GET /personas/perfil/renta` en `bff-personas`
- **Y** el BFF obtiene el perfil desde `GET /v1/clientes/{clienteId}/renta` en `ms-perfil-cliente`
- **Entonces** el BFF responde `200 OK` con `monto`, `moneda` y `fechaActualizacion`
- **Y** el frontend presenta el monto vigente y permite iniciar su edición

### Escenario 02: Actualizar la renta correctamente

- **Dado** que el cliente tiene sesión válida y escribe una renta entera mayor que cero
- **Cuando** confirma el formulario y el frontend envía `PUT /personas/perfil/renta` con `{ "monto": 1500000, "moneda": "CLP" }`
- **Y** `ms-perfil-cliente` valida y persiste el monto
- **Entonces** el BFF responde `200 OK` con el monto actualizado y `fechaActualizacion`
- **Y** el frontend confirma el cambio y muestra el nuevo valor
- **Y** una consulta posterior devuelve el monto actualizado

### Escenario 03: Rechazar un valor inválido

- **Dado** que el cliente ingresa cero, un valor negativo, un decimal o texto
- **Cuando** intenta guardar el formulario
- **Entonces** el frontend indica que debe ingresar un monto entero mayor que cero
- **Y** no envía la solicitud al BFF
- **Y** el valor previamente registrado permanece sin cambios

### Escenario 04: Rechazar sesión vencida o perfil ajeno

- **Dado** que la sesión venció o que el cliente intenta operar sobre un perfil distinto al asociado a su sesión
- **Cuando** solicita consultar o actualizar la renta
- **Entonces** el BFF responde `401 Unauthorized` para sesión inválida o `403 Forbidden` para perfil no autorizado
- **Y** no se modifica ningún perfil
- **Y** el frontend solicita autenticarse nuevamente o muestra un mensaje de acceso denegado, según la respuesta

### Escenario 05: Error al guardar

- **Dado** que el BFF o el microservicio no está disponible
- **Cuando** el cliente confirma un monto válido
- **Entonces** el frontend informa que no fue posible guardar el cambio y permite reintentar
- **Y** no presenta el nuevo monto como persistido
- **Y** el sistema evita duplicar la operación si el cliente reintenta la misma solicitud
