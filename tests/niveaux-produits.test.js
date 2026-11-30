'use strict';
// Niveau des produits sur place (2026-11-30) : sa-terrain note ce qui reste chez le client (quantité, « Bas »),
// une ligne par produit dans niveaux_produits ; sa-admin › Produits chez les clients montre le dernier niveau connu.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, today } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin', dept: 'Bureau', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  t.types_bassin[1].produits = [['Hypochlorite de sodium 12 %', 'L', 0.5], ['Acide muriatique', 'L', 0.5]];
  t.niveaux_produits = [];
  return t;
}
async function auResume(page) {
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && window.__terrain.nivOk());
  // la tournée (bons du jour) arrive après les sites : attendre que la fiche soit vraiment ouverte avant d'aller au Résumé
  await page.waitForFunction(() => window.__terrain.jobs.some((j) => j.id === 'wo:wo-mine'));
  await page.evaluate(() => { const t = window.__terrain; t.open('wo:wo-mine'); });
  await page.waitForFunction(() => { const v = window.__terrain.vals(); return v.cur && v.cur.sid && v.fields.length > 0; });
  await page.evaluate(() => { const t = window.__terrain; t.vals().fields.forEach((f) => f.plus()); t.setStep(t.vals().cur.sid, 'resume'); });
  await page.waitForFunction(() => window.__terrain.vals().stResume);
}

test('terrain : niveau noté par produit, « Bas », une ligne par produit envoyée avec la fiche', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: tables() });
  await auResume(page);
  await page.getByRole('heading', { name: 'Niveau des produits sur place' }).waitFor();
  await page.getByLabel('Quantité sur place : Hypochlorite de sodium 12 %').fill('37,5');
  await page.getByLabel('Quantité sur place : Hypochlorite de sodium 12 %').blur();
  await page.getByRole('button', { name: 'Acide muriatique : à réapprovisionner' }).click();
  assert.equal(await page.getByRole('button', { name: 'Acide muriatique : à réapprovisionner', pressed: true }).count(), 1);
  // gardé si l'app est rechargée (même état que le reste de la fiche)
  assert.deepEqual(await page.evaluate(() => window.__terrain.state.niv['1']), { 'Hypochlorite de sodium 12 %': { q: 37.5 }, 'Acide muriatique': { bas: true } });
  await page.getByRole('button', { name: 'Valider et envoyer' }).click();
  await page.waitForFunction(() => !window.__terrain._pend && JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length === 0);
  const rows = db.rows('niveaux_produits').sort((a, b) => a.produit.localeCompare(b.produit));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((r) => [r.produit, r.quantite, r.a_commander, r.unite, r.site_id, r.tech, r.date]),
    [['Acide muriatique', null, true, 'L', '1', 'kael', today()], ['Hypochlorite de sodium 12 %', 37.5, false, 'L', '1', 'kael', today()]]);
  const rel = db.rows('releves').find((x) => x.id !== 'r1');
  assert.equal(rows[0].releve_id, rel.id);
  assert.deepEqual(db.writes('niveaux_produits').filter((w) => w.rejected), [], 'colonnes acceptées par la base');
  assert.deepEqual(errors, []);
  await page.close();
});

