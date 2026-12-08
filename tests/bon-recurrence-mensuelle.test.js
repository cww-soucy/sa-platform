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

// Autres fréquences (08/12/2026) : « même jour du mois » (ex. 1er lundi), aux 3 mois, chaque année
async function creerSerie(page, rec, debut, fin) {
  await A(page, () => window.__admin.openFE('wo', null));
  await A(page, () => { const a = window.__admin; a.vals().onClient({ target: { value: 'Piscine Alpha' } }); a.feSet('assignes', ['kael']); });
  await A(page, () => window.__admin.vals().whenModes.find((m) => m.label === 'Récurrence').go());
  await A(page, (d) => window.__admin.vals().onWDebut({ target: { value: d } }), debut);
  await A(page, (d) => window.__admin.vals().onWFin({ target: { value: d } }), fin);
  await A(page, (r) => window.__admin.vals().recOpts.find((o) => o.label.startsWith(r)).go(), rec);
  const lbl = await A(page, () => window.__admin.vals().recOpts.map((o) => o.label));
  await A(page, () => window.__admin.feSave());
  await page.waitForFunction(() => !window.__admin.state.fe);
  return lbl;
}
const serieDates = (db) => { const W = db.rows('workorders').filter((w) => w.groupe_id); const g = W[W.length - 1].groupe_id; return W.filter((w) => w.groupe_id === g).map((w) => w.date).sort(); };

test('Fréquences : 1er lundi du mois, aux 3 mois, chaque année ; reconnues à la modification', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  // 1er lundi de janvier de l'an prochain
  const d1 = new Date(AN, 0, 1); while (d1.getDay() !== 1) d1.setDate(d1.getDate() + 1);
  const lbl = await creerSerie(page, 'Chaque mois (le 1er lundi', `${AN}-01-0${d1.getDate()}`, `${AN}-04-30`);
  assert.ok(lbl.includes('Chaque mois (le 1er lundi du mois)'), lbl.join(' | '));
  const L = serieDates(db);
  assert.equal(L.length, 4);
  assert.ok(L.every((d) => { const x = new Date(d + 'T12:00:00'); return x.getDay() === 1 && x.getDate() <= 7; }), L.join(','));
  await A(page, (id) => window.__admin.openFE('wo', id), db.rows('workorders').find((w) => w.date === L[1]).id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && Array.isArray(fe.serie); });
  await A(page, () => window.__admin.vals().serieEdit());
  assert.equal(await A(page, () => window.__admin.state.fe.rec.rec), 'mensuel_jour');
  await A(page, () => window.__admin.setState({ fe: null }));

  await creerSerie(page, 'Aux 3 mois', `${AN}-01-10`, `${AN}-12-31`);
  assert.deepEqual(serieDates(db), [`${AN}-01-10`, `${AN}-04-10`, `${AN}-07-10`, `${AN}-10-10`]);
  await creerSerie(page, 'Chaque année', `${AN}-03-05`, `${AN + 2}-12-31`);
  assert.deepEqual(serieDates(db), [`${AN}-03-05`, `${AN + 1}-03-05`, `${AN + 2}-03-05`]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Prolonger : répéter la journée chaque mois jusqu’à une date (journées liées au bon, sans copie)', async () => {
  const t = base();
  t.workorders.find((w) => w.id === 'wo-mine').date = `${AN}-01-15`;
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', 'wo-mine'));
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && Array.isArray(fe.suite); });
  await A(page, (d) => window.__admin.vals().onWoSuiteDate({ target: { value: d } }), `${AN}-02-15`);
  await A(page, () => window.__admin.vals().onWoSuiteRec({ target: { value: 'mensuel' } }));
  let v = await A(page, () => window.__admin.vals());
  assert.ok(v.woSuiteRepete);
  assert.ok(v.woSuiteRecs.some((o) => o.l === 'Chaque mois (même date)'));
  await A(page, () => window.__admin.vals().woProlonger());
  await toast(page, /jusqu’à quelle date/);
  await A(page, (d) => window.__admin.vals().onWoSuiteFin({ target: { value: d } }), `${AN}-05-20`);
  v = await A(page, () => window.__admin.vals());
  assert.match(v.woSuiteRecTxt, /^4 journées ajoutées/);
  await A(page, () => window.__admin.vals().woProlonger());
  await toast(page, /4 journées ajoutées/);
  const s = db.rows('planning_tasks').filter((x) => x.wo_id === 'wo-mine').map((x) => x.date_debut).sort();
  assert.deepEqual(s, [`${AN}-02-15`, `${AN}-03-15`, `${AN}-04-15`, `${AN}-05-15`]);
  assert.equal(db.rows('workorders').length, 2, 'le bon n’est pas dupliqué');
  assert.deepEqual(errors, []);
  await page.close();
});
