# Estructura documental del sistema multiagente

```text
README.md
├── coordinador.md               Flujo, contrato de salida, consolidación e informe
├── .codex/
│   ├── config.toml              Habilitación y concurrencia de subagentes
│   └── agents/
│       ├── hdu-negocio.toml     Agente analista de negocio bancario
│       ├── hdu-calidad.toml     Agente de criterios y testabilidad
│       ├── hdu-tecnico.toml     Agente técnico y arquitectura
│       └── hdu-integrador.toml  Agente integrador y evaluador
├── docs/architecture.md         Mapa de carpetas
├── docs/gobernanza-seguridad-agentes.md  Controles obligatorios del runtime
└── base_conocimiento/           Fuentes de conocimiento utilizadas
```

Cada perfil Codex TOML contiene la configuración de modelo y las instrucciones completas de su rol. `coordinador.md` reúne el flujo, el contrato común, las reglas de consolidación y la plantilla del informe. El formato JSON y el significado de los campos del registro `.json` se especifican en [`gobernanza-seguridad-agentes.md`](gobernanza-seguridad-agentes.md); la aplicación deberá implementar y conectar ese registro al construir el runtime.
