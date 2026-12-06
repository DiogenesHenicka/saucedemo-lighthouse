import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import lighthouse, { desktopConfig } from 'lighthouse';
import { abrirNavegador } from './navegador.js';
import { preparar } from './preparo.js';
import { BASE_URL, CATEGORIAS, PASTA_RELATORIOS } from './config.js';

const PASTA_RESULTADOS = path.join(PASTA_RELATORIOS, 'resultados');
const PASTA_EVIDENCIAS = path.join(PASTA_RELATORIOS, 'evidencias');

function configDo(dispositivo) {
  const base = dispositivo === 'desktop' ? desktopConfig : { extends: 'lighthouse:default' };
  return { ...base, settings: { ...base.settings, onlyCategories: CATEGORIAS } };
}

/**
 * Roda o Lighthouse numa tela do SauceDemo e salva o relatório HTML/JSON.
 * @returns {{ notas: Record<string, number>, lhr: object, arquivoHtml: string }}
 */
export async function auditar(cenario, { sufixo = '' } = {}) {
  const navegador = await abrirNavegador();
  try {
    const page = await navegador.newPage();
    await preparar(page, cenario.preparo, cenario.usuario);

    const url = new URL(cenario.caminho, BASE_URL).href;
    // disableStorageReset: mantém cookie de sessão e carrinho criados no preparo.
    const resultado = await lighthouse(
      url,
      { output: ['html', 'json'], disableStorageReset: true, logLevel: 'error' },
      configDo(cenario.dispositivo),
      page,
    );
    if (!resultado) throw new Error(`Lighthouse não retornou resultado para ${url}`);

    const { lhr, report } = resultado;
    if (lhr.runtimeError) throw new Error(`Lighthouse falhou: ${lhr.runtimeError.message}`);

    const notas = Object.fromEntries(
      CATEGORIAS.map((c) => [c, Math.round((lhr.categories[c]?.score ?? 0) * 100)]),
    );

    const nomeArquivo = `${cenario.id}${sufixo}`;
    mkdirSync(PASTA_RESULTADOS, { recursive: true });
    const arquivoHtml = path.join(PASTA_RELATORIOS, `${nomeArquivo}.html`);
    writeFileSync(arquivoHtml, report[0]);
    writeFileSync(path.join(PASTA_RELATORIOS, `${nomeArquivo}.json`), report[1]);

    const metricas = {
      fcp: lhr.audits['first-contentful-paint']?.numericValue,
      lcp: lhr.audits['largest-contentful-paint']?.numericValue,
      tbt: lhr.audits['total-blocking-time']?.numericValue,
      cls: lhr.audits['cumulative-layout-shift']?.numericValue,
    };
    const problemas = falhasPorCategoria(lhr);
    writeFileSync(
      path.join(PASTA_RESULTADOS, `${nomeArquivo}.json`),
      JSON.stringify({ ...cenario, id: nomeArquivo, url, notas, metricas, problemas, relatorio: `${nomeArquivo}.html` }, null, 2),
    );

    return { notas, metricas, problemas, lhr, arquivoHtml, nomeArquivo };
  } finally {
    await navegador.close();
  }
}

/** Auditorias reprovadas (score < 0.9) de cada categoria, para mensagens e para o resumo. */
export function falhasPorCategoria(lhr) {
  const saida = {};
  for (const c of CATEGORIAS) {
    const cat = lhr.categories[c];
    if (!cat) continue;
    saida[c] = cat.auditRefs
      .filter((ref) => ref.weight > 0)
      .map((ref) => lhr.audits[ref.id])
      .filter((a) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative')
      .map((a) => a.title);
  }
  return saida;
}

/** Evidência de falha: print final da tela que o próprio Lighthouse captura. */
export function salvarEvidencia(lhr, nomeArquivo) {
  const dado = lhr.audits['final-screenshot']?.details?.data;
  if (!dado) return null;
  mkdirSync(PASTA_EVIDENCIAS, { recursive: true });
  const [, ext, base64] = dado.match(/^data:image\/(\w+);base64,(.*)$/) ?? [];
  if (!base64) return null;
  const arquivo = path.join(PASTA_EVIDENCIAS, `${nomeArquivo}.${ext === 'jpeg' ? 'jpg' : ext}`);
  writeFileSync(arquivo, Buffer.from(base64, 'base64'));
  return arquivo;
}
