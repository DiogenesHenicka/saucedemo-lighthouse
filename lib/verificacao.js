import { CATEGORIAS, NOMES_CATEGORIAS } from './config.js';
import { salvarEvidencia } from './auditoria.js';

/**
 * Compara as notas com as metas. Junta TODAS as categorias abaixo da meta numa única
 * mensagem (em vez de parar na primeira) e salva o print da tela como evidência.
 */
export function verificarMetas(t, resultado, metas) {
  const { notas, problemas, lhr, nomeArquivo } = resultado;
  t.diagnostic(CATEGORIAS.map((c) => `${NOMES_CATEGORIAS[c]}: ${notas[c]} (meta ${metas[c]})`).join(' | '));

  const abaixo = CATEGORIAS.filter((c) => notas[c] < metas[c]);
  if (abaixo.length === 0) return;

  const evidencia = salvarEvidencia(lhr, nomeArquivo);
  const detalhes = abaixo.map((c) => {
    const lista = (problemas[c] ?? []).slice(0, 5).map((p) => `    - ${p}`).join('\n');
    return `  ${NOMES_CATEGORIAS[c]}: ${notas[c]} < meta ${metas[c]}\n${lista}`;
  });
  throw new Error(
    `Notas abaixo da meta em ${nomeArquivo}:\n${detalhes.join('\n')}\n` +
      `  Relatório: relatorios/${nomeArquivo}.html` +
      (evidencia ? `\n  Evidência: ${evidencia}` : ''),
  );
}
