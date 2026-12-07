'use strict';
// sa-admin › Sites et inspections : « Visites et tendances » (la tendance de l'eau au-dessus des visites, point du graphique → visite),
// onglets regroupés par catégorie sur une ligne, menu « Personnaliser » fermé par défaut, « Hivernement et ouverture » (ouverture au printemps).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('../src/hivernage/checklist.js');
const { startServer, openApp, launch, iso, addDays } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  const d = (n) => iso(addDays(new Date(), -n));
  t.sites[0].bassins = [{ id: 'b1', nom: 'Bassin principal', type: 'piscine', type_code: 'MI' }, { id: 'b2', nom: 'Pataugeoire', type: 'pataugeoire', type_code: 'GEN' }];
  t.releves = [
    { id: 'r0', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: d(8), heure: '09:00', type_code: 'MI', vals: { ph: 7.4, cl: 2 }, touched: { ph: 1, cl: 1 }, checks: {}, prods: {}, statut: 'publiee' },
    { id: 'r1', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: d(4), heure: '10:00', type_code: 'MI', vals: { ph: 7.9, cl: 2 }, touched: { ph: 1, cl: 1 }, checks: {}, prods: {}, statut: 'publiee' },
    { id: 'r2', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: d(1), heure: '11:00', type_code: 'GEN', bassin: 'Pataugeoire', vals: { ph: 7.5, cl: 0.4 }, touched: { ph: 1, cl: 1 }, checks: {}, prods: {}, statut: 'publiee' },
  ];
  return t;
}
async function open(page, view) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate((v) => window.__admin.go('inspections', { inspSite: '1', inspView: v }), view);
}

test('visites et tendances : graphique au-dessus des visites, un point ouvre sa visite, la visite choisit le bassin', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await open(page, 'tendances'); // ancien lien : ouvre le nouvel onglet
  await page.locator('[data-tendance]').waitFor();
  assert.equal(await page.evaluate(() => window.__admin.vals().isInspections), false, 'l’ancien écran n’existe plus');
  assert.equal(await page.getByRole('tablist', { name: 'Onglets du site' }).getByRole('tab', { selected: true }).innerText(), 'Visites et tendances');
  // la visite la plus récente (Pataugeoire) est ouverte : le graphique suit son bassin
  await page.getByRole('heading', { name: /^Visite du / }).waitFor();
  let t = await page.evaluate(() => window.__admin.vals().iq.t);
  assert.match(t.titre, /Tendance de l’eau/);
  // le graphique (au-dessus) est avant la liste des visites dans la page
  const yT = (await page.locator('[data-tendance]').boundingBox()).y, yV = (await page.getByRole('heading', { name: /^Visite du / }).boundingBox()).y;
  assert.ok(yT < yV);
  // bassin principal, paramètre pH : 2 points, le 2e hors zone
  await page.locator('[data-tendance]').getByRole('button', { name: 'Bassin principal', exact: true }).click();
  await page.locator('[data-tendance]').getByRole('button', { name: 'pH', exact: true }).click();
  t = await page.evaluate(() => window.__admin.vals().iq.t);
  assert.equal(t.dots.length, 2);
  assert.equal(t.stats.find((s) => s.l === 'Relevés hors zone').v, '1 sur 2');
  // clic sur le 1er point → la visite du 1er relevé s'ouvre et est repérée sur le graphique
  await page.locator('[data-graphe] button').first().click();
  await page.waitForFunction(() => window.__admin.state.inspVisite === 'r0');
  t = await page.evaluate(() => window.__admin.vals().iq.t);
  assert.equal(t.cur, true);
  // tableau des relevés : une ligne ouvre sa visite
  await page.getByRole('button', { name: 'Tableau des 10 derniers relevés' }).click();
  await page.locator('[data-releves] tbody tr').first().click();
  await page.waitForFunction(() => window.__admin.state.inspVisite === 'r1');
  // choisir la visite de la pataugeoire dans la liste : le graphique passe sur ce bassin
  await page.evaluate(() => window.__admin.setState({ inspVisite: null }));
  await page.evaluate(() => window.__admin.vals().iq.visites.find((v) => /Pataugeoire/.test(v.txt)).go());
  await page.waitForFunction(() => window.__admin.state.inspBassin === 'b2');
  assert.deepEqual(errors, []);
  await page.close();
});

test('onglets : une ligne par catégorie, menu « Personnaliser » fermé au départ (il restait ouvert)', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await open(page, 'bilan');
  const tabs = await page.getByRole('tablist', { name: 'Onglets du site' }).getByRole('tab').allTextContents();
  assert.deepEqual(tabs, ['Bilan par système', 'Visites et tendances', 'Produits chez le client', 'Inspections', 'Points de contrôle', 'Opérations et hivernement', 'Bassins et plan', 'Accès client']);
  assert.equal(await page.getByRole('dialog', { name: 'Onglets affichés' }).count(), 0, 'menu fermé tant qu’on ne clique pas');
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await page.getByRole('dialog', { name: 'Onglets affichés' }).waitFor();
  await page.getByRole('button', { name: 'Terminé' }).click();
  assert.equal(await page.getByRole('dialog', { name: 'Onglets affichés' }).count(), 0);
  // « Nouvelle inspection » (saisie bureau) reste rangée sous « Inspections »
  await page.getByRole('button', { name: 'Nouvelle inspection', exact: true }).click();
  assert.equal(await page.getByRole('tablist', { name: 'Onglets du site' }).getByRole('tab', { selected: true }).innerText(), 'Inspections');
  assert.deepEqual(errors, []);
  await page.close();
});

