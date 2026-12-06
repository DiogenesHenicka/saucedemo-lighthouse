import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { startFlow, desktopConfig } from 'lighthouse';
import { abrirNavegador } from '../lib/navegador.js';
import { LoginPage } from '../pages/LoginPage.js';
import { InventoryPage } from '../pages/InventoryPage.js';
import { BASE_URL, PASTA_RELATORIOS, metas, metasDo, massaCheckout, usuarios } from '../lib/config.js';

// "User flow" do Lighthouse: mede a experiência DURANTE a interação (cliques), não só o carregamento.
test('LH-11 Fluxo: login -> vitrine -> adicionar ao carrinho @regression', async (t) => {
  const navegador = await abrirNavegador();
  try {
    const page = await navegador.newPage();
    const fluxo = await startFlow(page, { name: 'SauceDemo: login até o carrinho', config: desktopConfig });

    await fluxo.navigate(BASE_URL, { name: 'Abrir a tela de login' });

    await fluxo.startTimespan({ name: 'Entrar e adicionar 2 produtos ao carrinho' });
    await new LoginPage(page).preencherEEntrar(usuarios.padrao);
    const vitrine = new InventoryPage(page);
    for (const produto of massaCheckout.produtos) await vitrine.adicionarAoCarrinho(produto);
    await fluxo.endTimespan();

    await fluxo.snapshot({ name: 'Vitrine com itens no carrinho' });

    mkdirSync(PASTA_RELATORIOS, { recursive: true });
    writeFileSync(path.join(PASTA_RELATORIOS, 'LH-11-fluxo.html'), await fluxo.generateReport());
    const { steps } = await fluxo.createFlowResult();

    // Sanidade funcional: o fluxo realmente aconteceu.
    assert.equal(await vitrine.quantidadeNoCarrinho(), massaCheckout.produtos.length);

    const [abertura, interacao, retrato] = steps.map((s) => s.lhr);
    const inp = interacao.audits['interaction-to-next-paint']?.numericValue ?? 0;
    const cls = interacao.audits['cumulative-layout-shift']?.numericValue ?? 0;
    const acessibilidade = Math.round(retrato.categories.accessibility.score * 100);
    const performanceAbertura = Math.round(abertura.categories.performance.score * 100);
    t.diagnostic(
      `Abertura: performance ${performanceAbertura} | Interação: INP ${Math.round(inp)} ms, CLS ${cls.toFixed(3)} | ` +
        `Retrato da vitrine: acessibilidade ${acessibilidade}`,
    );

    const meta = metasDo('LH-11');
    assert.ok(performanceAbertura >= meta.performance, `Performance da abertura ${performanceAbertura} < ${meta.performance}`);
    assert.ok(inp <= metas.fluxo.inpMaxMs, `Resposta aos cliques (INP) ${Math.round(inp)} ms > ${metas.fluxo.inpMaxMs} ms`);
    assert.ok(cls <= metas.fluxo.clsMax, `Salto de layout durante a interação (CLS) ${cls.toFixed(3)} > ${metas.fluxo.clsMax}`);
    assert.ok(acessibilidade >= meta.accessibility, `Acessibilidade da vitrine ${acessibilidade} < ${meta.accessibility}`);
  } catch (erro) {
    const pagina = (await navegador.pages()).at(-1);
    if (pagina) {
      const pasta = path.join(PASTA_RELATORIOS, 'evidencias');
      mkdirSync(pasta, { recursive: true });
      await pagina.screenshot({ path: path.join(pasta, 'LH-11.png'), fullPage: true });
    }
    throw erro;
  } finally {
    await navegador.close();
  }
});
