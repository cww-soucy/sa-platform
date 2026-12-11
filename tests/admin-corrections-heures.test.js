'use strict';
// sa-admin — Temps · Paie › Corrections : réglages des corrections faites par les techniciens et historique (qui, quand, avant / après, motif).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, mondayOf } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const A = (page, fn, arg) => page.evaluate(fn, arg);
const vide = () => ({ status: 'idle', tasks: [], saved: false, kmArr: '', stopFiles: [], del: [] });
const WK = iso(mondayOf(new Date()));

function tables() {
  const t = base(), d = [0, 1, 2, 3, 4, 5, 6].map(vide);
  d[0].tasks.push({ id: 1, k: 'p1', lieu: 'Piscine Alpha', start: '06:30', end: '12:00', hrs: 5.5, active: false, pendingValidation: true, pendingReason: 'correction_employe',
    correctedBy: 'kael', motifCorrection: 'App bloquée ce matin',
    hist: [{ id: 'e1', at: '2026-12-09T13:00:00.000Z', par: 'kael', action: 'modif', avant: { lieu: 'Piscine Alpha', start: '08:00', end: '12:00' }, apres: { lieu: 'Piscine Alpha', start: '06:30', end: '12:00' }, motif: 'App bloquée ce matin' }] });
  d[1].del.push({ k: 'p2', sig: '13:00|Entrepôt', at: 1765300000000, par: 'kael', motif: 'Punch en double', avant: { lieu: 'Entrepôt', start: '13:00', end: '14:00' }, quand: '2026-12-09T14:00:00.000Z' });
  t.feuilles_temps = [{ id: 'kael_' + WK, uid: 'kael', emp: 'Kaël Test', week: WK, days: d, total_h: 5.5, updated_at: '2026-01-01T00:00:00Z' }];
  t.affichage_regles = [];
  return t;
}
async function ouvrir(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => { window.__admin.go('temps'); window.__admin.setState({ tempsTab: 'corr' }); });
  await page.waitForFunction(() => Array.isArray(window.__admin.ftw[window.__admin.tWk()]));
  await page.waitForTimeout(100);
}

test('Corrections : historique avant / après / motif, y compris les suppressions', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await ouvrir(page);
  const t = await page.locator('[data-corr]').innerText();
  assert.match(t, /Historique des corrections/);
  assert.match(t, /08:00 → 12:00 · Piscine Alpha/);
  assert.match(t, /06:30 → 12:00 · Piscine Alpha/);
  assert.match(t, /App bloquée ce matin/);
  assert.match(t, /Suppression/);
  assert.match(t, /Punch en double/);
  assert.match(t, /À valider/);
  // À valider : le motif et l'heure d'avant sont visibles pour le superviseur
  await A(page, () => window.__admin.setState({ tempsTab: 'valider' }));
  const v = await page.locator('#app').innerText();
  assert.match(v, /motif : App bloquée ce matin/);
  assert.match(v, /avant : 08:00 → 12:00/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Corrections : réglages communs enregistrés dans affichage_regles (délai, approbation, motif, activer)', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await ouvrir(page);
  await page.locator('[data-corr]').getByRole('button', { name: '3 jours' }).click();
  await page.waitForFunction(() => !window.__admin._corrBusy);
  let r = db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:corrections');
  assert.deepEqual(r.masques, { actif: true, delai: 3, approbation: true, motif: true, dispenses: ['superviseur', 'admin', 'superadmin'] });
  await page.locator('[data-corr]').getByRole('button', { name: 'Non, directe' }).click();
  await page.waitForFunction(() => !window.__admin._corrBusy);
  await page.locator('[data-corr]').getByRole('button', { name: 'Au bureau seulement' }).click();
  await page.waitForFunction(() => !window.__admin._corrBusy);
  r = db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:corrections');
  assert.deepEqual(r.masques, { actif: false, delai: 3, approbation: false, motif: true, dispenses: ['superviseur', 'admin', 'superadmin'] });
  assert.match(await page.locator('[data-corr]').innerText(), /ne peuvent plus les modifier/);
  await page.close();
});

test('Correction faite au bureau : elle laisse aussi sa trace (avant / après, par qui)', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await ouvrir(page);
  await A(page, (wk) => { const a = window.__admin; a.openDay('kael', wk, 0); }, WK);
  await page.waitForFunction(() => window.__admin.dayTasks().length === 1);
  await A(page, () => { const a = window.__admin; a.editPunch(0); a.setState({ hp: Object.assign({}, a.state.hp, { end: '12:30' }) }); a.savePunch(); });
  await page.waitForFunction(() => { const r = window.__admin.ftw[window.__admin.tWk()]; return r && r[0] && r[0].days[0].tasks[0].end === '12:30'; });
  const t = db.rows('feuilles_temps')[0].days[0].tasks[0];
  const h = t.hist[t.hist.length - 1];
  assert.equal(h.bureau, true);
  assert.equal(h.par, 'cwweil');
  assert.equal(h.avant.end, '12:00');
  assert.equal(h.apres.end, '12:30');
  assert.equal(t.hist.length, 2, 'la trace de l’employé est gardée');
  await page.close();
});

test('Corrections : profils dispensés du motif réglables (superviseur et plus par défaut)', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await ouvrir(page);
  const c = page.locator('[data-corr]');
  assert.match(await c.innerText(), /Pas de motif exigé pour/);
  assert.equal(await c.getByRole('button', { name: '✓ Superviseurs' }).count(), 1, 'superviseurs dispensés par défaut');
  assert.equal(await c.getByRole('button', { name: 'Employés (techniciens)', exact: true }).count(), 1, 'techniciens : motif exigé');
  await c.getByRole('button', { name: '✓ Superviseurs' }).click();
  await page.waitForFunction(() => !window.__admin._corrBusy);
  let r = db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:corrections');
  assert.deepEqual(r.masques.dispenses, ['admin', 'superadmin']);
  await c.getByRole('button', { name: 'Superviseurs', exact: true }).click();
  await page.waitForFunction(() => !window.__admin._corrBusy);
  r = db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:corrections');
  assert.deepEqual(r.masques.dispenses, ['admin', 'superadmin', 'superviseur']);
  await page.close();
});
