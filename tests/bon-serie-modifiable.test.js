'use strict';
// Bon récurrent modifiable après sa création (éditeur du bon, sa-admin, 30/11/2026) :
// visites de la série dans le bon ; « Enregistrer pour » cette visite seulement / cette visite et les suivantes
// (seuls les champs changés sont recopiés) ; changer la règle (jours, fréquence, fin, heures, techniciens) sans
// toucher aux visites commencées ; arrêter la série ; ajouter une visite ; sortir une visite de la série.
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
// Dates de la série : un lundi lointain et les lundis suivants (indépendant du jour où le test tourne)
const lundi = (() => { const d = addDays(new Date(), 14); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; })();
const L = (n) => iso(addDays(lundi, n));
const V = (id, n, o) => Object.assign({ id, client: 'Piscine Alpha', site: '1 rue A, Québec', type: 'entretien', priorite: 'normal', status: 'ouvert', date: L(n), assigne: 'kael', assignes: ['kael'],
  descr: 'Entretien', notes: '', heure_debut: '08:00', heure_fin: '09:00', groupe_id: 'gS', tasks: [{ id: 'a', label: 'Préfiltre', done: false }] }, o || {});
function tables() {
  const t = base();
  t.workorders.push(V('s0', 0), V('s1', 7), V('s2', 14, { status: 'en_cours' }), V('s3', 21, { tasks: [{ id: 'a', label: 'Préfiltre', done: true }] }), V('s4', 28), V('s5', 35));
  t.planning_tasks.push({ id: 'suite-s4', titre: 'Piscine Alpha', descr: 'Suite du bon de travail', emp: 'kael', wo_id: 's4', date_debut: L(29), date_fin: L(29), statut: 'assigne' });
  return t;
}
async function ouvrir(page, id) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, (id) => window.__admin.openFE('wo', id), id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && Array.isArray(fe.serie); });
}
const serie = (db) => db.rows('workorders').filter((w) => w.groupe_id === 'gS').sort((a, b) => a.date.localeCompare(b.date));

test('visites de la série dans le bon ; enregistrer « cette visite et les suivantes » ou « cette visite seulement »', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await ouvrir(page, 's1');
  let v = await A(page, () => window.__admin.vals());
  assert.ok(v.woSerieShow && v.serieReady);
  assert.match(v.serieTitre, /^Visite 2 sur 6 · du /);
  assert.equal(v.serieVisites.length, 6);
  assert.ok(v.serieVisites[1].cur);
  assert.match(v.serieVisites[2].sous, /En cours/);
  assert.deepEqual(v.porteeOpts.map((o) => o.label), ['Cette visite et les suivantes', 'Cette visite seulement']);
  // Par défaut : cette visite et les suivantes → heure et technicien recopiés aux visites suivantes ouvertes/en cours
  await A(page, () => { const a = window.__admin; a.feSet('heure_debut', '10:00'); a.feSet('heure_fin', '11:30'); a.feSet('assignes', ['kael2']); });
  await A(page, () => window.__admin.feSave());
  await toast(page, /appliqué aussi aux 4 visites suivantes/);
  let S = Object.fromEntries(serie(db).map((w) => [w.id, w]));
  for (const id of ['s1', 's2', 's3', 's4', 's5']) { assert.equal(S[id].heure_debut, '10:00', id); assert.equal(S[id].assigne, 'kael2', id); }
  assert.equal(S.s0.heure_debut, '08:00', 'visite précédente inchangée');
  assert.equal(S.s3.tasks[0].done, true, 'tâches des autres visites non touchées');
  // Cette visite seulement
  await ouvrir(page, 's1');
  await A(page, () => window.__admin.vals().porteeOpts.find((o) => o.label === 'Cette visite seulement').go());
  await A(page, () => window.__admin.feSet('descr', 'Spécial ce jour-là'));
  await A(page, () => window.__admin.feSave());
  await toast(page, /^Bon de travail enregistré$/);
  S = Object.fromEntries(serie(db).map((w) => [w.id, w]));
  assert.equal(S.s1.descr, 'Spécial ce jour-là');
  assert.equal(S.s2.descr, 'Entretien');
  assert.deepEqual(errors, []);
  await page.close();
});

