'use strict';
// sa-admin — Mur de contrôle : seulement les sites sous contrat d'entretien + ceux où un employé est punché ;
// option « contrat d'entretien » dans la fiche du site et dans le bon de travail ; clic sur une salle = autre fenêtre.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, dayIdx, iso, addDays, attendre } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables(avecColonne = true) {
  const t = base();
  // Kaël est punché en ce moment à Piscine Alpha (aucun contrat)
  t.feuilles_temps[0].days[dayIdx()].tasks.push({ id: 2, lieu: 'Piscine Alpha', start: '08:30', end: '', hrs: 0, active: true, siteId: 1 });
  t.sites.push({ id: 5, nom: 'Piscine Gamma', addr: '5 rue C, Québec', notes: '' }, { id: 6, nom: 'Piscine Delta', addr: '6 rue D, Lévis', notes: '' });
  t.releves.push({ id: 'r3', site_id: 5, site_nom: 'Piscine Gamma', tech: 'kael', tech_nom: 'Kaël Test', date: iso(addDays(new Date(), -2)), heure: '09:00', type_code: 'GEN', vals: { ph: 7.4 }, touched: { ph: 1 }, checks: {}, prods: {}, note: null });
  // Beta et Delta : contrats d'entretien (Delta n'a encore aucun relevé) ; Gamma : relevé mais pas de contrat
  if (avecColonne) t.sites.forEach((s) => { s.entretien = s.id === 2 || s.id === 6; });
  return t;
}
const wall = (page) => page.evaluate(() => window.__admin.vals().wallSalles.map((x) => x.nom + (x.hasTag2 ? ' *' : '')));

test('mur de contrôle : contrats d’entretien + sites en punch seulement, clic = fiche de la salle puis site dans une autre fenêtre', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  assert.deepEqual(await wall(page), ['Piscine Alpha *', 'Piscine Beta', 'Piscine Delta']);
  await page.evaluate(() => { window.__ouv = []; window.open = function (u, n, f) { window.__ouv.push([u, n, f]); return { focus() {} }; }; });
  await page.getByRole('button', { name: /Mur de contrôle/ }).click();
  const mur = page.getByRole('dialog', { name: 'Mur de contrôle' });
  await mur.getByText('Hors contrat — employé sur place').waitFor();
  assert.equal(await mur.getByText('Piscine Gamma').count(), 0);
  await mur.locator('[data-mur-salle="2"]').click();
  // la salle s'ouvre d'abord en fiche par-dessus le mur, puis « Ouvrir le site » ouvre l'autre fenêtre
  const fiche = page.locator('[data-mur-fiche]');
  await fiche.getByText('Piscine Beta').first().waitFor();
  await fiche.getByRole('button', { name: 'Ouvrir le site dans une autre fenêtre' }).click();
  const ouv = await page.evaluate(() => window.__ouv);
  assert.equal(ouv.length, 1);
  assert.match(ouv[0][0], /admin\.html#site=2$/); assert.match(ouv[0][2], /popup/);
  // le mur reste affiché
  assert.equal(await page.evaluate(() => window.__admin.state.monWall), true);
  assert.deepEqual(errors, []);
  await page.close();
});

test('lien #site=<id> : sa-admin s’ouvre directement sur le site', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => { location.hash = 'site=2'; location.reload(); });
  await page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.state.mod === 'inspections');
  assert.equal(await page.evaluate(() => String(window.__admin.state.inspSite)), '2');
  assert.deepEqual(errors, []);
  await page.close();
});

test('fiche du site : case « contrat d’entretien » enregistrée', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.openSiteFiche('5'));
  const cb = page.locator('.dialog').getByLabel(/Contrat d’entretien \(site sous gestion\)/);
  assert.equal(await cb.isChecked(), false);
  await cb.check();
  await page.locator('.dialog').getByRole('button', { name: 'Enregistrer' }).click();
  assert.ok(await attendre(page, () => db.rows('sites').find((s) => s.id === 5).entretien === true));
  assert.deepEqual(errors, []);
  await page.close();
});

test('bon de travail : option « contrat d’entretien » du site, écrite tout de suite', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.openFE('wo', 'wo-other'));
  const cb = page.locator('.dialog').getByLabel(/Contrat d’entretien \(site sous gestion\) — « Piscine Beta »/);
  await cb.waitFor();
  assert.equal(await cb.isChecked(), true);
  await cb.uncheck();
  assert.ok(await attendre(page, () => db.rows('sites').find((s) => s.id === 2).entretien === false));
  assert.deepEqual(db.writes('sites').map((w) => w.body), [{ entretien: false }]);
  assert.deepEqual(await wall(page), ['Piscine Alpha *', 'Piscine Delta']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('avant la migration (pas de colonne) : pas de case, le mur garde la liste de départ + les sites en punch', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables(false) });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  assert.equal(await page.evaluate(() => window.__admin.D.hasEnt), false);
  assert.deepEqual(await wall(page), ['Piscine Alpha *']);
  await page.evaluate(() => window.__admin.openSiteFiche('5'));
  await page.locator('.dialog').getByText('Bassins', { exact: true }).waitFor();
  assert.equal(await page.locator('.dialog').getByLabel(/Contrat d’entretien/).count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});
