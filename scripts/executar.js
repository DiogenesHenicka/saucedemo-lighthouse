// Ponto de entrada: `npm test` (tudo), `npm run test:smoke` ou `node scripts/executar.js --tag regression`.
// Roda os testes um de cada vez (auditorias em paralelo distorcem as notas de performance)
// e, passe ou falhe, gera o resumo HTML em relatorios/index.html.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { PASTA_RELATORIOS, RAIZ } from '../lib/config.js';

const i = process.argv.indexOf('--tag');
const tag = i > -1 ? process.argv[i + 1] : process.env.TAG;

rmSync(PASTA_RELATORIOS, { recursive: true, force: true });
mkdirSync(PASTA_RELATORIOS, { recursive: true });

const args = [
  '--test',
  '--test-concurrency=1',
  '--test-reporter=spec', '--test-reporter-destination=stdout',
  '--test-reporter=junit', `--test-reporter-destination=${path.join(PASTA_RELATORIOS, 'junit.xml')}`,
];
// Os nomes dos testes terminam com a tag (ex.: "... @smoke").
if (tag) args.push(`--test-name-pattern=@${tag}`);
args.push('tests/*.test.js');

console.log(`Rodando ${tag ? `testes @${tag}` : 'todos os testes'} contra ${process.env.BASE_URL ?? 'https://www.saucedemo.com'}\n`);
const { status } = spawnSync(process.execPath, args, { cwd: RAIZ, stdio: 'inherit' });

spawnSync(process.execPath, ['scripts/resumo.js'], { cwd: RAIZ, stdio: 'inherit' });
process.exit(status ?? 1);
