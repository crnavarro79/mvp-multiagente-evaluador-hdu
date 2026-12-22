import { readFile, writeFile, rename, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const perfiles = new Set(['negocio', 'calidad', 'tecnico', 'integrador']);
const esfuerzos = { low: 'bajo', medium: 'medio', high: 'alto', xhigh: 'muy_alto' };

async function leerPerfil(rol) {
  if (!perfiles.has(rol)) return {};
  const contenido = await readFile(resolve(raiz, '.codex/agents/hdu-' + rol + '.toml'), 'utf8');
  // Solo se leen las propiedades superiores anteriores al bloque de instrucciones.
  const cabecera = contenido.split('developer_instructions')[0];
  const propiedad = (nombre) => cabecera.match(new RegExp('^' + nombre + '\\s*=\\s*"([^"]+)"', 'm'))?.[1] ?? null;
  return {
    modelo_configurado: propiedad('model'),
    esfuerzo_configurado: esfuerzos[propiedad('model_reasoning_effort')] ?? null
  };
}

export async function prepararRegistro(entrada) {
  if (!entrada || typeof entrada.id_ejecucion !== 'string' || !entrada.id_ejecucion ||
      !Array.isArray(entrada.eventos)) throw new Error('Registro de entrada inválido');
  const eventos = [];
  const ids = new Set();
  for (const evento of entrada.eventos) {
    if (!evento.id_evento || ids.has(evento.id_evento) ||
        !evento.tipo_evento || !evento.id_correlacion || !evento.resultado ||
        !evento.fecha_hora_utc || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(evento.fecha_hora_utc) ||
        Number.isNaN(Date.parse(evento.fecha_hora_utc))) {
      throw new Error('Evento inválido o identificador duplicado');
    }
    ids.add(evento.id_evento);
    const { runtime, ...datos } = evento;
    if (!datos.agente_id) {
      eventos.push({ ...datos, modelo_id: null, esfuerzo_razonamiento: null });
      continue;
    }
    const perfil = await leerPerfil(datos.agente_id);
    // La asignación del runtime es la única fuente del modelo ejecutado.
    const modelo = typeof runtime?.modelo_id === 'string' && runtime.modelo_id.trim()
      ? runtime.modelo_id.trim() : null;
    const esfuerzo = typeof runtime?.esfuerzo_razonamiento === 'string'
      ? (esfuerzos[runtime.esfuerzo_razonamiento] ?? runtime.esfuerzo_razonamiento) : null;
    eventos.push({
      ...datos,
      modelo_id: modelo ?? 'no_disponible',
      esfuerzo_razonamiento: esfuerzo || 'no_especificado',
      instrucciones_desarrollador: datos.instrucciones_desarrollador ??
        ('Perspectiva ' + datos.agente_id + ' según ' + (datos.instruccion ?? 'docs/especificaciones.md') + '.'),
      ...perfil,
      ...(modelo ? {} : { limitacion_modelo: 'El runtime no proporcionó el modelo ejecutado.' })
    });
  }
  return { version_esquema: '1.0', id_ejecucion: entrada.id_ejecucion, eventos };
}

export async function guardarRegistro(entrada, destino) {
  const registro = await prepararRegistro(entrada);
  const ruta = resolve(destino);
  await mkdir(dirname(ruta), { recursive: true });
  const temporal = ruta + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporal, JSON.stringify(registro, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' });
    await rename(temporal, ruta);
  } finally {
    await rm(temporal, { force: true });
  }
  return registro;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [entrada, destino] = process.argv.slice(2);
  if (!entrada || !destino) {
    console.error('Uso: node scripts/generar-log-evaluacion.mjs entrada.json destino.json');
    process.exitCode = 1;
  } else {
    try {
      await guardarRegistro(JSON.parse(await readFile(entrada, 'utf8')), destino);
      console.log('Registro generado.');
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
