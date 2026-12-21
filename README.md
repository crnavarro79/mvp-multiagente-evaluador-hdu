# Evaluador multiagente de HDU

Diseño inicial de un sistema que revisa una Historia de Usuario (HDU) desde los puntos de vista de negocio y técnico, y entrega un informe consolidado, legible y trazable.

## Objetivo

Recibir una HDU y su contexto, detectar vacíos o riesgos antes de que llegue a desarrollo y emitir una recomendación sustentada. El sistema no reemplaza la decisión del Product Owner, negocio o arquitectura: hace explícita la evidencia disponible y lo que falta.

## Contexto institucional público de Bci

Este proyecto se basa en Bci (Banco de Crédito e Inversiones). La información corporativa pública describe a Bci como una corporación de soluciones financieras, con propósito de “atrevernos a hacer una diferencia”, visión orientada a innovación, cercanía y experiencia de clientes, y valores de integridad, respeto y excelencia. La Memoria Integrada 2024 también destaca eficiencia operacional, innovación tecnológica, administración prudente de riesgos y estándares éticos. Bci presenta ofertas para personas y empresas, con necesidades y experiencias de canal distintas.

Este contexto puede ayudar al agente de negocio a formular preguntas sobre valor para el cliente, experiencia, eficiencia y riesgos. Es orientación institucional, no una regla de aceptación: no permite inferir políticas internas, requisitos regulatorios aplicables, métricas, prioridades de producto ni controles técnicos. Para esos criterios hacen falta fuentes internas aprobadas y vigentes.

Fuentes públicas consultadas el 21 de diciembre de 2026:

- [Sobre Bci: propósito, visión, valores y perfil](https://www.bci.cl/investor-relations/informacion-corporativa/sobre-bci)
- [Memoria Integrada Bci 2024: misión, visión, propósito y valores](https://cdn3.bci.cl/uploads/cad9b48f-1054-41c2-8520-32f3dd6dac2e/original/MEMORIA_Bci_2024_FINAL.pdf#page=8)
- [Bci Personas](https://www.bci.cl/personas)
- [Bci Empresas: perfil y propuesta para empresas](https://www.bci.cl/empresas/nosotros)

## Agentes propuestos

| Agente | Perspectiva | Qué revisa | Salida principal |
|---|---|---|---|
| 1. Analista de negocio | Valor y alcance | Actor/usuario, necesidad, resultado esperado, alineación con objetivo, alcance, reglas de negocio, supuestos y dependencias de negocio | Hallazgos, preguntas y evaluación de valor/alcance |
| 2. Revisor de criterios y calidad | Testabilidad | Criterios de aceptación, formato Given/When/Then cuando aplique, casos límite, ambigüedad, consistencia entre historia y criterios, definición de terminado | Criterios verificables, contradicciones y escenarios faltantes |
| 3. Revisor técnico | Viabilidad y arquitectura | Sistemas y datos afectados, integraciones, seguridad, privacidad, rendimiento, observabilidad, migraciones, compatibilidad, deuda técnica y dependencias | Riesgos técnicos, impactos, preguntas y supuestos técnicos |
| 4. Integrador y evaluador | Consistencia global | Contrasta los resultados de los otros tres agentes, elimina duplicados, detecta conflictos, calcula estado por indicador y redacta recomendación e informe | Informe final, semáforo, bloqueos y próximos pasos |

El integrador no debe inventar evidencia. Si los revisores discrepan, presenta la discrepancia y solicita resolución humana. El sistema debe conservar qué agente produjo cada hallazgo y qué fragmento de entrada lo sustenta.

## Flujo

1. **Preparar entrada:** recibir la HDU, identificador, producto/equipo y documentos de contexto disponibles. Registrar versiones o fechas de las fuentes.
2. **Comprobar suficiencia:** verificar que hay una historia que evaluar. Marcar como “Información insuficiente” si falta contexto esencial; no inferir requisitos como si fueran hechos.
3. **Revisión paralela:** los agentes 1, 2 y 3 revisan la misma entrada y devuelven hallazgos estructurados con evidencia, impacto, severidad y preguntas abiertas.
4. **Consolidar:** el agente 4 agrupa duplicados, resuelve etiquetas, identifica contradicciones y calcula indicadores. Un hallazgo crítico sin resolver no puede desaparecer por agregación.
5. **Emitir informe:** generar Markdown legible y, opcionalmente, JSON para integraciones. Incluir fecha, versión de la HDU, fuentes utilizadas y limitaciones.
6. **Revisión humana:** negocio/PO acepta, corrige o rechaza observaciones. Guardar la resolución para mejorar criterios y medir falsos positivos.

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

## Conocimiento que conviene proporcionar

Para que la evaluación refleje tus reglas reales, sería útil cargar estos materiales versionados y con dueño:

1. **Plantilla y estándar de HDU:** campos obligatorios, criterios aceptables y convenciones (incluido si “HDU” en tu organización tiene otro significado).
2. **Criterios de aceptación/Definition of Ready:** qué condiciones hacen que una historia esté lista y cuáles son bloqueantes.
3. **Arquitectura y catálogo de sistemas:** diagramas, APIs, fuentes de verdad, restricciones y dependencias conocidas.
4. **Estándares no funcionales:** seguridad, privacidad, rendimiento, disponibilidad, accesibilidad y observabilidad que aplican al producto.
5. **Casos calibrados:** HDU históricas aceptadas/rechazadas y la razón, con datos sensibles eliminados.

Cada fragmento recuperado para un agente debería incluir título, versión/fecha, dueño, sección/página y texto fuente. Priorizar recuperación de fragmentos relevantes sobre pegar un corpus completo en cada prompt. Definir acceso por agente: negocio necesita la HDU y sus reglas de negocio; calidad necesita plantilla y Definition of Ready; técnico necesita arquitectura y estándares; integrador necesita la matriz de indicadores y reglas de decisión.

Los cinco materiales de referencia están disponibles en [`conocimiento_agentes/`](conocimiento_agentes/README.md).

## Controles de calidad del sistema

- Separar hechos de la HDU, reglas del conocimiento organizacional e inferencias del agente.
- Pedir que cada hallazgo cite texto de entrada o fuente de conocimiento identificable.
- Declarar explícitamente información faltante y nivel de confianza; no convertir incertidumbre en “cumple”.
- Mantener umbrales y políticas en configuración versionada, no enterrados en prompts.
- Registrar versión de prompts, fuentes consultadas y decisiones humanas para auditoría y calibración.
- Evitar incluir secretos o datos personales innecesarios en la entrada y el informe.

## Próxima decisión de diseño

Antes de implementar, conviene acordar el significado de “lista”: si el objetivo es preparar refinamiento, iniciar desarrollo o aprobar una entrega; y cuáles indicadores son bloqueantes para cada etapa. El diseño anterior usa “lista para refinamiento/desarrollo” como recomendación preliminar configurable.
