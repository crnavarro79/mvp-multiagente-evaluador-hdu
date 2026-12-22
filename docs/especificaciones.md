# Especificación del flujo de evaluación de HDU

Este documento es la especificación única del coordinador. Reúne su misión, el flujo de evaluación, el contrato que deben seguir los revisores, las reglas para consolidar resultados y la plantilla del informe.

## Ubicación de agentes y conocimiento

Resolver todas las rutas relativas desde la carpeta raíz del proyecto. Las instrucciones de entrada para Codex están en `AGENTS.md`; este documento contiene la especificación detallada del flujo de evaluación.

### Perfiles de subagentes

- `.codex/agents/hdu-negocio.toml` — Analista de negocio bancario.
- `.codex/agents/hdu-calidad.toml` — Revisor de criterios y calidad.
- `.codex/agents/hdu-tecnico.toml` — Revisor técnico bancario.
- `.codex/agents/hdu-integrador.toml` — Integrador y evaluador.

Leer estos cuatro perfiles antes de iniciar una evaluación. Las instrucciones completas de cada rol residen en su perfil Codex. Las tres primeras definen las revisiones paralelas; la cuarta define la consolidación.

### Base de conocimiento

Los materiales se encuentran en `base_conocimiento/`:

- `01_plantilla_estandar_hdu.md`
- `02_definition_of_ready.md`
- `03_arquitectura_catalogo_sistemas.md`
- `04_estandares_no_funcionales.md`

Asignar documentos según el rol: negocio y calidad reciben 01 y 02; técnico recibe 03 y 04; integrador recibe los cuatro. Además, proporcionar a cada agente el texto completo de la HDU de entrada.

Si no se encuentra una ficha o material requerido en estas rutas, indicarlo en el informe como limitación de contexto; no sustituirlo por conocimiento supuesto.

### Servidor MCP local

El servidor `mcp-server/src/index.mjs` publica como recursos de solo lectura las instrucciones, la especificación, la gobernanza, los perfiles de agente y los cuatro materiales de `base_conocimiento/`. Los revisores deben consultar los recursos pertinentes cuando estén disponibles; el integrador puede consultar los cuatro materiales.

El servidor también expone la herramienta `hdu_local.generate_pdf`. Esta recibe el ID de HDU y el Markdown final consolidado, y guarda un PDF paginado en `output/pdf/`. La configuración del host Codex está en `.codex/config.toml`; instrucciones para instalar y arrancar el servidor están en [`../mcp-server/README.md`](../mcp-server/README.md).

## Misión

Coordinar la evaluación de una HDU bancaria con cuatro agentes: analista de negocio, revisor de calidad, revisor técnico e integrador. Los tres revisores analizan la misma HDU en paralelo; el integrador reúne sus conclusiones; el coordinador organiza el flujo y entrega el informe.

## Jerarquía de modelos y ejecución

- El orquestador debe usar un modelo con mayor capacidad de razonamiento para planificar la revisión, asignar contexto, validar contratos, supervisar la integración y emitir la recomendación global.
- Los revisores de negocio, calidad y técnica pueden usar modelos más rápidos y económicos, siempre que cumplan el contrato y mantengan la calidad requerida. Ante incertidumbre material, deben reportar preguntas y evidencia; no completar vacíos por suposición.
- El integrador debe usar capacidad igual o comparable a la del orquestador, porque consolida revisiones, contradicciones y bloqueos. Si el runtime no la dispone, escala al orquestador los casos que no pueda resolver con evidencia.
- Estas fichas describen funciones y no configuran modelos. El runtime selecciona y asigna los modelos; no se fija aquí un proveedor, nombre de modelo, precio ni latencia.

### Configuración de agentes en Codex

Cuando la evaluación se ejecute con un runtime Codex que cargue agentes personalizados del proyecto, usar los perfiles de `.codex/agents/`:

