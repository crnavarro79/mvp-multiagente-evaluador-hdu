# MCP local del evaluador de HDU

Servidor MCP local en JavaScript/Node.js que expone documentos del proyecto como recursos de solo lectura y registra la herramienta `generate_pdf` para convertir el informe Markdown consolidado en un PDF A4 paginado.

## Capacidades

### Recursos de lectura

El servidor publica instrucciones del proyecto, especificación de evaluación, gobernanza, perfiles de los cuatro agentes y los cuatro materiales de `base_conocimiento/`. Las URI visibles comienzan con `hdu://`. Los recursos apuntan a una lista fija de archivos del proyecto; el cliente no puede pedir rutas de archivo arbitrarias.

### Herramienta `generate_pdf`

Entradas:

- `hdu_id`: identificador simple, por ejemplo `HDU-001`.
- `markdown_report`: informe final ya consolidado por el agente integrador.

El servidor no acepta una ruta de salida. Guarda el PDF en `output/pdf/` con un nombre que incluye ID, fecha y hora, y devuelve la ruta relativa. La herramienta solo genera el artefacto; la orquestación y evaluación siguen a cargo de Codex y sus perfiles de agente.

## Requisitos

- Node.js 20 o superior.
- npm.
- Codex CLI o Codex Desktop para probar el flujo multiagente, o MCP Inspector para probar el servidor por separado.

## Instalar dependencias

Desde la raíz del repositorio:

```powershell
Set-Location mcp-server
npm install
```

## Probar los recursos y la herramienta

Desde `mcp-server/`, ejecuta:

```powershell
npm run inspect
```

MCP Inspector abre su interfaz local y lanza el servidor como proceso hijo por stdio. En **Resources**, lista y lee recursos como `hdu://knowledge/hdu-template`. En **Tools**, ejecuta `generate_pdf` con un ID de HDU y un informe Markdown de prueba. El resultado aparecerá bajo `output/pdf/` en la raíz del repositorio.

No escribas mensajes de diagnóstico a stdout en el servidor: stdout está reservado para JSON-RPC. Los errores de arranque se envían a stderr.

## Conectar Codex y probar el multiagente

El proyecto configura el servidor en `.codex/config.toml`. Desde la raíz del repositorio:

1. Instala dependencias con `Set-Location mcp-server; npm install; Set-Location ..`.
2. Confirma que `cwd` en `.codex/config.toml` apunta a la raíz actual del repositorio. Actualízalo si clonaste el proyecto en otra ruta.
3. Abre el repositorio como proyecto confiable y reinicia Codex para que cargue la configuración local MCP.
4. Confirma la conexión con `codex mcp list` o `/mcp` en la TUI.
5. Adjunta una HDU Markdown y usa como único prompt de ejecución: “Evalúa la HDU adjunta.” Las instrucciones de `AGENTS.md` hacen que Codex consulte `docs/especificaciones.md`, lea los recursos MCP pertinentes, guarde y revise el informe en Markdown y luego invoque `generate_pdf` para crear el PDF.
6. Verifica los dos artefactos: informe fuente `.md` y PDF generado.

Codex es el host que ejecuta el flujo multiagente y actúa como cliente MCP. El servidor MCP no crea agentes ni ejecuta modelos por sí solo.

### Arranque manual para inspección

Para iniciar el servidor directamente como proceso stdio (por ejemplo, desde otro cliente MCP), abre PowerShell en la raíz y ejecuta:

```powershell
Set-Location mcp-server
npm start
```

El proceso queda esperando mensajes MCP por stdin/stdout y no muestra una interfaz interactiva. Para probarlo manualmente usa `npm run inspect`, que inicia Inspector y el servidor como proceso hijo. Para Codex, deja que Codex lo arranque mediante `.codex/config.toml`; no ejecutes `npm start` en una terminal aparte.

## Proceso stdio

Codex inicia `node mcp-server/src/index.mjs` automáticamente cuando se conecta al MCP. No hace falta iniciar `npm start` en otra terminal para el flujo normal. `npm start` queda disponible para clientes stdio que lancen el proceso directamente.
