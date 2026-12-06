import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditar, salvarEvidencia } from '../lib/auditoria.js';
import { cenarios, metas } from '../lib/config.js';

// O SauceDemo tem um usuário com lentidão proposital (performance_glitch_user).
// Este teste prova que a auditoria DETECTA a lentidão: mesma tela, dois usuários.
test('LH-10 Vitrine: performance_glitch_user x standard_user @regression', async (t) => {
  const vitrine = cenarios.find((c) => c.id === 'LH-02');
  const normal = await auditar({ ...vitrine, id: 'LH-10', usuario: 'padrao' }, { sufixo: '-standard' });
  const lento = await auditar({ ...vitrine, id: 'LH-10', usuario: 'lento' }, { sufixo: '-glitch' });

  const { tbtExtraMinMs, quedaMinimaPerformance } = metas.usuarioLento;
  const tbtExtra = Math.round(lento.metricas.tbt - normal.metricas.tbt);
  const queda = normal.notas.performance - lento.notas.performance;
  t.diagnostic(
    `Performance: standard ${normal.notas.performance} x glitch ${lento.notas.performance} (queda ${queda}) | ` +
      `Tempo de bloqueio (TBT): standard ${Math.round(normal.metricas.tbt)} ms x glitch ${Math.round(lento.metricas.tbt)} ms`,
  );

  try {
    assert.ok(tbtExtra >= tbtExtraMinMs, `TBT do glitch só ${tbtExtra} ms acima do standard (esperado >= ${tbtExtraMinMs} ms)`);
    assert.ok(queda >= quedaMinimaPerformance, `Nota de performance caiu só ${queda} pontos (esperado >= ${quedaMinimaPerformance})`);
  } catch (erro) {
    salvarEvidencia(lento.lhr, lento.nomeArquivo);
    throw erro;
  }
});
