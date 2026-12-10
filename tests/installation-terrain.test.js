'use strict';
// sa-admin — Lien d'installation de sa-terrain : à donner à l'employé à chaque installation ou réinstallation.
// Fiche d'un compte : code QR, lien, texto / courriel avec son identifiant (jamais le mot de passe).
// Comptes › « Lien d'installation » : QR pour tous + lien et message réglables par l'équipe (affichage_regles, aucune migration).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
const SUP = { id: 'sup1', prenom: 'Sup', nom: 'Erviseur', role: 'superviseur' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const A = (page, fn, arg) => page.evaluate(fn, arg);
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const dlg = (page) => page.locator('.dialog');
const uris = (page) => A(page, () => window.__mails.slice());

function tables(regle) {
  const t = base();
  t.comptes.find((c) => c.id === 'kael').tel = '418 555-0123';
  t.affichage_regles = regle ? [{ id: 'admin|reglage:installation', app: 'admin', cible: 'reglage:installation', masques: regle }] : [];
  return t;
}
async function comptes(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => { window.__mails = []; window.__openMail = (u) => window.__mails.push(u); window.__admin.go('comptes'); });
  await page.getByRole('cell', { name: 'kael2' }).waitFor();
}
async function ficheKael(page) {
  await page.getByRole('row').filter({ hasText: 'Kaël Test' }).getByRole('button', { name: 'Ouvrir' }).click();
  await dlg(page).locator('[data-bloc="installation"]').waitFor();
  return dlg(page).locator('[data-bloc="installation"]');
}

test('fiche d’un employé : QR, lien par défaut, texto et courriel avec son identifiant, sans mot de passe', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(null) });
  await comptes(page);
  const b = await ficheKael(page);
  assert.equal(await b.getByRole('textbox', { name: 'Lien d’installation de sa-terrain' }).inputValue(), 'https://sa-platform.pages.dev/terrain');
  assert.match(await b.getByRole('img', { name: /Code QR/ }).getAttribute('src'), /^data:image\/png;base64,/);
  assert.match(await b.innerText(), /Identifiant à lui rappeler : kael/);
  await b.getByRole('button', { name: 'Texto au 418 555-0123' }).click();
  await b.getByRole('button', { name: 'Courriel à kael@x.ca' }).click();
  const [sms, mail] = await uris(page);
  assert.match(sms, /^sms:4185550123\?&body=/);
  const corps = decodeURIComponent(sms.split('body=')[1]);
  assert.match(corps, /^Bonjour Kaël,/);
  assert.match(corps, /https:\/\/sa-platform\.pages\.dev\/terrain/);
  assert.match(corps, /Ton identifiant : kael/);
  assert.match(corps, /Safari[\s\S]*Sur l’écran d’accueil/);
  assert.doesNotMatch(corps, /mot de passe/i);
  assert.match(mail, /^mailto:kael@x\.ca\?subject=/);
  // chaque envoi laisse une trace dans le journal
  const aud = db.rows('audit_log').filter((r) => r.ressource === 'installation_terrain');
  assert.deepEqual(aud.map((r) => [r.action, r.ressource_id, r.details.canal]), [['ENVOI', 'kael', 'texto'], ['ENVOI', 'kael', 'courriel']]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('compte sans téléphone : le texto s’ouvre quand même et le bureau est prévenu', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(null) });
  await comptes(page);
  await page.getByRole('row').filter({ hasText: 'Autre Tech' }).getByRole('button', { name: 'Ouvrir' }).click();
  const b = dlg(page).locator('[data-bloc="installation"]');
  await b.getByRole('button', { name: 'Texto', exact: true }).click();
  await toast(page, /Aucun téléphone/);
  assert.match((await uris(page))[0], /^sms:\?&body=Bonjour%20Autre%2C/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('l’administrateur change le lien et le message : enregistré pour toute l’équipe, la fiche suit', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(null) });
  await comptes(page);
  await page.getByRole('button', { name: 'Lien d’installation' }).click();
  const d = dlg(page);
  assert.equal(await d.getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).inputValue(), 'https://sa-platform.pages.dev/terrain');
  const url = d.locator('.field').filter({ hasText: 'Lien de l’app terrain' }).locator('input');
  // lien invalide refusé
  await url.fill('sa-platform');
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Lien invalide/);
  // message sans {lien} refusé
  await url.fill('https://terrain.soucyaquatik.com');
  await d.getByRole('textbox', { name: 'Message envoyé à l’employé' }).fill('Salut {prenom}, installe l’app.');
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Ajoutez \{lien\}/);
  await d.getByRole('textbox', { name: 'Message envoyé à l’employé' }).fill('Salut {prenom} ! App : {lien} — identifiant {identifiant}');
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await toast(page, /Lien d’installation enregistré/);
  const r = db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:installation');
  assert.deepEqual(r.masques, { url: 'https://terrain.soucyaquatik.com', message: 'Salut {prenom} ! App : {lien} — identifiant {identifiant}' });
  assert.equal(await d.getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).inputValue(), 'https://terrain.soucyaquatik.com');
  await d.getByRole('button', { name: 'Fermer' }).last().click();
  const b = await ficheKael(page);
  assert.equal(await b.getByRole('textbox', { name: 'Lien d’installation de sa-terrain' }).inputValue(), 'https://terrain.soucyaquatik.com');
  await b.getByRole('button', { name: /^Courriel/ }).click();
  const corps = decodeURIComponent((await uris(page))[0].split('body=')[1]);
  assert.equal(corps, 'Salut Kaël ! App : https://terrain.soucyaquatik.com — identifiant kael');
  assert.deepEqual(errors, []);
  await page.close();
});

