'use strict';
// Paramètres obligatoires du site avant de changer de site (30/11/2026) :
//  • exigences du bon (« Exigences obligatoires au punch ») : fiche de relevés validée, photo, note ;
//  • OK du superviseur à distance : demande « Déblocage » → « Accorder » dans sa-admin → le téléphone débloque ;
//  • accès superviseur : un compte superviseur/admin qui fait la visite dépunche sans les paramètres (noté).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const TECH = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const ready = (page) => page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && Array.isArray(window.__terrain.jobs) && window.__terrain.jobs.length);
const T = (page, fn, arg) => page.evaluate(fn, arg);
function tables(req) {
  const t = base();
  Object.assign(t.workorders.find((w) => w.id === 'wo-mine'), req || { req_bassin: true, req_photo: true, req_notes: false });
  return t;
}
const punchSite1 = (page) => T(page, () => { const T = window.__terrain, j = T.jobs.find((x) => x.id === 'wo:wo-mine'); T.openPunchForm(j); T.submitPunch(); });
const finJournee = (page) => T(page, () => { window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }); window.__terrain.submitStop(); });
const punchs = (page) => T(page, () => { const d = window.__terrain.viewDays(), i = (new Date().getDay() + 6) % 7; return (d[i].tasks || []).map((t) => ({ siteId: String(t.siteId), active: !!t.active, force: !!t.forceValide, auto: !!t.autoValide, incomplet: t.incomplet || '' })); });

test('exigences du bon : fiche validée et photo obligatoires avant de dépuncher', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: tables() });
  await ready(page);
  await punchSite1(page); await page.waitForTimeout(50);
  await finJournee(page); await page.waitForTimeout(50);
  assert.match(await T(page, () => window.__terrain.state.toast), /Impossible de dépuncher : 2 paramètres obligatoires sur Piscine Alpha \(Fiche de relevés validée, Photo dans la fiche\)/);
  assert.ok((await punchs(page)).some((p) => p.active), 'toujours punché');
  // Fiche validée avec photo (état local de la fiche) → dépunch permis, punch auto-validé
  await T(page, () => window.__terrain.setState({ validated: { 1: '10:00' }, photoData: { 1: 'data:image/jpeg;base64,AA' } }));
  await finJournee(page); await page.waitForTimeout(50);
  const p = (await punchs(page)).find((x) => x.siteId === '1');
  assert.ok(p && !p.active && p.auto && !p.force);
  assert.deepEqual(errors, []);
  await page.close();
});

test('OK du superviseur : demande « Déblocage », accordée dans sa-admin, puis dépunch noté', async () => {
  const t = tables();
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: t });
  await ready(page);
  await punchSite1(page); await page.waitForTimeout(50);
  await T(page, () => window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }));
  let v = await T(page, () => { const x = window.__terrain.vals().sf; return { bloque: x.bloque, lbl: x.demOkLbl }; });
  assert.ok(v.bloque); assert.equal(v.lbl, 'Demander un OK au superviseur');
  await T(page, () => window.__terrain.vals().sf.demanderOk());
  await page.waitForFunction(() => window.__terrain.state.toast && /OK demandé au superviseur/.test(window.__terrain.state.toast));
  await page.waitForFunction(() => window.__terrain.queueN === 0);
  const d = db.rows('demandes').find((x) => x.type === 'Déblocage');
  assert.ok(d, 'demande envoyée au bureau');
  assert.equal(String(d.site_id), '1'); assert.equal(d.statut, 'Envoyée');
  assert.match(d.texte, /Fiche de relevés validée, Photo dans la fiche/);
  // En attente : toujours bloqué, le bouton vérifie la réponse
  await finJournee(page); await page.waitForTimeout(50);
  assert.match(await T(page, () => window.__terrain.state.toast), /OK du superviseur demandé, en attente/);
  assert.equal(await T(page, () => window.__terrain.vals().sf.demOkLbl), 'Vérifier la réponse du superviseur');
  // Le superviseur accorde le déblocage dans sa-admin
  const adm = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: db.t });
  await adm.page.waitForFunction(() => window.__admin && window.__admin.D && window.__admin.D.dem.length);
  const dd = await adm.page.evaluate(() => window.__admin.D.dem.find((x) => x.type === 'Déblocage'));
  await adm.page.evaluate((x) => window.__admin.traiterDemande(x), dd);
  await adm.page.waitForFunction(() => /Déblocage accordé/.test(window.__admin.state.toast || ''));
  // (bancs séparés : on recopie la réponse du bureau dans la base du téléphone)
  db.rows('demandes').find((x) => x.type === 'Déblocage').statut = adm.db.rows('demandes').find((x) => x.type === 'Déblocage').statut;
  assert.equal(db.rows('demandes').find((x) => x.type === 'Déblocage').statut, 'Approuvée');
  await T(page, () => window.__terrain.loadDem());
  await T(page, () => window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }));
  assert.match(await T(page, () => window.__terrain.vals().sf.warn), /OK du superviseur reçu/);
  await finJournee(page); await page.waitForTimeout(50);
  const p = (await punchs(page)).find((x) => x.siteId === '1');
  assert.ok(p && !p.active, 'dépunché');
  assert.ok(p.force, 'reste « à valider »');
  assert.match(p.incomplet, /^OK du superviseur — Fiche de relevés validée, Photo dans la fiche/);
  assert.deepEqual(errors, []); assert.deepEqual(adm.errors, []);
  await adm.page.close(); await page.close();
});

test('accès superviseur : un superviseur qui fait la visite dépunche sans les paramètres (noté)', async () => {
  const t = tables({ req_notes: true });
  t.workorders.find((w) => w.id === 'wo-mine').assigne = 'kael, chef';
  t.comptes.push({ id: 'chef', prenom: 'Chef', nom: 'Équipe', dept: 'Terrain', email: '', tel: '', role: 'superviseur', droits: {}, statut: 'actif', saisonnier: false });
  const SUP = { id: 'chef', prenom: 'Chef', nom: 'Équipe', role: 'superviseur', dept: 'Terrain', tel: '', email: '' };
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: SUP, tables: t });
  await ready(page);
  await punchSite1(page); await page.waitForTimeout(50);
  await T(page, () => window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }));
  const v = await T(page, () => { const x = window.__terrain.vals().sf; return { bloque: x.bloque, warn: x.warn }; });
  assert.ok(!v.bloque); assert.match(v.warn, /^Accès superviseur : vous pouvez dépuncher sans Note dans la fiche/);
  await finJournee(page); await page.waitForTimeout(50);
  const p = (await punchs(page)).find((x) => x.siteId === '1');
  assert.ok(p && !p.active && p.force);
  assert.match(p.incomplet, /^Accès superviseur — Note dans la fiche/);
  assert.deepEqual(errors, []);
  await page.close();
});
