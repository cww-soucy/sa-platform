'use strict';
// Corrections des heures par le technicien (2026-12-10) : motif, trace avant / après, punch oublié, délai et réglages du bureau.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, dayIdx, iso, addDays, mondayOf } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

async function ready(page) { await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt); await page.waitForTimeout(150); }
const T = (page, fn, arg) => page.evaluate(fn, arg);
const noQueue = (page) => page.waitForFunction(() => !window.__terrain._pend && !JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length && !window.__terrain.ops().length);
const text = (page) => page.locator('#app').innerText();
async function auditDe(db, action) { for (let i = 0; i < 50; i++) { const a = db.rows('audit_log').find((x) => x.action === action); if (a) return a; await new Promise((r) => setTimeout(r, 40)); } return null; }
const reglage = (m) => ({ id: 'admin|reglage:corrections', app: 'admin', cible: 'reglage:corrections', masques: m, updated_by: 'cwweil', updated_at: '2026-12-10T00:00:00Z' });
const avec = (m) => Object.assign(base(), { affichage_regles: [reglage(m)] });

test('correction : motif obligatoire, trace avant / après / motif dans la feuille et le journal d’audit', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  assert.match(await text(page), /Avant : 07:00 → 08:00 · Entrepôt/);
  await page.locator('input[type=time]').nth(0).fill('06:30');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  assert.match(await T(page, () => window.__terrain.state.toast), /motif/i);
  assert.equal(db.writes('feuilles_temps').length, 0, 'sans motif, rien ne part');
  await page.getByLabel('Motif').fill('App bloquée ce matin');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await noQueue(page);
  const t = db.rows('feuilles_temps')[0].days[dayIdx()].tasks[0];
  assert.equal(t.start, '06:30');
  assert.equal(t.pendingReason, 'correction_employe');
  assert.equal(t.motifCorrection, 'App bloquée ce matin');
  assert.equal(t.hist.length, 1);
  assert.deepEqual(t.hist[0].avant, { lieu: 'Entrepôt', start: '07:00', end: '08:00' });
  assert.deepEqual(t.hist[0].apres, { lieu: 'Entrepôt', start: '06:30', end: '08:00' });
  assert.equal(t.hist[0].par, 'kael');
  const a = await auditDe(db, 'CORRECTION_PUNCH');
  assert.ok(a, 'trace permanente dans le journal d’audit');
  assert.equal(a.details.motif, 'App bloquée ce matin');
  assert.deepEqual(errors, []);
  await page.close();
});

test('punch oublié : ajouté sur un jour de la semaine dernière (dans le délai), à valider, avec sa trace', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: 'Semaine précédente' }).click();
  await page.waitForFunction(() => !window.__terrain.vals().pn.wkLoading);
  const i = dayIdx(); // même jour la semaine dernière = 7 jours en arrière : encore dans le délai par défaut
  await T(page, (i) => window.__terrain.vals().pn.days[i].add(), i);
  assert.match(await text(page), /Ajouter un punch oublié/);
  await page.getByPlaceholder('Site ou lieu').fill('Alpha');
  await page.getByRole('button', { name: 'Piscine Alpha', exact: true }).click();
  await page.locator('input[type=time]').nth(0).fill('08:00');
  await page.locator('input[type=time]').nth(1).fill('12:15');
  await page.getByLabel('Motif').fill('Je n’arrivais pas à me connecter');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await noQueue(page);
  const prev = iso(addDays(mondayOf(new Date()), -7));
  const row = db.rows('feuilles_temps').find((r) => r.id === 'kael_' + prev);
  assert.ok(row, 'la feuille de la semaine dernière est créée au besoin');
  const t = row.days[i].tasks[0];
  assert.equal(t.lieu, 'Piscine Alpha');
  assert.equal(String(t.siteId), '1');
  assert.equal(t.hrs, 4.25);
  assert.equal(t.pendingValidation, true);
  assert.equal(t.hist[0].action, 'ajout');
  assert.equal(t.hist[0].motif, 'Je n’arrivais pas à me connecter');
  assert.ok(await auditDe(db, 'AJOUT_PUNCH'), 'ajout tracé dans le journal d’audit');
  assert.deepEqual(errors, []);
  await page.close();
});