test('réglage existant : retour au lien d’origine en deux clics ; superviseur en lecture seule', async () => {
  const regle = { url: 'https://ancien.example.com/terrain', message: 'Va sur {lien}' };
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(regle) });
  await comptes(page);
  await page.getByRole('button', { name: 'Lien d’installation' }).click();
  const d = dlg(page);
  assert.equal(await d.getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).inputValue(), 'https://ancien.example.com/terrain');
  await d.getByRole('button', { name: 'Revenir au lien et au message d’origine' }).click();
  await d.getByRole('button', { name: 'Confirmer : revenir au lien d’origine' }).click();
  await toast(page, /d’origine rétablis/);
  assert.deepEqual(db.rows('affichage_regles').find((x) => x.id === 'admin|reglage:installation').masques, {});
  assert.equal(await d.getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).inputValue(), 'https://sa-platform.pages.dev/terrain');
  assert.deepEqual(errors, []);
  await page.close();

  const s = await openApp(browser, srv.url, { app: 'admin', user: SUP, tables: tables(regle) });
  await s.page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(s.page, () => { window.__admin.go('comptes'); window.__admin.openInst(); });
  const d2 = dlg(s.page);
  await d2.getByText('Seul un administrateur peut changer le lien').waitFor();
  assert.equal(await d2.locator('[data-bloc="installation-reglages"]').count(), 0);
  assert.equal(await d2.getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).inputValue(), 'https://ancien.example.com/terrain');
  assert.deepEqual(s.errors, []);
  await s.page.close();
});

test('Configuration › Autres réglages : tuile « Lien d’installation de sa-terrain »', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables(null) });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  const ok = await A(page, () => window.__admin.reglagesVals().reglages.some((r) => r.id === 'installation'));
  assert.ok(ok);
  await A(page, () => window.__admin.reglagesVals().reglages.find((r) => r.id === 'installation').go());
  await dlg(page).getByRole('textbox', { name: 'Lien actuel de sa-terrain' }).waitFor();
  assert.equal(await A(page, () => window.__admin.state.mod), 'comptes');
  assert.deepEqual(errors, []);
  await page.close();
});
