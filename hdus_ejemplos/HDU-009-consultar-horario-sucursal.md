# HDU-009 — Consultar el horario de una sucursal

**Versión** 1.0 · **Fecha** 2026-12-22 · **Prioridad** Media  
**Canal** Banca Personas, portal web responsivo  
**Segmento** Personas, visitantes de la sección pública  
**Responsable de negocio** Product Owner de Canales Personas  
**Componentes del ejemplo** Microfrontend de sucursales, BFF del portal y servicio de directorio de sucursales.

## 1. Contexto y justificación

Un visitante necesita saber a qué hora abre una sucursal para planificar su visita. El portal mostrará el horario publicado para la sucursal y fecha seleccionadas.

El microfrontend presenta los datos recibidos del BFF. El BFF consulta el servicio de directorio, fuente del horario publicado, y adapta su respuesta al portal. La arquitectura sigue la distribución conceptual del documento 03. Los nombres de componentes son descriptivos para este ejemplo y requieren confirmación en un proyecto real.

**Incluye**
- Seleccionar una sucursal del directorio y una fecha.
- Consultar y mostrar el horario publicado o el estado de cierre para esa fecha.

**No incluye**
- Reservar turnos, modificar horarios o consultar productos de un cliente.

**Dependencias** Directorio de sucursales y publicación del horario por el dueño del directorio. La consulta contiene información pública de sucursales y no requiere datos de cuentas.

## 2. Historia de usuario

> **Como** visitante del portal de Banca Personas,  
> **Quiero** consultar el horario publicado de una sucursal para una fecha,  
> **Para** planificar mi visita.

## 3. Reglas de negocio y restricciones

1. La consulta se refiere a una sola sucursal y una fecha por solicitud. La fecha se expresa como `AAAA-MM-DD` y debe ser una fecha calendario válida.
2. El servicio de directorio es la fuente del horario publicado. La pantalla muestra la hora local de la sucursal y su zona horaria informada. No calcula horarios a partir de otras fechas.
3. Para una fecha, el ejemplo admite `OPEN`, `CLOSED` y `NOT_PUBLISHED`. `OPEN` incluye hora de apertura y cierre en formato de 24 horas. Los otros estados no incluyen horas. Los intervalos partidos quedan fuera del ejemplo.
4. La sección es pública y de solo lectura. La consulta no solicita ni muestra datos de clientes. La aplicabilidad de las políticas del canal debe confirmarse con los responsables antes de una implementación real.
5. Si el directorio no tiene horario publicado para una fecha, se muestra “Horario no publicado”. Esa situación se distingue de una sucursal cerrada.
6. Ante una falla del directorio, el portal informa que la consulta no está disponible y permite repetirla. No muestra un horario anterior como resultado de la solicitud fallida.

### Contrato de ejemplo del BFF para las pruebas

Este contrato es una propuesta autocontenida para el ejercicio. No representa una API bancaria desplegada ni aprobada. Producto y Arquitectura deberán sustituirlo por el contrato vigente si la historia se implementa.

- BFF `GET /sucursales/{sucursalId}/horario?fecha=AAAA-MM-DD`.
- El BFF consulta al servicio de directorio con el identificador y la fecha. El servicio devuelve el horario publicado para esa combinación.
- Respuesta `200` con `sucursalId`, `nombre`, `fecha`, `zonaHoraria` y `estado`. Para `OPEN` incluye `apertura` y `cierre` con formato `HH:mm`. Para `CLOSED` ambos campos son nulos.
- Una sucursal existente sin horario publicado devuelve `200` con `estado: NOT_PUBLISHED`, horas nulas y los demás campos de identificación.
- Una fecha inválida devuelve `400` con código `INVALID_DATE`. Una sucursal inexistente devuelve `404` con código `BRANCH_NOT_FOUND`.
- Una dependencia indisponible devuelve `503` con código `DIRECTORY_UNAVAILABLE`. Una respuesta incompleta o incompatible con el esquema devuelve `502` con código `INVALID_DIRECTORY_RESPONSE`.

### Especificación técnica propuesta del microservicio de directorio

La siguiente interfaz concreta el salto entre el BFF y el servicio de directorio para este ejemplo. Ruta, nombres de campos y códigos son propuestos y requieren validación contra el contrato real antes de implementar.

#### Solicitud

```http
GET /v1/sucursales/{sucursalId}/horario?fecha=AAAA-MM-DD
Accept: application/json
```

- `sucursalId` (path, string, obligatorio): identificador de la sucursal, por ejemplo `S001`.
- `fecha` (query, string, obligatorio): fecha calendario válida en formato `AAAA-MM-DD`.
- No tiene cuerpo. La operación es de solo lectura.
- El mecanismo de autenticación/autorización entre BFF y microservicio debe confirmarse con Arquitectura; que la información sea pública para el visitante no define la confianza entre servicios.

