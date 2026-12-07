'use strict';
// Produits à réapprovisionner (dernier niveau « Bas ») visibles dans Monitoring et au mur de contrôle, avec la livraison
// cédulée s'il y en a une (bon de livraison pas encore livré pour ce client) — demande de Charles, 07/12/2026.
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
  t.sites.forEach((s) => { s.entretien = s.id === 2; });
  const N = (id, site, nom, produit, q, bas, date) => ({ id, site_id: String(site), site_nom: nom, produit, unite: 'L', quantite: q, a_commander: bas, date, heure: '10:00', tech: 'kael', tech_nom: 'Kaël Test', source: 'terrain' });
  t.niveaux_produits = [
    N('n1', 1, 'Piscine Alpha', 'Hypochlorite de sodium 12 %', 5, true, '2026-12-01'),
    N('n2', 1, 'Piscine Alpha', 'Acide muriatique', 20, false, '2026-12-01'),
    N('n3', 2, 'Piscine Beta', 'Acide muriatique', 2, true, '2026-12-02'),
    // ancien « Bas » remplacé par un niveau plus récent : plus à livrer
    N('n4', 2, 'Piscine Beta', 'Hypochlorite de sodium 12 %', 3, true, '2026-11-20'),
    N('n5', 2, 'Piscine Beta', 'Hypochlorite de sodium 12 %', 80, false, '2026-12-02'),
  ];
  t.logistique_config = [];
  return t;
}

test('Monitoring : clients à réapprovisionner, ceux sans livraison cédulée en tête, accès à la page filtrée', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('monitoring'));
  const p = page.locator('[data-reappro]');
  await p.getByText('2 produits à livrer chez 2 clients · 1 livraison cédulée').waitFor();
  const cartes = await p.locator(':scope > div').nth(1).locator(':scope > div').allInnerTexts();
  assert.equal(cartes.length, 2);
  assert.match(cartes[0], /^Piscine Alpha\s+1 produit à livrer\s+Hypochlorite de sodium 12 % \(5 L\)\s+Aucune livraison cédulée/);
  assert.match(cartes[1], /^Piscine Beta\s+1 produit à livrer\s+Acide muriatique \(2 L\)\s+Livraison cédulée le .* · SA-20260928-111 · Kaël Test/);
  // la livraison cédulée ouvre le bon de livraison
  await page.evaluate(() => { window.__admin.openDoc = (k, id) => { window.__doc = [k, id]; }; });
  await p.getByRole('button', { name: 'Voir la livraison cédulée pour Piscine Beta' }).click();
  assert.deepEqual(await page.evaluate(() => window.__doc), ['bl', 'bl-a']);
  // un client ouvre « Produits chez les clients » filtré sur lui et sur « À livrer »
  await p.getByRole('button', { name: /^Piscine Alpha/ }).click();
  assert.deepEqual(await page.evaluate(() => { const s = window.__admin.state; return [s.mod, s.nivQ, s.nivVue, s.nivBas]; }), ['niveaux', 'Piscine Alpha', 'site', true]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('mur de contrôle : chiffre « Produits à livrer », ligne sur la salle et récapitulatif avec la livraison cédulée', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('monitoring'));
  await page.locator('[data-reappro]').getByText(/2 produits à livrer/).waitFor();
  await page.getByRole('button', { name: /Mur de contrôle/ }).click();
  const mur = page.getByRole('dialog', { name: 'Mur de contrôle' });
  const kpi = await page.evaluate(() => window.__admin.vals().wallKpis.find((k) => k.l === 'Produits à livrer'));
  assert.equal(kpi.v, '2');
  assert.equal(kpi.s, '2 client(s) · 1 livraison(s) cédulée(s)');
  // la salle de Piscine Beta (contrat d'entretien) dit quoi livrer et quand
  const salle = await mur.locator('[data-mur-salle="2"]').innerText();
  assert.match(salle, /À livrer : Acide muriatique \(2 L\)\s+Livraison cédulée le/);
  // récapitulatif : les deux clients, avec ou sans livraison cédulée
  const recap = await mur.locator('[data-mur-reappro]').innerText();
  assert.match(recap, /À réapprovisionner\s+Piscine Alpha\s+Hypochlorite de sodium 12 % \(5 L\)\s+Aucune livraison cédulée\s+Piscine Beta\s+Acide muriatique \(2 L\)\s+Livraison cédulée/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('base sans la table des niveaux : Monitoring et mur s’affichent sans le bloc', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables(), fail: { niveaux_produits: 404 } });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('monitoring'));
  await page.waitForFunction(() => window.__admin.nivL === 'err');
  assert.equal(await page.locator('[data-reappro]').count(), 0);
  assert.equal(await page.evaluate(() => window.__admin.vals().wallKpis.some((k) => k.l === 'Produits à livrer')), false);
  assert.deepEqual(errors, []);
  await page.close();
});
