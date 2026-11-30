'use strict';
// Sondages clients (30/11/2026) : admin connecté sans clé, questions personnalisées par sondage, lien d'avis Google offert à tous.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, FakeDB } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Charles', nom: 'W', role: 'superadmin' };
const AVIS = 'https://g.page/r/test-soucy/review';
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const zone = (page) => page.locator('[data-mod="sondages"]');

test('sa-admin : superadmin connecté sans clé ; modifier les questions, en masquer, en ajouter, lien d’avis Google', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: base() });
  const sond = [{ slug: 'levis-2026', titre: 'Formation hivernement', client: 'Ville de Lévis', actif: true, created_at: '2026-09-22T10:50:00Z', avis_google: null, config: null }];
  const rep = [{ sondage_slug: 'levis-2026', nom: 'Marc', q2_qualite: 4, q3_clarte: 5, q10_nps: 9, q6_sujets: [], q9_besoins: [], extra: { a1: 'Oui', a2: 'Très ponctuel et propre' } }];
  db.appels = [];
  // base migrée : jeton admin accepté sans clé (p_cle null), colonnes avis_google et config renvoyées
  db.rpc.sondages_liste = (b) => { assert.equal(b.p_cle, null); return sond.map((s) => Object.assign({ reponses: 1 }, s)); };
  db.rpc.sondage_stats = (b) => { assert.equal(b.p_cle, null); return rep; };
  db.rpc.sondage_enregistrer = (b) => { db.appels.push(b); const s = sond.find((x) => x.slug === b.p_slug);
    Object.assign(s, { titre: b.p_titre, client: b.p_client, actif: b.p_actif, avis_google: b.p_avis_google, config: b.p_config || s.config }); return s; };
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('sondages'));
  await zone(page).locator('[data-sondage="levis-2026"]').waitFor();
  assert.equal(await zone(page).getByLabel('Clé d’accès').count(), 0, 'aucune clé demandée');
  await zone(page).getByText('Aucun lien d’avis Google', { exact: false }).waitFor();

  await zone(page).getByRole('button', { name: 'Modifier' }).click();
  await zone(page).getByLabel('Lien d’avis Google', { exact: false }).fill(AVIS);
  await zone(page).getByLabel('Texte d’introduction', { exact: false }).fill('Merci de nous aider à nous améliorer.');
  await zone(page).getByLabel('Texte de la question q2').fill('Qualité du service reçu');
  await zone(page).locator('[data-question="q5"]').getByLabel('Masquer cette question').check();
  await zone(page).getByLabel('Choix de la question q4').fill('Oui\nNon');
  await zone(page).getByRole('button', { name: 'Ajouter une question' }).click();
  await zone(page).getByLabel('Question ajoutée 1', { exact: true }).fill('Le technicien était-il ponctuel ?');
  await zone(page).getByLabel('Type de la question ajoutée 1').selectOption('ouinon');
  await zone(page).locator('[data-ajout]').getByLabel('Obligatoire').check();
  await zone(page).getByRole('button', { name: 'Ajouter une question' }).click();
  await zone(page).getByLabel('Question ajoutée 2', { exact: true }).fill('Un mot sur le technicien');
  await zone(page).getByLabel('Type de la question ajoutée 2').selectOption('texte');
  await zone(page).getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Sondage modifié/);
  const b = db.appels.pop();
  assert.equal(b.p_cle, null);
  assert.equal(b.p_avis_google, AVIS);
  assert.deepEqual(b.p_config, {
    intro: 'Merci de nous aider à nous améliorer.',
    questions: { q2: { texte: 'Qualité du service reçu' }, q4: { options: ['Oui', 'Non'] }, q5: { masque: true } },
    ajouts: [{ id: 'a1', texte: 'Le technicien était-il ponctuel ?', type: 'ouinon', requis: true }, { id: 'a2', texte: 'Un mot sur le technicien', type: 'texte', requis: false }] });

  // résultats : libellé personnalisé, oui/non et texte des questions ajoutées, lien d'avis affiché
  await zone(page).getByText('Qualité du service reçu', { exact: true }).waitFor();
  await zone(page).getByText('Le technicien était-il ponctuel ?', { exact: true }).waitFor();
  await zone(page).getByText('Très ponctuel et propre', { exact: false }).waitFor();
  await zone(page).locator('[data-avis] a[href="' + AVIS + '"]').waitFor();

  // « Modifier » relit la personnalisation enregistrée
  await zone(page).getByRole('button', { name: 'Modifier' }).click();
  assert.equal(await zone(page).getByLabel('Texte de la question q2').inputValue(), 'Qualité du service reçu');
  assert.equal(await zone(page).getByLabel('Question ajoutée 1', { exact: true }).inputValue(), 'Le technicien était-il ponctuel ?');
  assert.equal(await zone(page).getByLabel('Texte de la question q5').count(), 0, 'question masquée repliée');
  assert.deepEqual(errors, []);
  await page.close();
});

