import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  async entrar(credenciais) {
    await this.abrir('/');
    await this.preencherEEntrar(credenciais);
  }

  /** Para quando a tela de login já está aberta (ex.: no fluxo gravado do LH-11). */
  async preencherEEntrar({ username, password }) {
    await this.preencher('username', username);
    await this.preencher('password', password);
    await this.clicar('login-button');
    await this.page.waitForSelector(this.sel('inventory-list'), { visible: true, timeout: 30_000 });
  }
}
