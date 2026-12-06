import { BASE_URL } from '../lib/config.js';

/** Base dos Page Objects: navegação e seletores por data-test (sem esperas fixas). */
export class BasePage {
  /** @param {import('puppeteer-core').Page} page */
  constructor(page) {
    this.page = page;
  }

  sel(dataTest) {
    return `[data-test="${dataTest}"]`;
  }

  async abrir(caminho = '/') {
    await this.page.goto(new URL(caminho, BASE_URL).href, { waitUntil: 'networkidle0' });
  }

  async clicar(dataTest) {
    await this.page.locator(this.sel(dataTest)).click();
  }

  async preencher(dataTest, valor) {
    await this.page.locator(this.sel(dataTest)).fill(valor);
  }

  async esperarElemento(dataTest) {
    await this.page.waitForSelector(this.sel(dataTest), { visible: true });
  }
}
