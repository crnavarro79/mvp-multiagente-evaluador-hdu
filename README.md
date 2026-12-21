# Evaluador multiagente de HDU

**Trabajo final del curso _Advanced Prompt Engineering for Generative AI_, impartido por la Universidad Adolfo Ibáñez.**

Diseño de un sistema multiagente para evaluar Historias de Usuario (HDU) de productos y canales bancarios de Bci desde las perspectivas de negocio, calidad y tecnología, y generar un informe consolidado, legible y trazable en PDF.

## Objetivo

Recibir una HDU y su contexto, detectar vacíos o riesgos antes de que llegue a desarrollo y emitir una recomendación sustentada. El sistema no reemplaza la decisión del Product Owner, negocio o arquitectura: hace explícita la evidencia disponible y lo que falta.

## Contexto bancario de Bci para las evaluaciones

Las HDU pueden corresponder a distintos segmentos y canales: banca personas, pymes y empresas/corporativa, además de experiencias digitales web y móvil. El dominio incluye servicios como cuentas, tarjetas, pagos y transferencias, créditos, inversiones y servicios financieros para empresas. El canal, el perfil del cliente, el producto y los sistemas implicados cambian las reglas, los permisos, los datos y los criterios de aceptación relevantes. Este contexto se basa en las páginas de [Bci Personas](https://www.bci.cl/personas), [Bci Pyme](https://www.bci.cl/pyme) y [Bci Empresas](https://www.bci.cl/empresas/nosotros).

El evaluador usa este contexto para clasificar la HDU y dirigir la revisión a los impactos pertinentes. No debe asumir que una regla de un segmento o producto aplica a otro: usa la HDU y los materiales de `base_conocimiento/` para confirmar el contexto específico.

## Agentes propuestos

| Agente | Perspectiva | Qué revisa | Salida principal |
|---|---|---|---|
| 1. Analista de negocio bancario | Valor y alcance | Segmento (personas, pymes o empresas/corporativa), canal, perfil/rol del cliente, producto o servicio financiero, necesidad, reglas de negocio, permisos funcionales, alcance y dependencias | Hallazgos de negocio, preguntas y evaluación de valor/alcance contextualizada al segmento y producto |
| 2. Revisor de criterios y calidad | Testabilidad | Criterios de aceptación, formato Given/When/Then cuando aplique, casos límite, flujos financieros alternos, estados, errores, ambigüedad y consistencia con la HDU | Criterios verificables, contradicciones y escenarios faltantes |
| 3. Revisor técnico bancario | Viabilidad y arquitectura | Frontend Angular responsivo/microfrontends, BFF, microservicios de negocio, contratos, sistemas centrales y terceros; identidad, datos financieros, seguridad, resiliencia, rendimiento y observabilidad | Riesgos técnicos, impactos en componentes e integraciones, preguntas y supuestos técnicos |
| 4. Integrador y evaluador | Consistencia global | Contrasta los resultados de los otros tres agentes, elimina duplicados, detecta conflictos, calcula estado por indicador y redacta recomendación e informe | Informe final, semáforo, bloqueos y próximos pasos |

El integrador no debe inventar evidencia. Si los revisores discrepan, presenta la discrepancia como punto de resolución en el informe. El sistema conserva qué agente produjo cada hallazgo y qué fragmento de la HDU o de la base de conocimiento lo sustenta.

## Flujo

1. **Preparar entrada:** recibir la HDU, identificador, producto/equipo y documentos de contexto. Registrar versiones o fechas de las fuentes.
2. **Cargar conocimiento:** los agentes consultan los materiales asignados en `base_conocimiento/` como base de referencia para evaluar la HDU.
3. **Revisión paralela:** los agentes 1, 2 y 3 revisan la misma entrada y devuelven hallazgos estructurados con evidencia, impacto, severidad y preguntas de aclaración cuando la HDU tenga vacíos.
4. **Consolidar:** el agente 4 agrupa duplicados, detecta contradicciones y calcula indicadores. Un hallazgo crítico sin resolver no puede desaparecer por agregación.
5. **Emitir informe:** generar el PDF legible definido por el coordinador. Incluir fecha, versión de la HDU, fuentes consultadas y limitaciones detectadas.
6. **Revisión humana:** negocio/PO acepta, corrige o rechaza observaciones. Guardar la resolución para mejorar criterios y medir falsos positivos.

## Estructura del sistema

La especificación del sistema está organizada completamente en Markdown. El [coordinador](coordinador.md) define el flujo, el contrato de revisión y el informe final en PDF. Las cuatro fichas individuales están en [`subagentes/`](subagentes/), y la estructura general en [`docs/architecture.md`](docs/architecture.md).

El registro de auditoría JSON en archivo `.json` está especificado en [`docs/gobernanza-seguridad-agentes.md`](docs/gobernanza-seguridad-agentes.md). El repositorio contiene la especificación documental; la futura aplicación deberá implementar y conectar el registro antes de considerarlo operativo.

## Indicadores y semáforo

Evaluar cada indicador con uno de estos estados, acompañado siempre de una explicación y evidencia:

- 🟢 **Cumple:** hay evidencia suficiente y no se detectó una brecha material.
- 🟡 **Parcial / revisar:** hay una brecha acotada, ambigüedad o supuesto que requiere aclaración.
- 🔴 **No cumple / bloqueante:** falta un elemento esencial, hay contradicción o riesgo alto que impide considerar la HDU lista.
- ⚪ **No evaluable:** faltan datos o el indicador no aplica; explicar cuál de las dos condiciones se cumple.

Indicadores sugeridos:

1. **Valor de negocio:** problema/necesidad y resultado esperado identificables.
2. **Usuario y alcance:** actor, alcance y exclusiones comprensibles.
3. **Reglas y dependencias:** reglas relevantes, dependencias y supuestos explicitados.
4. **Criterios de aceptación:** observables, verificables y consistentes con la historia.
5. **Casos alternos y errores:** excepciones y límites relevantes contemplados.
6. **Viabilidad técnica:** impacto y dependencias técnicas suficientemente conocidos.
7. **Seguridad y datos:** tratamiento de datos, permisos y privacidad evaluados según aplique.
8. **Operación y calidad:** rendimiento, disponibilidad, observabilidad y soporte evaluados según aplique.

### Regla de recomendación

- **Lista para refinamiento/desarrollo:** no hay indicadores rojos y no hay preguntas críticas sin responder.
- **Lista con observaciones:** no hay bloqueos rojos, pero existen estados amarillos que el equipo acepta explícitamente.
- **No lista:** existe al menos un rojo o una pregunta crítica sin resolver.
- **Evaluación incompleta:** demasiados indicadores no evaluables para emitir una recomendación confiable.

No usar un promedio para ocultar bloqueos. Se puede mostrar un porcentaje de cumplimiento informativo, pero el estado general lo determinan los bloqueos y la suficiencia de evidencia.

## Contrato de salida de cada agente

Cada revisión debe devolver datos equivalentes a:

```json
{
  "agent": "revisor_tecnico",
  "findings": [
    {
      "indicator": "viabilidad_tecnica",
      "status": "partial",
      "severity": "medium",
      "summary": "No se identifica el sistema fuente del dato.",
      "evidence": "Texto o referencia exacta de la HDU/contexto, si existe.",
      "question": "¿Qué sistema es la fuente de verdad?",
      "assumption": null,
      "recommendation": "Aclarar el sistema y la dependencia antes de estimar."
    }
  ]
}
```

Estados internos: `pass`, `partial`, `fail`, `not_evaluable`, `not_applicable`. Severidad: `low`, `medium`, `high`, `critical`. El informe traduce esos valores a etiquetas y colores. Si no existe evidencia textual, usar `evidence: null` y decirlo; nunca fabricar citas.

## Formato del informe final

```markdown
# Evaluación de HDU: <ID / título>
**Resultado:** 🔴 No lista
**Fecha:** <fecha> · **Versión evaluada:** <versión>

## Resumen ejecutivo
<Qué está bien, qué bloquea y decisión recomendada en lenguaje claro.>

## Indicadores
| Estado | Indicador | Evaluación | Evidencia / acción requerida |
|---|---|---|---|
| 🟢 | Valor de negocio | ... | ... |
| 🟡 | Criterios de aceptación | ... | ... |
| 🔴 | Seguridad y datos | ... | ... |
| ⚪ | Operación y calidad | No evaluable | Falta ... |

## Bloqueos
1. <Hallazgo, impacto y pregunta o cambio requerido.>

## Observaciones por perspectiva
### Negocio
### Criterios y calidad
### Técnica

## Preguntas abiertas
| Prioridad | Pregunta | Responsable sugerido |

## Supuestos y limitaciones
<Fuentes consultadas, material faltante y supuestos explícitos.>
```

El informe debe ser fácil de leer sin depender del color: cada estado lleva texto/emoji y descripción. Para una salida HTML o PDF, mantener contraste accesible y usar iconos/etiquetas además del color.

## Base de conocimiento de los agentes

Los agentes toman estos cinco materiales como fuente de referencia para sus evaluaciones:

1. **Plantilla y estándar de HDU:** campos obligatorios, criterios aceptables y convenciones vigentes para las HDU de Bci.
2. **Criterios de aceptación/Definition of Ready:** qué condiciones hacen que una historia esté lista y cuáles son bloqueantes.
3. **Arquitectura y catálogo de sistemas:** diagramas, APIs, fuentes de verdad, restricciones y dependencias conocidas.
4. **Estándares no funcionales:** seguridad, privacidad, rendimiento, disponibilidad, accesibilidad y observabilidad que aplican al producto.
5. **Casos calibrados:** HDU históricas aceptadas/rechazadas y la razón, con datos sensibles eliminados.

Los fragmentos consultados conservan título, versión/fecha, dueño, sección/página y texto fuente. Cada agente recupera el material pertinente a su función: negocio consulta la plantilla HDU y Definition of Ready; calidad consulta la plantilla HDU, Definition of Ready y casos calibrados; técnico consulta arquitectura y estándares no funcionales; integrador consulta los cinco materiales y aplica los indicadores y reglas de recomendación de este README.

Los cinco materiales de referencia están disponibles en [`base_conocimiento/`](base_conocimiento/README.md).

## Prácticas de calidad del sistema

- Separar hechos de la HDU, reglas del conocimiento organizacional e inferencias del agente.
- Pedir que cada hallazgo cite texto de entrada o fuente de conocimiento identificable.
- Declarar explícitamente información faltante y nivel de confianza; no convertir incertidumbre en “cumple”.
- Mantener umbrales y políticas en configuración versionada, no enterrados en prompts.
- Registrar versión de prompts, fuentes consultadas y decisiones humanas para auditoría y calibración.
- Evitar incluir secretos o datos personales innecesarios en la entrada y el informe.

