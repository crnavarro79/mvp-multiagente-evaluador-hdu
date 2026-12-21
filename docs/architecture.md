# Estructura documental del sistema multiagente

```text
README.md
├── coordinador.md               Flujo, contrato de salida, consolidación e informe
├── subagentes/
│   ├── 01_negocio.md            Agente analista de negocio bancario
│   ├── 02_calidad.md            Agente de criterios y testabilidad
│   ├── 03_tecnico.md            Agente técnico y arquitectura
│   └── 04_integrador.md         Agente integrador y evaluador
├── docs/architecture.md         Mapa de carpetas
├── docs/gobernanza-seguridad-agentes.md  Controles obligatorios del runtime
└── base_conocimiento/           Fuentes de conocimiento utilizadas
```

Cada Markdown de agente funciona como su especificación de rol y prompt base. `coordinador.md` reúne el flujo, el contrato común, las reglas de consolidación y la plantilla del informe. El formato JSON y el significado de los campos del registro `.json` se especifican en [`gobernanza-seguridad-agentes.md`](gobernanza-seguridad-agentes.md); la aplicación deberá implementar y conectar ese registro al construir el runtime.
