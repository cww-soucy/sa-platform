'use strict';
// sa-admin — Planning équipe : la semaine affiche lundi → dimanche (7 jours) par défaut ; réglage commun « Lun → ven ».
// Indépendant de la semaine de paie (Temps · Paie) : le planning reste la vraie semaine du lundi.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, addDays, mondayOf } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const mon = mondayOf(new Date()), sam = addDays(mon, 5);
function tables() {
  const t = base();
  t.workorders.push({ id: 'wo-sam', client: 'Spa du samedi', site: '3 rue C', type: 'entretien', priorite: 'normal', status: 'ouvert', date: iso(sam), assigne: 'kael', descr: 'Samedi', groupe_id: null });
  t.affichage_regles = [{ id: 'admin|reglage:paie', app: 'admin', cible: 'reglage:paie', masques: { debut_semaine: 0 } }];
  return t;
}
const entetes = (page) => page.evaluate(() => [...document.querySelectorAll('[data-plan-grille] > div')].slice(1, 8).map((x) => x.innerText.trim()));

test('planning : lundi → dimanche par défaut, travail du samedi visible, puis réglage Lun → ven', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables() });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => { window.__admin.setState({ portail: false }); window.__admin.go('planning'); });
  await page.getByText('Spa du samedi').waitFor();
  const h = await entetes(page);
  assert.equal(h[0], 'Lun ' + mon.getDate(), 'commence le lundi même avec la paie du dimanche au samedi');
  assert.equal(h[6], 'Dim ' + addDays(mon, 6).getDate());
  await page.getByRole('button', { name: 'Lun → ven' }).click();
  await page.waitForFunction(() => /du lundi au vendredi/.test(window.__admin.state.toast || ''));
  assert.deepEqual(db.rows('affichage_regles').find((r) => r.id === 'admin|reglage:planning').masques, { jours: 5 });
  await page.getByText('Spa du samedi').waitFor({ state: 'detached' });
  assert.equal((await page.evaluate(() => window.__admin.vals().pGrid)), '180px repeat(5,minmax(150px,1fr))');
  assert.deepEqual(errors, []);
  await page.close();
});
