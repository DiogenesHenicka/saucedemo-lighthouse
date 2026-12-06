// Calibração: roda todas as telas uma vez (sem metas) e imprime notas e métricas, para ajustar data/metas.json.
// Uso: npm run calibrar
import { auditar } from '../lib/auditoria.js';
import { cenarios } from '../lib/config.js';

const extras = [{ ...cenarios.find((c) => c.id === 'LH-02'), id: 'REF-lento', usuario: 'lento' }];
for (const c of [...cenarios, ...extras]) {
  const inicio = Date.now();
  try {
    const r = await auditar(c, { sufixo: '-referencia' });
    const m = Object.fromEntries(Object.entries(r.metricas).map(([k, v]) => [k, Math.round(v * (k === 'cls' ? 1000 : 1)) ]));
    console.log(c.id, c.dispositivo, JSON.stringify(r.notas), JSON.stringify(m), `${Math.round((Date.now() - inicio) / 1000)}s`);
    for (const [cat, lista] of Object.entries(r.problemas)) if (lista.length) console.log('   ', cat, '->', lista.join(' ; '));
  } catch (e) {
    console.log(c.id, 'ERRO', e.message);
  }
}
