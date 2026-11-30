'use strict';
// Création d'un bon de travail « Du … au … » (sa-admin, 30/11/2026) : UN seul bon sur plusieurs journées
// (jour 1 = le bon, journées de plus = tâches planning liées par wo_id, comme « Prolonger »), chaque journée
// réglée dès la création (retirée, heures, techniciens). Plus de bons séparés affichés comme une série.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, addDays } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const A = (page, fn, arg) => page.evaluate(fn, arg);
// Un lundi lointain : lundi → mercredi, puis vendredi → lundi (fin de semaine)
const lundi = (() => { const d = addDays(new Date(), 14); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; })();
const L = (n) => iso(addDays(lundi, n));

test('« Du … au … » : un seul bon + journées de plus réglées une par une ; fins de semaine décochées', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', null));
  await A(page, () => { const a = window.__admin; a.vals().onClient({ target: { value: 'Piscine Alpha' } }); a.feSet('heure_debut', '08:00'); a.feSet('heure_fin', '16:00'); a.feSet('assignes', ['kael']); a.feSet('tasks', [{ id: 'a', label: 'Vidanger', done: false }]); });
  await A(page, () => window.__admin.vals().whenModes.find((m) => m.label === 'Du … au …').go());
  await A(page, (d) => window.__admin.vals().onWDebut({ target: { value: d } }), L(4)); // vendredi
  await A(page, (d) => window.__admin.vals().onWFin({ target: { value: d } }), L(8)); // mardi
  let v = await A(page, () => window.__admin.vals());
  assert.ok(v.woPlage);
  assert.equal(v.woPlageJours.length, 5);
  assert.deepEqual(v.woPlageJours.map((j) => j.on), [true, false, false, true, true], 'samedi et dimanche décochés d’avance');
  assert.match(v.whenCount, /^1 bon de travail sur 3 journées/);
  // Lundi : 13 h–15 h avec l'autre technicien seulement ; samedi gardé finalement
  await A(page, () => window.__admin.vals().woPlageJours[1].toggle());
  await A(page, () => window.__admin.vals().woPlageJours[3].onHD({ target: { value: '13:00' } }));
  await A(page, () => window.__admin.vals().woPlageJours[3].onHF({ target: { value: '15:00' } }));
  await A(page, () => window.__admin.vals().woPlageJours[3].techs.find((c) => c.l === 'Autre Tech').go());
  await A(page, () => window.__admin.vals().woPlageJours[3].techs.find((c) => c.l === 'Kaël Test').go());
  await A(page, () => window.__admin.feSave());
  await toast(page, /Bon de travail créé sur 4 journées/);
  const wos = db.rows('workorders').filter((w) => w.client === 'Piscine Alpha' && w.id !== 'wo-mine');
  assert.equal(wos.length, 1, 'un seul bon, pas de copies');
  const w = wos[0];
  assert.equal(w.date, L(4)); assert.equal(w.groupe_id, null, 'pas une série récurrente');
  assert.equal(w.heure_debut, '08:00'); assert.equal(w.assigne, 'kael');
  const s = db.rows('planning_tasks').filter((t) => t.wo_id === w.id).sort((a, b) => a.date_debut.localeCompare(b.date_debut));
  assert.deepEqual(s.map((t) => t.date_debut), [L(5), L(7), L(8)]);
  assert.ok(s.every((t) => t.descr === 'Suite du bon de travail' && t.date_fin === t.date_debut && t.recurrence === null));
  const lun = s.find((t) => t.date_debut === L(7));
  assert.equal(lun.heure_debut, '13:00'); assert.equal(lun.heure_fin, '15:00'); assert.equal(lun.emp, 'kael2');
  const mar = s.find((t) => t.date_debut === L(8));
  assert.equal(mar.heure_debut, '08:00'); assert.equal(mar.emp, 'kael');
  // Rouvert : « Journées de travail » montre les 4 jours, aucune « Série récurrente »
  await A(page, (id) => window.__admin.openFE('wo', id), w.id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && Array.isArray(fe.suite); });
  v = await A(page, () => window.__admin.vals());
  assert.ok(!v.woSerieShow);
  assert.equal(v.woSuite.length, 4);
  assert.deepEqual(errors, []);
  await page.close();
});

test('« Du … au … » : fin avant début ou toutes les journées retirées → refusé, rien créé', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', null));
  await A(page, () => window.__admin.vals().onClient({ target: { value: 'Piscine Alpha' } }));
  await A(page, () => window.__admin.vals().whenModes.find((m) => m.label === 'Du … au …').go());
  await A(page, (d) => window.__admin.vals().onWDebut({ target: { value: d } }), L(5)); // samedi
  await A(page, (d) => window.__admin.vals().onWFin({ target: { value: d } }), L(6)); // dimanche
  await A(page, () => window.__admin.feSave());
  await toast(page, /Gardez au moins une journée/);
  assert.equal(db.rows('workorders').length, 2);
  assert.deepEqual(errors, []);
  await page.close();
});
