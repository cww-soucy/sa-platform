'use strict';
// sa-admin — Temps · Paie : semaine de paie configurable (lundi → dimanche par défaut, ou dimanche → samedi).
// Les feuilles restent stockées par semaine du lundi ; la semaine de paie du dimanche assemble deux feuilles.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, iso, addDays, mondayOf } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const A = (page, fn, arg) => page.evaluate(fn, arg);
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const vide = () => ({ status: 'idle', tasks: [], saved: false, kmArr: '', stopFiles: [], del: [] });
const punch = (k, lieu, hrs) => ({ id: 1, k, lieu, start: '07:00', end: '08:00', hrs, active: false });

// Dimanche qui ouvre la semaine de paie en cours, et les deux feuilles (semaines du lundi) qui la couvrent
const now = new Date(); now.setHours(12, 0, 0, 0);
const DIM = addDays(now, -now.getDay());
const M0 = iso(mondayOf(DIM)), M1 = iso(addDays(DIM, 1));

function tables(regle) {
  const t = base();
  const d0 = [0, 1, 2, 3, 4, 5, 6].map(vide), d1 = [0, 1, 2, 3, 4, 5, 6].map(vide);
  d0[0].tasks.push(punch('lun-avant', 'Lundi d’avant', 8));    // lundi M0 : hors de la semaine de paie du dimanche
  d0[6].tasks.push(punch('dim', 'Piscine du dimanche', 10));   // dimanche DIM
  d1[0].tasks.push(punch('lun', 'Piscine du lundi', 35));      // lundi DIM+1
  t.feuilles_temps = [
    { id: 'kael_' + M0, uid: 'kael', emp: 'Kaël Test', week: M0, days: d0, total_h: 18, updated_at: '2026-01-01T00:00:00Z' },
    { id: 'kael_' + M1, uid: 'kael', emp: 'Kaël Test', week: M1, days: d1, total_h: 35, updated_at: '2026-01-01T00:00:00Z' },
  ];
  t.affichage_regles = regle ? [{ id: 'admin|reglage:paie', app: 'admin', cible: 'reglage:paie', masques: { debut_semaine: 0 } }] : [];
  return t;
}
const kael = (page) => A(page, () => { const a = window.__admin, e = a.weekData(a.tWk()).find((x) => x.id === 'kael'); return { wk: a.tWk(), total: e.total, supp: e.supp, nb: e.nbPunchs }; });
async function ouvrirPaie(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => { window.__admin.go('temps'); window.__admin.setState({ tempsTab: 'paie' }); });
  await page.waitForFunction(() => Array.isArray(window.__admin.ftw[window.__admin.tWk()]));
}

test('par défaut : semaine du lundi au dimanche, comme avant', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables(false) });
  await ouvrirPaie(page);
  const k = await kael(page);
  assert.equal(k.wk, iso(mondayOf(now)));
  if (k.wk === M1) assert.equal(k.total, 35); else assert.equal(k.total, 18);
  assert.deepEqual(errors, []);
  await page.close();
});

test('régler « du dimanche au samedi » : totaux, heures supp. et en-têtes suivent la nouvelle semaine', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables(false) });
  await ouvrirPaie(page);
  await page.getByRole('button', { name: 'Du dimanche au samedi' }).click();
  await toast(page, /du dimanche au samedi/);
  assert.deepEqual(db.rows('affichage_regles').find((r) => r.id === 'admin|reglage:paie').masques, { debut_semaine: 0 });
  await page.waitForFunction(() => Array.isArray(window.__admin.ftw[window.__admin.tWk()]));
  const k = await kael(page);
  assert.equal(k.wk, iso(DIM));
  assert.equal(k.total, 45, 'dimanche (feuille précédente) + lundi, sans le lundi d’avant');
  assert.equal(k.supp, 5, 'heures supplémentaires au-delà de 40 h sur la semaine de paie');
  await A(page, () => window.__admin.setState({ tempsTab: 'semaine' }));
  await page.waitForFunction((t) => [...document.querySelectorAll('th')].map((x) => x.innerText.trim()).slice(1, 3).join('|') === t, 'Dim ' + DIM.getDate() + '|Lun ' + addDays(DIM, 1).getDate());
  assert.deepEqual(errors, []);
  await page.close();
});

test('dimanche → samedi : approuver et ajouter un punch écrivent dans la bonne feuille', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: USER, tables: tables(true) });
  await ouvrirPaie(page);
  assert.equal((await kael(page)).total, 45);
  await A(page, () => window.__admin.approve('kael', window.__admin.tWk(), null));
  await toast(page, /Semaine approuvée/);
  const f = (w) => db.rows('feuilles_temps').find((r) => r.id === 'kael_' + w);
  assert.equal(f(M0).days[6].tasks[0].approuve, true, 'dimanche approuvé');
  assert.equal(f(M1).days[0].tasks[0].approuve, true, 'lundi approuvé');
  assert.ok(!f(M0).days[0].tasks[0].approuve, 'le lundi d’avant n’est pas touché');
  // nouveau punch le dimanche (1er jour de la semaine de paie) → feuille de la semaine précédente, jour 6
  await A(page, () => { const a = window.__admin; a.openDay('kael', a.tWk(), 0); a.newPunch(); a.setState({ hp: Object.assign({}, a.state.hp, { lieu: 'Ajout dimanche', start: '13:00', end: '15:00' }) }); a.savePunch(); });
  await toast(page, /Punch ajouté/);
  assert.ok(f(M0).days[6].tasks.some((t) => t.lieu === 'Ajout dimanche' && t.hrs === 2));
  assert.equal(f(M0).total_h, 20, 'total de la feuille stockée recalculé');
  await page.waitForFunction(() => { const a = window.__admin, e = Array.isArray(a.ftw[a.tWk()]) && a.weekData(a.tWk()).find((x) => x.id === 'kael'); return e && e.total === 47; });
  // impression : la semaine commence le dimanche
  const [pop] = await Promise.all([page.waitForEvent('popup'), A(page, () => window.__admin.printPaie('kael'))]);
  await pop.waitForLoadState();
  assert.match(await pop.locator('body').innerText(), /Dimanche \d+[\s\S]*Lundi \d+/);
  await pop.close();
  // Excel de la paie : nommé d'après le dimanche
  const [dl] = await Promise.all([page.waitForEvent('download'), A(page, () => window.__admin.exportPaie('kael'))]);
  assert.equal(dl.suggestedFilename(), 'SoucyAquatik_Feuilles_de_temps_' + iso(DIM) + '.xlsx');
  assert.deepEqual(errors, []);
  await page.close();
});