test('punch oublié : un créneau qui chevauche un autre punch est refusé', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, (i) => { const t = window.__terrain; t.go('temps'); t.openPunchAdd(i); t.setState({ pe: Object.assign({}, t.state.pe, { lieu: 'Entrepôt', start: '07:30', end: '09:00', motif: 'oubli' }) }); t.savePunchEdit(); }, dayIdx());
  assert.match(await T(page, () => window.__terrain.state.toast), /chevauche/);
  assert.equal(db.writes('feuilles_temps').length, 0);
  await page.close();
});

test('réglages du bureau : corrections désactivées → aucun « + Oublié », la correction est refusée', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: avec({ actif: false }) });
  await ready(page);
  await page.waitForFunction(() => (window.__terrain.affRegles || []).length > 0);
  await T(page, () => window.__terrain.go('temps'));
  assert.equal(await page.getByRole('button', { name: /Ajouter un punch oublié/ }).count(), 0);
  assert.match(await text(page), /se font au bureau/);
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  assert.match(await T(page, () => window.__terrain.state.toast), /au bureau/);
  assert.equal(await T(page, () => window.__terrain.state.screen), 'temps');
  assert.equal(db.writes('feuilles_temps').length, 0);
  await page.close();
});

test('réglages du bureau : sans approbation ni motif obligatoire → correction directe, toujours tracée', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: avec({ approbation: false, motif: false, delai: 0 }) });
  await ready(page);
  await page.waitForFunction(() => (window.__terrain.affRegles || []).length > 0);
  await T(page, () => window.__terrain.go('temps'));
  assert.equal(await page.getByRole('button', { name: 'Semaine précédente' }).count(), 0, 'délai 0 : aujourd’hui seulement');
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  await page.locator('input[type=time]').nth(1).fill('08:30');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await noQueue(page);
  const t = db.rows('feuilles_temps')[0].days[dayIdx()].tasks[0];
  assert.equal(t.end, '08:30');
  assert.equal(t.pendingReason, 'entrepot_bureau', 'pas marquée « corrigée — à valider » (le motif d’origine reste)');
  assert.equal(t.hist[0].avant.end, '08:00');
  await page.close();
});

// Le rôle est relu dans comptes_publics au démarrage : le compte de Kaël devient superviseur partout.
const enSup = (t) => { (t.comptes_publics || []).concat(t.comptes || []).forEach((c) => { if (c.id === 'kael') c.role = 'superviseur'; }); return t; };
test('superviseur : aucun motif exigé par défaut, la correction reste tracée', async () => {
  const SUP = Object.assign({}, USER, { role: 'superviseur' });
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: SUP, tables: enSup(base()) });
  await ready(page);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  assert.match(await text(page), /Motif \(facultatif\)/);
  await page.locator('input[type=time]').nth(0).fill('06:45');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await noQueue(page);
  const t = db.rows('feuilles_temps')[0].days[dayIdx()].tasks[0];
  assert.equal(t.start, '06:45');
  assert.equal(t.hist.length, 1);
  assert.deepEqual(t.hist[0].avant, { lieu: 'Entrepôt', start: '07:00', end: '08:00' });
  assert.equal(t.hist[0].motif, '');
  assert.ok(await auditDe(db, 'CORRECTION_PUNCH'), 'trace dans le journal d’audit même sans motif');
  assert.deepEqual(errors, []);
  await page.close();
});

test('superviseur retiré des dispenses par le bureau → motif de nouveau exigé', async () => {
  const SUP = Object.assign({}, USER, { role: 'superviseur' });
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: SUP, tables: enSup(avec({ dispenses: ['admin', 'superadmin'] })) });
  await ready(page);
  await page.waitForFunction(() => (window.__terrain.affRegles || []).length > 0);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  await page.locator('input[type=time]').nth(0).fill('06:45');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  assert.match(await T(page, () => window.__terrain.state.toast), /motif/i);
  assert.equal(db.writes('feuilles_temps').length, 0);
  await page.close();
});
