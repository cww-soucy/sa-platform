'use strict';
// sa-admin — créer un bon de travail directement depuis le dossier d'un site (fiche, page du site, liste des sites) : site et adresse pré-remplis.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  t.clients = [{ id: 'cv', nom: 'Ville X', interne: false, notes: '' }];
  t.sites[0].client_id = 'cv'; t.sites[1].client_id = 'cv';
  t.lieux_alias = [];
  return t;
}
const bonOuvert = (page, nom) => page.waitForFunction((n) => { const fe = window.__admin.state.fe; return fe && fe.kind === 'wo' && !fe.id && fe.f.client === n; }, nom);

test('fiche du site : « Nouveau bon de travail » en haut ouvre un bon avec le site rempli', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.openSiteFiche('2'));
  await page.waitForFunction(() => window.__admin.vals().sfReady);
  await page.getByRole('button', { name: 'Nouveau bon de travail' }).click();
  await bonOuvert(page, 'Piscine Beta');
  const f = await page.evaluate(() => [window.__admin.state.sf, window.__admin.state.fe.f.site, window.__admin.D.byId['2'].addr]);
  assert.equal(f[0], null);
  assert.equal(f[1], f[2]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('page du site (Sites et inspections) et liste des sites : bouton direct vers un nouveau bon', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '2', inspView: 'bilan' }));
  await page.getByRole('heading', { name: 'Piscine Beta' }).waitFor();
  await page.getByRole('button', { name: 'Nouveau bon de travail' }).click();
  await bonOuvert(page, 'Piscine Beta');
  await page.evaluate(() => window.__admin.setState({ fe: null }));
  await page.evaluate(() => window.__admin.go('sites', { sitesTab: 'clients' }));
  await page.getByRole('button', { name: 'Nouveau bon de travail pour Piscine Beta' }).click();
  await bonOuvert(page, 'Piscine Beta');
  assert.deepEqual(errors, []);
  await page.close();
});
