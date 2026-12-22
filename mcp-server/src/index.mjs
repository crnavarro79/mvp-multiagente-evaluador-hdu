import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import puppeteer from 'puppeteer';
import { z } from 'zod';

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(sourceDirectory, '..', '..');
const pdfOutputRoot = path.join(projectRoot, 'output', 'pdf');

const resourceFiles = [
  {
    name: 'Instrucciones persistentes del proyecto',
    uri: 'hdu://project/instructions',
    file: 'AGENTS.md',
    description: 'Reglas de entrada para ejecutar el evaluador multiagente en Codex.',
  },
  {
    name: 'Especificación del flujo de evaluación',
    uri: 'hdu://project/specification',
    file: 'docs/especificaciones.md',
    description: 'Flujo, contratos de revisión, consolidación, criterios y plantilla de informe.',
  },
  {
    name: 'Gobernanza y registro',
    uri: 'hdu://project/governance',
    file: 'docs/gobernanza-seguridad-agentes.md',
    description: 'Esquema y reglas del registro de auditoría de evaluaciones.',
  },
  {
    name: 'Estructura multiagente',
    uri: 'hdu://project/architecture',
    file: 'docs/estructura-multiagente.md',
    description: 'Mapa de perfiles Codex, especificaciones y base de conocimiento.',
  },
  {
    name: 'Perfil de negocio',
    uri: 'hdu://agents/business',
    file: '.codex/agents/hdu-negocio.toml',
    mimeType: 'text/plain',
    description: 'Instrucciones del agente analista de negocio bancario.',
  },
  {
    name: 'Perfil de calidad',
    uri: 'hdu://agents/quality',
    file: '.codex/agents/hdu-calidad.toml',
    mimeType: 'text/plain',
    description: 'Instrucciones del revisor de criterios y calidad.',
  },
  {
    name: 'Perfil técnico',
    uri: 'hdu://agents/technical',
    file: '.codex/agents/hdu-tecnico.toml',
    mimeType: 'text/plain',
    description: 'Instrucciones del revisor técnico bancario.',
  },
  {
    name: 'Perfil integrador',
    uri: 'hdu://agents/integrator',
    file: '.codex/agents/hdu-integrador.toml',
    mimeType: 'text/plain',
    description: 'Instrucciones del agente que consolida hallazgos y produce el informe.',
  },
  {
    name: 'Plantilla y estándar de HDU',
    uri: 'hdu://knowledge/hdu-template',
    file: 'base_conocimiento/01_plantilla_estandar_hdu.md',
    description: 'Estructura y convenciones para las historias de usuario bancarias.',
  },
  {
    name: 'Definition of Ready',
    uri: 'hdu://knowledge/definition-of-ready',
    file: 'base_conocimiento/02_definition_of_ready.md',
    description: 'Criterios para determinar si una historia está preparada.',
  },
  {
    name: 'Arquitectura y catálogo de sistemas',
    uri: 'hdu://knowledge/architecture',
    file: 'base_conocimiento/03_arquitectura_catalogo_sistemas.md',
    description: 'Arquitectura Angular responsiva, microfrontends, BFF, microservicios y sistemas centrales.',
  },
  {
    name: 'Estándares no funcionales',
    uri: 'hdu://knowledge/non-functional-standards',
    file: 'base_conocimiento/04_estandares_no_funcionales.md',
    description: 'Estándares de seguridad, privacidad, rendimiento, disponibilidad y operación.',
  },
];

const markdown = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
  breaks: true,
});

// Keep remote or local image references out of the PDF renderer.
markdown.renderer.rules.image = () => '';

const toolInputSchema = z.object({
  hdu_id: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'Use letras, números, punto, guion o guion bajo para el ID.'),
  markdown_report: z
    .string()
    .min(40)
    .max(500_000)
    .describe('Informe final consolidado en Markdown, siguiendo la plantilla del coordinador.'),
});

