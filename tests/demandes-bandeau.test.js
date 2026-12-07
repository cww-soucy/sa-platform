'use strict';
// Bandeau « Demandes du terrain » (07/12/2026) : une demande d'OK du superviseur (Déblocage) s'affiche en haut de
// tous les écrans de sa-admin, avant les autres demandes, avec Accorder / Refuser sur place ; l'onglet montre le nombre.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  t.demandes.push({ id: 'deb1', tech: 'kael', tech_nom: 'Kaël Test', site_id: 1, site_nom: 'Piscine Alpha', type: 'Déblocage', motif: 'Paramètres obligatoires',
    texte: 'Manque : Fiche de relevés validée', statut: 'Envoyée', created_at: new Date().toISOString() });
  return t;
}

test('bandeau sur tous les écrans : Déblocage en premier, Accorder le fait disparaître', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.D.dem.length === 2);
  await page.evaluate(() => { window.__admin.setState({ portail: false }); window.__admin.go('planning'); });
  await page.waitForSelector('[data-demban]');
  const txt = await page.textContent('[data-demban]');
  assert.match(txt, /Un employé attend ton OK · 1 autre\(s\) demande\(s\)/);
  assert.ok(txt.indexOf('OK demandé') < txt.indexOf('Matériel'), 'le déblocage passe avant la demande de matériel');
  assert.match(txt, /Kaël Test · Piscine Alpha/);
  assert.match(await page.title(), /^\(2\) /);
  await page.click('[data-demban] button:has-text("Accorder")');
  await page.waitForFunction(() => /Déblocage accordé/.test(window.__admin.state.toast || ''));
  assert.equal(db.rows('demandes').find((x) => x.id === 'deb1').statut, 'Approuvée');
  await page.waitForFunction(() => !/OK demandé/.test((document.querySelector('[data-demban]') || {}).textContent || ''));
  assert.match(await page.textContent('[data-demban]'), /1 demande du terrain à traiter/);
  await page.click('[data-demban] button:has-text("Marquer traitée")');
  await page.waitForFunction(() => !document.querySelector('[data-demban]'));
  assert.doesNotMatch(await page.title(), /^\(\d+\)/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Refuser depuis le bandeau', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.D.dem.length === 2);
  await page.evaluate(() => { window.__admin.setState({ portail: false }); window.__admin.go('temps'); });
  await page.click('[data-demban] button:has-text("Refuser")');
  await page.waitForFunction(() => /Déblocage refusé/.test(window.__admin.state.toast || ''));
  assert.equal(db.rows('demandes').find((x) => x.id === 'deb1').statut, 'Refusée');
  assert.deepEqual(errors, []);
  await page.close();
});
