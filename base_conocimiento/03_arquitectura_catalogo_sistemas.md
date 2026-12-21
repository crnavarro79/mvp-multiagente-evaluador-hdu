# 03. Arquitectura y catálogo de sistemas

**Versión:** 0.2 · **Dueño sugerido:** Arquitectura · **Estado:** vista conceptual; validar detalles contra la arquitectura desplegada

## Vista de arquitectura

La solución expone una experiencia web responsiva construida con Angular. El frontend se organiza como microfrontends: un Shell/orquestador carga módulos de negocio remotos. El tráfico atraviesa el borde (CDN, controles de seguridad y API Gateway). El Gateway sirve/enruta el frontend y las APIs hacia uno o más BFF. Cada BFF adapta y agrega APIs para su experiencia frontend y consume microservicios de negocio. Los microservicios realizan operaciones y persistencia sobre sistemas centrales, bases de datos o terceros.

```mermaid
graph TD
    Client["Navegadores web y móvil"] -->|Peticiones web y API| Edge["CDN, seguridad y API Gateway"]
    Edge -->|Carga de aplicación| Frontend["Angular responsivo: Shell / Orquestador + Microfrontends de negocio"]
    Frontend -->|Consumo de datos| Edge
    Edge -->|Enrutamiento API| BFF["BFFs: adaptación y agregación por frontend"]
    BFF -->|Orquestación / APIs| Backend["Microservicios de negocio"]
    Backend -->|Persistencia y transacciones| Core["Sistemas centrales: core, bases de datos y terceros"]
```

## Catálogo de sistemas

| Capa | Responsabilidad | Interfaces y aspectos que la HDU puede afectar |
|---|---|---|
| Cliente | Navegadores web y dispositivos móviles | Compatibilidad de navegador/dispositivo, conectividad, sesión y comportamiento adaptable |
| Borde | CDN, controles de seguridad y API Gateway | Entrega de assets, TLS, autenticación/autorización, WAF/rate limiting, rutas, CORS y caché |
| Frontend Angular | Aplicación responsiva organizada como Shell y microfrontends/módulos de negocio remotos | Diseño responsivo, contratos de navegación, carga/versionado de remotes, accesibilidad, estado de UI y consumo de APIs a través del borde |
| BFF | Uno o más Backend for Frontend; adapta y agrega APIs para el frontend correspondiente | Contratos de API, composición de respuestas, validación, autorización, compatibilidad, latencia y manejo de errores. Los BFF se conectan con microservicios de negocio |
| Microservicios de negocio | Capacidades de dominio expuestas mediante APIs | Dueño del dominio, contratos, eventos si aplican, reglas de negocio, resiliencia y dependencias entre servicios |
| Sistemas centrales | Core, bases de datos y proveedores terceros | Fuentes de verdad, persistencia/transacciones, límites de integración, disponibilidad y consistencia |

## Recorrido de una petición

1. El navegador carga la aplicación Angular responsiva mediante el borde.
2. El Shell/orquestador carga los módulos de negocio remotos (microfrontends).
3. El frontend solicita datos mediante el borde/API Gateway.
4. El Gateway enruta la solicitud al BFF que corresponde a esa experiencia.
5. El BFF adapta/agrega las APIs y llama a los microservicios de negocio necesarios.
6. Los microservicios leen o escriben en sistemas centrales, bases de datos o terceros, y responden por la cadena inversa.

## Preguntas que el revisor técnico debe levantar cuando apliquen

- ¿Qué microfrontend, Shell y BFF son dueños de la experiencia/capacidad? ¿Se requiere un BFF existente o uno nuevo?
- ¿Qué microservicio de negocio es dueño de la regla y del dato? ¿Hay que cambiar contratos consumidos por otros clientes?
- ¿La llamada es síncrona o asíncrona? ¿Qué pasa ante timeout, indisponibilidad, duplicados o respuestas parciales?
- ¿Qué identidad, permisos y datos atraviesan frontend, Gateway, BFF y servicios? ¿Se evita confiar en autorización hecha solo en cliente?
- ¿Cómo se versionan y despliegan Shell, remotes, BFF y servicios para conservar compatibilidad?
- ¿Qué caché aplica en CDN/Gateway/BFF y cómo se invalida información mutable o sensible?
- ¿Qué requisitos de carga, latencia, observabilidad, accesibilidad y operación aplican al recorrido completo?
- ¿Qué sistema central es fuente de verdad y qué restricciones impone el tercero o core?

El diagrama de `s.mermaid` es conceptual: no especifica cantidad de BFF, protocolos, despliegue, límites de confianza, bases concretas ni contratos. El agente debe marcar esos puntos como preguntas si la HDU los necesita, no asumir respuestas.

