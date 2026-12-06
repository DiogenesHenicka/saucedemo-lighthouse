import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com';
export const PASTA_RELATORIOS = path.join(RAIZ, 'relatorios');
export const CATEGORIAS = ['performance', 'accessibility', 'best-practices', 'seo'];
export const NOMES_CATEGORIAS = {
  performance: 'Performance',
  accessibility: 'Acessibilidade',
  'best-practices': 'Boas práticas',
  seo: 'SEO',
};

export function lerJson(relativo) {
  return JSON.parse(readFileSync(path.join(RAIZ, relativo), 'utf-8'));
}

export const usuarios = lerJson('data/usuarios.json');
export const massaCheckout = lerJson('data/checkout.json');
export const cenarios = lerJson('data/cenarios.json');
export const metas = lerJson('data/metas.json');

/** Metas de um cenário: as gerais, sobrescritas pelas específicas dele (se houver). */
export function metasDo(id) {
  const especificas = Object.fromEntries(
    Object.entries(metas.porCenario?.[id] ?? {}).filter(([chave]) => !chave.startsWith('_')),
  );
  return { ...metas.geral, ...especificas };
}
