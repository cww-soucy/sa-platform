'use strict';
// Bon de travail (sa-admin, 09/12/2026) : rédiger proprement la liste de tâches — ordre (flèches et glisser),
// texte modifiable, numérotation automatique, correcteur orthographique français/anglais réglable par l'équipe.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const A = (page, fn, arg) => page.evaluate(fn, arg);
const labels = (page) => A(page, () => window.__admin.state.fe.f.tasks.map((t) => t.label));

async function nouveauBon(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.openFE('wo', null));
  await A(page, () => window.__admin.vals().onClient({ target: { value: 'Spa Rédaction' } }));
  await page.locator('[data-taches]').waitFor();
}

test('ajouter (Entrée, liste collée), corriger le texte, réordonner aux flèches et en glissant ; numéros automatiques', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await nouveauBon(page);
  const champ = page.getByPlaceholder(/Ajouter une tâche/);
  await champ.fill('1. Vider le skimmer');
  await champ.press('Enter');
  assert.deepEqual(await labels(page), ['Vider le skimmer'], 'le numéro tapé est retiré : la numérotation est automatique');
  // Liste collée (ex. depuis un courriel) : une tâche par ligne, puces et numéros retirés
  await A(page, () => window.__admin.vals().onTaskPaste({ preventDefault() {}, clipboardData: { getData: () => '2) Netoyer le filtre\n\n- Balancer le pH\n• Check pump pressure' } }));
  assert.deepEqual(await labels(page), ['Vider le skimmer', 'Netoyer le filtre', 'Balancer le pH', 'Check pump pressure']);
  const lignes = page.locator('[data-tache]');
  assert.equal(await lignes.count(), 4);
  assert.deepEqual(await page.locator('[data-tache-num]').allInnerTexts(), ['1.', '2.', '3.', '4.']);
  // Corriger le texte directement dans la ligne
  await lignes.nth(1).locator('[data-tache-texte]').fill('Nettoyer le filtre');
  // Flèches : « Balancer le pH » monte en 1re position
  await lignes.nth(2).getByRole('button', { name: 'Monter' }).click();
  await page.locator('[data-tache]').nth(1).getByRole('button', { name: 'Monter' }).click();
  assert.deepEqual(await labels(page), ['Balancer le pH', 'Vider le skimmer', 'Nettoyer le filtre', 'Check pump pressure']);
  assert.equal(await page.locator('[data-tache]').nth(0).getByRole('button', { name: 'Monter' }).isDisabled(), true);
  assert.equal(await page.locator('[data-tache]').nth(3).getByRole('button', { name: 'Descendre' }).isDisabled(), true);
  // Glisser la dernière tâche sur la 2e
  await page.locator('[data-tache]').nth(3).dragTo(page.locator('[data-tache]').nth(1));
  assert.deepEqual(await labels(page), ['Balancer le pH', 'Check pump pressure', 'Vider le skimmer', 'Nettoyer le filtre']);
  // Une ligne vidée est retirée à l'enregistrement ; les espaces sont nettoyés
  await page.locator('[data-tache]').nth(2).locator('[data-tache-texte]').fill('   ');
  await page.locator('[data-tache]').nth(3).locator('[data-tache-texte]').fill('  Nettoyer   le filtre ');
  await A(page, () => window.__admin.feSave());
  await toast(page, /créé/);
  const w = db.rows('workorders').find((x) => x.client === 'Spa Rédaction');
  assert.deepEqual(w.tasks.map((t) => t.label), ['Balancer le pH', 'Check pump pressure', 'Nettoyer le filtre']);
  assert.ok(w.tasks.every((t) => t.id && t.done === false));
  // Rouvert : l'ordre et le texte restent modifiables, les numéros suivent
  await A(page, (id) => window.__admin.openFE('wo', id), w.id);
  await page.waitForFunction(() => { const fe = window.__admin.state.fe; return fe && !fe.loading && fe.id; });
  await page.locator('[data-tache]').nth(2).getByRole('button', { name: 'Monter' }).click();
  assert.deepEqual(await page.locator('[data-tache-num]').allInnerTexts(), ['1.', '2.', '3.']);
  assert.deepEqual(await labels(page), ['Balancer le pH', 'Nettoyer le filtre', 'Check pump pressure']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('« Vérifier l’orthographe » : corrections proposées, appliquées une à une ou toutes, puis ignorées', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  const envois = [];
  await page.route('https://api.languagetool.org/**', (r) => {
    const p = new URLSearchParams(r.request().postData()); envois.push(Object.fromEntries(p));
    const t = p.get('text'), m = (mot, reps) => ({ offset: t.indexOf(mot), length: mot.length, shortMessage: 'Faute de frappe', replacements: reps.map((value) => ({ value })) });
    // Le français souligne l'anglais (« pump ») ; l'anglais souligne tout le français : chaque texte garde sa meilleure langue
    const fr = [m('piscinne', ['piscine', 'piscines']), m('Netoyer', ["N'étayer", 'Nettoyer']), m('pump', ['UMP', 'puma']), m('presure', ['présure', 'pressure']), m('Vidanger', [])];
    const en = [m('Ouverture', []), m('piscinne', []), m('extérieure', []), m('Netoyer', []), m('filtre', []), m('presure', ['pressure', 'presume']), m('Vidanger', [])];
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: p.get('language') === 'en-US' ? en : fr }) });
  });

  await nouveauBon(page);
  await A(page, () => window.__admin.feSet('descr', 'Ouverture de la piscinne extérieure'));
  await A(page, () => window.__admin.feAjoutTaches(['Netoyer le filtre', 'Check pump presure', 'Vidanger']));
  await page.getByRole('button', { name: 'Vérifier l’orthographe' }).click();
  await page.locator('[data-ortho]').waitFor();
  assert.deepEqual(envois.map((e) => e.language).sort(), ['en-US', 'fr-CA'], 'tout le bon en 2 requêtes : français et anglais');
  assert.equal(await page.locator('[data-ortho-item]').count(), 4);
  await page.locator('[data-ortho-item]').filter({ hasText: 'piscinne' }).getByRole('button', { name: 'piscine', exact: true }).click();
  assert.equal(await A(page, () => window.__admin.state.fe.f.descr), 'Ouverture de la piscine extérieure');
  await page.locator('[data-ortho-item]').filter({ hasText: 'Vidanger' }).getByRole('button', { name: 'Ignorer' }).click();
  await page.getByRole('button', { name: 'Tout corriger' }).click();
  assert.deepEqual(await labels(page), ['Nettoyer le filtre', 'Check pump pressure', 'Vidanger']);
  await page.locator('[data-ortho-ok]').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('service de vérification injoignable : message clair, rien de perdu', async () => {
  const { page } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await page.route('https://api.languagetool.org/**', (r) => r.abort('failed'));
  await nouveauBon(page);
  await A(page, () => window.__admin.feAjoutTaches(['Netoyer le filtre']));
  await page.getByRole('button', { name: 'Vérifier l’orthographe' }).click();
  await page.getByRole('alert').filter({ hasText: 'Vérification impossible' }).waitFor();
  assert.deepEqual(await labels(page), ['Netoyer le filtre']);
  await page.close();
});

