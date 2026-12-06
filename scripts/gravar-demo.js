// Grava em vídeo o cenário LH-04 (carrinho com 2 itens) rodando com o navegador visível.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import lighthouse, { desktopConfig } from 'lighthouse';
import { abrirNavegador } from '../lib/navegador.js';
import { LoginPage } from '../pages/LoginPage.js';
import { InventoryPage } from '../pages/InventoryPage.js';
import { usuarios, massaCheckout, metasDo, CATEGORIAS, NOMES_CATEGORIAS } from '../lib/config.js';

// Uso: node scripts/gravar-demo.js <saida.mp4> <caminho do ffmpeg>
const SAIDA = process.argv[2];
const FFMPEG = process.argv[3];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const navegador = await abrirNavegador({ defaultViewport: { width: 1350, height: 940 } });
const page = (await navegador.pages())[0] ?? (await navegador.newPage());

// Legenda na tela, para quem assiste entender cada etapa (só fora da auditoria).
async function legenda(texto) {
  await page.evaluate((t) => {
    let el = document.getElementById('__legenda');
    if (!el) {
      el = document.createElement('div');
      el.id = '__legenda';
      el.style.cssText = 'pointer-events:none;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;' +
        'background:rgba(31,78,121,.95);color:#fff;font:600 20px system-ui,sans-serif;padding:12px 22px;border-radius:10px;' +
        'box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:90%;text-align:center';
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, texto);
}

// Captura leve: o Chrome manda um JPEG a cada repintura da tela; o vídeo é montado só no fim.
const PASTA_QUADROS = path.join(path.dirname(path.resolve(SAIDA)), '_quadros');
rmSync(PASTA_QUADROS, { recursive: true, force: true });
mkdirSync(PASTA_QUADROS, { recursive: true });
const quadros = [];
const cdp = await page.createCDPSession();
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  quadros.push({ data, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
const iniciarCaptura = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1350, maxHeight: 940 });
await iniciarCaptura();

// 1) Preparo pela interface (Page Objects do projeto)
await page.goto('https://www.saucedemo.com/', { waitUntil: 'networkidle0' });
await legenda('LH-04 · Passo 1: o robô entra na loja com o standard_user');
await espera(1800);
const login = new LoginPage(page);
// Só no vídeo: digita devagar para dar para ver. O login em si é o mesmo Page Object dos testes.
await page.type('[data-test="username"]', usuarios.padrao.username, { delay: 70 });
await page.type('[data-test="password"]', usuarios.padrao.password, { delay: 70 });
await espera(700);
await login.preencherEEntrar(usuarios.padrao);
await legenda('Passo 2: coloca 2 produtos no carrinho');
await espera(1500);
const vitrine = new InventoryPage(page);
for (const produto of massaCheckout.produtos) {
  await vitrine.adicionarAoCarrinho(produto);
  await espera(900);
}
await legenda('Passo 3: o Lighthouse assume e audita a tela do carrinho (≈ 20 s)');
await espera(2200);

// 2) Auditoria (a mesma chamada usada em lib/auditoria.js)
const config = { ...desktopConfig, settings: { ...desktopConfig.settings, onlyCategories: CATEGORIAS } };
const { lhr, report } = await lighthouse('https://www.saucedemo.com/cart.html',
  { output: 'html', disableStorageReset: true, logLevel: 'error' }, config, page);

// 3) Resultado x metas e o relatório
const metas = metasDo('LH-04');
const linha = CATEGORIAS.map((c) => `${NOMES_CATEGORIAS[c]} ${Math.round(lhr.categories[c].score * 100)} (meta ${metas[c]})`).join(' · ');
const aprovado = CATEGORIAS.every((c) => Math.round(lhr.categories[c].score * 100) >= metas[c]);
console.log(linha, aprovado ? '=> APROVADO' : '=> REPROVADO');

await page.setViewport({ width: 1350, height: 940 });
await page.setContent(report, { waitUntil: 'load' });
await espera(1500);
await legenda(`${aprovado ? '✔ APROVADO' : '✘ REPROVADO'} · ${linha}`);
await espera(4500);
for (let i = 0; i < 10; i++) {
  await page.mouse.wheel({ deltaY: 260 });
  await espera(450);
}
await espera(1200);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await espera(2500);

await cdp.send('Page.stopScreencast').catch(() => {});
quadros.push({ ...quadros.at(-1), t: Date.now() / 1000 });

// Monta o MP4 respeitando o tempo real entre os quadros.
let lista = '';
quadros.forEach((q, i) => {
  const nome = `q${String(i).padStart(5, '0')}.jpg`;
  writeFileSync(path.join(PASTA_QUADROS, nome), Buffer.from(q.data, 'base64'));
  // Pausas longas (tela parada, Lighthouse trabalhando) ficam com no máximo 2,5 s no vídeo.
  const dur = i < quadros.length - 1 ? Math.min(2.5, Math.max(0.001, quadros[i + 1].t - q.t)) : 0.5;
  lista += `file '${nome}'
duration ${dur.toFixed(3)}
`;
});
writeFileSync(path.join(PASTA_QUADROS, 'lista.txt'), lista);
const ff = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt',
  '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', '23', '-movflags', '+faststart',
  path.resolve(SAIDA)], { cwd: PASTA_QUADROS, stdio: 'inherit' });
rmSync(PASTA_QUADROS, { recursive: true, force: true });
console.log(`quadros: ${quadros.length}, ffmpeg: ${ff.status}`);
await navegador.close();
console.log('vídeo:', SAIDA);
