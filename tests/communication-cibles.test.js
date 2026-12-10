'use strict';
// Communication ciblée (2026-12-10) : une annonce (ou infolettre, procédure…) envoyée à une personne, à plusieurs,
// ou à un groupe (rôle, département) — sa-terrain ne la montre qu'à ses destinataires ; la lecture se compte parmi eux.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch } = require('./harness');
const { base } = require('./fixtures');
const SCHEMA = require('./schema.json');

const ADMIN = { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' };
const KAEL = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
const AUTRE = { id: 'kael2', prenom: 'Autre', nom: 'Tech', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

const A = (page, fn, arg) => page.evaluate(fn, arg);
const toast = (page, re) => page.waitForFunction((s) => new RegExp(s).test(window.__admin.state.toast || ''), re.source);
const dlg = (page) => page.locator('.dialog');
const field = (page, label) => dlg(page).locator('.field').filter({ has: page.locator('label', { hasText: new RegExp('^' + label + '$') }) }).locator('input,select,textarea').first();

function tables() {
  const t = base();
  t.communications = [];
  t.communication_lectures = [];
  t.comptes_publics.push({ id: 'sup1', prenom: 'Sophie', nom: 'Sup', role: 'superviseur', dept: 'Spa', tel: '' });
  t.comptes.push({ id: 'sup1', prenom: 'Sophie', nom: 'Sup', dept: 'Spa', email: 'sophie@x.ca', tel: '', role: 'superviseur', droits: {}, statut: 'actif', saisonnier: false });
  return t;
}
async function open(page) {
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await A(page, () => window.__admin.go('communication'));
  await page.getByRole('button', { name: '+ Annonce aux techniciens' }).waitFor();
}

test('sa-admin : annonce à une personne choisie, puis à un groupe — destinataires enregistrés, lecture comptée parmi eux', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
  await open(page);
  await page.getByRole('button', { name: '+ Annonce aux techniciens' }).click();
  await field(page, 'Titre').fill('Rencontre demain 7 h');
  await field(page, 'Contenu').fill('Passe au bureau avant ta tournée.');
  await dlg(page).getByText(/Tout le personnel de terrain le verra dans sa-terrain \(3 personnes\)/).waitFor();
  await dlg(page).getByRole('button', { name: 'Personnes choisies' }).click();
  // aucune personne cochée : refus
  await dlg(page).getByRole('button', { name: 'Publier à l’équipe' }).click();
  await toast(page, /Choisissez au moins une personne/);
  await dlg(page).getByLabel('Chercher une personne').fill('kael');
  assert.equal(await dlg(page).getByRole('checkbox', { name: /Sophie Sup/ }).count(), 0, 'la recherche filtre la liste');
  await dlg(page).getByRole('checkbox', { name: /Kaël Test/ }).check();
  await dlg(page).getByText(/1 personne le verra dans sa-terrain : Kaël Test\./).waitFor();
  await dlg(page).getByRole('button', { name: 'Publier à l’équipe' }).click();
  await toast(page, /Communication publiée/);
  const c = db.rows('communications').find((x) => x.titre === 'Rencontre demain 7 h');
  assert.equal(c.type, 'annonce');
  assert.deepEqual(c.cibles, { mode: 'personnes', uids: ['kael'] });
  assert.equal(c.destinataires, 'Kaël Test');
  await page.getByRole('row', { name: /Rencontre demain 7 h.*Interne · Kaël Test.*Lu 0 \/ 1/ }).waitFor();

  // groupe : les superviseurs + le département Terrain
  await page.getByRole('button', { name: '+ Annonce aux techniciens' }).click();
  await field(page, 'Titre').fill('Nouveaux gants');
  await field(page, 'Contenu').fill('Disponibles à l’entrepôt.');
  await dlg(page).getByRole('button', { name: /Par groupe/ }).click();
  await dlg(page).getByRole('checkbox', { name: 'Superviseurs' }).check();
  await dlg(page).getByText(/1 personne le verra dans sa-terrain : Sophie Sup\./).waitFor();
  await dlg(page).getByRole('checkbox', { name: 'Département : Terrain' }).check();
  await dlg(page).getByText(/3 personnes le verront/).waitFor();
  await dlg(page).getByRole('button', { name: 'Publier à l’équipe' }).click();
  await toast(page, /Communication publiée/);
  const g = db.rows('communications').find((x) => x.titre === 'Nouveaux gants');
  assert.deepEqual(g.cibles, { mode: 'groupes', roles: ['superviseur'], depts: ['Terrain'] });

  // repassée à « Toute l'équipe » : cibles remise à null
  await page.getByRole('row', { name: /Nouveaux gants/ }).getByRole('button', { name: 'Ouvrir' }).click();
  await dlg(page).getByRole('button', { name: 'Toute l’équipe' }).click();
  await dlg(page).getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await toast(page, /Communication publiée/);
  assert.equal(db.rows('communications').find((x) => x.titre === 'Nouveaux gants').cibles, null);
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : base pas encore à jour — envoi ciblé refusé avec une explication, « Toute l’équipe » fonctionne', async () => {
  const i = SCHEMA.communications.indexOf('cibles');
  SCHEMA.communications.splice(i, 1);
  try {
    const { page, db } = await openApp(browser, srv.url, { app: 'admin', user: ADMIN, tables: tables() });
    await open(page);
    await page.getByRole('button', { name: '+ Annonce aux techniciens' }).click();
    await field(page, 'Titre').fill('Message ciblé');
    await field(page, 'Contenu').fill('…');
    await dlg(page).getByRole('button', { name: 'Personnes choisies' }).click();
    await dlg(page).getByRole('checkbox', { name: /Kaël Test/ }).check();
    await dlg(page).getByRole('button', { name: 'Publier à l’équipe' }).click();
    await toast(page, /Envoi ciblé pas encore activé/);
    assert.equal(db.rows('communications').length, 0);
    await dlg(page).getByRole('button', { name: 'Toute l’équipe' }).click();
    await dlg(page).getByRole('button', { name: 'Publier à l’équipe' }).click();
    await toast(page, /Communication publiée/);
    assert.equal(db.rows('communications')[0].destinataires, 'Toute l’équipe');
    await page.close();
  } finally { SCHEMA.communications.splice(i, 0, 'cibles'); }
});

function terrainTables() {
  const t = base();
  const c = (o) => Object.assign({ portee: 'interne', statut: 'publie', sections: [], version: 1, confirmation: false, epingle: false, auteur_nom: 'Bureau SA', resume: '', contenu: '…', date_pub: '2026-12-09' }, o);
  t.communications = [
    c({ id: 'a1', type: 'annonce', titre: 'Pour tout le monde', cibles: null }),
    c({ id: 'a2', type: 'annonce', titre: 'Pour Kaël seulement', cibles: { mode: 'personnes', uids: ['kael'] } }),
    c({ id: 'a3', type: 'annonce', titre: 'Pour les superviseurs', cibles: { mode: 'groupes', roles: ['superviseur'], depts: [] } }),
    c({ id: 'a4', type: 'infolettre', titre: 'Infolettre Terrain', cibles: { mode: 'groupes', roles: [], depts: ['Terrain'] }, sections: [{ titre: 'Mot', texte: 'Salut' }] }),
  ];
  t.communication_lectures = [];
  return t;
}
async function titresTerrain(user) {
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user, tables: terrainTables() });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt && window.__terrain.comm);
  const t = await page.evaluate(() => window.__terrain.vals().commList.map((c) => c.titre).sort());
  const banner = await page.evaluate(() => window.__terrain.vals().commBanner);
  await page.close();
  return { t, banner, errors };
}

test('sa-terrain : chaque technicien ne voit que les communications qui lui sont destinées', async () => {
  const k = await titresTerrain(KAEL);
  assert.deepEqual(k.t, ['Infolettre Terrain', 'Pour Kaël seulement', 'Pour tout le monde']);
  assert.equal(k.banner, '3 communications à lire');
  assert.deepEqual(k.errors, []);
  const a = await titresTerrain(AUTRE);
  assert.deepEqual(a.t, ['Infolettre Terrain', 'Pour tout le monde']);
  const s = await titresTerrain({ id: 'sup1', prenom: 'Sophie', nom: 'Sup', role: 'superviseur', dept: 'Spa', tel: '', email: '' });
  assert.deepEqual(s.t, ['Pour les superviseurs', 'Pour tout le monde']);
});
