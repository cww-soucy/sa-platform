'use strict';
// sa-terrain — Fiche technique, « Photo et notes » (07/12/2026, demande de Charles) :
// 1) le texte de la note ne s'efface plus pendant la frappe (resynchro de chaque minute, autre rafraîchissement)
//    et il est gardé sur le téléphone même si l'app se ferme ;
// 2) prendre une photo OU l'importer de la galerie ; 3) aperçu des photos ; 4) plusieurs photos (4 au plus).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const { startServer, openApp, launch, iso, addDays } = require('./harness');
const { base } = require('./fixtures');

const TECH = { id: 'kael', prenom: 'Kaël', nom: 'Test', role: 'technicien', dept: 'Terrain', tel: '', email: '' };
let browser, srv;
before(async () => { browser = await launch(); srv = await startServer(); });
after(async () => { await browser.close(); srv.close(); });

/* PNG uni 40×30 de la couleur donnée */
function png(r, g, b) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const W = 40, H = 30, ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const img = (n, c) => ({ name: n + '.png', mimeType: 'image/png', buffer: png(...c) });
async function ouvrirFiche(page) {
  await page.evaluate(() => window.__terrain.open('wo:wo-mine'));
  await page.waitForFunction(() => window.__terrain.vals().cur.sid);
  await page.evaluate(() => { const t = window.__terrain; t.setStep(t.vals().cur.sid, 'resume'); });
}

test('note de la fiche : pas effacée par la resynchro pendant la frappe, retrouvée après fermeture de l’app', async () => {
  const { page, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: base() });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await ouvrirFiche(page);
  const note = page.getByLabel('Note de la fiche');
  await note.click();
  await page.keyboard.type('Le client s’occupe de vider');
  // la resynchro de chaque minute (et tout autre rafraîchissement) redessine la fiche pendant la frappe
  await page.evaluate(() => window.__terrain.update());
  await page.keyboard.type(' et remplir');
  await page.evaluate(() => { window.__terrain.flash('Synchronisé'); window.__terrain.update(); });
  assert.equal(await note.inputValue(), 'Le client s’occupe de vider et remplir');
  assert.equal(await page.evaluate(() => { const t = window.__terrain; return t.state.notes[t.vals().cur.sid]; }), 'Le client s’occupe de vider et remplir', 'gardée à chaque frappe');
  // l'app est fermée sans faire exprès (sans quitter le champ) : la note revient à la réouverture
  await page.waitForTimeout(150);
  await page.reload();
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await ouvrirFiche(page);
  assert.equal(await page.getByLabel('Note de la fiche').inputValue(), 'Le client s’occupe de vider et remplir');
  assert.deepEqual(errors, []);
  await page.close();
});

