// Test dei calcoli di RZ Ballast Archive: ΔCdG, stato (✔ ~ ✘) e generazione delle configurazioni (regen).
// Avvio: npm test (insieme agli altri) oppure  npx playwright test calcoli
// Il riferimento delle configurazioni sta in tests/fixtures/regen-riferimento.json. Se il modo di scegliere le
// configurazioni cambia APPOSTA (es. passi di ballast più regolari), si rigenera con:
//   AGGIORNA_RIFERIMENTO=1 npx playwright test calcoli
// e si controlla a mano la differenza prima di salvarla. Attenzione: RZ Hub (RZBallast.h) deve restare identico.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const RIF = path.join(__dirname, 'fixtures', 'regen-riferimento.json');

// Tipi di peso del Pike Precision 2 (modello di fabbrica dell'app)
const PIKE = {
  rtf: 2000, area: 57.77, lim: 75, t1: 0.5, t2: 1.5,
  types: [{ name: 'GRANDE', w: 125.5, n: 5, d: -15 }, { name: 'MEDIO', w: 63.31, n: 2, d: -15 },
          { name: 'LUNGO', w: 41.87, n: 6, d: 60 }, { name: 'CORTO', w: 20.92, n: 2, d: 60 }],
};

// Modelli di prova sempre uguali (generatore pseudo-casuale con seme fisso)
function modelliProva(quanti) {
  let s = 12345;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const out = [];
  for (let k = 0; k < quanti; k++) {
    const K = 1 + Math.floor(rnd() * 4), types = [];
    for (let i = 0; i < K; i++) types.push({ name: 'T' + i, w: Math.round((10 + rnd() * 140) * 100) / 100,
      n: 1 + Math.floor(rnd() * 6), d: Math.round((rnd() * 160 - 60) * 10) / 10 });
    out.push({ rtf: Math.round(800 + rnd() * 3000), area: 30 + Math.round(rnd() * 50), lim: 75, t1: 0.5, t2: 1.5, types });
  }
  return out;
}

let page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  await page.goto('index.html');
  await expect(page.locator('#w_go')).toBeVisible();
});
test.afterAll(async () => { await page.close(); });

const calc = (c, m) => page.evaluate(([c, m]) => calc(c, m), [c, m]);
const stato = (cg, m) => page.evaluate(([cg, m]) => stat(cg, m)[1], [cg, m]);
const genera = m => page.evaluate(m => { const x = JSON.parse(JSON.stringify(m)); const ok = regen(x); return { ok, cfg: x.cfg, wind: x.wind }; }, m);

// ---------- ΔCdG = 2·Σ(n·w·d) / (RTF + 2·Σ n·w) ----------
test('calcolo: modello senza pesi', async () => {
  const r = await calc([0, 0, 0, 0], PIKE);
  expect(r.tot).toBe(0); expect(r.W).toBe(2000); expect(r.cg).toBe(0);
  expect(r.wl).toBeCloseTo(2000 / 57.77, 9);
});

test('calcolo: numeri fatti a mano (Pike, 1 GRANDE + 1 LUNGO per semiala)', async () => {
  // per semiala 125,5 + 41,87 = 167,37 g; totale 334,74 g; peso 2334,74 g
  // momento 2·(125,5·(-15) + 41,87·60) = 2·(-1882,5 + 2512,2) = 1259,4  →  ΔCdG = 1259,4 / 2334,74 = +0,5394 mm
  const r = await calc([1, 0, 1, 0], PIKE);
  expect(r.wing).toBeCloseTo(167.37, 9);
  expect(r.tot).toBeCloseTo(334.74, 9);
  expect(r.W).toBeCloseTo(2334.74, 9);
  expect(r.cg).toBeCloseTo(1259.4 / 2334.74, 9);
  expect(r.cg).toBeCloseTo(0.5394, 4);
});

test('calcolo: pesi dietro il CdG danno ΔCdG negativo, davanti positivo', async () => {
  expect((await calc([2, 0, 0, 0], PIKE)).cg).toBeLessThan(0);   // GRANDE a -15 mm
  expect((await calc([0, 0, 3, 0], PIKE)).cg).toBeGreaterThan(0); // LUNGO a +60 mm
});

test('calcolo: tutte le configurazioni di fabbrica del Pike con la formula scritta a parte', async () => {
  const cfg = await page.evaluate(() => PP2().cfg);
  for (const c of cfg) {
    let b = 0, mo = 0;
    c.forEach((n, i) => { b += n * PIKE.types[i].w; mo += n * PIKE.types[i].w * PIKE.types[i].d; });
    const r = await calc(c, PIKE);
    expect(r.tot).toBeCloseTo(2 * b, 9);
    expect(r.cg).toBeCloseTo(2 * mo / (PIKE.rtf + 2 * b), 9);
  }
});

// ---------- stato: ✔ sotto t1, ~ sotto t2, ✘ oltre (vale anche per i valori negativi) ----------
test('stato: soglie bilanciato / accettabile / sbilanciato', async () => {
  for (const [cg, atteso] of [[0, 'ok'], [0.49, 'ok'], [-0.49, 'ok'], [0.5, 'mid'], [-1.49, 'mid'], [1.5, 'bad'], [-3, 'bad']])
    expect(await stato(cg, PIKE), `ΔCdG ${cg}`).toBe(atteso);
});

