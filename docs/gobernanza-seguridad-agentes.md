# Gobernanza de seguridad y registro del sistema multiagente

**Estado:** requisito obligatorio para el runtime de evaluación de HDU.  
**Alcance:** registro de actividad del coordinador, revisores, integrador y generación de artefactos.

## Archivo y formato

Cada ejecución produce un documento JSON UTF-8 válido en `logs/evaluacion_<ID>_<AAAA-MM-DD>.json`. El documento contiene un objeto raíz con `version_esquema`, `id_ejecucion` y un arreglo `eventos`. Cada elemento del arreglo representa un evento. No se usa JSON Lines ni la extensión `.log`.

El escritor debe validar el documento al guardarlo. Las escrituras concurrentes deben serializarse para evitar pérdida o mezcla de eventos. Al actualizar el archivo, se debe escribir de forma atómica (archivo temporal y reemplazo) y conservar una copia de respaldo protegida si la política de despliegue lo exige.

## Campos del documento y de cada evento

| Campo | Tipo | Obligatorio | Significado |
|---|---|---:|---|
| `observacion_migracion` | cadena o `null` | No | Nota sobre una migración histórica del registro; se omite en registros nuevos salvo que haga falta explicar datos no disponibles. |
| `version_esquema` | cadena | Sí | Versión del formato de este registro, por ejemplo `1.0`. Permite interpretar futuras evoluciones. |
| `id_ejecucion` | cadena | Sí | Identificador aleatorio y único de una evaluación completa. No debe contener nombres, números de cliente ni otros datos personales. |
| `eventos` | arreglo | Sí | Eventos de la ejecución, ordenados por `fecha_hora_utc`; si dos eventos comparten hora, se conserva el orden de escritura. |
| `id_evento` | cadena | Sí | Identificador único del evento dentro de la ejecución. |
| `tipo_evento` | cadena | Sí | Acción registrada, por ejemplo `evaluacion_iniciada`, `revision_iniciada`, `revision_finalizada`, `markdown_generado` o `evaluacion_finalizada`. |
| `fecha_hora_utc` | cadena RFC 3339 UTC o `null` | Sí | Instante en UTC, por ejemplo `2026-12-21T16:08:15Z`. `null` solo se acepta al migrar registros históricos sin hora disponible; nunca inventar una hora pasada. |
| `agente_id` | cadena o `null` | Sí | Rol que produjo el evento: `coordinador`, `negocio`, `calidad`, `tecnico` o `integrador`. `null` si el evento no corresponde a un agente. |
| `id_correlacion` | cadena | Sí | Identificador que relaciona eventos de un mismo paso o actividad. Usar el `id_ejecucion` si no se requiere una correlación más específica. |
| `resultado` | cadena | Sí | Estado breve en español, por ejemplo `iniciado`, `correcto`, `fallido`, `no_lista` o `evaluacion_incompleta`. |
| `duracion_ms` | entero no negativo o `null` | Sí | Duración medida del paso en milisegundos, desde el inicio hasta el cierre del paso, usando reloj monotónico. Si el runtime no midió el paso, registrar `null`; no inferir ni reconstruir duraciones. |
| `instruccion` | cadena o `null` | No | Ruta/nombre y versión o hash de la ficha de rol utilizada; nunca volcar el prompt completo. |
| `modelo_id` | cadena o `null` | Sí cuando `agente_id` no sea `null` | Identificador del modelo que ejecutó el evento, exactamente como lo expone el runtime (proveedor/modelo y versión o despliegue si están disponibles). No registrar claves, credenciales ni parámetros secretos. Si el runtime no expone el modelo, registrar `no_disponible` y una limitación/error sanitizado; no inferirlo. Permite auditar la asignación por rol y comparar calidad, costo y latencia. |
| `esfuerzo_razonamiento` | cadena o `null` | Sí cuando `agente_id` no sea `null` | Nivel de razonamiento configurado para el agente (por ejemplo `bajo`, `medio`, `alto` o `no_especificado`), expresado en español. Se toma de la asignación efectiva del runtime; no se infiere. |
| `instrucciones_desarrollador` | cadena o `null` | Sí cuando `agente_id` no sea `null` | Resumen breve en español de la misión/instrucción aplicada y referencia a la ficha/version. No guardar el texto completo del prompt, deliberación ni contenido sensible. |
| `fuentes` | arreglo de cadenas | No | Materiales consultados con ruta, versión y sección/localizador cuando esté disponible. No incluir el contenido completo de fuentes. |
| `resumen` | cadena o `null` | No | Resultado factual y breve del paso, redactado sin datos personales/financieros. No incluir razonamiento privado. |
| `artefacto` | cadena o `null` | No | Ruta relativa de un archivo generado por la ejecución. No incluir rutas con datos personales. |
| `error_codigo` | cadena o `null` | No | Código técnico estable y sanitizado; no incluir mensajes con tokens, payloads o datos protegidos. |
| `indicador_bloqueante` | cadena o `null` | No | Identificador del indicador que determina un resultado bloqueado, cuando aplique. |

