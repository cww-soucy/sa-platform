'use strict';
// Paramètres de bassin (2026-12-07) : écumoire à 3 choix (Bas / Adéquat / Débordement), pastille de couleur par paramètre,
// alcalinité « à surveiller » (jaune) hors 80–150, sinon conforme (vert) ; température spa ≥ 90 °F, piscine ≥ 80 °F.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/inspection/model.js');
const { startServer, openApp, launch, iso } = require('./harness');
const { base } = require('./fixtures');

const ECU = { key: 'ecu', label: 'Écumoire', unit: '', kind: 'choix', choix: ['Bas', 'Adéquat', 'Débordement'], icon: 'waves', min: 1, max: 3, lo: 2, hi: 2, step: 1 };
const ALC = { key: 'alc', label: 'Alcalinité totale', unit: 'ppm', kind: 'range', icon: 'flask', min: 40, max: 200, lo: 80, hi: 150, step: 5, hors: 'watch' };
const TSPA = { key: 'temp', label: 'Température', unit: '°C', kind: 'range', icon: 'thermo', min: 25, max: 41, lo: 32.22, hi: 41, step: 0.5 };

test('modèle : paramètre à choix (texte, saisie libre, état) et alcalinité jaune hors 80–150', () => {
  assert.equal(I.valeurTxt(ECU, 1), 'Bas');
  assert.equal(I.valeurTxt(ECU, 3), 'Débordement');
  assert.equal(I.zoneTxt(ECU), 'Adéquat');
  assert.equal(I.lireValeur(ECU, 'adequat'), 2);
  assert.equal(I.lireValeur(ECU, 'Débordement'), 3);
  assert.equal(I.lireValeur(ALC, '120,5'), 120.5);
  assert.deepEqual([1, 2, 3].map((v) => I.etatEau(ECU, v)), ['action', 'ok', 'action']);
  assert.deepEqual([75, 80, 82, 148, 150, 155].map((v) => I.etatEau(ALC, v)), ['watch', 'ok', 'ok', 'ok', 'ok', 'watch']);
  const it = I.itemsVisite({ vals: { ecu: 3, alc: 160 }, touched: { ecu: 1, alc: 1 } }, { fields: [ECU, ALC] }, []);
  assert.equal(it[0].valeur, 'Débordement');
  assert.equal(it[0].detail, 'Hors zone · zone Adéquat');
  assert.equal(it[1].etat, 'watch');
  assert.equal(it[1].detail, 'Hors zone · zone 80 – 150');
  // température spa : 90 °F (32,22 °C) conforme, 89 °F hors norme
  assert.notEqual(I.etatEau(TSPA, Math.round((90 - 32) * 5 / 9 * 100) / 100), 'action');
  assert.equal(I.etatEau(TSPA, Math.round((89 - 32) * 5 / 9 * 100) / 100), 'action');
});

const USER_T = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
const USER_A = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

