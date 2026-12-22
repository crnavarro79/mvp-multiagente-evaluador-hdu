# Estructura documental del sistema multiagente

```text
.
├── AGENTS.md                    Instrucciones persistentes para Codex en el repositorio
├── docs/especificaciones.md     Flujo, contrato de salida, consolidación e informe
├── .codex/
│   ├── config.toml              Habilitación de subagentes y conexión al MCP local
│   └── agents/
│       ├── hdu-negocio.toml     Agente analista de negocio bancario
│       ├── hdu-calidad.toml     Agente de criterios y testabilidad
│       ├── hdu-tecnico.toml     Agente técnico y arquitectura
│       └── hdu-integrador.toml  Agente integrador y evaluador
├── docs/estructura-multiagente.md         Mapa de carpetas
├── docs/gobernanza-seguridad-agentes.md  Controles obligatorios del runtime
├── mcp-server/
│   ├── package.json             Dependencias y comandos del servidor MCP
│   ├── package-lock.json        Versiones reproducibles de dependencias
│   ├── README.md                Instalación, conexión y pasos de prueba
│   └── src/index.mjs            Recursos de lectura y herramienta generate_pdf
└── base_conocimiento/           Fuentes de conocimiento utilizadas
```

Cada perfil Codex TOML contiene la configuración de modelo y las instrucciones completas de su rol. `AGENTS.md` aporta las instrucciones persistentes del proyecto y remite a [`especificaciones.md`](especificaciones.md), que reúne el flujo, el contrato común, las reglas de consolidación y la plantilla del informe. El servidor MCP local publica recursos de conocimiento de solo lectura y la herramienta para generar el PDF final. Codex lo inicia por stdio usando la configuración del proyecto en `.codex/config.toml`. El formato JSON y el significado de los campos del registro `.json` se especifican en [`gobernanza-seguridad-agentes.md`](gobernanza-seguridad-agentes.md); la aplicación deberá implementar y conectar ese registro al construir el runtime.