test('page sondage : personnalisation appliquée, question ajoutée obligatoire, avis Google proposé à tous', async () => {
  const config = { intro: 'Merci de nous aider.', questions: { q2: { texte: 'Qualité du service reçu' }, q4: { options: ['Oui', 'Non'] }, q5: { masque: true } },
    ajouts: [{ id: 'a1', texte: 'Le technicien était-il ponctuel ?', type: 'ouinon', requis: true }, { id: 'a2', texte: 'Un mot', type: 'texte' }] };
  const db = new FakeDB({ sondages: [{ slug: 'levis-2026', titre: 'Formation hivernement', client: 'Lévis', actif: true, avis_google: AVIS, config }], sondage_reponses: [] });
  const page = await browser.newPage();
  await page.route('https://ldqvdiaewvhnukuaxdmc.supabase.co/**', (r) => db.handle(r));
  await page.goto(srv.url + '/sondage-hivernement-levis.html?slug=levis-2026');
  await page.getByText('Le technicien était-il ponctuel ?').waitFor();
  assert.equal(await page.locator('#sondIntro').innerText(), 'Merci de nous aider.');
  assert.match(await page.locator('[data-q="q2"] h2').innerText(), /Qualité du service reçu/);
  assert.equal(await page.locator('[data-q="q5"]').isVisible(), false, 'question masquée');
  assert.deepEqual(await page.locator('[data-q="q4"] .chip').allInnerTexts(), ['Oui', 'Non']);
  // le lien d'avis est visible avant même de répondre (pas conditionnel à la note)
  assert.equal(await page.locator('#avisLien').getAttribute('href'), AVIS);
  assert.ok(await page.locator('#avisBox').isVisible());
  // obligatoires : q2 q3 q4 q6 q10 + question ajoutée (q5 masquée ne compte plus)
  await page.locator('[data-stars="q2"] .star').nth(4).click();
  await page.locator('[data-stars="q3"] .star').nth(3).click();
  await page.locator('[data-q="q4"] .chip', { hasText: 'Oui' }).click();
  await page.locator('[data-q="q6"] .citem').first().click();
  await page.locator('[data-nps="q10"] .npsbtn').nth(9).click();
  assert.ok(await page.locator('#sendBtn').isDisabled(), 'question ajoutée obligatoire');
  await page.locator('[data-q="x_a1"] .chip', { hasText: 'Oui' }).click();
  await page.locator('[data-q="x_a2"] textarea').fill('Très bien');
  assert.ok(await page.locator('#sendBtn').isEnabled());
  await page.locator('#sendBtn').click();
  await page.locator('#confirmScreen').waitFor();
  await page.waitForFunction(() => document.getElementById('confirmScreen').dataset.saved === 'true');
  const r = db.t.sondage_reponses[0];
  assert.equal(r.q4_reponses, 'Oui');
  assert.equal(r.q5_duree, null);
  assert.deepEqual(r.extra, { a1: 'Oui', a2: 'Très bien' });
  assert.ok(await page.locator('#avisBox').isVisible(), 'avis proposé après l’envoi');
  await page.close();
});

test('page sondage : sans personnalisation ni lien, rien ne change (pas de bouton d’avis, pas de colonne extra)', async () => {
  const db = new FakeDB({ sondages: [{ slug: 'u-2026', titre: 'Formation hivernement', client: 'Uashat', actif: true }], sondage_reponses: [] });
  const page = await browser.newPage();
  await page.route('https://ldqvdiaewvhnukuaxdmc.supabase.co/**', (r) => db.handle(r));
  await page.goto(srv.url + '/sondage-hivernement-levis.html?slug=u-2026');
  await page.waitForFunction(() => document.getElementById('sondClient').textContent.includes('Uashat'));
  assert.equal(await page.locator('#avisBox').isVisible(), false);
  assert.equal(await page.locator('.card:visible').count(), 11);
  await page.close();
});

test('sa-admin : « Modifier » relit le sondage, une personnalisation faite entre-temps n’est pas écrasée', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: base() });
  const sond = [{ slug: 'verone-2026', titre: 'Opérations quotidiennes', client: 'Jardins de Vérone', actif: true, created_at: '2026-11-30T12:00:00Z', avis_google: AVIS, config: {} }];
  db.appels = [];
  db.rpc.sondages_liste = () => sond.map((s) => Object.assign({ reponses: 0 }, JSON.parse(JSON.stringify(s))));
  db.rpc.sondage_stats = () => [];
  db.rpc.sondage_enregistrer = (b) => { db.appels.push(b); Object.assign(sond[0], { config: b.p_config || sond[0].config }); return sond[0]; };
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('sondages'));
  await zone(page).locator('[data-sondage="verone-2026"]').waitFor();
  // personnalisation faite ailleurs après le chargement de la liste
  sond[0].config = { questions: { q9: { options: ['Dépannage (urgences)', 'Rafraîchissement annuel'] } } };
  await zone(page).getByRole('button', { name: 'Modifier' }).click();
  await page.waitForFunction(() => /Rafraîchissement annuel$/.test(document.querySelector('[aria-label="Choix de la question q9"]')?.value || ''));
  assert.equal(await zone(page).getByLabel('Choix de la question q9').inputValue(), 'Dépannage (urgences)\nRafraîchissement annuel');
  await zone(page).getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Sondage modifié/);
  assert.deepEqual(db.appels.pop().p_config, { questions: { q9: { options: ['Dépannage (urgences)', 'Rafraîchissement annuel'] } } });
  assert.deepEqual(errors, []);
  await page.close();
});

