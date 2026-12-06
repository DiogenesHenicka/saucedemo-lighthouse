import { BasePage } from './BasePage.js';

export class InventoryPage extends BasePage {
  async adicionarAoCarrinho(produto) {
    await this.clicar(`add-to-cart-${produto}`);
    await this.esperarElemento(`remove-${produto}`);
  }

  async quantidadeNoCarrinho() {
    const badge = await this.page.$(this.sel('shopping-cart-badge'));
    return badge ? Number(await badge.evaluate((el) => el.textContent)) : 0;
  }

  async irParaCarrinho() {
    await this.clicar('shopping-cart-link');
    await this.esperarElemento('checkout');
  }
}