Los nombres de campos y los valores controlados se escriben en español. Los nombres de productos, rutas o identificadores de fuentes pueden conservar su nombre oficial. No registrar campos vacíos que no aporten evidencia; para campos opcionales omitidos o desconocidos, se permite `null` según la tabla.

## Eventos mínimos

Registrar el inicio y cierre de la evaluación; inicio y cierre de cada agente/paso relevante; fichas e instrucciones utilizadas; fuentes consultadas con versión y sección; duración medida, si el runtime puede medirla; fallas técnicas sanitizadas; generación del informe; y resultado global. Si se corrige, filtra o rechaza una entrada por seguridad, registrar el hecho y su código, sin copiar la entrada sensible.

## Controles de seguridad y privacidad

- **Minimización:** registrar referencias a evidencia (archivo, sección o identificador de criterio), no copias de HDU, payloads ni resultados financieros. Incluir solo los datos necesarios para reconstruir el flujo.
- **Redacción:** excluir tokens, credenciales, claves, cookies, datos personales y financieros, identificadores de cliente/cuenta, y secretos en mensajes de error. Aplicar redacción antes de serializar y validar el resultado redactado.
- **Identificadores:** generar identificadores de ejecución/evento no derivados de datos del cliente. No registrar hashes simples de datos personales o financieros; pueden ser reversibles por búsqueda.
- **Acceso:** restringir lectura y escritura al runtime y a operadores autorizados mediante mínimo privilegio. Separar permisos de lectura y administración cuando sea posible.
- **Protección:** cifrar el archivo en reposo y el almacenamiento/transferencia según los controles aprobados del entorno. Proteger copias de respaldo con controles equivalentes.
- **Integridad:** restringir modificación y borrado; cuando el entorno lo soporte, usar almacenamiento inmutable o mecanismo de integridad verificable. Registrar quién accede o administra los logs en el sistema de auditoría de plataforma.
- **Retención:** definir plazo, ubicación y eliminación segura según la política aprobada de la organización; no conservar indefinidamente por defecto.
- **Contenido del agente:** nunca registrar chain-of-thought, prompts completos ni deliberación interna. Registrar solo conclusiones, referencias y decisiones observables.

## Ejemplo válido

```json
{
  "version_esquema": "1.0",
  "id_ejecucion": "eval-8f3c2b",
  "eventos": [
    {
      "id_evento": "evt-001",
      "tipo_evento": "revision_finalizada",
      "fecha_hora_utc": "2026-12-21T16:08:15Z",
      "agente_id": "tecnico",
      "modelo_id": "GPT-6",
      "esfuerzo_razonamiento": "alto",
      "instrucciones_desarrollador": "Perfil .codex/agents/hdu-tecnico.toml: evaluar arquitectura, contratos, seguridad y operación; versión del repositorio.",
      "id_correlacion": "eval-8f3c2b",
      "resultado": "correcto",
      "duracion_ms": 1250,
      "instruccion": ".codex/agents/hdu-tecnico.toml, versión del repositorio",
      "fuentes": ["HDU-001, criterios 04-05", "base_conocimiento/03_arquitectura_catalogo_sistemas.md, sección Recorrido de una petición"],
      "resumen": "Revisión terminada; se registraron preguntas sobre contratos y autorización.",
      "error_codigo": null
    }
  ]
}
```

El ejemplo usa datos ficticios y no debe copiarse como identificador real.

La implementación del escritor debe completar `modelo_id`, `esfuerzo_razonamiento` e `instrucciones_desarrollador` para cada evento atribuido a un agente. Debe usar la asignación efectiva del runtime; las fichas del repositorio sirven como fuente cuando el runtime ha cargado esas fichas. Si el runtime no expone un valor, conservar `no_disponible` o `no_especificado` e indicar la limitación de forma sanitizada.

## Uso del escritor

`scripts/generar-log-evaluacion.mjs` recibe un documento JSON con `id_ejecucion` y `eventos`. En cada evento, el coordinador entrega en `runtime.modelo_id` y `runtime.esfuerzo_razonamiento` los valores efectivamente resueltos que exponga el entorno. El escritor los traslada al evento final y omite el objeto `runtime`. Si faltan, usa los valores de ausencia definidos en esta guía.

Para los roles con perfil, `modelo_configurado` y `esfuerzo_configurado` muestran la configuración TOML como información adicional. Estos campos no acreditan la ejecución del modelo. Si el entorno no expone la asignación efectiva, la configuración no permite recuperar el dato real.

```powershell
node scripts/generar-log-evaluacion.mjs entrada.json logs/evaluacion_HDU-XXX_AAAA-MM-DD.json
node --test scripts/generar-log-evaluacion.test.mjs
```

El coordinador debe reunir los eventos y realizar una sola escritura por destino. El escritor reemplaza el documento completo. La aplicación que lo invoque debe serializar las escrituras si mantiene un registro incremental.

## Fallo de auditoría

Si no se puede crear o actualizar el documento JSON, o falla la redacción/validación de un evento obligatorio, detener la evaluación antes de continuar y reportar el fallo de auditoría sin incluir contenido sensible. La ubicación, cifrado, permisos, retención, respaldo e integridad se configuran en la aplicación que implementa el runtime.
