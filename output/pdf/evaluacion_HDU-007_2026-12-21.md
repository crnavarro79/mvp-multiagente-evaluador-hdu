# Evaluación de HDU-007 — Pagar la próxima cuota de un crédito hipotecario

**Resultado:** 🔴 No lista  
**Fecha:** 21-12-2026 · **Versión de HDU:** 1.0  
**Segmento:** Personas · **Canal:** Banca Personas, portal web responsivo

## Resumen ejecutivo
La historia expresa con claridad el objetivo, el cliente titular y el alcance del pago total de la próxima cuota no vencida. Incluye controles de titularidad, elegibilidad de cuenta, desafío reforzado, idempotencia y escenarios alternos. Sin embargo, no se adjuntan contratos API aprobados para verificar rutas, payloads y códigos; el escenario 07 no asigna inequívocamente las respuestas a cada condición; y faltan referencias para el mecanismo de seguridad y la medición operativa. Estas preguntas afectan seguridad y verificabilidad, por lo que la HDU no está lista. Adjuntar contratos y política del desafío, aclarar mapeos y completar el plan de rendimiento antes de desarrollo.

## Indicadores
| Estado | Indicador | Evaluación | Evidencia o acción requerida |
|---|---|---|---|
| 🟢 Cumple | Valor y objetivo de negocio | Necesidad y beneficio son claros. | “pagar la próxima cuota… Para mantener al día el pago de mi crédito” (sección 2). |
| 🟢 Cumple | Usuario, segmento, canal y alcance | Actor, portal y exclusiones definidos. | Metadatos y sección 1.1; confirmar selección si posee varios créditos. |
| 🟡 Parcial | Reglas, permisos y dependencias | Reglas y sistemas autoritativos explícitos; faltan contratos/política que sustenten decisiones. | Sección 3, reglas 1, 5 y 6; adjuntar contratos y política del desafío. |
| 🟡 Parcial | Criterios verificables | BDD observable, pero rutas, esquemas y códigos no se pueden validar contra contratos adjuntos. | Escenarios 01/03; referenciar contratos versionados. |
| 🟡 Parcial | Alternos, estados y errores | Cobertura amplia; escenario 07 asocia de forma ambigua sesión, titularidad y desafío a HTTP 401/403. | Escenarios 02, 04–08; separar casos o documentar mapeo condición-respuesta-UI. |
| 🟡 Parcial | Viabilidad técnica y contratos | Responsabilidades y rutas generales claras; faltan contratos y compatibilidad de versiones. | Escenarios 01/03; adjuntar contratos BFF y servicios. |
| 🟡 Parcial | Seguridad e información | Titularidad, servidor, enmascaramiento y logs tratados; desafío y manejo de challengeToken sin política/contrato. | Reglas 1, 5, 7–8 y escenario 07; referenciar mecanismo aprobado y manejo del token. |
| 🟡 Parcial | Operación, rendimiento y resiliencia | Idempotencia, correlación, carga y timeout definidos en parte; consulta post-timeout y condiciones de medición faltan. | Reglas 6, 8–9 y escenarios 06, 08–09; indicar endpoint de estado y entorno/método de prueba. |

## Bloqueos
1. **[Alta] Contratos API ausentes.** No es posible verificar contratos BFF/servicios, payloads, códigos y compatibilidad. Acción: enlazar contratos aprobados/versionados.
2. **[Alta] Desafío de seguridad sin política referenciada y escenario 07 ambiguo.** QA no puede verificar autorización y rechazo de forma inequívoca. Acción: referenciar el mecanismo aprobado, definir protección del challengeToken y mapear condición, código HTTP/funcional y acción de frontend.
3. **[Media] Resultado incierto por timeout y prueba de rendimiento incompletos.** Acción: referenciar consulta de estado tras timeout y acordar región, ventana, método y fuente de métricas.

## Hallazgos por perspectiva
### Negocio
Objetivo, actor, canal, alcance, elegibilidad y dependencias están claros. Queda confirmar cómo se selecciona el crédito cuando el cliente posee varios créditos activos y si esa selección pertenece a otra experiencia.

### Calidad
La historia y los criterios son mayormente observables. La verificabilidad está condicionada por contratos no adjuntos; el escenario 07 requiere mapeo inequívoco; también se requiere precisar la política de desafío y el plan de medición.

### Técnica
La separación frontend-BFF-servicios, fuentes autoritativas, idempotencia y errores están planteados. No se pueden validar contratos/versiones; tampoco manejo del token de desafío ni consulta del estado tras timeout.

## Preguntas abiertas
| Prioridad | Pregunta | Responsable sugerido |
|---|---|---|
| Alta | ¿Cuáles son los contratos aprobados y versionados de BFF y servicios, con esquemas y respuestas? | PO / equipos API |
| Alta | ¿Cuál es el mapeo condición → HTTP/código funcional → acción frontend para sesión inválida, falta de titularidad y desafío fallido? | PO / seguridad / QA |
| Alta | ¿Qué mecanismo aprobado aplica al desafío y cómo se protege challengeToken en tránsito, procesamiento y logs? | Seguridad / equipo de pagos |
| Media | ¿Qué operación consulta el estado tras timeout y qué región, ventana, herramienta y métricas aplican a la prueba de carga? | Arquitectura / SRE / QA |
| Baja | ¿La selección de crédito entre varios activos está fuera de este alcance y dónde se resuelve? | PO Créditos Personas |

## Fuentes y alcance de la revisión
- HDU-007, versión 1.0; secciones 1–5.
- `base_conocimiento/01_plantilla_estandar_hdu.md`, secciones de identificación, reglas y criterios.
- `base_conocimiento/02_definition_of_ready.md`, lista de revisión y bloqueo.
- `base_conocimiento/03_arquitectura_catalogo_sistemas.md`, vista conceptual y preguntas técnicas.
- `base_conocimiento/04_estandares_no_funcionales.md`, rendimiento, seguridad, privacidad, observabilidad y resiliencia.
- `base_conocimiento/05_casos_calibrados.md`, casos A–C.
- **Limitaciones:** los contratos API y la política específica del desafío no se encuentran entre las referencias entregadas. Los estándares describen criterios generales, no contratos de esta operación.