test('page sondage (direction 30/11) : projet inscrit par le client, liste des formateurs, encadré « Saviez-vous… », Q3/Q9/Q10 retirées', async () => {
  const config = { projet_client: true, formateurs: ['Marc Tremblay', 'Julie Roy'],
    questions: { q2: { texte: 'Qualité de la formation et clarté des explications' }, q3: { masque: true }, q9: { masque: true }, q10: { masque: true } },
    promo: { texte: 'Saviez-vous que Soucy Aquatik offre l’entretien et les produits chimiques?', url: 'mailto:service@exemple.ca', bouton: 'Contacter le département service' } };
  const db = new FakeDB({ sondages: [{ slug: 'v-2026', titre: 'Formation d’opérations quotidiennes', client: 'Beaudet & Saucier', actif: true, config }], sondage_reponses: [] });
  const page = await browser.newPage();
  await page.route('https://ldqvdiaewvhnukuaxdmc.supabase.co/**', (r) => db.handle(r));
  await page.goto(srv.url + '/sondage-hivernement-levis.html?slug=v-2026');
  await page.locator('#f_formateur').waitFor();
  assert.equal(await page.locator('#sondClient').isVisible(), false, 'nom du client masqué');
  assert.doesNotMatch(await page.locator('[data-q="q1"] h2').innerText(), /facultatif/);
  for (const q of ['q3', 'q9', 'q10']) assert.equal(await page.locator(`[data-q="${q}"]`).isVisible(), false, q);
  assert.equal(await page.locator('#promoLien').getAttribute('href'), 'mailto:service@exemple.ca');
  await page.locator('[data-stars="q2"] .star').nth(4).click();
  await page.locator('[data-q="q4"] .chip').first().click();
  await page.locator('[data-q="q5"] .chip').first().click();
  await page.locator('[data-q="q6"] .citem').first().click();
  assert.ok(await page.locator('#sendBtn').isDisabled(), 'projet et formateur requis');
  await page.locator('#f_projet').fill('Piscine Vérone');
  await page.locator('#f_formateur').selectOption('Julie Roy');
  await page.locator('[data-q="promo"] .chip', { hasText: 'Non' }).click();
  assert.ok(await page.locator('#sendBtn').isEnabled());
  await page.locator('#sendBtn').click();
  await page.waitForFunction(() => document.getElementById('confirmScreen').dataset.saved === 'true');
  const r = db.t.sondage_reponses[0];
  assert.deepEqual(r.extra, { projet: 'Piscine Vérone', formateur: 'Julie Roy', promo: 'Non' });
  assert.equal(r.q3_clarte, null);
  assert.equal(r.q10_nps, null);
  await page.close();
});

test('sa-admin : régler projet inscrit par le client, formateurs et encadré « Saviez-vous… »', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: base() });
  const sond = [{ slug: 'v-2026', titre: 'Opérations', client: 'Beaudet & Saucier', actif: true, created_at: '2026-11-30T12:00:00Z', avis_google: AVIS, config: {} }];
  db.appels = [];
  db.rpc.sondages_liste = () => sond.map((s) => Object.assign({ reponses: 1 }, s));
  db.rpc.sondage_stats = () => [{ sondage_slug: 'v-2026', nom: 'Luc', q7_utile: 'Très clair sur le backwash', extra: { formateur: 'Julie Roy', projet: 'Piscine Vérone', promo: 'Non' } }];
  db.rpc.sondage_enregistrer = (b) => { db.appels.push(b); sond[0].config = b.p_config; return sond[0]; };
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('sondages'));
  await zone(page).getByText('formateur : Julie Roy', { exact: false }).waitFor();
  await zone(page).getByRole('button', { name: 'Modifier' }).click();
  await zone(page).getByLabel('Le client inscrit lui-même', { exact: false }).check();
  await zone(page).getByLabel('Formateurs proposés', { exact: false }).fill('Marc Tremblay\nJulie Roy');
  await zone(page).getByLabel('Question (vide = pas d’encadré)').fill('Saviez-vous…?');
  await zone(page).getByLabel('Lien du bouton', { exact: false }).fill('javascript:alert(1)');
  await zone(page).getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /département service doit commencer/);
  await zone(page).getByLabel('Lien du bouton', { exact: false }).fill('tel:18195620000');
  await zone(page).getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Sondage modifié/);
  assert.deepEqual(db.appels.pop().p_config, { projet_client: true, formateurs: ['Marc Tremblay', 'Julie Roy'], promo: { texte: 'Saviez-vous…?', url: 'tel:18195620000' } });
  assert.deepEqual(errors, []);
  await page.close();
});
