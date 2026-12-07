'use strict';
// Accès superviseur dans la fiche de relevés (30/11/2026) : un superviseur/admin valide la fiche sans remplir
// les points obligatoires (ni mesure) ; le rapport porte « Accès superviseur — … ». Le technicien reste bloqué.
// Le rôle est relu sur le serveur (comptes_publics) et sans tenir compte des majuscules.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
function tables() {
  const t = base();
  t.types_bassin[1].checks = ['Écumoires et préfiltres nettoyés', 'Registre RQEP signé', 'Parois et fond brossés'];
  t.workorders.find((w) => w.id === 'wo-mine').assigne = 'kael, chef';
  t.comptes_publics.push({ id: 'chef', prenom: 'Chef', nom: 'Équipe', role: 'superviseur', dept: 'Terrain', tel: '' });
  return t;
}
// la tournée (bons du jour) arrive après les sites et le catalogue : attendre le bon avant d'ouvrir la fiche (sinon vals().cur est vide)
const allerResume = async (page) => {
  await page.waitForFunction(() => window.__terrain.jobs.some((j) => j.id === 'wo:wo-mine'));
  await page.evaluate(() => { const t = window.__terrain; t.open('wo:wo-mine'); t.setStep(t.vals().cur.sid, 'resume'); });
};

test('technicien : la fiche reste bloquée sur les points obligatoires', async () => {
  const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await allerResume(page);
  assert.equal(await page.evaluate(() => window.__terrain.vals().validateLbl), '1 point à répondre');
  await page.evaluate(() => window.__terrain.vals().validate());
  assert.match(await page.evaluate(() => window.__terrain.state.toast), /point\(s\) obligatoire\(s\) à répondre/);
  assert.equal(db.rows('releves').filter((x) => x.id !== 'r1').length, 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('superviseur (rôle relu sur le serveur, majuscule) : fiche validée sans les points, notée « Accès superviseur »', async () => {
  // Session ouverte avant la promotion : le téléphone croit encore « technicien »
  const SUP = { id: 'chef', prenom: 'Chef', nom: 'Équipe', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
  const t = tables(); t.comptes_publics.find((c) => c.id === 'chef').role = 'Superviseur';
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: SUP, tables: t });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && window.__terrain.user.role === 'Superviseur');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('sa_terrain_user')).role), 'Superviseur');
  await allerResume(page);
  assert.equal(await page.evaluate(() => window.__terrain.vals().validateLbl), 'Valider et envoyer (accès superviseur)');
  await page.evaluate(() => window.__terrain.vals().validate());
  assert.match(await page.evaluate(() => window.__terrain.state.toast), /^Accès superviseur — Fiche enregistrée/);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length === 0);
  const r = db.rows('releves').find((x) => x.id !== 'r1');
  assert.ok(r, 'fiche envoyée');
  assert.match(r.note, /^Accès superviseur — 1 point obligatoire non répondu \(Registre RQEP signé\) ; aucune mesure$/);
  assert.equal(r.tech, 'chef');
  assert.deepEqual(errors, []);
  await page.close();
});
