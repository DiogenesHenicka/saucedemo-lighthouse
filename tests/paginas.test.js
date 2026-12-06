import { test } from 'node:test';
import { auditar } from '../lib/auditoria.js';
import { cenarios, metasDo } from '../lib/config.js';
import { verificarMetas } from '../lib/verificacao.js';

// Data-driven: um teste por tela de data/cenarios.json (LH-01 a LH-09).
for (const cenario of cenarios) {
  test(`${cenario.id} ${cenario.nome} @${cenario.tag}`, async (t) => {
    const resultado = await auditar(cenario);
    verificarMetas(t, resultado, metasDo(cenario.id));
  });
}