test('réglages de rédaction (toute l’équipe) : numérotation, soulignement, bouton et langue', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: base() });
  await nouveauBon(page);
  await A(page, () => window.__admin.feAjoutTaches(['Vider le skimmer', 'Laver le bassin']));
  const texte = page.locator('[data-tache-texte]').first();
  assert.equal(await texte.getAttribute('spellcheck'), 'true');
  assert.equal(await texte.getAttribute('lang'), null, 'français et anglais : la langue du navigateur décide');
  await page.getByRole('button', { name: 'Réglages de rédaction' }).click();
  const reg = page.locator('[data-bons-reglages]');
  await reg.getByRole('button', { name: 'Numéroter les tâches' }).click();
  await toast(page, /Réglage des bons enregistré/);
  await reg.getByRole('button', { name: 'Français', exact: true }).click();
  await page.waitForFunction(() => window.__admin.bonsReg().langue === 'fr');
  await reg.getByRole('button', { name: /Vérifier l’orthographe/ }).click();
  await page.waitForFunction(() => window.__admin.bonsReg().verif === false);
  await reg.getByRole('button', { name: 'Souligner les fautes pendant la frappe' }).click();
  await page.waitForFunction(() => window.__admin.bonsReg().correcteur === false);
  const row = db.rows('affichage_regles').find((r) => r.id === 'admin|reglage:bons');
  assert.deepEqual(row.masques, { numeroter: false, correcteur: false, verif: false, langue: 'fr' });
  assert.equal(await page.locator('[data-tache-num]').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Vérifier l’orthographe', exact: true }).count(), 0);
  assert.equal(await texte.getAttribute('spellcheck'), 'false');
  assert.equal(await texte.getAttribute('lang'), 'fr-CA');
  assert.deepEqual(errors, []);
  await page.close();
});