#### Respuesta exitosa

`200 OK` con `Content-Type: application/json`. Los campos `sucursalId`, `nombre`, `fecha`, `zonaHoraria` y `estado` son obligatorios. `apertura` y `cierre` también son obligatorios: contienen `HH:mm` para `OPEN` y son `null` para `CLOSED` y `NOT_PUBLISHED`.

```json
{
  "sucursalId": "S001",
  "nombre": "Centro",
  "fecha": "2026-12-23",
  "zonaHoraria": "America/Santiago",
  "estado": "OPEN",
  "apertura": "09:00",
  "cierre": "14:00"
}
```

Para sucursal cerrada o sin horario publicado, la respuesta conserva los mismos campos y cambia el estado y las horas:

```json
{
  "sucursalId": "S001",
  "nombre": "Centro",
  "fecha": "2026-12-24",
  "zonaHoraria": "America/Santiago",
  "estado": "CLOSED",
  "apertura": null,
  "cierre": null
}
```

`NOT_PUBLISHED` se representa de igual forma que `CLOSED`, con `estado: "NOT_PUBLISHED"`; no se debe confundir con una sucursal cerrada.

#### Errores y traducción en el BFF

Las respuestas de error usan `Content-Type: application/json` y el formato propuesto:

```json
{
  "code": "INVALID_DATE",
  "message": "La fecha debe ser una fecha válida en formato AAAA-MM-DD."
}
```

| HTTP del microservicio | Código | Condición y tratamiento |
|---|---|---|
| `400 Bad Request` | `INVALID_DATE` | Falta `fecha`, su formato no es `AAAA-MM-DD` o no es una fecha calendario válida. El BFF comunica la validación al portal sin reintentar. |
| `404 Not Found` | `BRANCH_NOT_FOUND` | No existe `sucursalId`. El BFF devuelve sucursal no encontrada; no lo transforma en horario no publicado. |
| `503 Service Unavailable` | `DIRECTORY_UNAVAILABLE` | El servicio no puede consultar la fuente autoritativa. El BFF responde `503 DIRECTORY_UNAVAILABLE`; no entrega horarios anteriores ni parciales. |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Error interno inesperado. El detalle técnico no se expone; el BFF lo traduce a `503 DIRECTORY_UNAVAILABLE` para el portal. |
| `401 Unauthorized` | `SERVICE_AUTHENTICATION_REQUIRED` | Falta o no es válida la identidad técnica del llamador. El BFF no expone este detalle al visitante; genera alerta operativa y responde `503 DIRECTORY_UNAVAILABLE`. |
| `403 Forbidden` | `SERVICE_CALLER_FORBIDDEN` | La identidad técnica no tiene permiso de lectura. El tratamiento es el mismo que para `401`; el acceso se deniega y se genera alerta operativa. |

El BFF trata timeout, respuesta sin esquema válido, estado HTTP no contemplado o payload incompleto/incompatible (incluidas horas faltantes para `OPEN`) como `502 INVALID_DIRECTORY_RESPONSE`, según el contrato de ejemplo del BFF. No registra ni devuelve trazas, detalles internos o datos parciales. La política de timeout y reintentos debe acordarse con Plataforma/Operaciones; esta consulta no debe mostrar datos en caché como resultado de una solicitud fallida.

#### Mecanismos de seguridad propuestos

Estos controles son requisitos de la solución propuesta; Seguridad, Arquitectura y Plataforma deben confirmar los mecanismos, perfiles y umbrales concretos antes de implementar.

- **Transporte y exposición:** usar HTTPS/TLS en el tráfico del navegador al borde y en la comunicación BFF-microservicio. El microservicio no se expone directamente a Internet: solo se enruta desde el BFF por la red interna autorizada.
- **Identidad entre servicios:** el microservicio autentica la identidad de workload del BFF y autoriza únicamente la operación de lectura del horario. La tecnología aprobada (por ejemplo, identidad de workload o mTLS), emisión/rotación de credenciales y permisos mínimos quedan por definir; no se aceptan credenciales enviadas por el navegador.
- **Acceso público acotado:** el BFF puede atender esta consulta sin sesión de cliente porque el contenido es público y la operación es de solo lectura. No se solicitan datos de cliente ni un segundo factor. Producto y Seguridad deben confirmar esta clasificación; una decisión distinta requiere actualizar la HDU y sus escenarios.
- **Protección del borde:** el Gateway aplica reglas aprobadas de WAF y limitación de solicitudes para proteger contra abuso. Solo publica la ruta y método definidos para el BFF; los umbrales y respuestas de limitación se acuerdan con Plataforma. CORS permite únicamente los orígenes aprobados del portal y no se considera un mecanismo de autenticación.
- **Validación y privilegio mínimo:** el BFF y el microservicio validan `sucursalId` y `fecha` contra el formato y límites del contrato antes de procesarlos. El microservicio permite solo `GET`; no acepta filtros, campos ni operaciones adicionales. Si consulta una base de datos, usa consultas parametrizadas.
- **Datos y caché:** devolver solo los campos definidos en la respuesta; no incluir datos personales, secretos ni metadatos internos. La política de caché para datos públicos debe acordarse con el dueño del directorio y hacer explícita su vigencia; nunca servir un valor obsoleto como resultado de una consulta fallida.
- **Errores y observabilidad:** respuestas externas usan códigos funcionales, sin stack traces, direcciones internas ni credenciales. Registrar resultado, identidad técnica, rechazo y correlación con acceso restringido, sin tokens, cookies, secretos ni payloads completos. Los eventos de acceso denegado y limitación deben ser observables para Operaciones.
- **Seguridad del navegador:** aplicar los encabezados de seguridad y la política de contenido definidos por el estándar del portal; no insertar datos de la respuesta como HTML ejecutable.

