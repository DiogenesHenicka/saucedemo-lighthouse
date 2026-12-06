import { LoginPage } from '../pages/LoginPage.js';
import { InventoryPage } from '../pages/InventoryPage.js';
import { CartPage } from '../pages/CartPage.js';
import { CheckoutPage } from '../pages/CheckoutPage.js';
import { usuarios, massaCheckout } from './config.js';

/**
 * Deixa o navegador no estado que a tela auditada precisa (logado, com carrinho etc.),
 * sempre pela interface, como um cliente faria. Cada cenário prepara o próprio estado.
 */
export async function preparar(page, preparo, usuario) {
  if (preparo === 'nenhum') return;

  await new LoginPage(page).entrar(usuarios[usuario]);
  if (preparo === 'login') return;

  const vitrine = new InventoryPage(page);
  for (const produto of massaCheckout.produtos) await vitrine.adicionarAoCarrinho(produto);
  if (preparo === 'carrinho') return;

  await vitrine.irParaCarrinho();
  await new CartPage(page).iniciarCheckout();
  const checkout = new CheckoutPage(page);
  await checkout.preencherDados(massaCheckout.cliente);
  if (preparo === 'dados-cliente') return;

  await checkout.finalizar();
  if (preparo === 'pedido-concluido') return;

  throw new Error(`Preparo desconhecido: ${preparo}`);
}
