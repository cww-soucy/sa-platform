'use strict';
// Produits chez les clients — gestion manuelle (2026-12-07) : apport, retrait et nouvelle quantité saisis au bureau,
// catalogue des catégories et produits (logistique_config « produits_clients »), récapitulatif dans la page d'un site,
// et produit ajouté pour un site proposé aussi dans sa-terrain.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, today } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin', dept: 'Bureau', tel: '', email: '' };
const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

function tables() {
  const t = base();
  t.types_bassin[1].produits = [['Hypochlorite de sodium 12 %', 'L', 0.5], ['Acide muriatique', 'L', 0.5]];
  t.niveaux_produits = [
    { id: 'n1', site_id: '1', site_nom: 'Piscine Alpha', produit: 'Hypochlorite de sodium 12 %', unite: 'L', quantite: 22.5, a_commander: true, date: '2026-11-27', heure: '10:00', tech: 'kael', tech_nom: 'Kaël Test', source: 'terrain' },
  ];
  t.logistique_config = [];
  return t;
}
const vals = (page) => page.evaluate(() => { const v = window.__admin.vals(); return { pmApres: v.pmApres, pmActuel: v.pmActuel, pmOpen: v.pmOpen }; });

test('sa-admin : apport, retrait et nouvelle quantité depuis « Produits chez les clients »', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await page.locator('button[data-hv][title="Produits chez les clients"]').click(); // menu (l'accueil a aussi un raccourci du même nom)
  await page.getByText('1 produit(s) à livrer chez 1 client(s)').waitFor();
  // la catégorie du produit est affichée (devinée d'après le nom tant qu'aucun catalogue n'est enregistré)
  assert.match(await page.locator('[data-niv="produits"] > div').first().innerText(), /Désinfection · 1 site/);
  await page.getByRole('button', { name: 'Tout ouvrir' }).click();
  // Apport (livraison) de 20 L : 22,5 → 42,5 L, n'est plus « Bas »
  await page.getByRole('button', { name: 'Ajuster : Hypochlorite de sodium 12 % — Piscine Alpha' }).click();
  await page.getByText('Niveau actuel : 22,5 L · marqué « Bas »').waitFor();
  await page.getByLabel('Quantité', { exact: true }).fill('20');
  assert.match((await vals(page)).pmApres, /Après ce mouvement : 42,5 L sur place$/);
  await page.getByLabel('Note').fill('bon 1234');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.waitForFunction(() => !window.__admin.vals().pmOpen);
  let rows = db.rows('niveaux_produits').filter((r) => r.source !== 'terrain');
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].quantite, rows[0].a_commander, rows[0].source, rows[0].site_id, rows[0].tech, rows[0].date, rows[0].unite], [42.5, false, 'apport', '1', 'cwweil', today(), 'L']);
  assert.equal(rows[0].note, 'Apport de 20 L (22,5 → 42,5 L) — bon 1234');
  // le tableau suit tout de suite : dernier niveau 42,5 L, par « Bureau SA · Apport »
  await page.getByRole('button', { name: 'Tout ouvrir' }).click();
  assert.match(await page.locator('[data-niv="produits"] tbody tr').first().innerText(), /Piscine Alpha\s+42,5 L[\s\S]*Bureau SA · Apport/);
  // Retrait de 2,5 L → 40 L
  await page.getByRole('button', { name: 'Ajuster : Hypochlorite de sodium 12 % — Piscine Alpha' }).click();
  await page.getByRole('button', { name: '− Retrait' }).click();
  await page.getByLabel('Quantité', { exact: true }).fill('2.5');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.waitForFunction(() => !window.__admin.vals().pmOpen);
  // Nouvelle quantité (actualisation) sur un autre client et un produit jamais noté
  await page.getByRole('button', { name: 'Ajouter ou retirer un produit' }).click();
  await page.getByLabel('Client / site').selectOption({ label: 'Piscine Beta' });
  await page.getByLabel('Produit', { exact: true }).selectOption('Hypochlorite de sodium 12 %');
  await page.getByText('Aucun niveau noté pour ce produit chez ce client.').waitFor();
  // un retrait sans niveau connu est refusé, avec la marche à suivre
  await page.getByRole('button', { name: '− Retrait' }).click();
  await page.getByLabel('Quantité', { exact: true }).fill('3');
  assert.match((await vals(page)).pmApres, /utilisez « Nouvelle quantité »/);
  await page.getByRole('button', { name: '= Nouvelle quantité' }).click();
  await page.getByLabel('Quantité', { exact: true }).fill('12');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.waitForFunction(() => !window.__admin.vals().pmOpen);
  rows = db.rows('niveaux_produits').filter((r) => r.source !== 'terrain').sort((a, b) => a.source.localeCompare(b.source));
  assert.deepEqual(rows.map((r) => [r.site_id, r.source, r.quantite]), [['1', 'apport', 42.5], ['2', 'correction', 12], ['1', 'retrait', 40]]);
  assert.deepEqual(db.writes('niveaux_produits').filter((w) => w.rejected), [], 'colonnes acceptées par la base');
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : catégories et produits — nouvelle catégorie, nouveau produit, catégorie changée, filtre', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await page.locator('button[data-hv][title="Produits chez les clients"]').click(); // menu (l'accueil a aussi un raccourci du même nom)
  await page.getByRole('button', { name: 'Catégories et produits' }).click();
  await page.getByLabel('Nouvelle catégorie').fill('Sel et électrolyse');
  await page.getByRole('button', { name: '+ Ajouter la catégorie' }).click();
  await page.getByRole('button', { name: '+ Nouveau produit' }).click();
  await page.getByLabel('Nom du produit').fill('Sel pour piscine');
  await page.getByLabel('Unité : Sel pour piscine').fill('sac');
  await page.getByLabel('Catégorie : Sel pour piscine').selectOption({ label: 'Sel et électrolyse' });
  await page.getByLabel('Catégorie : Acide muriatique').selectOption({ label: 'Autres' });
  // une catégorie qui contient des produits ne se supprime pas
  await page.getByRole('button', { name: 'Supprimer la catégorie Désinfection' }).click();
  await page.getByText(/Déplacez d’abord les produits/).waitFor();
  await page.getByRole('button', { name: 'Enregistrer le catalogue' }).click();
  await page.waitForFunction(() => !window.__admin.vals().pcatOpen);
  const cfg = db.rows('logistique_config').find((r) => r.id === 'produits_clients');
  assert.ok(cfg, 'catalogue enregistré');
  const cat = cfg.value.categories.find((c) => c.nom === 'Sel et électrolyse');
  assert.ok(cat);
  assert.deepEqual(cfg.value.produits.find((p) => p.nom === 'Sel pour piscine'), { nom: 'Sel pour piscine', unite: 'sac', categorie: cat.id });
  assert.equal(cfg.value.produits.find((p) => p.nom === 'Acide muriatique').categorie, 'autres');
  // filtre par catégorie dans la page
  await page.getByLabel('Catégorie de produits').selectOption({ label: 'Sel et électrolyse' });
  await page.getByText('Aucun produit pour ce filtre.').waitFor();
  await page.getByLabel('Catégorie de produits').selectOption({ label: 'Désinfection' });
  assert.equal(await page.locator('[data-niv="produits"] > div').count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('page d’un site : onglet « Produits chez le client » — récapitulatif, apport, produit suivi en plus, accès à la page complète', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '1', inspView: 'bilan' }));
  await page.getByRole('tab', { name: 'Produits chez le client' }).click();
  const zone = page.locator('[data-site-produits]');
  await zone.getByText(/2 produits suivis · 1 à livrer · dernier relevé le 27 nov/).waitFor();
  const lignes = await zone.locator('table').first().locator('tbody tr').allInnerTexts();
  assert.match(lignes[0], /Hypochlorite de sodium 12 %\s+Désinfection\s+22,5 L\s+À livrer/);
  assert.match(lignes[1], /Acide muriatique[\s\S]*—[\s\S]*jamais noté/);
  // Apport depuis la page du site : le site est déjà choisi
  await zone.getByRole('button', { name: 'Apport de produit' }).click();
  await page.getByLabel('Produit', { exact: true }).selectOption('Acide muriatique');
  await page.getByLabel('Quantité', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.waitForFunction(() => !window.__admin.vals().pmOpen);
  assert.match((await zone.locator('table').first().locator('tbody tr').allInnerTexts()).join('\n'), /Acide muriatique\s+Équilibre de l’eau\s+10 L/);
  assert.match(await zone.locator('table').nth(1).innerText(), /Acide muriatique\s+Apport de 10 L/);
  // Produit hors liste de ce site (nouveau) → ajouté au catalogue et aux produits suivis du site
  await page.getByRole('button', { name: 'Apport de produit' }).click();
  await page.getByLabel('Produit', { exact: true }).selectOption('__autre');
  await page.getByLabel('Nom du nouveau produit').fill('Sel pour piscine');
  await page.getByLabel('Quantité', { exact: true }).fill('4');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.waitForFunction(() => !window.__admin.vals().pmOpen);
  const cfg = db.rows('logistique_config').find((r) => r.id === 'produits_clients');
  assert.deepEqual(cfg.value.sites['1'], ['Sel pour piscine']);
  assert.ok(cfg.value.produits.some((p) => p.nom === 'Sel pour piscine'));
  await zone.getByText(/3 produits suivis/).waitFor();
  // Annuler un mouvement fait au bureau
  page.once('dialog', (d) => d.accept());
  await zone.getByRole('button', { name: /Annuler le mouvement du .* : Sel pour piscine/ }).click();
  await page.waitForFunction(() => !window.__admin.nivL.some((r) => r.produit === 'Sel pour piscine'));
  assert.equal(db.rows('niveaux_produits').filter((r) => r.produit === 'Sel pour piscine').length, 0);
  // Ne plus suivre le produit ajouté pour ce site
  await zone.getByRole('button', { name: 'Ne plus suivre Sel pour piscine' }).click();
  await page.waitForFunction(() => !window.__admin.vals().iq.prod.rows.some((r) => r.produit === 'Sel pour piscine'));
  // Accès direct à la page complète, filtrée sur ce client
  await zone.getByRole('button', { name: 'Voir dans Produits chez les clients' }).click();
  assert.deepEqual(await page.evaluate(() => [window.__admin.state.mod, window.__admin.state.nivQ, window.__admin.state.nivVue]), ['niveaux', 'Piscine Alpha', 'site']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-terrain : un produit ajouté pour ce site dans sa-admin est proposé dans « Niveau des produits sur place »', async () => {
  const t = tables();
  t.niveaux_produits = [];
  t.logistique_config = [{ id: 'produits_clients', value: { categories: [{ id: 'autres', nom: 'Autres' }], produits: [{ nom: 'Sel pour piscine', unite: 'sac', categorie: 'autres' }], sites: { 1: ['Sel pour piscine'] } }, updated_at: '2026-12-07T00:00:00Z' }];
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: t });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && window.__terrain.nivOk());
  await page.waitForFunction(() => window.__terrain.jobs.some((j) => j.id === 'wo:wo-mine'));
  await page.evaluate(() => window.__terrain.open('wo:wo-mine'));
  await page.waitForFunction(() => { const v = window.__terrain.vals(); return v.cur && v.cur.sid && v.fields.length > 0; });
  await page.evaluate(() => { const t = window.__terrain; t.vals().fields.forEach((f) => f.plus()); t.setStep(t.vals().cur.sid, 'resume'); });
  await page.getByRole('heading', { name: 'Niveau des produits sur place' }).waitFor();
  await page.getByLabel('Quantité sur place : Sel pour piscine').waitFor();
  assert.equal(await page.getByLabel('Quantité sur place : Hypochlorite de sodium 12 %').count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});