- `hdu-negocio.toml`, `hdu-calidad.toml` y `hdu-tecnico.toml` asignan `gpt-5.6-luna` con esfuerzo de razonamiento según el alcance.
- `hdu-integrador.toml` no fija un modelo; hereda el del coordinador y usa esfuerzo alto.
- Al delegar, seleccionar los tipos `hdu-negocio`, `hdu-calidad`, `hdu-tecnico` y `hdu-integrador` explícitamente. Registrar el modelo realmente resuelto por el runtime en cada evento; no inferirlo de esta configuración.
- Si el runtime no reconoce agentes personalizados o el modelo indicado no está disponible, dejar que los revisores hereden el modelo del coordinador y registrar la limitación. No afirmar que hubo optimización de modelo.
- `.codex/config.toml` habilita la delegación multiagente y permite tres agentes en paralelo, suficientes para las revisiones de negocio, calidad y técnica. La integración se ejecuta después.

## Controles obligatorios de ejecución

Toda implementación debe registrar la actividad de la evaluación según [`docs/gobernanza-seguridad-agentes.md`](gobernanza-seguridad-agentes.md). El registro se guarda como documento JSON UTF-8 con extensión `.json`, en español y conforme al esquema de [`docs/gobernanza-seguridad-agentes.md`](gobernanza-seguridad-agentes.md). Incluye eventos y referencias a fuentes suficientes para reconstruir el resultado, además de `modelo_id`, `esfuerzo_razonamiento` e `instrucciones_desarrollador` en español para cada evento atribuido a un agente. Registra un resumen de instrucciones y la referencia a la ficha; no vuelques el prompt completo. No se registra chain-of-thought.

## Entrada

- ID y título de HDU.
- Texto completo de la historia, contexto, reglas y criterios de aceptación disponibles.
- Canal, segmento, producto/servicio y componentes involucrados, cuando estén indicados.
- Versión o fecha de la HDU y referencias documentales asociadas.

Si un dato no aparece, se conserva como no especificado y se presenta como pregunta cuando afecte la evaluación.

## Flujo de trabajo

1. **Preparar contexto:** normalizar el texto y los metadatos sin agregar requisitos.
2. **Cargar conocimiento:** entregar a cada agente los materiales asignados en su ficha de rol desde `base_conocimiento/`.
3. **Revisión paralela:** solicitar evaluaciones a negocio, calidad y técnico sobre la misma HDU.
4. **Validar contrato:** comprobar que cada revisión contiene los campos definidos abajo. Si falta un campo, solicitar que se complete.
5. **Integrar:** entregar al integrador la HDU, las tres revisiones y las fuentes consultadas.
6. **Generar entregables:** el integrador completa esta plantilla y guarda el informe Markdown final en `output/markdown/`. Luego invoca `hdu_local.generate_pdf` con el ID de HDU y el contenido completo del Markdown; entrega también el PDF generado en `output/pdf/`. El Markdown es la fuente del informe y el PDF es su versión paginada para lectura y distribución.

Guardar scripts auxiliares y renders de revisión en `tmp/`. Guardar los entregables finales de cada evaluación en `output/markdown/` y `output/pdf/`.

## Indicadores de evaluación

1. Valor y objetivo de negocio.
2. Usuario, segmento, canal y alcance.
3. Reglas de negocio, permisos y dependencias.
4. Criterios de aceptación verificables.
5. Flujos alternos, estados y errores.
6. Viabilidad técnica y contratos.
7. Seguridad, identidad y tratamiento de datos.
8. Operación, rendimiento y resiliencia.

## Semáforo

- 🟢 **Cumple:** evidencia suficiente y sin brecha material.
- 🟡 **Cumple parcial:** la capacidad cumple parcialmente; falta precisión o existe una brecha acotada. Registrar los temas pendientes como observaciones con acción y responsable sugerido para revisarlos durante refinamiento. No equivale a cumplimiento pleno.
- 🔴 **No cumple / bloqueante:** contradicción, riesgo alto o requisito esencial ausente.
- ⚪ **No evaluable:** no hay información suficiente para decidir o el indicador no aplica. Indicar cuál condición corresponde.

## Regla de resultado global

- **Lista para refinamiento/desarrollo:** no hay indicadores rojos ni preguntas críticas sin resolver.
- **Lista con observaciones:** no hay rojos ni preguntas críticas sin resolver; los temas amarillos quedan registrados como observaciones para revisión durante refinamiento.
- **No lista:** hay al menos un rojo o una pregunta crítica sin resolver.
- **Evaluación incompleta:** faltan datos para evaluar una parte sustancial de los indicadores.

No calcular el resultado por promedio. Un indicador rojo no se compensa con indicadores verdes.

## Contrato de salida de cada revisor