test('modifier la récurrence : visites à venir refaites selon la nouvelle règle, visites commencées gardées', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await ouvrir(page, 's1');
  await A(page, () => window.__admin.vals().serieEdit());
  let v = await A(page, () => window.__admin.vals());
  assert.ok(v.serieEditOpen);
  assert.equal(v.rFin, L(35), 'fin actuelle déduite des visites');
  assert.deepEqual(v.rJours.filter((d) => d.fg === 'var(--color-bg)').length, 1, 'le lundi');
  // Nouvelle règle : lundi et jeudi, jusqu'à L(42), 13 h–14 h, autre technicien
  await A(page, () => window.__admin.vals().rJours[3].go()); // J
  await A(page, (d) => window.__admin.vals().onRFin({ target: { value: d } }), L(42));
  await A(page, () => { const a = window.__admin.vals(); a.onRHD({ target: { value: '13:00' } }); });
  await A(page, () => window.__admin.vals().onRHF({ target: { value: '14:00' } }));
  await A(page, () => { const t = window.__admin.vals().rTechs; t.find((c) => c.l === 'Kaël Test').go(); t.find((c) => c.l === 'Autre Tech').go(); });
  v = await A(page, () => window.__admin.vals());
  assert.match(v.rCount, /^Après cette visite : 10 visites/);
  await A(page, () => window.__admin.vals().serieAppliquer());
  await toast(page, /Récurrence modifiée : 8 visites à venir jusqu’au .*\(2 déjà commencées gardées\)/);
  const S = serie(db);
  assert.ok(S.find((w) => w.id === 's0') && S.find((w) => w.id === 's1'), 'cette visite et le passé gardés');
  assert.ok(S.find((w) => w.id === 's2') && S.find((w) => w.id === 's3'), 'visites commencées (en cours, tâche cochée) gardées');
  assert.ok(!S.find((w) => w.id === 's4') && !S.find((w) => w.id === 's5'), 'visites non commencées refaites');
  assert.equal(db.rows('planning_tasks').filter((t) => t.wo_id === 's4').length, 0, 'journée de plus d’une visite retirée : retirée aussi');
  const nouv = S.filter((w) => !/^s\d$/.test(w.id));
  assert.equal(nouv.length, 8);
  assert.deepEqual(nouv.map((w) => new Date(w.date + 'T12:00:00').getDay()).filter((d) => d !== 1 && d !== 4), []);
  assert.ok(!nouv.some((w) => w.date === L(14) || w.date === L(21)), 'pas de doublon le jour d’une visite gardée');
  for (const w of nouv) { assert.equal(w.heure_debut, '13:00'); assert.equal(w.assigne, 'kael2'); assert.equal(w.tasks[0].done, false); assert.ok(w.date <= L(42)); }
  assert.deepEqual(errors, []);
  await page.close();
});

test('arrêter la série après cette visite ; ajouter une visite ; sortir une visite de la série', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await ouvrir(page, 's1');
  await A(page, () => window.__admin.vals().serieArreter());
  assert.match((await A(page, () => window.__admin.vals())).serieArreterLbl, /^Confirmer/);
  await A(page, () => window.__admin.vals().serieArreter());
  await toast(page, /Série arrêtée après le .* : 2 visites retirées \(2 déjà commencées gardées\)/);
  assert.deepEqual(serie(db).map((w) => w.id), ['s0', 's1', 's2', 's3']);
  // Ajouter une visite à une date au choix (refus d'un jour déjà pris)
  await A(page, (d) => window.__admin.vals().onSerieDate({ target: { value: d } }), L(14));
  await A(page, () => window.__admin.vals().serieAjouter());
  await toast(page, /déjà une visite le/);
  await A(page, (d) => window.__admin.vals().onSerieDate({ target: { value: d } }), L(30));
  await A(page, () => window.__admin.vals().serieAjouter());
  await toast(page, /Visite ajoutée à la série/);
  const aj = serie(db).find((w) => w.date === L(30));
  assert.ok(aj && aj.status === 'ouvert' && aj.tasks[0].done === false && aj.assigne === 'kael');
  // Sortir s3 de la série : il reste un bon, plus touché par la série
  await ouvrir(page, 's3');
  await A(page, () => window.__admin.vals().serieDetacher());
  await toast(page, /Visite sortie de la série/);
  const s3 = db.rows('workorders').find((w) => w.id === 's3');
  assert.ok(s3, 'le bon existe toujours');
  assert.equal(s3.groupe_id, null);
  const v = await A(page, () => window.__admin.vals());
  assert.ok(!v.woSerieShow && v.woRecShow, 'redevenu un bon simple, qu’on peut remettre en récurrence');
  assert.deepEqual(errors, []);
  await page.close();
});
