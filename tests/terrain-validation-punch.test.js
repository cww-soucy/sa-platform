'use strict';
// sa-terrain — validation du punch à la fermeture / changement de site (2026-11-09) :
//  • site avec des tâches du bon non cochées → dépunch REFUSÉ (tâches obligatoires, 30/11/2026) :
//    plus de « Terminer quand même » ; la personne est menée aux tâches.
//  • site sans tâche manquante → le punch se ferme auto-validé.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

async function ready(page) {
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && Array.isArray(window.__terrain.jobs));
  await page.waitForTimeout(100);
}
function tablesAvecTache() {
  const t = base();
  const wo = t.workorders.find((w) => w.id === 'wo-mine'); // assigné à kael, site 1
  wo.tasks = [{ id: 'a', label: 'Nettoyer le préfiltre', done: false }];
  return t;
}
const tasksDeSite = (page, siteId) => page.evaluate((sid) => {
  const d = window.__terrain.viewDays(), i = (new Date().getDay() + 6) % 7;
  return (d[i].tasks || []).map((t) => ({ lieu: t.lieu, siteId: t.siteId, active: !!t.active, force: !!t.forceValide, pend: !!t.pendingValidation, auto: !!t.autoValide }));
}, siteId);

test('tâches du bon OBLIGATOIRES : impossible de dépuncher (changement de site ou fin de journée) tant qu’une tâche reste à cocher', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: tablesAvecTache() });
  await ready(page);
  // punch sur le site 1 (wo-mine, 1 tâche non faite)
  await page.evaluate(() => { const j = window.__terrain.jobs.find((x) => x.id === 'wo:wo-mine'); window.__terrain.openPunchForm(j); window.__terrain.submitPunch(); });
  await page.waitForTimeout(50);
  // punch sur un autre site : refusé, même en touchant deux fois (plus de « terminer quand même »)
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => { window.__terrain.setState({ pf: { q: '', lieu: 'Autre lieu', siteId: null, odt: '', detail: '', km: '', src: null }, screen: 'punchform' }); window.__terrain.submitPunch(); });
    await page.waitForTimeout(50);
  }
  assert.match(await page.evaluate(() => window.__terrain.state.toast || ''), /Impossible de dépuncher : 1 paramètre obligatoire sur Piscine Alpha \(Nettoyer le préfiltre\)/);
  let ts = await tasksDeSite(page);
  assert.equal(ts.filter((t) => t.active).length, 1, 'toujours un seul punch actif');
  assert.ok(!ts.some((t) => t.lieu === 'Autre lieu'), 'aucun nouveau punch');
  let v = await page.evaluate(() => { const x = window.__terrain.vals(); return { bloque: x.pf.bloque, txt: x.pf.closeTxt, lbl: x.pf.submitLbl }; });
  assert.ok(v.bloque);
  assert.match(v.txt, /Impossible de dépuncher « Piscine Alpha » : paramètre obligatoire à faire d’abord — Nettoyer le préfiltre/);
  assert.equal(v.lbl, 'Démarrer le punch');
  // Fin de journée : refusée aussi, même en insistant
  for (let i = 0; i < 2; i++) { await page.evaluate(() => { window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }); window.__terrain.submitStop(); }); await page.waitForTimeout(50); }
  ts = await tasksDeSite(page);
  assert.equal(ts.filter((t) => t.active).length, 1, 'punch toujours actif');
  v = await page.evaluate(() => { const x = window.__terrain.vals(); return { bloque: x.sf.bloque, warn: x.sf.warn, lbl: x.sf.submitLbl }; });
  assert.ok(v.bloque);
  assert.match(v.warn, /Impossible de dépuncher/);
  assert.equal(v.lbl, 'Valider la journée');
  // « Cocher les tâches du bon » mène à la fiche, où la tâche se coche
  await page.evaluate(() => window.__terrain.vals().sf.voirTaches());
  assert.equal(await page.evaluate(() => window.__terrain.state.screen), 'fiche');
  await page.evaluate(() => { const j = window.__terrain.jobs.find((x) => x.id === 'wo:wo-mine'); window.__terrain.toggleTask(j.todo, j.todo.tasks[0]); });
  // Tâche cochée → le dépunch passe et le punch est auto-validé
  await page.evaluate(() => { window.__terrain.setState({ sf: { km: '' }, screen: 'stopform' }); window.__terrain.submitStop(); });
  await page.waitForTimeout(50);
  ts = await tasksDeSite(page);
  const site1 = ts.find((t) => String(t.siteId) === '1');
  assert.ok(site1 && !site1.active, 'le punch du site 1 est fermé');
  assert.ok(site1.auto && !site1.force, 'auto-validé (tâches complètes), jamais forcé');
  assert.deepEqual(errors, []);
  await page.close();
});

test('fin de journée sur un site sans tâche manquante : punch auto-validé', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  // punch libre (lieu tapé, pas de job → aucune tâche exigée)
  await page.evaluate(() => { window.__terrain.setState({ pf: { q: '', lieu: 'Dépôt matériel', siteId: null, odt: '', detail: '', km: '', src: null } }); window.__terrain.submitPunch(); });
  await page.waitForTimeout(50);
  await page.evaluate(() => { window.__terrain.setState({ sf: { km: '' } }); window.__terrain.submitStop(); });
  await page.waitForTimeout(50);
  const ts = await tasksDeSite(page);
  const t = ts.find((x) => x.lieu === 'Dépôt matériel');
  assert.ok(t && !t.active, 'punch fermé');
  assert.ok(t.auto && !t.pend, 'auto-validé, pas « à valider »');
  assert.deepEqual(errors, []);
  await page.close();
});
