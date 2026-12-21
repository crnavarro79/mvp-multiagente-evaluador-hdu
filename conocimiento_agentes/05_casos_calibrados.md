# 05. Casos calibrados

**Versión:** 1.0 · **Dueño:** Product Owner y QA · **Estado:** vigente

## Caso A: normalmente aceptable para refinamiento

**HDU:** Como cliente autenticado, quiero consultar el estado de mi pedido para saber si está preparando o listo para recoger.

**Criterios:** dado un pedido propio confirmado, cuando consulto el detalle, entonces veo estado y última actualización; dado un pedido ajeno, cuando intento abrirlo, entonces no veo sus datos y recibo una respuesta de acceso denegado.

**Evaluación de referencia:** 🟢 actor y beneficio claros; 🟢 criterios verificables; 🟡 falta acordar frescura máxima de la actualización; 🟡 confirmar cómo se registra acceso denegado. Recomendación: lista con observaciones si el equipo acepta resolver los dos amarillos durante refinamiento.

## Caso B: no listo

**HDU:** Como usuario quiero que el sistema procese pagos rápido.

**Evaluación de referencia:** 🔴 no identifica tipo de usuario, resultado preciso, método o estados; 🔴 “rápido” no es medible; ⚪ no se sabe si requiere captura, autorización, reversa o manejo de rechazo. Recomendación: no lista; pedir flujo, resultado y reglas de error antes de estimar.

## Caso C: requiere contexto técnico

**HDU:** Como operador quiero exportar el reporte mensual de ventas.

**Evaluación de referencia:** 🟢 objetivo general identificable; 🟡 faltan columnas, filtros y formato; ⚪ no hay volumen, permisos ni sistema fuente. Recomendación: evaluación incompleta hasta que negocio concrete el reporte y arquitectura indique la fuente y límites.

## Uso de los casos

Conservar la decisión humana y su justificación, y etiquetar falsos positivos y falsos negativos para mantener la calibración. Aplicar estos casos junto con las reglas vigentes del producto.