// ---------- regen: regole che devono valere per qualsiasi modello ----------
async function controllaRegole(m, nome) {
  const { ok, cfg, wind } = await genera(m);
  expect(ok, nome).toBe(true);
  expect(cfg.length, nome + ': almeno una configurazione').toBeGreaterThan(0);
  expect(cfg.length, nome + ': al massimo 19 configurazioni').toBeLessThanOrEqual(19);
  expect(wind.length, nome).toBe(cfg.length);
  const viste = new Set();
  let precB = -1;
  for (const c of cfg) {
    expect(c.length, nome).toBe(m.types.length);
    c.forEach((n, i) => { expect(Number.isInteger(n) && n >= 0 && n <= m.types[i].n, `${nome}: ${c}`).toBe(true); });
    const chiave = c.join(','); expect(viste.has(chiave), `${nome}: doppione ${chiave}`).toBe(false); viste.add(chiave);
    const b = c.reduce((a, n, i) => a + n * m.types[i].w, 0);
    expect(b, `${nome}: ballast crescente`).toBeGreaterThan(precB); precB = b;
  }
  expect(cfg[0].every(n => n === 0), nome + ': la prima configurazione è senza pesi').toBe(true);
  // vento: da 0 a 10 m/s a passi di 0,5, mai all'indietro
  expect(wind[0], nome).toBe(0);
  if (cfg.length > 1) expect(wind[wind.length - 1], nome).toBe(10);
  wind.forEach((v, i) => { expect(v * 2, nome).toBe(Math.round(v * 2)); if (i) expect(v, nome).toBeGreaterThanOrEqual(wind[i - 1]); });
  return cfg;
}

test('regen: regole sul Pike', async () => { await controllaRegole(PIKE, 'Pike'); });

test('regen: regole su 40 modelli di prova (1-4 tipi di peso)', async () => {
  for (const [k, m] of modelliProva(40).entries()) await controllaRegole(m, 'modello ' + k);
});

test('regen: con abbastanza configurazioni bilanciate propone solo quelle bilanciate', async () => {
  const { cfg } = await genera(PIKE);
  for (const c of cfg) expect(Math.abs((await calc(c, PIKE)).cg), String(c)).toBeLessThan(PIKE.t1);
});

test('regen: troppe combinazioni → rifiuta (come «riduci N/ala»)', async () => {
  const troppi = { ...PIKE, types: Array.from({ length: 6 }, (_, i) => ({ name: 'T' + i, w: 10 + i, n: 9, d: i * 10 - 20 })) };
  expect((await genera(troppi)).ok).toBe(false);
});

test('regen: modello senza pesi → nessuna configurazione', async () => {
  const r = await genera({ ...PIKE, types: [] });
  expect(r.ok).toBe(true); expect(r.cfg).toEqual([]); expect(r.wind).toEqual([]);
});

// ---------- riferimento: il risultato non deve cambiare senza volerlo ----------
test('regen: stesso risultato del riferimento salvato (Pike + 40 modelli di prova)', async () => {
  const modelli = [PIKE, ...modelliProva(40)];
  const ora = [];
  for (const m of modelli) { const { cfg, wind } = await genera(m); ora.push({ cfg, wind }); }
  if (process.env.AGGIORNA_RIFERIMENTO || !fs.existsSync(RIF)) {
    fs.writeFileSync(RIF, JSON.stringify({ nota: 'Configurazioni generate da regen(): Pike + 40 modelli di prova. Si rigenera solo quando la regola cambia apposta.', risultati: ora }, null, 0));
    test.info().annotations.push({ type: 'riferimento', description: 'riferimento scritto in ' + RIF });
    return;
  }
  const rif = JSON.parse(fs.readFileSync(RIF, 'utf8')).risultati;
  expect(ora.length).toBe(rif.length);
  ora.forEach((r, i) => expect(r, (i ? 'modello di prova ' + (i - 1) : 'Pike')).toEqual(rif[i]));
});

// ---------- v24: passi di ballast regolari ----------
// Nessun «salto evitabile»: tra due configurazioni distanti più di 1,5 passi non deve esserci una combinazione
// candidata in mezzo (salvo che le configurazioni siano già 19). Passo = ballast massimo / 18.
test('regen: nessun salto evitabile tra due configurazioni', async () => {
  for (const [k, m] of [PIKE, ...modelliProva(40)].entries()) {
    const { cfg } = await genera(m);
    if (cfg.length >= 19 || cfg.length < 2) continue;
    const peso = c => c.reduce((a, n, i) => a + n * m.types[i].w, 0);
    // candidate come nell'app: bilanciate (|ΔCdG| < t1), oppure accettabili se le bilanciate sono meno di 6
    const tutte = []; const c = new Array(m.types.length).fill(0);
    (function rec(i) { if (i === m.types.length) { let b = 0, mo = 0; c.forEach((n, j) => { b += n * m.types[j].w; mo += n * m.types[j].w * m.types[j].d; });
      tutte.push({ b, cg: 2 * mo / (m.rtf + 2 * b) }); return; } for (let x = 0; x <= m.types[i].n; x++) { c[i] = x; rec(i + 1); } })(0);
    let cand = tutte.filter(r => Math.abs(r.cg) < m.t1); if (cand.length < 6) cand = tutte.filter(r => Math.abs(r.cg) < m.t2);
    if (cand.length < 3) continue;
    const step = Math.max(...cand.map(r => r.b)) / 18;
    const b = cfg.map(peso);
    for (let i = 1; i < b.length; i++) if (b[i] - b[i - 1] > 1.5 * step)
      expect(cand.some(r => r.b > b[i - 1] + 0.5 * step && r.b < b[i] - 0.5 * step), `modello ${k}: salto da ${b[i - 1].toFixed(0)} a ${b[i].toFixed(0)} g`).toBe(false);
  }
});