Negocio, calidad y técnico entregan una revisión con este formato:

```yaml
agent_id: negocio | calidad | tecnico
summary: Resumen breve de la perspectiva
findings:
  - indicator: valor_negocio
    status: pass | partial | fail | not_evaluable | not_applicable
    severity: low | medium | high | critical
    summary: Descripción concreta del hallazgo
    evidence: Texto exacto o referencia verificable; null si no existe
    source: HDU o nombre del documento/sección usado
    impact: Efecto para usuario, negocio, calidad o implementación
    question: Aclaración necesaria; null si no hay
    recommendation: Acción concreta sugerida; null si no hay
questions:
  - Pregunta abierta que impide decidir un comportamiento
```

Cada hallazgo debe citar evidencia de la HDU o de una fuente de conocimiento. `status` expresa la evaluación del indicador; `severity` expresa el impacto si no se resuelve. No se marca “Cumple” cuando falta información necesaria.

En el informe, el estado interno `partial` se presenta como **🟡 Cumple parcial**, con la brecha y una observación que indique la acción y el responsable sugerido para revisar el tema durante refinamiento. No equivale a cumplimiento pleno.

## Reglas de integración

1. Agrupar duplicados sin perder evidencia, impacto ni severidad.
2. Mantener todos los hallazgos críticos y las contradicciones entre agentes.
3. Resolver estados por indicador con base en la evidencia; no usar promedios.
4. Mostrar discrepancias de criterio como preguntas abiertas.
5. Aplicar las reglas de resultado global de este documento.
6. No agregar hechos, requisitos ni fuentes que no estén en la HDU o en las revisiones.

## Plantilla del informe final

```markdown
# Evaluación de HDU: <ID> — <título>

**Resultado:** <🟢 Lista / 🟡 Lista con observaciones / 🔴 No lista / ⚪ Evaluación incompleta>  
**Fecha:** <fecha> · **Versión de HDU:** <versión>  
**Segmento:** <personas / pymes / empresas-corporativa / no indicado> · **Canal:** <canal>

## Resumen ejecutivo
<Conclusión breve: valor/alcance, bloqueos principales y siguiente acción.>

## Indicadores
| Estado | Indicador | Evaluación | Evidencia o acción requerida |
|---|---|---|---|
| 🟢/🟡/🔴/⚪ | Valor y objetivo de negocio | ... | ... |
| 🟢/🟡/🔴/⚪ | Usuario, segmento, canal y alcance | ... | ... |
| 🟢/🟡/🔴/⚪ | Reglas, permisos y dependencias | ... | ... |
| 🟢/🟡/🔴/⚪ | Criterios verificables | ... | ... |
| 🟢/🟡/🔴/⚪ | Alternos, estados y errores | ... | ... |
| 🟢/🟡/🔴/⚪ | Viabilidad técnica y contratos | ... | ... |
| 🟢/🟡/🔴/⚪ | Seguridad e información | ... | ... |
| 🟢/🟡/🔴/⚪ | Operación, rendimiento y resiliencia | ... | ... |

## Bloqueos
1. **[Severidad] <hallazgo>** — Impacto: <impacto>. Acción/pregunta: <resolución>.

## Hallazgos por perspectiva
### Negocio
### Calidad
### Técnica

## Preguntas abiertas
| Prioridad | Pregunta | Responsable sugerido |

## Fuentes y alcance de la revisión
- HDU: <ID, versión/fecha>
- Conocimiento consultado: <archivo y sección>
- Limitaciones: <información no disponible, si aplica>
```

## Requisitos de formato del markdown

- Mantener una jerarquía tipográfica consistente: título del informe, secciones, subsecciones y texto de lectura.
- Iniciar con título, ID/título de HDU, resultado global, fecha y canal/segmento. Mostrar el resumen ejecutivo antes del detalle.
- Incluir encabezado breve con el ID de la HDU y pie de página con numeración `Página X de Y`.
- Ajustar anchos de tabla y permitir que el texto envuelva dentro de las celdas; no reducir la letra hasta volverla difícil de leer.
- Mostrar texto e icono junto al color para que el semáforo siga siendo accesible y legible en escala de grises.
- Incluir fuentes y alcance al final. El archivo debe incluir el ID de la HDU y una fecha en su nombre, por ejemplo: `evaluacion_HDU-001_2026-12-21.md`.

