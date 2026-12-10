'use strict';
// Modules ajoutés à sa-terrain : correction de punch, photo de demande, logistique, hivernage.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, openApp, launch, dayIdx } = require('./harness');
const { base } = require('./fixtures');

const USER = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
// Petite image PNG valide (20×20) pour simuler l'appareil photo
const IMG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAIAAAAC64paAAAAKklEQVR4nGP8z4AfMBGQHlUwqmBUwaiCUQWjCkYVjCoYVTCqYFTBqAIGAAC0BAHt2UoTZQAAAABJRU5ErkJggg==', 'base64');

let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

async function ready(page) { await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt); await page.waitForTimeout(100); }
const T = (page, fn, arg) => page.evaluate(fn, arg);
const noQueue = (page) => page.waitForFunction(() => !window.__terrain._pend && !JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length && !window.__terrain.ops().length);
const text = (page) => page.locator('#app').innerText();

test('punch : corriger l’heure de fin depuis le téléphone (protocole SA Platform, soumis au superviseur)', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  assert.match(await text(page), /Corriger un punch/);
  await page.locator('input[type=time]').nth(1).fill('09:00');
  await page.getByLabel('Motif').fill('Oublié de dépuncher');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await noQueue(page);
  const t = db.rows('feuilles_temps')[0].days[dayIdx()].tasks[0];
  assert.equal(t.end, '09:00');
  assert.equal(t.hrs, 2);
  assert.equal(t.pendingReason, 'correction_employe', 'la correction doit remonter au superviseur');
  assert.ok(t.k && t.k0 === '07:00|Entrepôt' && t.mod > 0, 'identité stable + horodatage de modification');
  assert.deepEqual(errors, []);
  await page.close();
});

test('punch : suppression en deux temps, avec pierre tombale pour la synchro de SA Platform', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.go('temps'));
  await page.getByRole('button', { name: /07:00 → 08:00/ }).click();
  await page.getByLabel('Motif').fill('Punch en double');
  await page.getByRole('button', { name: 'Supprimer ce punch' }).click();
  assert.equal(db.writes('feuilles_temps').length, 0, 'la première touche demande seulement confirmation');
  await page.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await noQueue(page);
  const d = db.rows('feuilles_temps')[0].days[dayIdx()];
  assert.equal(d.tasks.length, 0);
  assert.equal(d.del.length, 1);
  assert.equal(d.del[0].sig, '07:00|Entrepôt');
  await page.close();
});

test('punch : heure invalide refusée, rien n’est envoyé', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => { const t = window.__terrain; t.openPunchEdit(0, { start: '07:00', lieu: 'X', end: '08:00' }); t.setState({ pe: Object.assign({}, t.state.pe, { start: '7h' }) }); t.savePunchEdit(); });
  assert.match(await T(page, () => window.__terrain.state.toast), /Heure de début invalide/);
  assert.equal(db.writes('feuilles_temps').length, 0);
  await page.close();
});

test('demande : photo jointe envoyée avec la demande', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => { window.__terrain.go('demandes'); window.__terrain.vals().demTypes[0].go(); });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Joindre une photo' }).click()]);
  await chooser.setFiles({ name: 'photo.png', mimeType: 'image/png', buffer: IMG });
  await page.getByRole('button', { name: /Photo jointe/ }).waitFor();
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await noQueue(page);
  const d = db.rows('demandes').find((x) => x.tech === 'kael' && x.id !== 'd1');
  assert.match(d.photo, /^data:image\/jpeg;base64,/);
  await page.close();
});

test('logistique : sortie d’inventaire enregistrée au format de SA Platform', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.vals().goLog());
  await page.waitForFunction(() => window.__terrain.inv.length === 3);
  await page.getByRole('button', { name: 'Plus' }).first().click();
  await page.getByRole('button', { name: 'Plus' }).first().click();
  assert.match(await text(page), /En stock : 10 bidon/);
  await page.getByRole('button', { name: /Enregistrer la sortie · 1 article/ }).click();
  await noQueue(page);
  const s = db.rows('sorties_inventaire')[0];
  assert.ok(s, 'sortie reçue par le serveur (colonnes valides)');
  assert.equal(s.status, 'envoye');
  assert.equal(s.no_employe, 'kael');
  assert.deepEqual(s.lignes.map((l) => [l.desc, l.qteSortie]), [['Chlore liquide 20 L', '2']]);
  assert.deepEqual(errors, []);
  await page.close();
});

async function sign(page) {
  const c = page.locator('canvas');
  const b = await c.boundingBox();
  await page.mouse.move(b.x + 30, b.y + 60); await page.mouse.down();
  await page.mouse.move(b.x + 90, b.y + 90, { steps: 5 }); await page.mouse.move(b.x + 160, b.y + 50, { steps: 5 });
  await page.mouse.up();
}

