import { BasePage } from './BasePage.js';

export class CheckoutPage extends BasePage {
  async preencherDados({ nome, sobrenome, cep }) {
    await this.preencher('firstName', nome);
    await this.preencher('lastName', sobrenome);
    await this.preencher('postalCode', cep);
    await this.clicar('continue');
    await this.esperarElemento('finish');
  }

  async finalizar() {
    await this.clicar('finish');
    await this.esperarElemento('complete-header');
  }
}
