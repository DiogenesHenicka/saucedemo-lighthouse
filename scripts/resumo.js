// Gera relatorios/index.html: uma tabela com as notas de cada tela x metas, com link para cada relatório.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CATEGORIAS, NOMES_CATEGORIAS, PASTA_RELATORIOS, metasDo } from '../lib/config.js';

const pasta = path.join(PASTA_RELATORIOS, 'resultados');
const resultados = existsSync(pasta)
  ? readdirSync(pasta).filter((f) => f.endsWith('.json')).sort()
      .map((f) => JSON.parse(readFileSync(path.join(pasta, f), 'utf-8')))
  : [];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cor = (nota) => (nota >= 90 ? 'bom' : nota >= 50 ? 'medio' : 'ruim');

const linhas = resultados.map((r) => {
  const comparativo = r.id.startsWith('LH-10'); // LH-10 compara usuários; não tem meta de nota
  const metas = metasDo(r.id.slice(0, 5));
  const celulas = CATEGORIAS.map((c) => {
    if (comparativo) return `<td class="${cor(r.notas[c])}">${r.notas[c]}</td>`;
    const ok = r.notas[c] >= metas[c];
    return `<td class="${cor(r.notas[c])}">${r.notas[c]} <small>${ok ? '✔' : '✘'} meta ${metas[c]}</small></td>`;
  }).join('');
  const m = r.metricas;
  return `<tr><td><a href="${esc(r.relatorio)}">${esc(r.id)}</a></td><td>${esc(r.nome)}<br><small>${esc(r.dispositivo)} · ${esc(r.usuario ?? 'sem login')}</small></td>${celulas}
    <td><small>LCP ${Math.round(m.lcp)} ms<br>TBT ${Math.round(m.tbt)} ms<br>CLS ${m.cls.toFixed(3)}</small></td></tr>`;
}).join('\n');

const fluxo = existsSync(path.join(PASTA_RELATORIOS, 'LH-11-fluxo.html'))
  ? '<p>📽️ <a href="LH-11-fluxo.html">LH-11 — relatório do fluxo login → vitrine → carrinho (user flow)</a></p>' : '';

const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Lighthouse — SauceDemo</title>
<style>
  body{font-family:system-ui,sans-serif;margin:2rem;color:#222}
  table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:.5rem;text-align:left;vertical-align:top}
  th{background:#f4f4f4}.bom{background:#e6f4ea}.medio{background:#fef7e0}.ruim{background:#fce8e6}small{color:#555}
</style></head><body>
<h1>Auditoria Lighthouse — SauceDemo</h1>
<p>Gerado em ${new Date().toLocaleString('pt-BR')}. Clique no ID para abrir o relatório completo do Lighthouse.</p>
${fluxo}
<table><thead><tr><th>ID</th><th>Tela</th>${CATEGORIAS.map((c) => `<th>${NOMES_CATEGORIAS[c]}</th>`).join('')}<th>Métricas</th></tr></thead>
<tbody>
${linhas || '<tr><td colspan="7">Nenhuma auditoria encontrada.</td></tr>'}
</tbody></table>
<p><small>LCP: tempo até o maior elemento aparecer · TBT: tempo em que a página ficou travada · CLS: quanto o layout "pulou".</small></p>
</body></html>`;

writeFileSync(path.join(PASTA_RELATORIOS, 'index.html'), html);
console.log(`\nResumo: ${path.join(PASTA_RELATORIOS, 'index.html')} (${resultados.length} auditorias)`);
