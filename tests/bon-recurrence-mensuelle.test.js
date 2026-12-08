'use strict';
// Récurrence « Chaque mois (même date) » (sa-admin, 08/12/2026) : ex. test bactériologique mensuel des contrats
// Complexe Aloha et Complexe Locatif Cobalt. La date du mois de la 1re visite est reprise chaque mois ; un mois trop
// court (ex. le 31 en février) prend son dernier jour. Les jours de la semaine ne s'appliquent pas.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const A = (page, fn, arg) => page.evaluate(fn, arg);
const AN = new Date().getFullYear() + 1;

test('Nouveau bon en récurrence mensuelle : même date chaque mois, fin de mois raccourcie, une seule série', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', null));
  await A(page, () => { const a = window.__admin; a.vals().onClient({ target: { value: 'Piscine Alpha' } }); a.feSet('descr', 'Test bactériologique'); a.feSet('assignes', ['kael']); });
  await A(page, () => window.__admin.vals().whenModes.find((m) => m.label === 'Récurrence').go());
  await A(page, () => window.__admin.vals().recOpts.find((o) => o.label === 'Chaque mois (même date)').go());
  await A(page, (d) => window.__admin.vals().onWDebut({ target: { value: d } }), `${AN}-01-31`);
  await A(page, (d) => window.__admin.vals().onWFin({ target: { value: d } }), `${AN}-05-15`);
  const v = await A(page, () => window.__admin.vals());
  assert.equal(v.dayToggles.length, 0, 'pas de jours de semaine en mensuel');
  assert.match(v.whenCount, /^4 éléments seront créés/);
  await A(page, () => window.__admin.feSave());
  await page.waitForFunction(() => !window.__admin.state.fe);
  const wos = db.rows('workorders').filter((w) => w.client === 'Piscine Alpha' && w.id !== 'wo-mine').sort((a, b) => a.date.localeCompare(b.date));
  const fev = new Date(AN, 2, 0).getDate();
  assert.deepEqual(wos.map((w) => w.date), [`${AN}-01-31`, `${AN}-02-${fev}`, `${AN}-03-31`, `${AN}-04-30`]);
  assert.ok(wos[0].groupe_id && wos.every((w) => w.groupe_id === wos[0].groupe_id), 'une seule série');
  // Rouverte : la règle déduite est mensuelle
  await A(page, (id) => window.__admin.openFE('wo', id), wos[1].id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && Array.isArray(fe.serie); });
  await A(page, () => window.__admin.vals().serieEdit());
  const v2 = await A(page, () => window.__admin.vals());
  assert.equal(await A(page, () => window.__admin.state.fe.rec.rec), 'mensuel');
  assert.equal(v2.rJours.length, 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Bon existant passé en récurrence mensuelle : prochaine visite proposée un mois plus tard', async () => {
  const t = base();
  const wo = t.workorders.find((w) => w.id === 'wo-mine');
  wo.date = `${AN}-01-15`;
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', 'wo-mine'));
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && fe.f; });
  await A(page, () => window.__admin.vals().woRecToggle());
  await A(page, () => window.__admin.vals().rFreq.find((o) => o.label === 'Chaque mois (même date)').go());
  let v = await A(page, () => window.__admin.vals());
  assert.equal(v.rDebut, `${AN}-02-15`);
  await A(page, (d) => window.__admin.vals().onRFin({ target: { value: d } }), `${AN}-06-30`);
  v = await A(page, () => window.__admin.vals());
  assert.match(v.rCount, /^5 visites seront ajoutées/);
  await A(page, () => window.__admin.vals().rCreer());
  await toast(page, /Bon passé en récurrence : 5 visites/);
  const W = db.rows('workorders').filter((w) => w.groupe_id).map((w) => w.date).sort();
  assert.deepEqual(W, [`${AN}-01-15`, `${AN}-02-15`, `${AN}-03-15`, `${AN}-04-15`, `${AN}-05-15`, `${AN}-06-15`]);
  assert.deepEqual(errors, []);
  await page.close();
});
