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
  assert.deepEqual(tabs, ['Bilan par système', 'Visites et tendances', 'Produits chez le client', 'Inspections', 'Points de contrôle', 'Hivernement et ouverture', 'Bassins et plan', 'Accès client']);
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

test('opérations : ouverture au printemps et hivernement séparés, « Nouvelle ouverture » crée une remise en service', async () => {
  const t = tables();
  const fermeture = H.toReport(Object.assign(H.blank({ site: 'Piscine Alpha', date: '2026-10-20' }), { type: 'complete' }), { site_id: '1' });
  const ouverture = H.toReport(Object.assign(H.blank({ site: 'Piscine Alpha', date: '2026-05-02' }), { type: 'remise' }), { site_id: '1' });
  t.rapports_hivernage = [Object.assign({ id: 'hv1', site_nom: 'Piscine Alpha', status: 'complete', date_inspection: '2026-10-20' }, fermeture), Object.assign({ id: 'hv2', site_nom: 'Piscine Alpha', status: 'complete', date_inspection: '2026-05-02' }, ouverture)];
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: t });
  await open(page, 'hiver');
  await page.locator('[data-ouverture]').waitFor();
  await page.locator('[data-hiv-ouv="2026-05-02"]').waitFor();
  assert.equal(await page.locator('[data-ouverture] [data-hiv="2026-10-20"]').count(), 0, 'la fermeture n’est pas dans les ouvertures');
  await page.locator('[data-hiv="2026-10-20"]').waitFor();
  assert.equal(await page.locator('[data-hiv="2026-05-02"]').count(), 0, 'l’ouverture n’est pas dans les hivernements');
  await page.getByRole('button', { name: 'Nouvelle ouverture (printemps)' }).click();
  await page.waitForFunction(() => window.__admin.state.de && window.__admin.state.de.hv);
  assert.equal(await page.evaluate(() => window.__admin.state.de.hv.type), 'remise');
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
