// v25: pulsanti «strumento di bordo» e info dinamiche (animazioni disattivabili).
const { test, expect } = require('@playwright/test');

async function openWind(page) {
  await page.goto('index.html');
  await page.click('#w_go'); await page.locator('#wmenu.on').waitFor(); await page.click('#w_last');
  await expect(page.locator('#splash')).toHaveClass(/hide/);
}

test.describe('con le animazioni accese', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('i numeri scorrono e arrivano esatti al valore finale', async ({ page }) => {
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await openWind(page);
    for (let i = 0; i < 6; i++) await page.click('#wp');
    // valori attesi calcolati dall'app stessa
    const want = await page.evaluate(() => { const r = calc(curC); return { cg: (r.cg > 0.004 ? '+' : '') + f(r.cg, 2) + ' mm', wt: f(r.W, 0) + ' g', wl: f(r.wl, 1) + ' g/dm²' }; });
    await expect(page.locator('#cg')).toHaveText(want.cg, { timeout: 3000 });
    await expect(page.locator('#wt')).toHaveText(want.wt);
    await expect(page.locator('#wl')).toHaveText(want.wl);
    expect(errs).toEqual([]);
  });

  test('i riquadri entrano a cascata e la casella in Setup spegne le animazioni', async ({ page }) => {
    await openWind(page);
    await page.click('#homebtn'); await page.click('#w_go'); await page.locator('#wmenu.on').waitFor(); await page.click('#w_setup');
    await expect(page.locator('#p2')).toHaveClass(/enter/);
    const box = page.locator('#animOn'); await expect(box).toBeChecked();
    await box.uncheck();
    expect(await page.evaluate(() => [localStorage.getItem('ballastAnim'), animOn()])).toEqual(['0', false]);
  });
});

test('«riduci movimento»: niente animazioni e valori subito esatti', async ({ page }) => {
  await openWind(page);
  expect(await page.evaluate(() => animOn())).toBe(false);
  await page.click('#wp'); await page.click('#wp');
  const want = await page.evaluate(() => { const r = calc(curC); return (r.cg > 0.004 ? '+' : '') + f(r.cg, 2) + ' mm'; });
  expect(await page.textContent('#cg')).toBe(want);
});

test('pulsanti in metallo con spia accesa sui principali', async ({ page }) => {
  await openWind(page);
  const st = await page.evaluate(() => {
    const b = document.querySelector('#godet'), cs = getComputedStyle(b), led = getComputedStyle(b, '::before');
    return { bg: cs.backgroundImage, led: led.backgroundColor, shadow: led.boxShadow };
  });
  expect(st.bg).toContain('linear-gradient');
  expect(st.shadow).not.toBe('none');
});
