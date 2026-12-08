'use strict';
// Punch sur un bon de travail sans ODT (ex. visite récurrente « Test bactériologique », 08/12/2026) :
// sa-terrain demande le numéro de bon ou d'ODT avant de démarrer le punch, puis l'inscrit sur le bon.
// Un bon qui a déjà son ODT le reprend tel quel (rien à taper).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const TECH = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });
const ready = (page) => page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && Array.isArray(window.__terrain.jobs) && window.__terrain.jobs.length);
const T = (page, fn, arg) => page.evaluate(fn, arg);
const actif = (page) => T(page, () => { const d = window.__terrain.viewDays(), i = (new Date().getDay() + 6) % 7; return (d[i].tasks || []).filter((t) => t.active).map((t) => t.odt); });

test('bon sans ODT : numéro demandé au punch, puis inscrit sur le bon', async () => {
  const t = base();
  t.workorders.find((w) => w.id === 'wo-mine').odt = '';
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: t });
  await ready(page);
  await T(page, () => { const T = window.__terrain; T.openPunchForm(T.jobs.find((x) => x.id === 'wo:wo-mine')); });
  const pf = await T(page, () => { const p = window.__terrain.vals().pf; return { lbl: p.odtLbl, txt: p.odtReqTxt }; });
  assert.equal(pf.lbl, 'N° de bon ou d’ODT (obligatoire)');
  assert.match(pf.txt, /entrez le numéro de bon ou d’ODT/);
  await T(page, () => window.__terrain.submitPunch());
  assert.match(await T(page, () => window.__terrain.state.toast), /Entrez le numéro de bon ou d’ODT/);
  assert.deepEqual(await actif(page), [], 'pas de punch sans numéro');
  await T(page, () => window.__terrain.vals().pf.onOdt({ target: { value: ' C561234 ' } }));
  await T(page, () => window.__terrain.submitPunch());
  assert.deepEqual(await actif(page), ['C561234']);
  await page.waitForFunction(() => window.__terrain.queueN === 0);
  assert.equal(db.rows('workorders').find((w) => w.id === 'wo-mine').odt, 'C561234', 'inscrit sur le bon');
  assert.deepEqual(errors, []);
  await page.close();
});

test('bon avec ODT : repris au punch, rien d’obligatoire à taper', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: base() });
  await ready(page);
  await T(page, () => { const T = window.__terrain; T.openPunchForm(T.jobs.find((x) => x.id === 'wo:wo-mine')); });
  const pf = await T(page, () => { const p = window.__terrain.vals().pf; return { lbl: p.odtLbl, odt: p.odt, txt: p.odtReqTxt }; });
  assert.equal(pf.lbl, 'N° ODT (optionnel)'); assert.equal(pf.odt, '24-1000'); assert.equal(pf.txt, '');
  await T(page, () => window.__terrain.submitPunch());
  assert.deepEqual(await actif(page), ['24-1000']);
  assert.deepEqual(errors, []);
  await page.close();
});