test('sa-terrain : écumoire en 3 boutons, pastille verte / jaune / rouge', async () => {
  const t = base(); t.types_bassin[1].fields.push(ECU, ALC);
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER_T, tables: t });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await page.evaluate(() => window.__terrain.open('wo:wo-mine'));
  await page.getByRole('button', { name: 'Continuer : Eau du bassin' }).click();
  const grp = page.getByRole('group', { name: 'Écumoire' });
  await grp.waitFor();
  assert.deepEqual(await grp.getByRole('button').allInnerTexts(), ['Bas', 'Adéquat', 'Débordement']);
  const f = (k) => page.evaluate((k) => { const x = window.__terrain.vals().fields.find((y) => y.key === k); return { val: x.val, bad: x.bad, ok: x.ok, dot: x.dot, dotTxt: x.dotTxt, badTxt: x.badTxt }; }, k);
  assert.equal((await f('ecu')).dotTxt, '', 'pas de pastille avant la saisie');
  await grp.getByRole('button', { name: 'Débordement' }).click();
  let e = await f('ecu');
  assert.equal(e.val, 'Débordement');
  assert.equal(e.bad, true);
  assert.equal(e.badTxt, 'Débordement · viser Adéquat');
  assert.equal(e.dotTxt, 'Hors norme');
  await grp.getByRole('button', { name: 'Adéquat' }).click();
  e = await f('ecu');
  assert.equal(e.ok, true);
  assert.equal(e.dot, '#2e9e4f');
  assert.equal(await grp.getByRole('button', { name: 'Adéquat' }).getAttribute('aria-pressed'), 'true');
  // alcalinité 160 → jaune (à surveiller), 120 → vert
  const box = (v) => page.evaluate((v) => { const t2 = window.__terrain, fx = t2.vals().cur._T.fields.find((x) => x.key === 'alc'); t2.setValRaw(t2.vals().cur.sid, fx, v); }, v);
  await box(160);
  assert.deepEqual([(await f('alc')).dot, (await f('alc')).dotTxt], ['#f2c200', 'À surveiller']);
  await box(120);
  assert.equal((await f('alc')).dot, '#2e9e4f');
  assert.equal(await page.locator('[data-dot="alc"]').getAttribute('aria-label'), 'Conforme');
  assert.equal(await page.evaluate(() => { const t2 = window.__terrain; return (t2.state.vals[t2.vals().cur.sid] || {}).ecu; }), 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-terrain : température spa avec minimum seulement (≥ 90 °F)', async () => {
  const t = base(); t.types_bassin[1].fields.push(TSPA);
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER_T, tables: t });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await page.evaluate(() => { try { localStorage.setItem('sa_terrain_temp_f', '1'); } catch (e) {} window.__terrain.open('wo:wo-mine'); });
  await page.getByRole('button', { name: 'Continuer : Eau du bassin' }).click();
  await page.getByRole('button', { name: 'Saisir Température au clavier' }).click();
  await page.getByRole('textbox', { name: 'Saisir Température au clavier' }).fill('89');
  await page.getByRole('textbox', { name: 'Saisir Température au clavier' }).press('Enter');
  const g = () => page.evaluate(() => { const x = window.__terrain.vals().fields.find((y) => y.key === 'temp'); return { bad: x.bad, badTxt: x.badTxt, hi: x.hiTxt, dot: x.dotTxt }; });
  assert.deepEqual(await g(), { bad: true, badTxt: 'Bas · viser ≥ 90', hi: '', dot: 'Hors norme' });
  await page.getByRole('button', { name: 'Saisir Température au clavier' }).click();
  await page.getByRole('textbox', { name: 'Saisir Température au clavier' }).fill('90');
  await page.getByRole('textbox', { name: 'Saisir Température au clavier' }).press('Enter');
  assert.equal((await g()).bad, false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : relevé d’écumoire affiché en texte ; l’éditeur garde le choix et l’alcalinité « jaune »', async () => {
  const t = base(); t.types_bassin[1].fields.push(ECU, ALC);
  t.releves.push({ id: 'r9', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: iso(new Date()), heure: '10:00', type_code: 'MI', vals: { ph: 7.4, ecu: 1, alc: 120 }, touched: { ph: 1, ecu: 1, alc: 1 }, checks: {}, prods: {} });
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER_A, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '1', inspKey: null, inspView: 'tendances' }));
  const tbl = await page.evaluate(() => window.__admin.vals());
  const json = JSON.stringify(tbl.inspTable || {});
  assert.ok(json.includes('"v":"Bas"'), 'la valeur 1 de l’écumoire s’affiche « Bas »');
  await page.getByRole('button', { name: 'Paramètres de relevé' }).click();
  await page.locator('.dialog').getByText('Paramètres mesurés').waitFor();
  assert.equal(await page.locator('.dialog').getByLabel('Choix (séparés par /)').first().inputValue(), 'Bas / Adéquat / Débordement');
  await page.locator('.dialog').getByRole('button', { name: '+ Paramètre à choix (ex. écumoire)' }).click();
  await page.locator('.dialog').getByLabel('Nom', { exact: true }).last().fill('Couvercle');
  await page.locator('.dialog').getByLabel('Choix (séparés par /)').last().fill('Ouvert / Fermé');
  await page.locator('.dialog').getByLabel('Zone basse').last().fill('2');
  await page.locator('.dialog').getByLabel('Zone haute').last().fill('2');
  await page.locator('.dialog').getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForFunction(() => /Paramètres enregistrés/.test(window.__admin.state.toast || ''));
  const F = db.rows('types_bassin').find((x) => x.code === 'MI').fields;
  const ecu = F.find((x) => x.key === 'ecu'), alc = F.find((x) => x.key === 'alc'), cou = F.find((x) => x.label === 'Couvercle');
  assert.deepEqual([ecu.kind, ecu.choix, ecu.min, ecu.max, ecu.lo, ecu.hi, ecu.unit], ['choix', ['Bas', 'Adéquat', 'Débordement'], 1, 3, 2, 2, '']);
  assert.equal(alc.hors, 'watch');
  assert.deepEqual([cou.kind, cou.choix, cou.max], ['choix', ['Ouvert', 'Fermé'], 2]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('mise à jour des réglages (SQL) : écumoire, température spa / piscine, alcalinité', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'docs', 'sql', 'DONNEES_2026-12-07_parametres_bassin.sql'), 'utf8');
  assert.match(sql, /begin;[\s\S]*commit;/i);
  assert.match(sql, /'Bas', 'Adéquat', 'Débordement'/);
  assert.match(sql, /32\.22/); // 90 °F
  assert.match(sql, /26\.66/); // 80 °F
  assert.match(sql, /'hors', 'watch'/);
  assert.doesNotMatch(sql, /\b(drop|truncate|delete)\b/i);
});
