# mvp-multiagente-evaluador-hdu

**Trabajo final del curso _Advanced Prompt Engineering for Generative AI_, impartido por la Universidad Adolfo Ibáñez.**

Sistema multiagente para evaluar Historias de Usuario (HDU) de productos bancarios de Bci, desde las perspectivas de negocio, calidad y tecnología, y generar un informe consolidado en Markdown y PDF.

## Objetivo

Recibir una HDU y su contexto, detectar vacíos o riesgos antes de que llegue a desarrollo y emitir una recomendación sustentada. El sistema no reemplaza la decisión del Product Owner, negocio o arquitectura: hace explícita la evidencia disponible y lo que falta.

## Contexto bancario de Bci para las evaluaciones

Las HDU pueden corresponder a distintos segmentos y canales: banca personas, pymes y empresas, además de experiencias digitales web y móvil. El dominio incluye servicios como cuentas, tarjetas, pagos y transferencias, créditos, inversiones y servicios financieros para empresas. El canal, el perfil del cliente, el producto y los sistemas implicados cambian las reglas, los permisos, los datos y los criterios de aceptación relevantes. Este contexto se basa en las páginas de [Bci Personas](https://www.bci.cl/personas), [Bci Pyme](https://www.bci.cl/pyme) y [Bci Empresas](https://www.bci.cl/empresas/nosotros).

El evaluador usa este contexto para clasificar la HDU y dirigir la revisión a los impactos pertinentes. No debe asumir que una regla de un segmento o producto aplica a otro: usa la HDU y los materiales de `base_conocimiento/` para confirmar el contexto específico.

## Roles y responsabilidades

| Agente | Perspectiva | Qué revisa | Salida principal |
|---|---|---|---|
| 1. Analista de negocio bancario | Valor y alcance | Segmento (personas, pymes o empresas/corporativa), canal, perfil/rol del cliente, producto o servicio financiero, necesidad, reglas de negocio, permisos funcionales, alcance y dependencias | Hallazgos de negocio, preguntas y evaluación de valor/alcance contextualizada al segmento y producto |
| 2. Revisor de criterios y calidad | Testabilidad | Criterios de aceptación, formato Given/When/Then cuando aplique, casos límite, flujos financieros alternos, estados, errores, ambigüedad y consistencia con la HDU | Criterios verificables, contradicciones y escenarios faltantes |
| 3. Revisor técnico bancario | Viabilidad y arquitectura | Frontend Angular responsivo/microfrontends, BFF, microservicios de negocio, contratos, sistemas centrales y terceros; identidad, datos financieros, seguridad, resiliencia, rendimiento y observabilidad | Riesgos técnicos, impactos en componentes e integraciones, preguntas y supuestos técnicos |
| 4. Integrador y evaluador | Consistencia global | Contrasta los resultados de los otros tres agentes, agrupa duplicados, detecta conflictos, resuelve el estado por indicador y redacta recomendación e informe | Informe final, semáforo, bloqueos y próximos pasos |

El integrador no debe inventar evidencia. Si los revisores discrepan, presenta la discrepancia como punto de resolución en el informe. El contrato conserva el agente que produjo cada hallazgo y la evidencia que lo sustenta. Para optimizar costo y latencia, el runtime puede usar modelos rápidos y económicos en las tres revisiones acotadas, y reservar mayor capacidad de razonamiento para el orquestador y la integración. Las fichas documentan esta preferencia, pero la asignación real de modelos se configura en el runtime.

## Flujo

1. **Preparar entrada:** recibir la HDU, identificador, producto/equipo y documentos de contexto. Registrar versiones o fechas de las fuentes.
2. **Cargar conocimiento:** los agentes consultan los materiales asignados en `base_conocimiento/` como base de referencia para evaluar la HDU.
3. **Revisión paralela:** los agentes 1, 2 y 3 revisan la misma entrada y devuelven hallazgos estructurados con evidencia, impacto, severidad y preguntas de aclaración cuando la HDU tenga vacíos.
4. **Consolidar:** el agente 4 agrupa duplicados, detecta contradicciones y resuelve el estado de cada indicador. Un hallazgo crítico sin resolver no puede desaparecer por agregación.
5. **Emitir informe:** generar el markdown legible definido en `docs/especificaciones.md`. Incluir fecha, versión de la HDU, fuentes consultadas y limitaciones detectadas.
6. **Revisión humana:** negocio/PO valida, corrige o rechaza observaciones. La especificación actual no define una función de persistencia de estas decisiones; si se requiere guardar resoluciones para calibración, debe incorporarse al runtime.

## Estructura del sistema

La especificación del sistema y los perfiles Codex están versionados en el repositorio. [`AGENTS.md`](AGENTS.md) es la entrada de instrucciones persistentes que Codex carga para este proyecto; [`docs/especificaciones.md`](docs/especificaciones.md) contiene el proceso detallado, el contrato de revisión, las reglas de consolidación y la plantilla del informe. Los cuatro perfiles de agente están en [`.codex/agents/`](.codex/agents/); la configuración multiagente y MCP del proyecto, en [`.codex/config.toml`](.codex/config.toml). El MCP local publica los materiales de referencia y la herramienta de generación PDF; sus instrucciones están en [`mcp-server/README.md`](mcp-server/README.md). La estructura general está en [`docs/estructura-multiagente.md`](docs/estructura-multiagente.md).

El registro JSON está especificado en [`docs/gobernanza-seguridad-agentes.md`](docs/gobernanza-seguridad-agentes.md). El escritor está en `scripts/generar-log-evaluacion.mjs`. Su uso y la conexión de metadatos del runtime se describen en esa guía.

## Instalar y conectar el MCP local

Requiere Node.js 20 o superior. Desde PowerShell, en la raíz del repositorio:

```powershell
Set-Location mcp-server
npm install
Set-Location ..
```

La configuración de [`.codex/config.toml`](.codex/config.toml) conecta el servidor `hdu_local` por stdio. Confirma que su opción `cwd` apunta a la raíz donde está este checkout. Abre la carpeta como proyecto confiable en Codex y reinicia Codex; el host inicia el MCP automáticamente. Comprueba el estado con `codex mcp list` o `/mcp` en la TUI.

Para revisar por separado los recursos y la herramienta, desde la raíz ejecuta:

```powershell
Set-Location mcp-server
npm run inspect
```

En MCP Inspector, lee algunos recursos `hdu://...` y llama a `generate_pdf` con un ID y Markdown. Inspector inicia el servidor como proceso hijo; para la conexión normal con Codex no ejecutes `npm start` aparte.

## Cómo ejecutar una evaluación en Codex

1. Abre Codex en la carpeta raíz del repositorio. Codex carga `AGENTS.md`; los perfiles `.codex/agents/*.toml` y `.codex/config.toml` habilitan la delegación y fijan el límite de agentes en paralelo.
2. Adjunta la HDU en formato markdown que quieres evaluar.
3. Envía el único prompt de ejecución, indicando solo cuál es la HDU:

```text
Evalúa la HDU adjunta.
```

El prompt solo identifica la HDU. `AGENTS.md` dirige internamente el proceso: consulta `docs/especificaciones.md`, obtiene los recursos MCP pertinentes, coordina los agentes y guarda el Markdown revisado y su PDF en las carpetas configuradas. Codex actúa como host de agentes y cliente MCP; el servidor MCP entrega recursos y expone la herramienta PDF, pero no ejecuta agentes por cuenta propia.

## Indicadores y semáforo

Evaluar cada indicador con uno de estos estados, acompañado siempre de una explicación y evidencia:

- 🟢 **Cumple:** hay evidencia suficiente y no se detectó una brecha material.
- 🟡 **Cumple parcial:** hay una brecha acotada, ambigüedad o supuesto que requiere aclaración. Registrar cada tema amarillo como observación con acción y responsable sugerido para revisarlo durante refinamiento; no equivale a cumplimiento pleno.
- 🔴 **No cumple / bloqueante:** falta un elemento esencial, hay contradicción o riesgo alto que impide considerar la HDU lista.
- ⚪ **No evaluable:** faltan datos o el indicador no aplica; explicar cuál de las dos condiciones se cumple.

Los indicadores canónicos están definidos en [`docs/especificaciones.md`](docs/especificaciones.md):

1. Valor y objetivo de negocio.
2. Usuario, segmento, canal y alcance.
3. Reglas, permisos y dependencias.
4. Criterios verificables.
5. Flujos alternos, estados y errores.
6. Viabilidad técnica y contratos.
7. Seguridad, identidad y tratamiento de datos.
8. Operación, rendimiento y resiliencia.

### Regla de recomendación

- **Lista para refinamiento/desarrollo:** no hay indicadores rojos y no hay preguntas críticas sin responder.
- **Lista con observaciones:** no hay indicadores rojos ni preguntas críticas sin resolver; los temas amarillos quedan registrados como observaciones para revisión durante refinamiento.
- **No lista:** existe al menos un rojo o una pregunta crítica sin resolver.
- **Evaluación incompleta:** faltan datos para evaluar una parte sustancial de los indicadores.

No calcular el resultado por promedio. Un indicador rojo no se compensa con verdes; el resultado global depende de los bloqueos y de que exista evidencia suficiente.

## Contrato de salida de cada agente

Cada revisión debe devolver los campos definidos en el contrato YAML de [`docs/especificaciones.md`](docs/especificaciones.md): `agent_id`, `summary`, `findings` y `questions`. Cada hallazgo incluye indicador, estado, severidad, resumen, evidencia, fuente, impacto, pregunta y recomendación. Un ejemplo abreviado:

```yaml
agent_id: tecnico
summary: Falta identificar una dependencia relevante.
findings:
  - indicator: viabilidad_tecnica_y_contratos
    status: partial
    severity: medium
    summary: No se identifica el sistema fuente del dato.
    evidence: Texto o referencia verificable de la HDU/contexto.
    source: HDU o nombre del documento/sección usado
    impact: La fuente no se puede validar antes de estimar.
    question: ¿Qué sistema es la fuente de verdad?
    recommendation: Aclarar el sistema y la dependencia antes de estimar.
questions:
  - ¿Qué sistema es la fuente de verdad?
```

Estados internos: `pass`, `partial`, `fail`, `not_evaluable`, `not_applicable`. Severidad: `low`, `medium`, `high`, `critical`. En el informe, `partial` se presenta como **🟡 Cumple parcial** e incluye una observación con acción y responsable sugerido para revisar el tema durante refinamiento. Si no existe evidencia textual, usar `evidence: null`; nunca fabricar citas.

## Informe final

La plantilla canónica, las secciones requeridas y los requisitos de paginación están en [`docs/especificaciones.md`](docs/especificaciones.md). Cada evaluación entrega el informe fuente Markdown y su representación PDF paginada. Cada semáforo debe seguir siendo legible sin depender solo del color.

## Base de conocimiento de los agentes

Los agentes toman estos cuatro materiales como fuente de referencia para sus evaluaciones:

1. **Plantilla y estándar de HDU:** campos obligatorios, criterios aceptables y convenciones vigentes para las HDU de Bci.
2. **Criterios de aceptación/Definition of Ready:** qué condiciones hacen que una historia esté lista y cuáles son bloqueantes.
3. **Arquitectura y catálogo de sistemas:** diagramas, APIs, fuentes de verdad, restricciones y dependencias conocidas.
4. **Estándares no funcionales:** seguridad, privacidad, rendimiento, disponibilidad, accesibilidad y observabilidad que aplican al producto.
Los fragmentos consultados conservan título, versión/fecha, dueño, sección/página y texto fuente. Cada agente recupera el material pertinente a su función: negocio y calidad consultan la plantilla HDU y Definition of Ready; técnico consulta arquitectura y estándares no funcionales; integrador consulta los cuatro materiales y aplica los indicadores y reglas de recomendación de este README.

Los cuatro materiales de referencia están disponibles en [`base_conocimiento/`](base_conocimiento/README.md).

## Prácticas de calidad del sistema

- Separar hechos de la HDU, reglas del conocimiento organizacional e inferencias del agente.
- Pedir que cada hallazgo cite texto de entrada o fuente de conocimiento identificable.
- Declarar explícitamente información faltante y nivel de confianza; no convertir incertidumbre en “cumple”.
- Mantener umbrales y políticas en configuración versionada, no enterrados en prompts.
- Registrar versión de prompts, fuentes consultadas y decisiones humanas para auditoría y calibración.
- Evitar incluir secretos o datos personales innecesarios en la entrada y el informe.