test('logistique : bon en attente signé par le client → marqué livré sans écraser le reste du bon', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => { window.__terrain.vals().goLog(); window.__terrain.setState({ logTab: 'bon' }); });
  await page.waitForFunction(() => window.__terrain.bons.length === 1);
  assert.match(await text(page), /SA-20260928-111 · Piscine Beta/);
  assert.doesNotMatch(await text(page), /SA-20260901-222/, 'un bon déjà livré n’est pas proposé');
  await page.getByRole('button', { name: /SA-20260928-111/ }).click();
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  assert.match(await T(page, () => window.__terrain.state.toast), /nom du signataire/);
  await page.getByPlaceholder('Ex. responsable de la piscine').fill('Julie Côté');
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  assert.match(await T(page, () => window.__terrain.state.toast), /Faites signer/);
  await sign(page);
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  await page.getByText(/Signé par Julie Côté à \d\d:\d\d — bon marqué livré/).waitFor();
  await noQueue(page);
  const w = db.writes('bons_livraison')[0];
  assert.equal(w.method, 'PATCH', 'mise à jour partielle, jamais la ligne entière');
  assert.match(w.query, /id=eq\.bl-a/);
  const b = db.rows('bons_livraison').find((x) => x.id === 'bl-a');
  assert.equal(b.status, 'livre');
  assert.equal(b.livre_par_nom, 'Kaël Test');
  assert.equal(b.created_by, 'cwweil', 'champs du bureau intacts');
  assert.equal(b.photos[0].name, 'Signature — Julie Côté');
  assert.match(b.photos[0].data, /^data:image\/jpeg/);
  assert.deepEqual(errors, []);
  await page.close();
});

// Correctif 24/11 : le bureau avait « Marqué livré » le bon pendant que le client signait → la signature était ignorée.
test('logistique : bon déjà marqué livré par le bureau → la signature du client est quand même ajoutée au bon', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => { window.__terrain.vals().goLog(); window.__terrain.setState({ logTab: 'bon' }); });
  await page.waitForFunction(() => window.__terrain.bons.length === 1);
  await page.getByRole('button', { name: /SA-20260928-111/ }).click();
  // pendant ce temps, le bureau marque le bon livré et ajoute une photo
  Object.assign(db.rows('bons_livraison').find((x) => x.id === 'bl-a'), { status: 'livre', livre_by: 'cwweil', livre_par_nom: 'Bureau SA', livre_at: '2026-11-23T13:43:35Z',
    photos: [{ name: 'Photo du bureau', data: 'data:image/jpeg;base64,AAA' }] });
  await page.getByPlaceholder('Ex. responsable de la piscine').fill('Julie Côté');
  await sign(page);
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  await noQueue(page);
  const b = db.rows('bons_livraison').find((x) => x.id === 'bl-a');
  assert.deepEqual(b.photos.map((p) => p.name), ['Photo du bureau', 'Signature — Julie Côté'], 'signature ajoutée, photo du bureau gardée');
  assert.match(b.photos[1].data, /^data:image\/jpeg/);
  assert.equal(b.livre_par_nom, 'Bureau SA', 'livraison déjà enregistrée par le bureau : inchangée');
  assert.deepEqual(errors, []);
  await page.close();
});

