'use strict';
// Lenteur (2026-12-07) : le rafraîchissement automatique de sa-admin (chaque minute) ne relit plus les points de
// contrôle des visites inchangées (photos base64, ~1 Mo) ni les tables de configuration (gardées 10 min).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, addDays } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const PH = 'data:image/png;base64,iVBORw0KGgo=';
function tables() {
  const t = base();
  t.releves.push({ id: 'rpt', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: iso(addDays(new Date(), -1)), heure: '10:00', type_code: 'GEN',
    vals: { ph: 7.4 }, touched: { ph: 1 }, statut: 'publiee', updated_at: '2026-12-01T10:00:00Z', points: { 'GEN-0': { etat: 'action', note: 'Nettoyage', photos: [PH] } } });
  return t;
}
const gets = (db, table) => db.log.filter((l) => l.method === 'GET' && l.table === table).map((l) => decodeURIComponent(l.query));

test('chargement : la liste des relevés ne demande pas « points » ; les points arrivent par une 2e requête', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  const q = gets(db, 'releves');
  const liste = q.filter((s) => /select=id,site_id/.test(s));
  assert.ok(liste.length >= 1);
  liste.forEach((s) => assert.doesNotMatch(s, /select=[^&]*\bpoints\b/, s));
  assert.ok(q.some((s) => /select=id,points,updated_at&id=in\.\(.*"rpt"/.test(s)), 'points relus par id');
  const r = await page.evaluate(() => window.__admin.D.rel.find((x) => x.id === 'rpt'));
  assert.equal(r.points['GEN-0'].photos[0], PH);
  assert.deepEqual(errors, []);
  await page.close();
});

test('rafraîchissement auto : visite inchangée = points depuis le cache ; visite modifiée = relue', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  const pts = () => gets(db, 'releves').filter((s) => /select=id,points/.test(s)).length;
  const n0 = pts();
  await page.evaluate(() => window.__admin.loadAuto());
  assert.equal(pts(), n0, 'aucune relecture des points');
  assert.equal(await page.evaluate(() => window.__admin.D.rel.find((x) => x.id === 'rpt').points['GEN-0'].note), 'Nettoyage');
  // la visite est modifiée ailleurs (updated_at change) → ses points sont relus
  const r = db.t.releves.find((x) => x.id === 'rpt'); r.updated_at = '2026-12-07T10:00:00Z'; r.points = { 'GEN-0': { etat: 'ok' } };
  await page.evaluate(() => window.__admin.loadAuto());
  assert.equal(pts(), n0 + 1);
  assert.equal(await page.evaluate(() => window.__admin.D.rel.find((x) => x.id === 'rpt').points['GEN-0'].etat), 'ok');
  assert.deepEqual(errors, []);
  await page.close();
});

test('rafraîchissement auto : tables de configuration gardées 10 min ; un chargement après action relit tout', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  const n = (t) => gets(db, t).length;
  const avant = { types: n('types_bassin'), mods: n('modules_etat'), wo: n('workorders') };
  await page.evaluate(() => window.__admin.loadAuto());
  assert.equal(n('types_bassin'), avant.types);
  assert.equal(n('modules_etat'), avant.mods);
  assert.ok(n('workorders') > avant.wo, 'les bons de travail restent relus chaque fois');
  await page.evaluate(() => window.__admin.load());
  assert.equal(n('types_bassin'), avant.types + 1);
  // après 10 min, le rafraîchissement auto relit la configuration
  await page.evaluate(() => { window.__admin._statAt -= 601000; return window.__admin.loadAuto(); });
  assert.equal(n('types_bassin'), avant.types + 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('rafraîchissement auto : deux appels rapprochés ne lancent qu’un seul chargement', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  const w0 = gets(db, 'workorders').length;
  await page.evaluate(() => Promise.all([window.__admin.loadAuto(), window.__admin.loadAuto()]));
  assert.equal(gets(db, 'workorders').length, w0 + 1);
  assert.deepEqual(errors, []);
  await page.close();
});