test('opérations : menu des opérations (premier jet), « Commencer » crée la liste, « Créer le bon » pré-remplit le type', async () => {
  const t = tables();
  const fermeture = H.toReport(Object.assign(H.blank({ site: 'Piscine Alpha', date: '2026-10-20' }), { type: 'complete' }), { site_id: '1' });
  const m = H.modelesOp([]).find((x) => x.code === 'op-livraison');
  const livraison = H.toReport(Object.assign(H.blank({ site: 'Piscine Alpha', date: '2026-06-02' }), { genre: 'insp', modele: m.code, modele_nom: m.nom, plan: H.planInsp(m) }), { site_id: '1' });
  t.rapports_hivernage = [Object.assign({ id: 'hv1', site_nom: 'Piscine Alpha', status: 'complete', date_inspection: '2026-10-20' }, fermeture),
    Object.assign({ id: 'op1', site_nom: 'Piscine Alpha', status: 'complete', date_inspection: '2026-06-02' }, livraison)];
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: t });
  await open(page, 'hiver');
  await page.locator('[data-ops-menu]').waitFor();
  const cartes = await page.locator('[data-ops-menu] [data-op]').evaluateAll((els) => els.map((e) => e.getAttribute('data-op')));
  assert.deepEqual(cartes, ['op-ouverture', 'hivernement', 'op-livraison', 'op-jeux-ouverture', 'op-vidange', 'op-equipement']);
  // l'opération faite est listée dans « Opérations faites », pas dans les inspections ni les hivernements
  await page.locator('[data-op-ligne="2026-06-02"]').waitFor();
  assert.equal(await page.locator('[data-hiv="2026-06-02"]').count(), 0);
  await page.locator('[data-hiv="2026-10-20"]').waitFor();
  assert.deepEqual(await page.evaluate(() => window.__admin.vals().iq.perso.rows.length), 0, 'pas dans « Inspections »');
  // voir les étapes
  await page.getByRole('button', { name: 'Voir les étapes : Ouverture du bassin (printemps)' }).click();
  await page.locator('[data-op="op-ouverture"]').getByText('Grilles de drains de fond en place et vissées').waitFor();
  // créer le bon lié : type « Mise en eau », site pré-rempli
  await page.getByRole('button', { name: 'Créer le bon : Ouverture du bassin (printemps)' }).click();
  await page.waitForFunction(() => window.__admin.state.fe && window.__admin.state.fe.f);
  assert.deepEqual(await page.evaluate(() => { const f = window.__admin.state.fe.f; return [f.type, f.client, f.descr]; }), ['miseeneau', 'Piscine Alpha', 'Ouverture du bassin (printemps)']);
  await page.evaluate(() => window.__admin.setState({ fe: null }));
  // commencer : une liste d'opération (étapes Fait / À reprendre / S.O.)
  await page.getByRole('button', { name: 'Commencer : Ouverture du bassin (printemps)' }).click();
  await page.waitForFunction(() => window.__admin.state.de && window.__admin.state.de.hv && window.__admin.state.de.hv.modele === 'op-ouverture');
  const hv = await page.evaluate(() => window.__admin.state.de.hv);
  assert.equal(H.estOpD(hv), true);
  assert.equal(H.titreDe(hv), 'Opération');
  assert.deepEqual(hv.plan.sections[0].items[0].choix, ['Fait', 'À reprendre', 'S.O.']);
  assert.equal(await page.evaluate(() => window.__admin.state.inspView), 'hiver', 'on reste dans Opérations');
  assert.deepEqual(errors, []);
  await page.close();
});

test('affichage : la règle qui masquait « Visites » (tendance gardée) laisse voir la tendance de l’eau (correctif du 7 déc.)', async () => {
  const t = tables();
  // règle réelle « tous » : fiche.visite, fiche.bilan… masqués, fiche.tendances visible
  t.affichage_regles = [{ id: 'admin|tous', app: 'admin', cible: 'tous', masques: { 'fiche.visite': true, 'fiche.bilan': true, 'fiche.acces': true, 'fiche.points': true }, updated_by: 'x', updated_at: new Date().toISOString() }];
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '1' }));
  const bar = page.getByRole('tablist', { name: 'Onglets du site' });
  await bar.getByRole('tab', { name: 'Tendance de l’eau' }).click();
  await page.locator('[data-tendance]').waitFor();
  assert.equal(await page.getByRole('heading', { name: /^Visite du / }).count(), 0, 'l’historique des visites reste masqué');
  assert.ok(!(await bar.getByRole('tab').allTextContents()).includes('Bilan par système'));
  assert.deepEqual(errors, []);
  await page.close();
});

test('personnaliser : un onglet masqué par Affichage des apps est grisé et expliqué (il paraissait coché)', async () => {
  const t = tables();
  t.affichage_regles = [{ id: 'admin|tous', app: 'admin', cible: 'tous', masques: { 'fiche.acces': true }, updated_by: 'x', updated_at: new Date().toISOString() }];
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '1', inspView: 'bilan' }));
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  const cb = page.getByLabel('Afficher l’onglet Accès client');
  assert.equal(await cb.isChecked(), false);
  assert.equal(await cb.isDisabled(), true);
  await page.locator('[data-perso-bloque]').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('modèle : une étape « À reprendre » compte comme point à corriger ; le sélecteur d’inspection ne montre pas les opérations', () => {
  const m = H.modelesOp([]).find((x) => x.code === 'op-vidange');
  const d = H.blank({ site: 'X', genre: 'insp', modele: m.code, modele_nom: m.nom, plan: H.planInsp(m) });
  const it = d.plan.sections[0].items[0];
  d.c[it.k] = 'À reprendre';
  assert.equal(H.aCorriger(d).length, 1);
  assert.ok(H.modelesInsp([]).every((x) => !H.estOp(x)));
  assert.ok(H.modelesInsp([], true).some((x) => x.code === 'op-vidange'));
});