// 24/11 : la signature avait été écrasée au serveur (bon réécrit au bureau) ; le téléphone la garde, on la remet sur le bon.
test('profil : récupérer une signature gardée sur le téléphone et la remettre sur le bon', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  const data = await T(page, () => new Promise((ok) => { const c = document.createElement('canvas'); c.width = 300; c.height = 120; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 120); g.beginPath(); for (let i = 0; i < 60; i++) g.lineTo(i * 5, 60 + Math.sin(i) * 40); g.stroke();
    const v = c.toDataURL('image/jpeg', 0.7), r = indexedDB.open('sa_terrain_photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onsuccess = () => { const t = r.result.transaction('p', 'readwrite'); t.objectStore('p').put({ v, t: Date.now() - 864e5 }, 'psig1'); t.oncomplete = () => ok(v); }; }));
  await T(page, () => window.__terrain.go('profil'));
  await page.getByRole('button', { name: 'Récupérer une signature' }).click();
  await page.getByRole('button', { name: /^Image du / }).click();
  await page.getByRole('button', { name: /SA-20260901-222 · Ancien client/ }).click();
  await page.locator('.field').filter({ hasText: 'Nom du signataire' }).locator('input').fill('Julie Côté');
  await page.getByRole('button', { name: 'Remettre la signature sur le bon' }).click();
  await page.waitForFunction(() => /Signature remise sur le bon SA-20260901-222/.test(window.__terrain.state.toast || ''));
  const b = db.rows('bons_livraison').find((x) => x.id === 'bl-b');
  assert.equal(b.photos.length, 1);
  assert.equal(b.photos[0].name, 'Signature — Julie Côté');
  assert.equal(b.photos[0].data, data);
  assert.equal(b.status, 'livre', 'rien d’autre ne change');
  assert.deepEqual(errors, []);
  await page.close();
});

test('logistique : nouveau bon créé à partir de la sortie, signé et livré', async () => {
  const { page, db } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.vals().goLog());
  await page.waitForFunction(() => window.__terrain.inv.length === 3);
  await page.getByRole('button', { name: 'Plus' }).nth(2).click();
  await page.getByRole('button', { name: /Enregistrer la sortie/ }).click();
  await T(page, () => window.__terrain.setState({ logTab: 'bon' }));
  await page.getByRole('button', { name: /Nouveau bon depuis la sortie · 1 article/ }).click();
  assert.match(await text(page), /Joint torique 2 po\s*1 u/);
  await page.getByPlaceholder('Ex. responsable de la piscine').fill('Marc Roy');
  await sign(page);
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  await noQueue(page);
  const b = db.rows('bons_livraison').find((x) => x.id !== 'bl-a' && x.id !== 'bl-b');
  assert.ok(b, 'bon créé (colonnes valides)');
  assert.equal(b.status, 'livre');
  assert.equal(b.technicien, 'Kaël Test');
  assert.match(b.no_bon, /^SA-\d{8}-\d{3}$/);
  assert.deepEqual(b.items_liv.map((i) => [i.item, i.qteLivree]), [['Joint torique 2 po', '1']]);
  await page.close();
});

test('logistique : sortie enregistrée → proposition immédiate du bon de livraison, courriel à l’entrepôt par la file d’attente', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  db.fnReply['logistique-courriel'] = { body: { ok: true, a: ['entrepot@soucyaquatik.com'] } };
  await ready(page);
  await page.getByText('1 bon à livrer').waitFor(); // tuile Logistique de l'accueil
  await T(page, () => window.__terrain.vals().goLog());
  await page.waitForFunction(() => window.__terrain.inv.length === 3);
  await page.getByRole('button', { name: 'Plus' }).first().click();
  await page.getByPlaceholder('N° d’ODT').fill('ODT-4512');
  await page.getByPlaceholder('Ex. ENT, camion').fill('CWW');
  await page.getByRole('button', { name: /Enregistrer la sortie · 1 article/ }).click();
  await page.getByText(/Sortie SA-INV-\d{8}-\d{3} enregistrée · 1 article\(s\)/).waitFor();
  await noQueue(page);
  const s = db.rows('sorties_inventaire')[0];
  assert.deepEqual(s.lignes.map((l) => [l.desc, l.odt, l.loc]), [['Chlore liquide 20 L', 'ODT-4512', 'CWW']], 'ODT et emplacement dans les lignes (colonnes valides)');
  assert.deepEqual(db.fns.map((f) => [f.fn, f.body, f.jeton]), [['logistique-courriel', { evenement: 'sortie', id: s.id }, true]], 'après la sortie, avec le jeton de session');
  await page.getByRole('button', { name: 'Passer au bon de livraison' }).click();
  assert.match(await text(page), /Chlore liquide 20 L\s*1 bidon/);
  await page.getByPlaceholder('Ex. responsable de la piscine').fill('Marc Roy');
  await sign(page);
  await page.getByRole('button', { name: 'Confirmer la signature' }).click();
  await noQueue(page);
  const b = db.rows('bons_livraison').find((x) => x.id !== 'bl-a' && x.id !== 'bl-b');
  assert.equal(b.no_bon, s.no_bon.replace('SA-INV-', 'SA-'), 'même numéro que la sortie : le bureau relie les deux');
  assert.equal(b.status, 'livre');
  assert.deepEqual(db.fns.map((f) => f.body.evenement), ['sortie', 'livraison']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('logistique : « Plus tard » garde le bon proposé ; livraison validée sans signature (deux touches)', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.vals().goLog());
  await page.waitForFunction(() => window.__terrain.inv.length === 3);
  await page.getByRole('button', { name: 'Plus' }).nth(2).click();
  await page.getByRole('button', { name: /Enregistrer la sortie/ }).click();
  await page.getByRole('button', { name: 'Plus tard' }).click();
  assert.doesNotMatch(await text(page), /Passer au bon de livraison/);
  await T(page, () => window.__terrain.setState({ logTab: 'bon' }));
  await page.getByRole('button', { name: /SA-20260928-111/ }).click();
  await page.getByRole('button', { name: 'Valider sans signature' }).click();
  assert.equal(db.writes('bons_livraison').length, 0, 'première touche : confirmation demandée');
  await page.getByRole('button', { name: 'Confirmer : livré sans signature' }).click();
  await page.getByText(/Livraison validée à \d\d:\d\d, sans signature — bon marqué livré/).waitFor();
  await noQueue(page);
  const w = db.writes('bons_livraison')[0];
  assert.equal(w.method, 'PATCH');
  assert.match(w.query, /status=neq\.livre/);
  const b = db.rows('bons_livraison').find((x) => x.id === 'bl-a');
  assert.equal(b.status, 'livre');
  assert.equal(b.livre_par_nom, 'Kaël Test');
  assert.deepEqual(b.photos, [], 'aucune signature');
  // fonction non déployée (404) : l'appel est retiré de la file, rien n'est bloqué
  assert.deepEqual(db.fns.map((f) => f.body.evenement), ['sortie', 'livraison']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('hivernage : liste réelle des sites, liste de contrôle « Hivernement » envoyée au bureau', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: base() });
  await ready(page);
  await T(page, () => window.__terrain.vals().goHiv());
  await page.waitForFunction(() => Object.keys(window.__terrain.hivRep).length === 1);
  const v = await T(page, () => { const x = window.__terrain.vals(); return { done: x.hivDoneCount, tot: x.hivTotalSites, list: x.hivList.map((h) => h.nom) }; });
  // site 1 = piscine intérieure (MI) exclue, site 3 fusionné exclu, site 2 déjà fait cette année
  assert.deepEqual(v, { done: 1, tot: 2, list: ['Piscine Alpha Sud'] });
  await page.evaluate(() => localStorage.setItem('sa_hiv_vue', JSON.stringify({ mode: 'detail', texte: 'complet', ordre: 'toutes' }))); // affichage détaillé (le défaut est allégé)
  await page.getByRole('button', { name: /Piscine Alpha Sud/ }).click();
  assert.match(await text(page), /0 cases sur 58/);
  await page.getByRole('button', { name: /^1\. Vidanger le bassin au complet/ }).click();
  await page.getByRole('button', { name: /^7\. Installer les bouchons expansibles/ }).click();
  await page.getByRole('button', { name: 'Tout cocher' }).first().click();
  await page.locator('.field').filter({ hasText: 'Température' }).locator('input').fill('6 °C');
  await page.getByRole('button', { name: /Ajouter un employé/ }).click();
  await page.getByLabel('Employé (nom)').fill('Jean Recrue');
  await page.getByRole('button', { name: 'Démonstration réussie' }).click();
  await page.getByPlaceholder('Bris, pièces à commander, remarques').fill('Skimmer fissuré');
  assert.match(await text(page), /9 cases sur 60/);
  await page.getByRole('button', { name: 'Envoyer au bureau' }).click();
  await noQueue(page);
  const r = db.rows('rapports_hivernage').find((x) => x.id !== 'hv-old');
  assert.ok(r, 'rapport reçu (colonnes valides)');
  assert.equal(r.site_nom, 'Piscine Alpha Sud');
  assert.equal(r.site_id, '4');
  assert.equal(r.status, 'brouillon');
  assert.equal(r.technicien, 'Kaël Test');
  assert.equal(r.callout, 'Skimmer fissuré');
  const h = r.sections[0].hivernement;
  assert.equal(h.info.temperature, '6 °C');
  assert.equal(h.c['p1-0'], true);
  assert.equal(h.c['p3-2'], true);
  assert.deepEqual(h.employes, [{ nom: 'Jean Recrue', formation: false, demo: true }]);
  assert.equal(r.sections[0].tag, 'urgent', 'étapes critiques non cochées');
  assert.ok(r.sections.some((x) => x.title === '3. Phase 1 — Vidange' && x.items[0].startsWith('✔ ')), 'lisible par SA Platform');
  await page.waitForFunction(() => window.__terrain.vals().hivDoneCount === 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('hivernage : le bureau et l’entrepôt (sites internes) ne sont ni listés ni comptés', async () => {
  const t = base();
  t.sites.push({ id: 9, nom: 'Soucy Aquatik - Entrepôt', addr: '925 av Newton', notes: '', type: 'autre' });
  t.sites.push({ id: 10, nom: 'Bureau administratif', addr: '', notes: '', type: 'interne' });
  t.contrats.push({ site_id: 9, type_code: 'GEN', code: null });
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: USER, tables: t });
  await ready(page);
  await T(page, () => window.__terrain.vals().goHiv());
  await page.waitForFunction(() => Object.keys(window.__terrain.hivRep).length === 1);
  const v = await T(page, () => { const x = window.__terrain.vals(); return { done: x.hivDoneCount, tot: x.hivTotalSites, list: x.hivList.map((h) => h.nom) }; });
  assert.deepEqual(v, { done: 1, tot: 2, list: ['Piscine Alpha Sud'] }, 'même compte que sans les sites internes');
  assert.doesNotMatch(await text(page), /Entrepôt|Bureau administratif/);
  assert.deepEqual(errors, []);
  await page.close();
});
