// Test delle novità della v24: «Vento da» riga per riga, scelta per carico alare, colonna g/dm², logo nella barra.
const { test, expect } = require('@playwright/test');

async function apri(page) {
  await page.goto('index.html');
  await page.click('#w_go'); await page.locator('#wmenu.on').waitFor();
}
async function vento(page) { await apri(page); await page.click('#w_last'); await expect(page.locator('#splash')).toHaveClass(/hide/); }

test('barra in alto: logo RZ al posto dell\'esagono', async ({ page }) => {
  await vento(page);
  await expect(page.locator('#homebtn .rzlogo')).toBeVisible();
  await expect(page.locator('#homebtn polygon')).toHaveCount(0);
  await expect(page.locator('#homebtn .t')).toHaveText(/Ballast\s*Archive/i);
});

test('scelta per carico alare: prende la configurazione più vicina e si ricorda', async ({ page }) => {
  await vento(page);
  await page.click('#sm_l');
  await expect(page.locator('#wu')).toHaveText('g/dm²');
  const target = 40;
  await page.evaluate(t => { const ws = document.getElementById('ws'); ws.value = t; ws.dispatchEvent(new Event('input')); }, target);
  const r = await page.evaluate(() => { const m = M(); const v = m.cfg.map(c => calc(c, m).wl); return { scelto: calc(curC).wl, tutti: v }; });
  const migliore = Math.min(...r.tutti.map(v => Math.abs(v - target)));
  expect(Math.abs(r.scelto - target)).toBeCloseTo(migliore, 6);
  await page.reload();
  await page.click('#w_go'); await page.locator('#wmenu.on').waitFor(); await page.click('#w_last');
  await expect(page.locator('#sm_l')).toHaveClass(/on/);
  await page.click('#sm_w');
  await expect(page.locator('#wu')).toHaveText('m/s');
});

test('tabella del Setup: colonna g/dm² e «Vento da» modificabile, mai all\'indietro', async ({ page }) => {
  await apri(page); await page.click('#w_setup');
  const tab = page.locator('#tab');
  await expect(tab.locator('th')).toContainText(['g/dm²']);
  const wi = tab.locator('input.wi');
  const n = await wi.count(); expect(n).toBeGreaterThan(3);
  await wi.nth(2).fill('7'); await wi.nth(2).dispatchEvent('change');
  const w = await page.evaluate(() => { const m = M(); const o = m.cfg.map((c, i) => i).sort((a, b) => calc(m.cfg[a]).tot - calc(m.cfg[b]).tot); return { w: o.map(i => m.wind[i]), man: !!m.windMan }; });
  expect(w.man).toBe(true);
  expect(w.w[2]).toBe(7);
  for (let i = 1; i < w.w.length; i++) expect(w.w[i]).toBeGreaterThanOrEqual(w.w[i - 1]);
  // la selezione per vento usa i valori scritti: a 7 m/s c'è la terza configurazione (o una successiva con lo stesso vento)
  await expect(page.locator('#tabauto')).toBeVisible();
  // resta dopo il ricaricamento (salvato) e si torna all'automatico col bottone
  await page.reload(); await page.click('#w_go'); await page.locator('#wmenu.on').waitFor(); await page.click('#w_setup');
  await expect(page.locator('#tab input.wi').nth(2)).toHaveValue('7');
  await page.click('#tabauto');
  const auto = await page.evaluate(() => !M().windMan);
  expect(auto).toBe(true);
  await expect(page.locator('#tabauto')).toBeHidden();
});

test('backup: il «Vento da» scritto a mano passa da un export a un import', async ({ page }) => {
  await apri(page); await page.click('#w_setup');
  const wi = page.locator('#tab input.wi');
  await wi.nth(1).fill('3.5'); await wi.nth(1).dispatchEvent('change');
  const dati = await page.evaluate(() => JSON.stringify(DB));
  const r = await page.evaluate(t => { const d = JSON.parse(t); const m = cleanModel(d.models.find(x => x.id === d.active)); return { man: !!m.windMan, w: m.wind }; }, dati);
  expect(r.man).toBe(true); expect(r.w).toContain(3.5);
});
