import { BasePage } from './BasePage.js';

export class CartPage extends BasePage {
  async iniciarCheckout() {
    await this.clicar('checkout');
    await this.esperarElemento('firstName');
  }
}
