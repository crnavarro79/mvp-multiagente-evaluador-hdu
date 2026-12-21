# 01. Plantilla y estándar de HDU para canales digitales

**Versión:** 1.0 · **Fuente de estructura:** `canal-impactado-ej-banca-perso.md` · **Estado:** vigente

> Los valores entre corchetes indican contenido a completar según la HDU y sus contratos vigentes.

## Datos de identificación y arquitectura

**ID:** [HDU-XXX]  
**Título:** [Verbo + resultado para el usuario]  
**Canal impactado:** [Ej. Banca Personas / Banca Empresas]  
**Componentes involucrados:** [Ej. `fe-mf-modulo` (frontend), `bff-modulo-personas` (BFF), `ms-servicio-neg/v1.0` (microservicio de negocio)]  
**Responsable de negocio:** [Nombre/rol]  
**Prioridad:** [Definir según el marco del equipo]  
**Referencias:** [Diseños, contratos API, documentación de arquitectura u otras fuentes]

## 1. Contexto y justificación

### 1.1 Descripción general

**Problema/necesidad y objetivo funcional:**  
[Explicar qué problema del cliente o negocio se resuelve y cuál es el resultado esperado.]

**Enfoque técnico y arquitectónico:**  
[Describir, cuando sea necesario, el flujo entre frontend, BFF y microservicios; responsabilidades de adaptación/orquestación del BFF; contratos involucrados; y alineación con estándares aprobados de seguridad y gobernanza.]

**Alcance:**  
- Incluye: [Capacidades contempladas]
- No incluye: [Exclusiones explícitas]
- Dependencias/supuestos: [Dependencias conocidas y supuestos pendientes de validar]

## 2. Definición de la historia

> **Como** [rol o tipo de usuario, cliente autenticado de Banca Personas],  
> **Quiero** [acción o capacidad funcional],  
> **Para** [beneficio, resultado esperado o valor de negocio].

## 3. Reglas de negocio y restricciones operativas

Documentar las reglas aplicables al flujo e identificar su fuente y responsable.

1. **Autenticación y sesión base:** [Requisitos de sesión válida, identidad, token/contexto de cliente y autorización. Indicar cómo se comprueban en el servidor/BFF y qué respuesta se espera ante sesión inválida.]
2. **Desafíos y políticas de seguridad:** [Indicar si corresponde segundo factor, mecanismo aprobado, condiciones, excepciones y autorizaciones requeridas. Aplicar 2FA, BciPass, MultiPass u otro mecanismo según la política vigente del canal.]
3. **Reglas de dominio y mapeo de estados:** [Para cada atributo/estado, definir significado, transición y presentación/comportamiento esperado.]
4. **Restricciones de cardinalidad y negocio:** [Límites de registros, unicidad, elegibilidad y otras restricciones, con su fuente.]
5. **Otras restricciones operativas:** [Límites, horarios, dependencias, disponibilidad o condiciones relevantes.]

## 4. Criterios de aceptación (BDD / Gherkin)

Redactar escenarios comprobables que cubran flujo exitoso y, según aplique, validación, permisos, estados alternos, errores del BFF/servicio y dependencias no disponibles. En cada interacción técnica, especificar contrato real o una referencia a este; no inventar rutas, payloads ni códigos.

### Escenario 01: [Flujo principal exitoso]

- **Dado** [precondición, estado del usuario/sesión y datos necesarios]
- **Cuando** el frontend invoca `[MÉTODO] [ruta del BFF]` [con parámetros/cuerpo definidos por el contrato]
- **Y** el BFF consulta `[microservicio de negocio y operación/contrato]` y recibe una respuesta favorable
- **Entonces** el BFF responde con [código HTTP definido por el contrato]
- **Y** devuelve [payload o referencia al esquema de respuesta]
- **Y** el frontend presenta [resultado observable y comportamiento responsivo esperado]

```json
{
  "campo": "valor",
  "activo": true
}
```

El payload debe ajustarse al esquema aprobado del contrato.

### Escenario 02: [Sesión inválida o autorización insuficiente]

- **Dado** [sesión vencida, inválida o usuario sin permiso]
- **Cuando** se intenta ejecutar la operación
- **Entonces** [BFF/servicio] aplica el comportamiento de seguridad acordado
- **Y** no expone ni modifica información protegida
- **Y** devuelve [respuesta definida por contrato] y el frontend informa [mensaje/acción esperados]

### Escenario 03: [Regla de negocio, validación o estado alterno]

- **Dado** [condición o dato que activa una regla]
- **Cuando** [acción]
- **Entonces** [resultado, rechazo o transición esperada]
- **Y** [mapeo de estado/payload/comportamiento en pantalla, si aplica]

### Escenario 04: [Falla o indisponibilidad de dependencia]

- **Dado** [timeout, error o indisponibilidad del microservicio/dependencia]
- **Cuando** el BFF intenta procesar la solicitud
- **Entonces** [comportamiento de resiliencia y respuesta definido por contrato]
- **Y** el frontend presenta [estado de error o alternativa comprensible]

## 5. Preguntas y decisiones pendientes

| Pregunta/decisión | Responsable sugerido | Fecha/estado |
|---|---|---|
| [Contrato, regla, permiso o dependencia por confirmar] | [Rol/equipo] | [Pendiente] |

## Convenciones para la evaluación de la HDU

- Conservar nombres de canal, frontend, BFF y microservicio tal como aparecen en las fuentes aprobadas.
- Comprobar que los criterios cubren el comportamiento observable del frontend y los contratos entre BFF y microservicios cuando corresponda.
- Citar evidencia de la HDU o del contrato enlazado. Si falta una ruta, payload, política o código de respuesta, marcarlo como pendiente; no completarlo por inferencia.
- Separar la necesidad de usuario de la solución técnica; registrar el detalle arquitectónico en el contexto técnico sin perder la historia funcional.