test('photos de la fiche : prendre ou importer (galerie, plusieurs), aperçu, retirer, envoi de toutes les photos', async () => {
  const { page, db, errors } = await openApp(browser, srv.url, { app: 'terrain', user: TECH, tables: base() });
  await page.waitForFunction(() => window.__terrain && window.__terrain.syncAt);
  await ouvrirFiche(page);
  const sid = await page.evaluate(() => window.__terrain.vals().cur.sid);
  // Prendre une photo : l'appareil photo est demandé
  let fc = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Prendre une photo' }).click();
  let ch = await fc;
  assert.equal(await page.locator('#photoInput').getAttribute('capture'), 'environment');
  assert.equal(ch.isMultiple(), true, 'plusieurs photos acceptées');
  await ch.setFiles([img('a', [200, 0, 0])]);
  await page.getByRole('img', { name: 'Photo 1 de la fiche' }).waitFor();
  // Importer de la galerie : sans appareil photo forcé, plusieurs à la fois
  fc = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importer une photo de la galerie' }).click();
  ch = await fc;
  assert.equal(await page.locator('#photoInput').getAttribute('capture'), null, 'galerie : pas d’appareil photo forcé');
  await ch.setFiles([img('b', [0, 200, 0]), img('c', [0, 0, 200])]);
  await page.getByRole('img', { name: 'Photo 3 de la fiche' }).waitFor();
  assert.match(await page.evaluate(() => window.__terrain.vals().photoSub), /^3 photos · jusqu’à 4/);
  // les photos sont réduites en JPEG avant d'être gardées
  const ph = await page.evaluate((k) => window.__terrain.state.photoData[k], sid);
  assert.equal(ph.length, 3);
  assert.ok(ph.every((x) => x.startsWith('data:image/jpeg')));
  // Retirer : une confirmation évite de perdre une photo par erreur
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: 'Retirer la photo 2' }).click();
  assert.equal(await page.locator('img[alt$="de la fiche"]').count(), 3, 'annulé : rien de retiré');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Retirer la photo 2' }).click();
  await page.waitForFunction(() => document.querySelectorAll('img[alt$="de la fiche"]').length === 2);
  // Maximum 4 : les boutons se désactivent
  fc = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importer une photo de la galerie' }).click();
  await (await fc).setFiles([img('d', [9, 9, 9]), img('e', [50, 50, 50]), img('f', [90, 90, 90])]);
  await page.getByRole('img', { name: 'Photo 4 de la fiche' }).waitFor();
  assert.equal(await page.locator('img[alt$="de la fiche"]').count(), 4, 'la 5e photo est ignorée');
  assert.equal(await page.getByRole('button', { name: 'Importer une photo de la galerie' }).isDisabled(), true);
  // Envoi : 1re photo dans « photo », les autres dans points._fiche.photos (sans migration)
  await page.evaluate(() => { const t = window.__terrain, k = t.vals().cur.sid; const o = {}; o[k] = 'Bassin fermé'; t.setState({ notes: Object.assign({}, t.state.notes, o) }); });
  await page.evaluate(() => { const t = window.__terrain; t.setStep(t.vals().cur.sid, 'resume'); t.vals().validate(); });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('sa_terrain_queue') || '[]').length === 0);
  const r = db.rows('releves').find((x) => x.id !== 'r1');
  assert.ok(r, 'fiche envoyée');
  assert.ok(r.photo.startsWith('data:image/jpeg'));
  assert.equal(r.points._fiche.photos.length, 3);
  assert.ok(r.points._fiche.photos.every((x) => x.startsWith('data:image/jpeg')));
  assert.deepEqual(errors, []);
  await page.close();
});

test('sa-admin : la visite montre toutes les photos de la fiche', async () => {
  const PH = 'data:image/png;base64,iVBORw0KGgo=', P2 = 'data:image/jpeg;base64,DEUX', P3 = 'data:image/jpeg;base64,TROIS';
  const t = base();
  t.releves.push({ id: 'rph', site_id: 1, site_nom: 'Piscine Alpha', tech: 'kael', tech_nom: 'Kaël Test', date: iso(addDays(new Date(), -1)), heure: '10:00', type_code: 'GEN',
    vals: { ph: 7.4 }, touched: { ph: 1 }, statut: 'publiee', publiee_le: new Date().toISOString(), updated_at: '2026-12-07T10:00:00Z', photo: PH, points: { _fiche: { photos: [P2, P3] } } });
  const { page, errors } = await openApp(browser, srv.url, { app: 'admin', user: { id: 'cwweil', prenom: 'Bureau', nom: 'SA', role: 'admin' }, tables: t });
  await page.waitForFunction(() => window.__admin && window.__admin.D);
  await page.evaluate(() => window.__admin.go('inspections', { inspSite: '1', inspView: 'visite', inspVisite: 'rph' }));
  await page.waitForFunction(() => { const v = window.__admin.vals().iq.v; return v && v.photos && v.photos.length === 3; });
  assert.deepEqual(await page.evaluate(() => window.__admin.vals().iq.v.photos.map((p) => p.leg)), ['Vue d’ensemble', 'Photo 2 de la fiche', 'Photo 3 de la fiche']);
  assert.deepEqual(errors, []);
  await page.close();
});
