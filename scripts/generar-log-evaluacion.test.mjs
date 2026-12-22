import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepararRegistro, guardarRegistro } from './generar-log-evaluacion.mjs';

const evento = {
  id_evento: 'evt-001', tipo_evento: 'revision_finalizada',
  fecha_hora_utc: '2026-01-01T00:00:00Z', agente_id: 'negocio',
  id_correlacion: 'eval-prueba', resultado: 'correcto'
};
const entrada = (eventos) => ({ id_ejecucion: 'eval-prueba', eventos });

test('prioriza el modelo ejecutado y conserva la configuración por separado', async () => {
  const registro = await prepararRegistro(entrada([{
    ...evento, runtime: { modelo_id: 'proveedor/modelo-resuelto', esfuerzo_razonamiento: 'medium' }
  }]));
  const [resultado] = registro.eventos;
  assert.equal(resultado.modelo_id, 'proveedor/modelo-resuelto');
  assert.equal(resultado.esfuerzo_razonamiento, 'medio');
  assert.ok(resultado.modelo_configurado);
  assert.ok(!('runtime' in resultado));
});

test('sin datos del runtime no atribuye al modelo configurado una ejecución', async () => {
  const [resultado] = (await prepararRegistro(entrada([evento]))).eventos;
  assert.equal(resultado.modelo_id, 'no_disponible');
  assert.ok(resultado.modelo_configurado);
  assert.ok(resultado.limitacion_modelo);
});

test('guarda JSON válido y rechaza eventos duplicados', async () => {
  const directorio = await mkdtemp(join(tmpdir(), 'hdu-log-'));
  try {
    const destino = join(directorio, 'registro.json');
    await guardarRegistro(entrada([evento]), destino);
    assert.equal(JSON.parse(await readFile(destino, 'utf8')).eventos.length, 1);
    await assert.rejects(prepararRegistro(entrada([evento, evento])));
  } finally {
    await rm(directorio, { recursive: true, force: true });
  }
});
