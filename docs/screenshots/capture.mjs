// Retakes the README screenshots with Playwright + the local Google Chrome.
//
// Needs: frontend on http://localhost:4200, backend on http://localhost:8080
// with the demo data (DEMO_DATA=true) and the demo user from docs/demo-seed/demo-user.env.
//
//   npm i --no-save playwright            (no browser download needed, uses Chrome)
//   node docs/screenshots/capture.mjs
//
// Activity rows created before the demo user existed carry the first user's name;
// they are relabeled to the demo user in the API responses (screenshots only, the data is untouched).
import { chromium, devices } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(
  readFileSync(join(here, '../demo-seed/demo-user.env'), 'utf8')
    .split('\n').filter(l => l.includes('=')).map(l => l.split('=').map(s => s.trim()))
);
const APP = process.env.APP_URL ?? 'http://localhost:4200';
const API = process.env.API_URL ?? 'http://localhost:8080';
const RELABEL = (process.env.RELABEL_USER ?? 'bernardo').trim();
const DEMO_NAME = 'Alex Morgan';

const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function session(contextOptions) {
  const context = await browser.newContext(contextOptions);
  if (RELABEL) {
    const re = new RegExp(`"${RELABEL}"`, 'g');
    await context.route(`${API}/**`, async route => {
      const res = await route.fetch();
      const type = res.headers()['content-type'] ?? '';
      if (!type.includes('json')) return route.fulfill({ response: res });
      const body = (await res.text()).replace(re, `"${DEMO_NAME}"`);
      return route.fulfill({ response: res, body });
    });
  }
  const page = await context.newPage();
  await page.goto(`${APP}/login`);
  await page.fill('#login', env.DEMO_LOGIN);
  await page.fill('#senha', env.DEMO_PASSWORD);
  await page.click('ion-button[type=submit]');
  await page.waitForURL('**/tabs/home');
  return { context, page };
}

async function shot(page, path, file) {
  await page.goto(`${APP}${path}`);
  await page.waitForLoadState('networkidle');
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1200); // skeletons and chart transitions
  await page.screenshot({ path: join(here, file) });
  console.log('saved', file);
}

async function productId(page, name) {
  return page.evaluate(async ([api, nome]) => {
    const r = await fetch(`${api}/produtos?size=50`, { credentials: 'include' });
    const data = await r.json();
    return (data.content ?? data).find(p => p.nome === nome)?.id;
  }, [API, name]);
}

// Desktop, light
{
  const { context, page } = await session({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const cafe = await productId(page, 'Café torrado 500 g');
  await shot(page, '/tabs/home', '01-dashboard.png');
  await shot(page, '/tabs/financeiro', '02-finance.png');
  await shot(page, '/tabs/estoque', '03-inventory.png');
  await shot(page, `/tabs/estoque/produto/${cafe}`, '04-product-detail.png');
  await shot(page, '/tabs/relatorios', '05-reports.png');
  await shot(page, '/tabs/mais/movimentacoes', '06-stock-movements.png');
  await context.close();
}

// Desktop, dark
{
  const { context, page } = await session({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  await shot(page, '/tabs/home', '07-dashboard-dark.png');
  await context.close();
}

// Mobile (Pixel 7)
{
  const { context, page } = await session({ ...devices['Pixel 7'], colorScheme: 'light' });
  await shot(page, '/tabs/home', 'm01-dashboard.png');
  await shot(page, '/tabs/financeiro', 'm02-finance.png');
  await shot(page, '/tabs/estoque', 'm03-inventory.png');
  await context.close();
}

await browser.close();
