'use strict';
// Bon de travail temporaire → récurrent (éditeur du bon, sa-admin, 30/11/2026) :
// le bon devient la 1re visite d'une série (groupe_id) ; chaque visite suivante est un bon avec les dates,
// heures et techniciens choisis, et la liste de tâches à refaire (obligatoire à chaque visite).
// Une liste de tâches modifiée sur une visite de la série s'applique aux visites à venir.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, addDays, today } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const A = (page, fn, arg) => page.evaluate(fn, arg);
const dans = (n) => iso(addDays(new Date(), n));

async function ouvrirBon(page, id) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, (id) => window.__admin.openFE('wo', id), id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && fe.f; });
}
function tables() {
  const t = base();
  const wo = t.workorders.find((w) => w.id === 'wo-mine');
  Object.assign(wo, { odt: '24-1187', heure_debut: '08:00', heure_fin: '09:00', tasks: [{ id: 'a', label: 'Nettoyer le préfiltre', done: true }, { id: 'b', label: 'Laver les margelles', done: false }],
    files: [{ name: 'plan.jpg', data: 'data:image/jpeg;base64,AAAA' }] });
  return t;
}

test('Passer un bon temporaire en récurrence : dates, heures et techniciens choisis ; tâches à refaire à chaque visite', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await ouvrirBon(page, 'wo-mine');
  let v = await A(page, () => window.__admin.vals());
  assert.ok(v.woRecShow, 'bouton offert sur un bon sans série');
  assert.ok(!v.woRecOpen);
  await A(page, () => window.__admin.vals().woRecToggle());
  v = await A(page, () => window.__admin.vals());
  assert.ok(v.woRecOpen);
  assert.equal(v.rDebut, dans(7), 'prochaine visite proposée : une semaine après le bon');
  assert.equal(v.rHD, '08:00'); assert.equal(v.rHF, '09:00');
  assert.deepEqual(v.rTechs.filter((c) => c.on).map((c) => c.l), ['Kaël Test'], 'techniciens du bon par défaut');
  assert.match(v.rNbTaches, /^2 tâches obligatoires à chaque visite/);
  // Sans date de fin : refusé
  await A(page, () => window.__admin.vals().rCreer());
  await toast(page, /date de fin/);
  assert.equal(db.rows('workorders').length, 2);
  // Personnalisation : chaque semaine pendant 3 semaines, 13 h–15 h, l'autre technicien
  await A(page, (d) => window.__admin.vals().onRFin({ target: { value: d } }), dans(21));
  await A(page, () => window.__admin.vals().onRHD({ target: { value: '13:00' } }));
  await A(page, () => window.__admin.vals().onRHF({ target: { value: '15:00' } }));
  await A(page, () => { const t = window.__admin.vals().rTechs; t.find((c) => c.l === 'Kaël Test').go(); });
  await A(page, () => { const t = window.__admin.vals().rTechs; t.find((c) => c.l === 'Autre Tech').go(); });
  v = await A(page, () => window.__admin.vals());
  assert.match(v.rCount, /^3 visites seront ajoutées/);
  await A(page, () => window.__admin.vals().rCreer());
  await toast(page, /Bon passé en récurrence : 3 visites ajoutées/);
  const W = db.rows('workorders');
  const orig = W.find((w) => w.id === 'wo-mine');
  assert.ok(orig.groupe_id, 'le bon d’origine entre dans la série');
  assert.equal(orig.date, today(), 'le bon garde sa date');
  assert.equal(orig.assigne, 'kael', 'et ses techniciens');
  const vis = W.filter((w) => w.groupe_id === orig.groupe_id && w.id !== 'wo-mine').sort((a, b) => a.date.localeCompare(b.date));
  assert.deepEqual(vis.map((w) => w.date), [dans(7), dans(14), dans(21)]);
  for (const w of vis) {
    assert.equal(w.client, 'Piscine Alpha'); assert.equal(w.odt, '24-1187'); assert.equal(w.status, 'ouvert');
    assert.equal(w.heure_debut, '13:00'); assert.equal(w.heure_fin, '15:00');
    assert.equal(w.assigne, 'kael2'); assert.deepEqual(w.assignes, ['kael2']);
    assert.deepEqual(w.tasks.map((t) => [t.label, t.done]), [['Nettoyer le préfiltre', false], ['Laver les margelles', false]], 'tâches à refaire à chaque visite');
    assert.deepEqual(w.files, [], 'pièces jointes gardées sur le bon d’origine seulement');
  }
  assert.equal(await A(page, () => window.__admin.state.fe), null, 'éditeur fermé');
  // Le bon fait partie d'une série : plus de bouton « Passer en récurrence », note sur les tâches de série
  await ouvrirBon(page, 'wo-mine');
  v = await A(page, () => window.__admin.vals());
  assert.ok(!v.woRecShow);
  assert.ok(v.feHasSerie);
  assert.match(v.woSerieNote, /s’appliquent aussi aux visites suivantes/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Série : une tâche ajoutée sur une visite s’ajoute aux visites à venir (coches de chaque visite gardées)', async () => {
  const t = tables();
  const wo = t.workorders.find((w) => w.id === 'wo-mine'); wo.groupe_id = 'gS'; wo.tasks = [{ id: 'a', label: 'Nettoyer le préfiltre', done: false }];
  t.workorders.push(
    { id: 'v-passee', client: 'Piscine Alpha', site: '', type: 'entretien', priorite: 'normal', status: 'ouvert', date: dans(-7), assigne: 'kael', groupe_id: 'gS', tasks: [{ id: 'a', label: 'Nettoyer le préfiltre', done: false }] },
    { id: 'v-1', client: 'Piscine Alpha', site: '', type: 'entretien', priorite: 'normal', status: 'ouvert', date: dans(7), assigne: 'kael', groupe_id: 'gS', tasks: [{ id: 'a', label: 'Nettoyer le préfiltre', done: true }] },
    { id: 'v-2', client: 'Piscine Alpha', site: '', type: 'entretien', priorite: 'normal', status: 'ouvert', date: dans(14), assigne: 'kael', groupe_id: 'gS', tasks: [] },
    { id: 'v-fini', client: 'Piscine Alpha', site: '', type: 'entretien', priorite: 'normal', status: 'complete', date: dans(21), assigne: 'kael', groupe_id: 'gS', tasks: [] });
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: t });
  await ouvrirBon(page, 'wo-mine');
  await A(page, () => window.__admin.vals().onTaskIn({ target: { value: 'Vérifier la chloration' } }));
  await A(page, () => window.__admin.vals().addTask());
  await A(page, () => window.__admin.feSave());
  await toast(page, /appliqué aussi aux 2 visites suivantes/);
  const W = Object.fromEntries(db.rows('workorders').map((w) => [w.id, w]));
  const L = (id) => W[id].tasks.map((x) => [x.label, x.done]);
  assert.deepEqual(L('v-1'), [['Nettoyer le préfiltre', true], ['Vérifier la chloration', false]], 'coche de la visite gardée, nouvelle tâche ajoutée');
  assert.deepEqual(L('v-2'), [['Nettoyer le préfiltre', false], ['Vérifier la chloration', false]]);
  assert.deepEqual(L('v-passee'), [['Nettoyer le préfiltre', false]], 'visite passée inchangée');
  assert.deepEqual(W['v-fini'].tasks, [], 'visite complétée inchangée');
  assert.deepEqual(errors, []);
  await page.close();
});

test('Série : enregistrer une visite sans toucher aux tâches ne réécrit pas les tâches des visites suivantes', async () => {
  const t = tables();
  const wo = t.workorders.find((w) => w.id === 'wo-mine'); wo.groupe_id = 'gS';
  t.workorders.push({ id: 'v-1', client: 'Piscine Alpha', site: '', type: 'entretien', priorite: 'normal', status: 'ouvert', date: dans(7), assigne: 'kael', groupe_id: 'gS', notes: '', tasks: [{ id: 'z', label: 'Autre', done: false }] });
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: t });
  await ouvrirBon(page, 'wo-mine');
  await A(page, () => window.__admin.feSet('notes', 'note'));
  await A(page, () => window.__admin.feSave());
  await toast(page, /^Bon de travail enregistré — appliqué aussi à la visite suivante$/);
  const v1 = db.rows('workorders').find((w) => w.id === 'v-1');
  assert.deepEqual(v1.tasks, [{ id: 'z', label: 'Autre', done: false }], 'seul le champ changé (notes) est recopié');
  assert.equal(v1.notes, 'note');
  assert.deepEqual(errors, []);
  await page.close();
});
