'use strict';
// sa-admin — Mur de contrôle cliquable bloc par bloc (maquette du 2026-12-08) : chaque compteur ouvre sa liste,
// un employé de l'Équipe ouvre son punch, un bon ouvre son ODT dans une autre fenêtre, À réapprovisionner ouvre le site (contrat).
// Couleurs sobres : seules les alertes sont colorées.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, dayIdx } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  t.feuilles_temps[0].days[dayIdx()].tasks.push({ id: 2, lieu: 'Piscine Alpha', start: '08:30', end: '', hrs: 0, active: true, siteId: 1, odt: '48213' });
  t.workorders[0].odt = '48213';
  t.sites.forEach((s) => { s.entretien = s.id === 2; });
  return t;
}
async function ouvrirMur(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => { window.__ouv = []; window.open = function (u, n, f) { window.__ouv.push([u, n, f]); return { focus() {} }; }; });
  await page.getByRole('button', { name: /Mur de contrôle/ }).click();
  return page.getByRole('dialog', { name: 'Mur de contrôle' });
}

test('mur : compteurs cliquables — « Bons de travail du jour » liste les bons, un bon ouvre son ODT dans une autre fenêtre', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  const mur = await ouvrirMur(page);
  await mur.locator('[data-mur-kpi="bons"]').click();
  const fiche = page.locator('[data-mur-fiche]');
  await fiche.getByText('ODT 48213', { exact: false }).waitFor();
  await fiche.getByRole('button', { name: /ODT 48213/ }).click();
  const ouv = await page.evaluate(() => window.__ouv);
  assert.equal(ouv.length, 1);
  assert.match(ouv[0][0], /admin\.html#bon=wo-mine$/);
  await fiche.getByRole('button', { name: /Retour au mur/ }).click();
  assert.equal(await page.locator('[data-mur-fiche]').count(), 0);
  assert.equal(await page.evaluate(() => window.__admin.state.monWall), true);
  // chaque compteur a sa fiche
  const ks = await page.evaluate(() => window.__admin.vals().wallKpis.map((k) => k.k));
  for (const k of ks) {
    await page.evaluate((x) => window.__admin.wallFiche('kpi', x), k);
    assert.equal(await page.evaluate(() => window.__admin.vals().wallFicheOn), true, k);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('mur : un employé de l’Équipe ouvre son punch ; « Salles hors zone » mène à la fiche de la salle', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  const mur = await ouvrirMur(page);
  await mur.getByRole('button', { name: 'Voir le punch de Kaël Test' }).click();
  const fiche = page.locator('[data-mur-fiche]');
  await fiche.getByText('Punch en cours').waitFor();
  const txt = await fiche.innerText();
  assert.match(txt, /ODT 48213/);
  assert.match(txt, /08:30\s+Piscine Alpha\s+en cours/);
  await fiche.getByRole('button', { name: 'Ouvrir la feuille de temps' }).click();
  assert.match((await page.evaluate(() => window.__ouv))[0][0], /admin\.html#punch=kael$/);
  await page.evaluate(() => window.__admin.wallFiche('kpi', 'horszone'));
  await fiche.getByRole('button', { name: /Piscine Alpha/ }).click();
  await fiche.getByText('Valeurs du dernier relevé').waitFor();
  assert.match(await fiche.innerText(), /pH\s+7,9 · hors zone/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('mur sobre : salles normales sans cadre de couleur, statut écrit en mot', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await ouvrirMur(page);
  const s = await page.evaluate(() => window.__admin.vals().wallSalles.map((x) => [x.nom, x.etatMot, x.bd]));
  assert.deepEqual(s.find((x) => x[0] === 'Piscine Alpha').slice(1), ['HORS ZONE', '#e74c3c']);
  const beta = s.find((x) => x[0] === 'Piscine Beta');
  assert.equal(beta[2], 'rgba(255,255,255,.12)');
  assert.deepEqual(errors, []);
  await page.close();
});

test('liens directs : #bon=<id> ouvre le bon de travail, #punch=<uid> la feuille de temps', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => { location.hash = 'bon=wo-mine'; location.reload(); });
  await page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.state.fe);
  assert.equal(await page.evaluate(() => window.__admin.state.fe.id), 'wo-mine');
  await page.evaluate(() => { location.hash = 'punch=kael'; location.reload(); });
  await page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.state.mod === 'temps');
  assert.equal(await page.evaluate(() => window.__admin.state.eUid), 'kael');
  assert.deepEqual(errors, []);
  await page.close();
});