Datos ficticios de prueba

| Sucursal | Fecha | Zona horaria | Estado | Apertura | Cierre |
|---|---|---|---|---|---|
| S001, Centro | 2026-12-23 | America/Santiago | OPEN | 09:00 | 14:00 |
| S001, Centro | 2026-12-24 | America/Santiago | CLOSED | Sin hora | Sin hora |
| S001, Centro | 2026-12-26 | America/Santiago | NOT_PUBLISHED | Sin hora | Sin hora |

## 4. Criterios de aceptación

### Escenario 01 — Horario publicado

- **Dado** que S001 tiene el horario de prueba del 2026-12-23
- **Cuando** el visitante selecciona S001 y esa fecha y pulsa “Consultar”
- **Entonces** el BFF responde `200` con `OPEN`, apertura `09:00` y cierre `14:00`
- **Y** la pantalla muestra Centro, la fecha, las horas y America/Santiago.

### Escenario 02 — Sucursal cerrada

- **Dado** que S001 figura como `CLOSED` el 2026-12-24
- **Cuando** el visitante consulta esa fecha
- **Entonces** la pantalla muestra “Cerrada” y la fecha sin horas de apertura ni cierre.

### Escenario 03 — Horario sin publicar

- **Dado** que S001 existe y no tiene horario publicado el 2026-12-26
- **Cuando** el visitante consulta esa fecha
- **Entonces** el BFF responde `200` con `NOT_PUBLISHED`
- **Y** la pantalla muestra “Horario no publicado”.

### Escenario 04 — Fecha inválida

- **Dado** que se solicita la fecha 2026-02-30
- **Cuando** el BFF recibe la consulta
- **Entonces** responde `400 INVALID_DATE`
- **Y** la pantalla muestra “Selecciona una fecha válida” y permite corregirla.

### Escenario 05 — Sucursal inexistente

- **Dado** que el identificador S999 no existe en los datos de prueba
- **Cuando** se consulta su horario
- **Entonces** el BFF responde `404 BRANCH_NOT_FOUND`
- **Y** la pantalla muestra “Sucursal no encontrada” y permite volver al directorio.

### Escenario 06 — Directorio indisponible

- **Dado** que el directorio no puede atender la consulta
- **Cuando** el BFF solicita el horario
- **Entonces** responde `503 DIRECTORY_UNAVAILABLE`
- **Y** la pantalla muestra “Consulta no disponible” con “Reintentar”
- **Y** al reintentar y recibir una respuesta válida reemplaza el mensaje por el resultado.

### Escenario 07 — Respuesta incompleta

- **Dado** que el directorio responde `OPEN` sin hora de cierre
- **Cuando** el BFF recibe la respuesta
- **Entonces** responde `502 INVALID_DIRECTORY_RESPONSE`
- **Y** la pantalla muestra “Consulta no disponible” con “Reintentar”, sin mostrar horas parciales.

### Escenario 08 — Presentación adaptable

- **Dado** que se consultó el horario del escenario 01
- **Cuando** la pantalla se visualiza a 360 y 1280 píxeles de ancho
- **Entonces** la fecha, el estado y las horas permanecen visibles sin desplazamiento horizontal
- **Y** el botón “Consultar” puede utilizarse con teclado.

### Escenario 09 — Llamada no autorizada al microservicio

- **Dado** que una solicitud intenta invocar directamente el microservicio desde Internet o sin una identidad técnica válida del BFF
- **Cuando** el Gateway o el microservicio evalúa la llamada
- **Entonces** la solicitud es bloqueada y no se devuelve información de sucursales
- **Y** el evento se registra para monitoreo sin guardar credenciales ni el payload completo
- **Y** si el BFF recibe `401` o `403` del microservicio, presenta el error genérico de indisponibilidad definido, sin revelar detalles internos.