test('terrain : base pas encore migrée → section cachée, la fiche part quand même', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: tables(), fail: { niveaux_produits: 404 } });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await page.waitForFunction(() => window.__terrain._nivOk === false && window.__terrain.jobs.some((j) => j.id === 'wo:wo-mine'));
  await page.evaluate(() => window.__terrain.open('wo:wo-mine'));
  await page.waitForFunction(() => { const v = window.__terrain.vals(); return v.cur && v.cur.sid && v.fields.length > 0; });
  await page.evaluate(() => { const t = window.__terrain; t.vals().fields.forEach((f) => f.plus()); t.setStep(t.vals().cur.sid, 'resume'); });
  await page.getByRole('button', { name: 'Valider et envoyer' }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Niveau des produits sur place' }).count(), 0);
  assert.equal(await page.evaluate(() => window.__terrain.vals().hasNiv), false);
  await page.getByRole('button', { name: 'Valider et envoyer' }).click();
  await page.waitForFunction(() => !window.__terrain._pend && JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length === 0);
  assert.equal(db.rows('releves').length, 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('terrain : une ligne refusée (table retirée) ne bloque jamais les fiches suivantes', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: tables() });
  await auResume(page);
  await page.getByLabel('Quantité sur place : Acide muriatique').fill('4');
  await page.getByLabel('Quantité sur place : Acide muriatique').blur();
  db.fail.niveaux_produits = 404;
  await page.getByRole('button', { name: 'Valider et envoyer' }).click();
  await page.waitForFunction(() => !window.__terrain._pend && JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length === 0);
  assert.equal(db.rows('releves').length, 2, 'fiche envoyée');
  const attente = await page.evaluate(() => JSON.parse(localStorage.getItem('sa_terrain_niv_attente') || '[]'));
  assert.equal(attente.length, 1, 'ligne gardée sur le téléphone');
  assert.equal(attente[0].produit, 'Acide muriatique');
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : Produits chez les clients — vue par produit (à livrer en tête, détail au clic) et par client (repliable)', async () => {
  const t = tables();
  t.niveaux_produits = [
    { id: 'n1', site_id: '1', site_nom: 'Piscine Alpha', produit: 'Hypochlorite de sodium 12 %', unite: 'L', quantite: 60, a_commander: false, date: '2026-11-20', heure: '10:00', tech: 'kael', tech_nom: 'Kaël Test' },
    { id: 'n2', site_id: '1', site_nom: 'Piscine Alpha', produit: 'Hypochlorite de sodium 12 %', unite: 'L', quantite: 22.5, a_commander: false, date: '2026-11-27', heure: '10:00', tech: 'kael', tech_nom: 'Kaël Test' },
    { id: 'n3', site_id: '2', site_nom: 'Piscine Beta', produit: 'Acide muriatique', unite: 'L', quantite: null, a_commander: true, date: '2026-11-27', heure: '14:00', tech: 'kael2', tech_nom: 'Autre Tech' },
    { id: 'n4', site_id: '2', site_nom: 'Piscine Beta', produit: 'Hypochlorite de sodium 12 %', unite: 'L', quantite: 5, a_commander: true, date: '2026-11-27', heure: '14:00', tech: 'kael2', tech_nom: 'Autre Tech' },
  ];
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: t });
  await page.getByRole('button', { name: 'Produits chez les clients' }).click();
  await page.getByText('2 produit(s) à livrer chez 1 client(s)').waitFor();
  // Par produit : une ligne par produit, fermée ; total sur place de tous les sites
  const prod = page.locator('[data-niv="produits"] > div');
  assert.equal(await prod.count(), 2);
  assert.match(await prod.nth(0).innerText(), /Acide muriatique[\s\S]*1 site · total sur place — · 1 à livrer : Piscine Beta/);
  assert.match(await prod.nth(1).innerText(), /Hypochlorite de sodium 12 %[\s\S]*2 sites · total sur place 27,5 L · 1 à livrer : Piscine Beta/);
  assert.equal(await page.locator('[data-niv="produits"] table').count(), 0, 'fermé par défaut');
  await prod.nth(1).getByRole('button').first().click();
  const lignes = await prod.nth(1).locator('tbody tr').allInnerTexts();
  assert.equal(lignes.length, 2);
  assert.match(lignes[0], /Piscine Beta\s+5 L\s+À livrer/);
  assert.match(lignes[1], /Piscine Alpha\s+22,5 L[\s\S]*60 L · 20 nov[\s\S]*−37,5 L/);
  // Par client : Beta (à livrer) ouvert d'office, Alpha replié
  await page.getByRole('button', { name: 'Par client' }).click();
  const cli = page.locator('[data-niv="clients"] > div');
  assert.match(await cli.nth(0).innerText(), /^Piscine Beta[\s\S]*2 à livrer/);
  assert.equal(await cli.nth(0).locator('tbody tr').count(), 2);
  assert.equal(await cli.nth(1).locator('tbody tr').count(), 0);
  await page.getByRole('button', { name: 'Tout ouvrir' }).click();
  assert.equal(await cli.nth(1).locator('tbody tr').count(), 1);
  // À livrer seulement
  await page.getByRole('button', { name: 'À livrer seulement' }).click();
  assert.equal(await cli.count(), 1);
  // Excel de réapprovisionnement : 3 feuilles (À livrer, Par produit, Tous les niveaux), logo
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Excel de réapprovisionnement' }).click()]);
  assert.match(dl.suggestedFilename(), /^SoucyAquatik_Reapprovisionnement_\d{4}-\d\d-\d\d\.xlsx$/);
  const buf = require('fs').readFileSync(await dl.path()).toString('latin1');
  for (const n of ['À livrer', 'Par produit', 'Tous les niveaux']) assert.ok(buf.includes(Buffer.from(n, 'utf8').toString('latin1')), 'feuille ' + n);
  assert.ok(buf.includes(Buffer.from('Piscine Beta — 2 produits à livrer', 'utf8').toString('latin1')), 'section par client');
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : base pas encore migrée → message clair, rien ne casse', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(), fail: { niveaux_produits: 404 } });
  await page.getByRole('button', { name: 'Produits chez les clients' }).click();
  await page.getByText(/migration du 30 novembre à appliquer/).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});
