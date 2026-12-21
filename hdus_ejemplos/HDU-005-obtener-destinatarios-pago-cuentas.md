# HDU-005 — Obtener destinatarios para pago de cuentas

**Estado de referencia:** 🟢 Cumple · **Prioridad:** Alta · **Versión:** 1.0  
**Canal impactado:** Banca Personas, portal web responsivo  
**Segmento:** Cliente persona autenticado  
**Responsable de negocio:** Product Owner Pagos Personas  
**Componentes involucrados:** `fe-mf-pagos-personas` (Frontend Angular), `bff-pagos-personas` (BFF), `ms-destinatarios-pago/v1.0` (Microservicio de negocio)  
**Referencias:** `base_conocimiento/01_plantilla_estandar_hdu.md`, `base_conocimiento/02_definition_of_ready.md`, `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, `base_conocimiento/04_estandares_no_funcionales.md`

## 1. Contexto y justificación

### 1.1 Descripción general

Para iniciar el pago de una cuenta, el cliente necesita elegir uno de sus destinatarios de pago previamente registrados. Esta HDU cubre la consulta y presentación de destinatarios activos asociados al cliente autenticado; no cubre crear, editar, eliminar ni pagar un destinatario.

El microfrontend solicita la lista al BFF. El BFF obtiene el identificador de cliente desde el contexto autenticado y consulta `ms-destinatarios-pago`. El microservicio es fuente de verdad de la asociación cliente/destinatario y devuelve solo destinatarios activos del cliente solicitado. El BFF adapta la respuesta al contrato del frontend y no expone referencias de pago completas.

**Incluye:** listar destinatarios activos, ordenarlos por alias y paginar; estado vacío; errores de autenticación, autorización y dependencia.  
**No incluye:** alta o mantención de destinatarios, pagos, búsqueda por criterios libres ni acceso a destinatarios de otro cliente.  
**Dependencia:** sesión autenticada de Banca Personas y disponibilidad de `ms-destinatarios-pago`.

## 2. Definición de la historia

> **Como** cliente autenticado de Banca Personas,  
> **Quiero** consultar mis destinatarios activos para pago de cuentas,  
> **Para** seleccionar a quién pagar desde el portal.

## 3. Reglas de negocio y restricciones operativas

1. El BFF deriva `clienteId` del contexto autenticado; no acepta del frontend un identificador de cliente para ampliar el acceso.
2. Se muestran solo destinatarios con estado `ACTIVE` y asociados al cliente autenticado.
3. El BFF ordena la página por alias ascendente y solicita hasta 20 registros por página; el tamaño máximo admitido es 20.
4. Por destinatario, la respuesta contiene `id`, `alias`, `nombreServicio`, `referenciaEnmascarada` y `estado`. `referenciaEnmascarada` conserva solo los últimos cuatro caracteres y no contiene el valor completo.
5. Si no hay destinatarios activos, se devuelve una lista vacía; no se considera error.
6. El endpoint de consulta aplica el estándar de lectura de catálogo: al menos 95% de las lecturas responden en menos de 800 ms bajo una carga de prueba de 500 sesiones concurrentes sostenidas durante 15 minutos en el entorno de rendimiento.
7. Los logs incluyen un identificador de correlación y resultado técnico; no incluyen la referencia completa ni otros datos financieros innecesarios.

## 4. Criterios de aceptación (BDD / Gherkin)

### Escenario 01: Obtener primera página de destinatarios activos

- **Dado** que el cliente autenticado tiene tres destinatarios activos y uno inactivo
- **Cuando** el frontend solicita `GET /personas/pagos/cuentas/destinatarios?page=0&size=20` al BFF
- **Y** el BFF consulta `GET /v1/clientes/{clienteId}/destinatarios?estado=ACTIVE&page=0&size=20` en `ms-destinatarios-pago`, usando el `clienteId` de la sesión
- **Entonces** el BFF responde `200 OK` con `items`, `page`, `size` y `totalElements`
- **Y** cada elemento contiene `id`, `alias`, `nombreServicio`, `referenciaEnmascarada` y `estado`
- **Y** los tres activos aparecen ordenados por alias ascendente y el inactivo no aparece
- **Y** el frontend muestra una lista que se adapta a los anchos de pantalla soportados

### Escenario 02: No hay destinatarios activos

- **Dado** que el cliente autenticado no tiene destinatarios activos
- **Cuando** solicita la primera página
- **Entonces** el BFF responde `200 OK` con `items: []`, `page: 0`, `size: 20` y `totalElements: 0`
- **Y** el frontend presenta el estado vacío con el mensaje “No tienes destinatarios activos para pago de cuentas”
- **Y** no muestra una alerta de error

### Escenario 03: Parámetros de paginación inválidos

- **Dado** que el cliente ingresa un tamaño `size` mayor que 20 o un `page` negativo
- **Cuando** el frontend envía la solicitud de consulta
- **Entonces** el BFF responde `400 Bad Request` con código `INVALID_PAGINATION`
- **Y** el frontend muestra el mensaje “No fue posible consultar la lista. Revisa e intenta nuevamente”
- **Y** no se consulta el microservicio

### Escenario 04: Sesión inválida o cliente no autorizado

- **Dado** que la sesión venció o que el BFF recibe un contexto de cliente no autorizado
- **Cuando** se solicita la lista
- **Entonces** el BFF responde `401 Unauthorized` para sesión inválida o `403 Forbidden` para falta de autorización
- **Y** no devuelve datos de destinatarios
- **Y** el frontend solicita autenticación o muestra acceso denegado según el código recibido

### Escenario 05: Microservicio no disponible

- **Dado** que `ms-destinatarios-pago` agota el timeout configurado o está indisponible
- **Cuando** el BFF solicita los destinatarios
- **Entonces** el BFF responde `503 Service Unavailable` con código `RECIPIENTS_UNAVAILABLE` y un identificador de correlación
- **Y** el frontend informa que no fue posible cargar los destinatarios y ofrece reintentar
- **Y** el BFF no devuelve datos parciales como si la consulta hubiera concluido correctamente

### Escenario 06: Cumplir objetivo de rendimiento

- **Dado** el conjunto de datos de prueba y 500 sesiones concurrentes sostenidas durante 15 minutos en el entorno de rendimiento
- **Cuando** se mide la consulta de destinatarios con el identificador de correlación de cada solicitud
- **Entonces** al menos el 95% de las respuestas completas del endpoint del BFF tienen latencia menor a 800 ms
- **Y** la medición excluye tiempos de espera causados por la navegación o renderizado local del navegador