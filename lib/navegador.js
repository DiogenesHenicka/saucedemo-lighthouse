import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import * as chromeLauncher from 'chrome-launcher';

/**
 * Perfil temporário com o gerenciador de senhas desligado.
 * A senha pública do SauceDemo ("secret_sauce") consta em listas de vazamento: ~1 s após o login o
 * Chrome abre um balão de senha e, enquanto ele existe, a página para de receber cliques e teclas.
 * Sem isto, qualquer interação que aconteça mais de ~1 s depois do login falha de forma silenciosa.
 */
function criarPerfil() {
  const pasta = mkdtempSync(path.join(os.tmpdir(), 'saucedemo-lighthouse-'));
  mkdirSync(path.join(pasta, 'Default'), { recursive: true });
  writeFileSync(path.join(pasta, 'Default', 'Preferences'), JSON.stringify({
    credentials_enable_service: false,
    profile: { password_manager_enabled: false, password_manager_leak_detection: false },
  }));
  return pasta;
}

/** Abre o Chrome instalado na máquina (local ou runner do CI) controlado pelo Puppeteer. */
export async function abrirNavegador(opcoes = {}) {
  const perfil = criarPerfil();
  const navegador = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? chromeLauncher.getChromePath(),
    headless: true,
    defaultViewport: null,
    userDataDir: perfil,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    ...opcoes,
  });
  const fechar = navegador.close.bind(navegador);
  navegador.close = async () => {
    await fechar();
    rmSync(perfil, { recursive: true, force: true, maxRetries: 3 });
  };
  return navegador;
}