function renderHtml(markdownReport, hduId) {
  const content = markdown.render(markdownReport);
  const title = `Evaluación de HDU ${hduId}`;
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      color: #17212b;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10pt;
      line-height: 1.45;
      overflow-wrap: anywhere;
    }
    h1 { color: #123b5d; font-size: 20pt; line-height: 1.2; margin: 0 0 16pt; }
    h2 { color: #174f78; font-size: 14pt; margin: 20pt 0 8pt; }
    h3 { color: #265b7c; font-size: 11pt; margin: 14pt 0 6pt; }
    h1, h2, h3 { break-after: avoid-page; page-break-after: avoid; }
    p, li { orphans: 3; widows: 3; }
    table { border-collapse: collapse; font-size: 8.5pt; margin: 10pt 0 16pt; table-layout: fixed; width: 100%; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th, td { border: 1px solid #aebbc6; padding: 5pt 6pt; text-align: left; vertical-align: top; }
    th { background: #eaf1f6; color: #123b5d; font-weight: 700; }
    blockquote { background: #f3f6f8; border-left: 3px solid #447a9d; margin: 10pt 0; padding: 8pt 12pt; break-inside: avoid; }
    pre, code { font-family: Consolas, 'Courier New', monospace; font-size: 8pt; }
    pre { background: #f3f6f8; padding: 8pt; white-space: pre-wrap; overflow-wrap: anywhere; }
    a { color: #145a86; text-decoration: underline; }
    hr { border: 0; border-top: 1px solid #ccd6de; margin: 18pt 0; }
  </style>
</head>
<body>${content}</body>
</html>`;
}

function createServer() {
  const server = new McpServer(
    { name: 'mcp_base_conocimientos', version: '0.1.0' },
    {
      instructions:
        'Recursos de solo lectura para la evaluación multiagente de HDU. Usa solo los recursos asignados al rol. La herramienta generate_pdf convierte el informe Markdown final consolidado a PDF y lo guarda en output/pdf; no la uses para guardar borradores ni informes sin integrar.',
    },
  );

  for (const resource of resourceFiles) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.name,
        description: resource.description,
        mimeType: resource.mimeType ?? 'text/markdown',
      },
      async (uri) => {
        const absolutePath = path.resolve(projectRoot, resource.file);
        const text = await readFile(absolutePath, 'utf8');
        return {
          contents: [{ uri: uri.href, mimeType: resource.mimeType ?? 'text/markdown', text }],
        };
      },
    );
  }

  server.registerTool(
    'generate_pdf',
    {
      title: 'Generar PDF del informe de HDU',
      description:
        'Convierte el informe final consolidado en Markdown a un PDF A4 paginado en output/pdf. No acepta una ruta de salida; el archivo se guarda dentro del proyecto.',
      inputSchema: toolInputSchema,
    },
    async ({ hdu_id: hduId, markdown_report: markdownReport }) => {
      let browser;
      try {
        await mkdir(pdfOutputRoot, { recursive: true });
        const datePart = new Date().toISOString().slice(0, 10);
        const timePart = new Date().toISOString().slice(11, 19).replaceAll(':', '');
        const fileName = `evaluacion_${hduId}_${datePart}_${timePart}.pdf`;
        const absolutePath = path.resolve(pdfOutputRoot, fileName);
        const html = renderHtml(markdownReport, hduId);

        browser = await puppeteer.launch({ headless: true });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        await page.pdf({
          path: absolutePath,
          format: 'A4',
          printBackground: true,
          displayHeaderFooter: true,
          margin: { top: '22mm', right: '20mm', bottom: '22mm', left: '20mm' },
          headerTemplate:
            '<div style="font:8px Arial;color:#53616d;width:100%;margin:0 20mm;text-align:right">Evaluación de HDU · Bci</div>',
          footerTemplate:
            '<div style="font:8px Arial;color:#53616d;width:100%;margin:0 20mm;display:flex;justify-content:space-between"><span>Informe consolidado</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>',
        });

        const relativePath = path.relative(projectRoot, absolutePath).replaceAll(path.sep, '/');
        return {
          content: [{ type: 'text', text: `PDF generado: ${relativePath}` }],
          structuredContent: { hdu_id: hduId, file_path: relativePath },
        };
      } catch {
        return {
          isError: true,
          content: [{ type: 'text', text: 'No fue posible generar el PDF. Revisa la instalación del servidor MCP.' }],
        };
      } finally {
        if (browser) await browser.close();
      }
    },
  );

  return server;
}

serveStdio(createServer);
console.error('MCP Base Conocimientos iniciado por stdio');
