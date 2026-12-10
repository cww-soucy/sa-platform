import re,json,sys
import os
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);OUT=os.path.join(SRC,'build')
M=open(os.path.join(OUT,'app_markup.txt'),encoding='utf-8').read()
M=M.replace('</x-import>','').rstrip()
def rep(old,new,cnt=None,regex=False):
    global M
    n=len(re.findall(old,M)) if regex else M.count(old)
    if n==0: print('!! introuvable:',old[:70]); return
    if cnt and n!=cnt: print('?? occurrences',n,'≠',cnt,':',old[:60])
    M=re.sub(old,new,M) if regex else M.replace(old,new)
# 1) attributs de maquette
M=re.sub(r'\s+hint-[a-z-]+="[^"]*"','',M)
# 2) hover / active -> règles CSS
css=[];n=[0]
def sty(m):
    kind=m.group(1); decl=m.group(2)
    n[0]+=1; i=n[0]
    ds=';'.join((d.strip()+' !important') for d in decl.split(';') if d.strip())
    css.append('[data-%s="%d"]:%s{%s}'%('hv' if kind=='hover' else 'ac',i,kind if kind=='hover' else 'active',ds))
    return ' data-%s="%d"'%('hv' if kind=='hover' else 'ac',i)
M=re.sub(r'\s+style-(hover|active)="([^"]*)"',sty,M)
# 3) cadre iPhone -> plein écran
rep('<div style="height:54px;flex:none"></div>','<div style="height:max(env(safe-area-inset-top),8px);flex:none"></div>',1)
# 4) libellés de démonstration -> données réelles
rep('Hors-ligne prêt · synchro 09:42','{{ syncLbl }}',1)
# Logo Soucy Aquatik (le même que SA Platform), intégré au fichier
import base64
LOGO='data:image/png;base64,'+base64.b64encode(open(os.path.join(SRC,'design','logo-soucy-aquatik.png'),'rb').read()).decode()
rep('<div style="width:46px;height:46px;background:#004987;color:#ffffff;display:flex;align-items:flex-end;padding:5px;box-sizing:border-box;font:600 11px/0.95 var(--font-heading);letter-spacing:0.01em">Soucy<br>Aquatik</div>','<img src="'+LOGO+'" alt="Soucy Aquatik" style="width:46px;height:46px;flex:none;display:block">',1)
# Fiche : choix du bassin quand le site en a plusieurs (bassins déclarés dans la fiche du site)
# Fiche validée : refaire un test au même site sans dépuncher
rep('<span>Fiche validée à {{ cur.validAt }} · envoyée au bureau</span></div>',
  '<span>Fiche validée à {{ cur.validAt }} · envoyée au bureau</span></div><button class="btn btn-secondary" onClick="{{ nouvelleFiche }}" style="min-height:56px;font-size:19px;width:100%;gap:10px"><sa-i n="plus" s="22"></sa-i>Refaire un test (nouvelle fiche)</button>',1)
# Relevés : saisie au clavier (toucher la valeur), ± maintenus, choix °C / °F pour la température
rep('<span style="font:600 52px/0.9 var(--font-heading);letter-spacing:-0.02em">{{ f.val }}</span><span style="font-size:16px">{{ f.unit }}</span>',
  '<sc-if value="{{ f.notEditing }}"><button onClick="{{ f.edit }}" aria-label="{{ f.editAria }}" title="Toucher pour saisir au clavier" style="all:unset;cursor:text;display:flex;align-items:baseline;gap:6px;border-bottom:2px dotted var(--color-divider);padding-bottom:2px">'
  '<span style="font:600 52px/0.9 var(--font-heading);letter-spacing:-0.02em">{{ f.val }}</span><span style="font-size:16px">{{ f.unit }}</span></button></sc-if>'
  '<sc-if value="{{ f.editing }}"><input data-num="{{ f.key }}" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="{{ f.editAria }}" value="{{ f.editVal }}" onChange="{{ f.onNumDone }}" onKeyDown="{{ f.onNumKey }}" '
  'style="font:600 44px/1 var(--font-heading);width:100%;max-width:200px;box-sizing:border-box;padding:4px 8px;border:2px solid var(--color-text);background:var(--color-bg);color:var(--color-text)"><span style="font-size:16px">{{ f.unit }}</span></sc-if>',1)
rep('<button onClick="{{ f.minus }}" aria-label="Diminuer"','<button onClick="{{ f.minus }}" onPointerDown="{{ f.minusHold }}" aria-label="Diminuer"',1)
rep('<button onClick="{{ f.plus }}" aria-label="Augmenter"','<button onClick="{{ f.plus }}" onPointerDown="{{ f.plusHold }}" aria-label="Augmenter"',1)
rep('<span style="font-size:17px;font-weight:500;flex:1;min-width:0">{{ f.label }}</span>',
  '<span style="font-size:17px;font-weight:500;flex:1;min-width:0">{{ f.label }}</span><sc-if value="{{ f.isTemp }}"><span role="group" aria-label="Unité de température" style="display:flex;border:1px solid var(--color-divider)">'
  '<sc-for list="{{ f.units }}" as="u"><button onClick="{{ u.go }}" aria-pressed="{{ u.on }}" style="all:unset;cursor:pointer;padding:4px 9px;font-size:14px;font-weight:600;background:{{ u.bg }};color:{{ u.fg }}">{{ u.label }}</button></sc-for></span></sc-if>',1)
rep('style="position:relative;height:44px;touch-action:none;cursor:pointer;','style="position:relative;height:52px;touch-action:none;cursor:pointer;',1)
# Paramètres de bassin (2026-12-07) : pastille de couleur (vert / jaune / rouge) devant le nom ; paramètre à choix (écumoire) = boutons au lieu de la valeur ± et du curseur
rep('<sa-i n="{{ f.icon }}" s="20"></sa-i>','<sc-if value="{{ f.hasDot }}"><span role="img" aria-label="{{ f.dotTxt }}" title="{{ f.dotTxt }}" data-dot="{{ f.key }}" style="width:14px;height:14px;border-radius:50%;flex:none;background:{{ f.dot }};border:1px solid var(--color-text)"></span></sc-if><sa-i n="{{ f.icon }}" s="20"></sa-i>',1)
rep(r'(<div style="display:flex;align-items:center;gap:10px">\s*<div style="flex:1;min-width:0;display:flex;align-items:baseline;gap:6px;color:\{\{ f\.valColor \}\}">)',r'<sc-if value="{{ f.notChoix }}">\1',1,regex=True)
rep(r'(aria-label="Augmenter"[^>]*>.*?</button>\s*</div>)(\s*<sc-if value="\{\{ f\.isRange \}\}">)',
  r'\1</sc-if><sc-if value="{{ f.isChoix }}"><div role="group" aria-label="{{ f.label }}" style="display:flex;flex-wrap:wrap;gap:8px"><sc-for list="{{ f.choix }}" as="c"><button onClick="{{ c.go }}" aria-pressed="{{ c.on }}" style="all:unset;cursor:pointer;flex:1;min-width:90px;text-align:center;padding:14px 10px;border:1.5px solid var(--color-text);font:600 18px var(--font-heading);background:{{ c.bg }};color:{{ c.fg }}">{{ c.label }}</button></sc-for></div></sc-if>\2',1,regex=True)
rep('{{ cur.typeLabel }} · {{ cur.bassin }}</div>','{{ cur.typeLabel }} · {{ cur.bassin }}</div><sc-if value="{{ cur.hasBassins }}"><div role="group" aria-label="Bassin" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><sc-for list="{{ cur.bassinChips }}" as="b"><button onClick="{{ b.go }}" style="all:unset;cursor:pointer;padding:8px 14px;border:1.5px solid var(--color-text);font:600 16px var(--font-heading);background:{{ b.bg }};color:{{ b.fg }}">{{ b.label }}</button></sc-for></div></sc-if>',1)
rep('Punché depuis {{ punchAt }}','{{ punchLbl }}',1)
rep('Punch sur ce site','Ouvrir la fiche')
rep('>Punch<','>Fiche<')
rep('Aucun punch en cours','Aucun punch actif — punchez dans SA Platform')
rep('Dépunch','Retour à la tournée')
rep('>Jeudi 1er octobre<','>{{ todayTxt }}<',1)
rep('Jérémie Roy','{{ me.nom }}',1)
rep('Technicien · opérateur certifié','{{ me.role }}',1)
rep('<span>Camion</span><span style="font-weight:500">07 · Ford Transit</span>','<span>Département</span><span style="font-weight:500">{{ me.dept }}</span>',1)
rep('819 571-2203','{{ me.tel }}',1)
rep('22 sites · 7 jours','{{ queueLbl }}',1)
rep('{{ myBank }} h</span><span style="font-size:14px">Banque d’heures','{{ jobCount }}</span><span style="font-size:14px">Arrêts aujourd’hui',1)
rep('tel:18195620000','tel:{{ bureauTel }}')
rep('envoyée au bureau','{{ cur.syncTxt }}',1)
rep('le bureau sera avisé','signalez-le au bureau')
# note lue à chaque frappe (onInput) : gardée sur le téléphone tout de suite, même si l'app se ferme
rep('<textarea class="input" placeholder="Note pour le bureau ou le prochain technicien"','<textarea class="input" value="{{ noteTxt }}" onInput="{{ onNote }}" aria-label="Note de la fiche" placeholder="Note pour le bureau ou le prochain technicien"',1)
# Photos de la fiche : prendre OU importer de la galerie, plusieurs photos, aperçu avec « retirer »
_ph=re.search(r'<button onClick="\{\{ takePhoto \}\}".*?</button>',M,re.S)
assert _ph, 'ancre bouton photo de la fiche'
M=M[:_ph.start()]+(
 '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
 '<button class="btn btn-secondary" onClick="{{ takePhoto }}" aria-label="Prendre une photo" disabled="{{ photoFull }}" style="min-height:64px;font-size:18px;gap:8px"><sa-i n="camera" s="22"></sa-i>Prendre</button>'
 '<button class="btn btn-secondary" onClick="{{ importPhoto }}" aria-label="Importer une photo de la galerie" disabled="{{ photoFull }}" style="min-height:64px;font-size:18px;gap:8px"><sa-i n="image" s="22"></sa-i>Importer</button></div>'
 '<div style="font-size:14px">{{ photoSub }}</div>'
 '<sc-if value="{{ hasPhotos }}"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><sc-for list="{{ photos }}" as="ph">'
 '<div style="position:relative"><img src="{{ ph.src }}" alt="Photo {{ ph.n }} de la fiche" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block;border:1px solid var(--color-divider)">'
 '<button onClick="{{ ph.del }}" aria-label="Retirer la photo {{ ph.n }}" style="all:unset;cursor:pointer;position:absolute;top:6px;right:6px;width:40px;height:40px;background:var(--color-bg);border:1px solid var(--color-text);display:flex;align-items:center;justify-content:center"><sa-i n="x" s="20"></sa-i></button></div>'
 '</sc-for></div></sc-if>')+M[_ph.end():]

# ---------- PUNCH (écrans ajoutés, style du design) ----------
CORN='<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>'
BTN=lambda cls,fn,ic,txt,sz='58px;font-size:20px': '<button class="btn %s" onClick="{{ %s }}" style="min-height:%s;gap:10px"><sa-i n="%s" s="22"></sa-i>%s</button>'%(cls,fn,sz,ic,txt)
PANEL=('<div class="blueprint" style="padding:18px;display:flex;flex-direction:column;gap:12px">'+CORN+
 '<div style="display:flex;align-items:center;gap:8px;font-size:15px"><span style="width:10px;height:10px;background:var(--color-accent);flex:none"></span><span>{{ pn.statusTxt }}</span></div>'
 '<div style="font:600 26px/1.05 var(--font-heading)">{{ pn.title }}</div>'
 '<div style="font-size:15px">Aujourd’hui {{ pn.dayTotal }} · Semaine {{ pn.weekTotal }}</div>'
 '<sc-if value="{{ pn.active }}">'+BTN('btn-secondary','pn.openStart','login','Changer de site','52px;font-size:18px')+BTN('btn-primary','pn.openStop','logout','Terminer la journée')+'</sc-if>'
 '<sc-if value="{{ pn.idle }}">'+BTN('btn-primary','pn.openStart','login','Démarrer un punch')+'</sc-if>'
 '<sc-if value="{{ pn.hasPending }}"><div style="font-size:14px">{{ pn.pendingTxt }}</div></sc-if></div>\n')
m=re.search(r'(Tournée · \{\{ jobCount \}\} arrêts · \{\{ doneTxt \}\}</div>\s*</div>)',M)
if m: M=M.replace(m.group(1),m.group(1)+'\n'+PANEL.replace('\n',''),1)
else: print('!! ancre Aujourd hui introuvable')
rep('Aucun punch actif — punchez dans SA Platform','Prochain arrêt de la tournée')
rep('<sa-i n="login" s="24"></sa-i>Ouvrir la fiche</button>','<sa-i n="clipboard" s="24"></sa-i>Ouvrir la fiche</button><button class="btn btn-secondary" onClick="{{ nextJob.punchHere }}" style="min-height:52px;font-size:18px;gap:10px"><sa-i n="login" s="22"></sa-i>Puncher ici</button>')
FIELD=lambda lab,inner: '<div class="field"><label style="font-size:15px">%s</label>%s</div>'%(lab,inner)
TEMPS=('<sc-if value="{{ isTemps }}"><div style="padding:20px;display:flex;flex-direction:column;gap:20px"><h1 style="margin:0;font-size:38px;line-height:1">Temps</h1>'+PANEL+
 '<div style="display:flex;flex-direction:column"><div style="display:flex;align-items:center;gap:8px;margin:0 0 6px"><sc-if value="{{ pn.canPrev }}"><button class="btn btn-secondary" onClick="{{ pn.prev }}" aria-label="Semaine précédente" style="min-height:44px;min-width:44px;padding:0 10px">◀</button></sc-if>'
 '<h3 style="margin:0;font-size:24px;flex:1">{{ pn.wkTitle }}</h3><span style="font:600 18px var(--font-heading)">{{ pn.wkTotal }}</span><sc-if value="{{ pn.canNext }}"><button class="btn btn-secondary" onClick="{{ pn.next }}" aria-label="Semaine suivante" style="min-height:44px;min-width:44px;padding:0 10px">▶</button></sc-if></div>'
 '<sc-if value="{{ pn.wkLoading }}"><div style="font-size:15px;padding:6px 0">Chargement de la semaine…</div></sc-if>'
 '<sc-for list="{{ pn.days }}" as="d"><div style="border-top:1px solid var(--color-divider);padding:10px 8px;background:{{ d.bg }}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font:600 20px var(--font-heading)"><span style="flex:1">{{ d.label }}</span><span>{{ d.total }}</span>'
 '<sc-if value="{{ d.canAdd }}"><button onClick="{{ d.add }}" aria-label="Ajouter un punch oublié — {{ d.label }}" style="all:unset;cursor:pointer;font:500 15px var(--font-body);border:1px solid var(--color-text);padding:6px 10px;min-height:20px">+ Oublié</button></sc-if></div>'
 '<sc-for list="{{ d.tasks }}" as="t"><button onClick="{{ t.edit }}" style="all:unset;cursor:pointer;display:flex;gap:10px;font-size:15px;padding:8px 0;min-height:32px"><span style="flex:none;min-width:118px">{{ t.h }}</span><span style="flex:1;min-width:0;text-decoration:underline">{{ t.lieu }} <b>{{ t.pend }}</b></span><span style="flex:none">{{ t.dur }}</span></button></sc-for></div></sc-for></div>'
 '<div style="font-size:14px;line-height:1.4">{{ pn.corrNote }}</div></div></sc-if>\n')
PUNCHF=('<sc-if value="{{ isPunchForm }}"><div style="padding:20px;display:flex;flex-direction:column;gap:16px"><h1 style="margin:0;font-size:34px;line-height:1.05">Démarrer un punch</h1>'
 '<sc-if value="{{ pf.willClose }}"><div style="font-size:15px;border:1px solid var(--color-divider);padding:10px;line-height:1.35">{{ pf.closeTxt }}</div></sc-if>'
 '<sc-if value="{{ pf.bloque }}"><button class="btn btn-secondary" onClick="{{ pf.voirTaches }}" style="min-height:52px;font-size:18px">Ouvrir la fiche (tâches, relevés)</button><button class="btn btn-secondary" onClick="{{ pf.demanderOk }}" style="min-height:52px;font-size:18px">{{ pf.demOkLbl }}</button></sc-if>'
 '<sc-if value="{{ pf.hasJobs }}"><div style="display:flex;flex-direction:column;gap:6px"><div style="font-size:15px">Depuis la tournée</div><sc-for list="{{ pf.jobs }}" as="j"><button onClick="{{ j.go }}" style="all:unset;cursor:pointer;padding:12px;border:1px solid var(--color-divider);background:{{ j.bg }};color:{{ j.fg }};display:flex;justify-content:space-between;font-size:17px"><span>{{ j.nom }}</span><span>{{ j.h }}</span></button></sc-for></div></sc-if>'
 +FIELD('Chercher un site','<input class="input" value="{{ pf.q }}" onInput="{{ pf.onQ }}" placeholder="Nom du site…" style="min-height:52px;font-size:18px">')+
 '<div style="display:flex;flex-direction:column;border:1px solid var(--color-divider);max-height:260px;overflow-y:auto"><sc-for list="{{ pf.sites }}" as="s"><button onClick="{{ s.go }}" style="all:unset;cursor:pointer;padding:12px;border-bottom:1px solid var(--color-divider);background:{{ s.bg }};color:{{ s.fg }};display:flex;flex-direction:column"><span style="font-size:17px">{{ s.nom }}</span><span style="font-size:13px">{{ s.ville }}</span></button></sc-for></div>'
 +FIELD('Lieu (ou tapez un autre lieu)','<input class="input" value="{{ pf.lieu }}" onInput="{{ pf.onLieu }}" placeholder="Site ou lieu" style="min-height:52px;font-size:18px">')
 +FIELD('{{ pf.odtLbl }}','<input class="input" value="{{ pf.odt }}" onInput="{{ pf.onOdt }}" style="min-height:52px;font-size:18px">')
 +'<sc-if value="{{ pf.odtReqTxt }}"><div role="note" style="font-size:15px;border-left:3px solid var(--color-text);padding:4px 10px">{{ pf.odtReqTxt }}</div></sc-if>'
 +FIELD('Détail (optionnel)','<textarea class="input" value="{{ pf.detail }}" onInput="{{ pf.onDetail }}" style="min-height:70px;font-size:17px"></textarea>')
 +FIELD('Km départ (optionnel)','<input class="input" inputmode="decimal" value="{{ pf.km }}" onInput="{{ pf.onKm }}" style="min-height:52px;font-size:18px">')
 +'<sc-if value="{{ pf.hasSource }}"><div style="font-size:15px">Lié à : {{ pf.sourceLabel }}</div></sc-if>'
 +BTN('btn-primary','pf.submit','login','{{ pf.submitLbl }}')+BTN('btn-secondary','pf.cancel','left','Annuler','52px;font-size:18px')+'</div></sc-if>\n')
STOPF=('<sc-if value="{{ isStopForm }}"><div style="padding:20px;display:flex;flex-direction:column;gap:16px"><h1 style="margin:0;font-size:34px;line-height:1.05">Terminer la journée</h1>'
 '<div class="blueprint" style="padding:18px;display:flex;flex-direction:column;gap:6px">'+CORN+'<div style="font:600 34px/1 var(--font-heading)">{{ sf.total }}</div><div style="font-size:16px">{{ sf.nPunchs }} punch(s) · {{ sf.lieux }}</div></div>'
 +FIELD('Km arrivée (optionnel)','<input class="input" inputmode="decimal" value="{{ sf.km }}" onInput="{{ sf.onKm }}" style="min-height:52px;font-size:18px">')
 +'<div style="font-size:15px;line-height:1.4">Le punch actif sera terminé maintenant et la journée enregistrée.</div>'
 +'<sc-if value="{{ sf.hasWarn }}"><div style="font-size:15px;line-height:1.4;border:1px solid var(--color-divider);padding:10px">{{ sf.warn }}</div></sc-if>'
 +'<sc-if value="{{ sf.bloque }}"><button class="btn btn-secondary" onClick="{{ sf.voirTaches }}" style="min-height:52px;font-size:18px">Ouvrir la fiche (tâches, relevés)</button><button class="btn btn-secondary" onClick="{{ sf.demanderOk }}" style="min-height:52px;font-size:18px">{{ sf.demOkLbl }}</button></sc-if>'
 +BTN('btn-primary','sf.submit','check','{{ sf.submitLbl }}')+BTN('btn-secondary','sf.cancel','left','Annuler','52px;font-size:18px')+'</div></sc-if>\n')
anchor2='<sc-if value="{{ isLog }}">'
if anchor2 in M: M=M.replace(anchor2,TEMPS+PUNCHF+STOPF+anchor2,1)
else: print('!! ancre isLog')

rep('grid-template-columns:repeat(5,minmax(0,1fr));border-top:1px solid var(--color-text)','grid-template-columns:repeat(6,minmax(0,1fr));border-top:1px solid var(--color-text)')
rep('gap:3px;position:relative;color:{{ t.fg }};box-shadow:{{ t.bar }}','gap:3px;position:relative;color:{{ t.fg }};box-shadow:{{ t.bar }};padding:0 1px')
rep('<sa-i n="{{ t.icon }}" s="26"></sa-i><span style="font-size:12px;font-weight:{{ t.fw }}">','<sa-i n="{{ t.icon }}" s="24"></sa-i><span style="font-size:11px;font-weight:{{ t.fw }}">')
# bouton déconnexion
m=re.search(r'<button([^>]*)>((?:(?!</button>).)*?Se déconnecter)',M,re.S)
# changer son mot de passe (profil), juste au-dessus de « Se déconnecter »
PWI=lambda k,ac: '<input class="input" type="password" autocomplete="%s" value="{{ mdp.%s }}" onInput="{{ mdp.on_%s }}" style="min-height:52px;font-size:18px">'%(ac,k,k)
MDP=('<sc-if value="{{ mdp.closed }}">'+BTN('btn-secondary','mdp.open','pen','Changer mon mot de passe','54px;font-size:18px')+'</sc-if>'
 '<sc-if value="{{ mdp.isOpen }}"><div class="blueprint" style="padding:18px;display:flex;flex-direction:column;gap:12px">'+CORN
 +'<div style="font:600 22px var(--font-heading)">Changer mon mot de passe</div>'
 '<sc-if value="{{ mdp.offline }}"><div style="font-size:15px;line-height:1.4">Hors ligne : le changement de mot de passe demande le réseau.</div></sc-if>'
 +FIELD('Mot de passe actuel',PWI('a','current-password'))+FIELD('Nouveau mot de passe (8 caractères min.)',PWI('n','new-password'))+FIELD('Confirmer le nouveau',PWI('c','new-password'))
 +'<sc-if value="{{ mdp.hasErr }}"><div role="alert" style="font-size:15px;font-weight:600">{{ mdp.err }}</div></sc-if>'
 +BTN('btn-primary','mdp.submit','check','{{ mdp.label }}','54px;font-size:18px')+BTN('btn-secondary','mdp.cancel','left','Annuler','52px;font-size:18px')+'</div></sc-if>\n')
# récupérer une signature gardée sur le téléphone (Profil), au-dessus de « Changer mon mot de passe »
REC=('<sc-if value="{{ rec.closed }}">'+BTN('btn-secondary','rec.open','pen','Récupérer une signature','54px;font-size:18px')+'</sc-if>'
 '<sc-if value="{{ rec.isOpen }}"><div class="blueprint" style="padding:18px;display:flex;flex-direction:column;gap:12px">'+CORN
 +'<div style="font:600 22px var(--font-heading)">Récupérer une signature</div>'
 '<div style="font-size:15px;line-height:1.4">Signatures et photos gardées sur ce téléphone (21 jours). Touchez la signature, choisissez le bon : elle est ajoutée au bon, rien d’autre ne change.</div>'
 '<div style="display:flex;flex-wrap:wrap;gap:8px"><sc-for list="{{ rec.items }}" as="p"><button aria-label="Image du {{ p.when }}" onClick="{{ p.pick }}" style="border:{{ p.bd }};background:#fff;padding:4px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer"><img src="{{ p.src }}" alt="Image gardée" style="width:130px;height:80px;object-fit:contain"><span style="font-size:13px;color:#000">{{ p.when }}</span></button></sc-for></div>'
 '<div style="font-size:15px;font-weight:600">Bon de livraison</div><div style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow:auto"><sc-for list="{{ rec.bons }}" as="b"><button class="btn btn-secondary" onClick="{{ b.pick }}" style="min-height:46px;font-size:15px;justify-content:flex-start;text-align:left;background:{{ b.bg }};color:{{ b.fg }}">{{ b.l }}</button></sc-for></div>'
 +FIELD('Nom du signataire','<input class="input" value="{{ rec.nom }}" onInput="{{ rec.onNom }}" style="min-height:52px;font-size:18px">')
 +'<sc-if value="{{ rec.hasMsg }}"><div role="alert" style="font-size:15px;font-weight:600">{{ rec.msg }}</div></sc-if>'
 +BTN('btn-primary','rec.send','check','{{ rec.label }}','54px;font-size:18px')+BTN('btn-secondary','rec.cancel','left','Annuler','52px;font-size:18px')+'</div></sc-if>\n')
if m: M=M.replace(m.group(0),REC+MDP+'<button onClick="{{ logout }}"'+m.group(1)+'>'+m.group(2),1); print('logout lié')
else: print('!! bouton déconnexion introuvable')
# signature discrète du créateur, en bas de l'onglet Profil (sous « Se déconnecter »)
i=M.find('Se déconnecter</button>',M.find('{{ logout }}'))
if i>=0: i+=len('Se déconnecter</button>'); M=M[:i]+'<div class="sa-sig" title="Créé par Charles-William Weil (Central+)" style="font-size:11px;line-height:1.4;color:var(--color-neutral-500);text-align:center;letter-spacing:.3px;cursor:default;user-select:none;margin-top:6px">By Central+ · CW</div>'+M[i:]
else: print('!! signature du profil')
# blocs ajoutés : écran « Bientôt » et journée vide
SOON='''<sc-if value="{{ isSoon }}"><div style="padding:24px 20px;display:flex;flex-direction:column;gap:16px">
<h1 style="margin:0;font-size:38px;line-height:1">{{ soonTitle }}</h1>
<p style="margin:0;font-size:17px;line-height:1.45">Cette section arrive bientôt dans sa-terrain. En attendant, elle reste disponible dans SA Platform.</p>
<a class="btn btn-primary" href="/" style="min-height:58px;font-size:20px;text-decoration:none;display:flex;align-items:center;justify-content:center">Ouvrir SA Platform</a>
<a class="btn btn-secondary" href="tel:{{ bureauTel }}" style="min-height:58px;font-size:20px;text-decoration:none;display:flex;align-items:center;justify-content:center">Appeler le bureau</a>
<button class="btn btn-secondary" onClick="{{ goToday }}" style="min-height:58px;font-size:20px">Retour à la tournée</button>
</div></sc-if>
'''
anchor='<sc-if value="{{ isLog }}">'
if anchor in M: M=M.replace(anchor,SOON+anchor,1)
else: print('!! ancre isLog introuvable')
EMPTY='<sc-if value="{{ emptyDay }}"><div style="padding:4px 0 12px;font-size:17px;line-height:1.4">Aucun arrêt planifié pour vous aujourd’hui. Consultez le Planning ou appelez le bureau.</div></sc-if>\n'
a2='<h3 style="margin:0;font-size:24px">Tournée</h3>'
if M.count(a2)==1: M=M.replace(a2,a2+EMPTY,1)
else: print('!! ancre Tournée',M.count(a2))

# ---------- COMMUNICATIONS (infolettre, informations, procédures du bureau) ----------
COMM=('<sc-if value="{{ isComm }}"><div style="padding:16px 20px 28px;display:flex;flex-direction:column;gap:6px">'
  '<sc-if value="{{ commLoading }}"><div style="font-size:17px">Chargement…</div></sc-if><sc-if value="{{ commNone }}"><div style="font-size:17px">Aucune communication pour l’instant.</div></sc-if>'
  '<sc-for list="{{ commList }}" as="c"><button onClick="{{ c.open }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:3px;padding:14px 0;border-bottom:1px solid var(--color-divider)">'
  '<span style="display:flex;gap:8px;align-items:baseline"><span style="font:{{ c.fw }} 20px/1.2 var(--font-heading);flex:1">{{ c.titre }}</span><sc-if value="{{ c.isNew }}"><span style="font:600 13px var(--font-heading);background:var(--color-text);color:var(--color-bg);padding:2px 8px;white-space:nowrap">{{ c.newLbl }}</span></sc-if></span>'
  '<span style="font-size:14px">{{ c.sub }}</span><span style="font-size:15px">{{ c.resume }}</span></button></sc-for>'
  '<button class="btn btn-secondary" onClick="{{ goToday }}" style="min-height:52px;font-size:18px;margin-top:12px">Retour à la tournée</button></div></sc-if>\n'
  '<sc-if value="{{ isCommView }}"><div style="padding:12px 20px 28px;display:flex;flex-direction:column;gap:12px">'
  '<button onClick="{{ commBack }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:4px;height:40px;font-size:16px;color:var(--color-accent-700)"><sa-i n="left" s="20"></sa-i>Communications</button>'
  '<h1 style="margin:0;font-size:30px;line-height:1.1">{{ cv.titre }}</h1><div style="font-size:14px">{{ cv.meta }}</div>'
  '<sc-if value="{{ cv.hasResume }}"><div style="font-size:17px;font-style:italic">{{ cv.resume }}</div></sc-if>'
  '<sc-if value="{{ cv.notNews }}"><div style="font-size:17px;line-height:1.5;white-space:pre-wrap">{{ cv.contenu }}</div></sc-if>'
  '<sc-if value="{{ cv.isNews }}"><sc-for list="{{ cv.secs }}" as="s"><div style="display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--color-divider);padding-top:10px">'
  '<h3 style="margin:0;font-size:20px">{{ s.titre }}</h3><div style="font-size:17px;line-height:1.5;white-space:pre-wrap">{{ s.texte }}</div></div></sc-for></sc-if>'
  '<sc-if value="{{ cv.mustConfirm }}"><button class="btn btn-primary" onClick="{{ cv.confirm }}" style="min-height:60px;font-size:19px;margin-top:8px">{{ cv.confLbl }}</button></sc-if>'
  '<sc-if value="{{ cv.confirmed }}"><div style="font:600 17px var(--font-heading);display:flex;gap:6px;align-items:center"><sa-i n="check" s="20"></sa-i>Lecture confirmée</div></sc-if>'
  '</div></sc-if>\n')
anchor='<sc-if value="{{ isLog }}">'
if anchor in M: M=M.replace(anchor,COMM+anchor,1)
else: print('!! ancre isLog (Communications)')
# Accueil : bandeau « à lire » en tête de la tournée, et accès permanent sous les tuiles
CB='<sc-if value="{{ hasCommUnread }}"><button onClick="{{ goComm }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--color-text);color:var(--color-bg);font:600 18px var(--font-heading)"><sa-i n="megaphone" s="22"></sa-i><span style="flex:1">{{ commBanner }}</span><sa-i n="right" s="20"></sa-i></button></sc-if>\n'
a2=re.search(r'<div style="font-size:16px">Tournée · \{\{ jobCount \}\} arrêts · \{\{ doneTxt \}\}</div>\s*</div>',M)
if a2: M=M[:a2.end()]+CB+M[a2.end():]
else: print('!! ancre en-tête du jour (Communications)')
tile='<a href="tel:{{ bureauTel }}"'
k=M.find(tile)
if k>=0:
    e=M.find('</div>',M.find('</a>',k))
    M=M[:e+6]+'<button onClick="{{ goComm }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;padding:14px 16px;border:1px solid var(--color-divider);font:600 18px var(--font-heading)"><sa-i n="megaphone" s="22"></sa-i><span style="flex:1">Communications</span><sa-i n="right" s="20"></sa-i></button>'+M[e+6:]
else: print('!! tuile Appeler le bureau')

# ---------- MODULES AJOUTÉS : Logistique, Hivernage, correction de punch, photo de demande ----------
def sc_block(M,start):
    i=M.find(start)
    if i<0: return None
    depth=0
    for m in re.finditer(r'<sc-if\b|</sc-if>',M[i:]):
        depth+= 1 if m.group(0).startswith('<sc-if') else -1
        if depth==0: return M[i:i+m.end()]
rep('{{ hivDoneCount }}<span style="font-weight:400;font-size:22px"> / 33</span>','{{ hivDoneCount }}<span style="font-weight:400;font-size:22px"> / {{ hivTotalSites }}</span>',1)
# Sortie : plus de « camion » fictif — stock réel de l'inventaire, destination = site du punch en cours
rep('Camion 07 → {{ logSite }}','Pour : {{ logSite }}',1)
rep('En camion : {{ p.reste }} {{ p.unite }}','En stock : {{ p.reste }} {{ p.unite }}',1)
rep('<sc-for list="{{ inventaire }}" as="p">','<input class="input" value="{{ invQ }}" onInput="{{ invQ_ }}" placeholder="Chercher un article…" style="min-height:48px;font-size:17px;margin-bottom:8px"><sc-if value="{{ noInv }}"><div style="font-size:15px;padding:8px 0">Inventaire en chargement ou indisponible.</div></sc-if><sc-for list="{{ inventaire }}" as="p">',1)
M=M.replace('onInput="{{ invQ_ }}"','onInput="{{ onInvQ }}"')
# Bon : liste des bons en attente, puis le bon choisi (signature du client)
B=sc_block(M,'<sc-if value="{{ isBon }}">')
if B:
    head='<sc-if value="{{ isBon }}">'
    inner=B[len(head):-len('</sc-if>')]
    PICK=('<sc-if value="{{ bonPick }}"><div style="display:flex;flex-direction:column;gap:12px">'
      '<sc-if value="{{ hasLastSortie }}"><button class="btn btn-primary" onClick="{{ newBon }}" style="min-height:56px;font-size:18px">Nouveau bon depuis la sortie · {{ lastSortieTxt }}</button></sc-if>'
      '<h3 style="margin:4px 0 0;font-size:22px">Bons à livrer</h3>'
      '<sc-if value="{{ noBons }}"><div style="font-size:15px">Aucun bon en attente de livraison.</div></sc-if>'
      '<sc-for list="{{ bonList }}" as="b"><button onClick="{{ b.open }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:12px 0;border-top:1px solid var(--color-divider)">'
      '<span style="font:600 19px var(--font-heading)">{{ b.no }} · {{ b.client }}</span><span style="font-size:14px">{{ b.sub }}</span></button></sc-for></div></sc-if>')
    BACK='<button onClick="{{ bonBack }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:4px;height:40px;font-size:16px;color:var(--color-accent-700)"><sa-i n="left" s="20"></sa-i>Bons à livrer</button>'
    M=M.replace(B,head+PICK+'<sc-if value="{{ bonOpen }}">'+BACK+inner+'</sc-if></sc-if>',1)
else: print('!! bloc isBon')
rep('<span style="font:600 24px var(--font-heading)">BL-26-0932</span>','<span style="font:600 24px var(--font-heading)">{{ bon.no }}</span>',1)
rep('<span style="font-size:15px">{{ logClient }} · {{ logSite }}</span>','<span style="font-size:15px">{{ bon.client }} · {{ bon.addr }}</span>'
  '<sc-if value="{{ bonEnRouteOk }}"><button class="btn btn-secondary" onClick="{{ enRoute }}" style="min-height:52px;font-size:17px;gap:8px;margin-top:8px"><sa-i n="truck" s="20"></sa-i>Je pars livrer</button></sc-if>'
  '<sc-if value="{{ bonEnRoute }}"><span role="status" style="font-size:15px;font-weight:600;display:inline-flex;align-items:center;gap:6px;margin-top:6px"><sa-i n="truck" s="18"></sa-i>En route — le bureau suit la livraison</span></sc-if>',1)
rep('— copie envoyée au client','— bon marqué livré',1)
# Sortie enregistrée : on propose tout de suite de passer en bon de livraison (signature du client sur le téléphone)
rep('<div style="font-size:15px;padding-bottom:10px">Pour : {{ logSite }}</div>',
  '<sc-if value="{{ soAsk }}"><div role="status" style="border:2px solid var(--color-text);padding:14px;margin-bottom:14px;display:flex;flex-direction:column;gap:10px">'
  '<b style="font-size:17px">{{ soAskTxt }}</b><span style="font-size:15px;line-height:1.4">Passer en bon de livraison ? Le client signe sur le téléphone — ou validez la livraison sans signature. Pas de papier.</span>'
  '<button class="btn btn-primary" onClick="{{ soAskGo }}" style="min-height:56px;font-size:18px">Passer au bon de livraison</button>'
  '<button class="btn btn-secondary" onClick="{{ soAskLater }}" style="min-height:48px;font-size:16px">Plus tard</button></div></sc-if>'
  '<div style="font-size:15px;padding-bottom:10px">Pour : {{ logSite }}</div>'
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-bottom:12px"><div class="field"><label style="font-size:14px">ODT</label><input class="input" value="{{ soOdt }}" onInput="{{ onSoOdt }}" placeholder="N° d’ODT" style="min-height:48px;font-size:17px"></div>'
  '<div class="field"><label style="font-size:14px">Emplacement</label><input class="input" value="{{ soLoc }}" onInput="{{ onSoLoc }}" placeholder="Ex. ENT, camion" style="min-height:48px;font-size:17px"></div></div>',1)
# Livraison validée sans signature (au besoin : client absent, dépôt convenu)
rep('<button class="btn btn-primary" onClick="{{ confirmSig }}" style="min-height:56px;font-size:18px">Confirmer la signature</button>\n                  </div>',
  '<button class="btn btn-primary" onClick="{{ confirmSig }}" style="min-height:56px;font-size:18px">Confirmer la signature</button>\n                  </div>'
  '<button class="btn btn-secondary" onClick="{{ validerSansSig }}" style="min-height:52px;font-size:17px;width:100%;margin-top:10px">{{ noSigLbl }}</button>',1)
rep('<sc-if value="{{ isSigned }}">','<sc-if value="{{ isNoSig }}"><div style="padding:14px;border:1px solid var(--color-accent);display:flex;gap:10px;align-items:center;font-size:16px"><sa-i n="check" s="22" w="2"></sa-i><span>Livraison validée à {{ signedAt }}, sans signature — bon marqué livré</span></div></sc-if><sc-if value="{{ isSigned }}">',1)
# Tuile Logistique : nombre de bons à livrer assignés à l'employé
rep('<sa-i n="truck" s="28"></sa-i><span style="font:600 20px/1.1 var(--font-heading)">Logistique</span>',
  '<sa-i n="truck" s="28"></sa-i><span style="display:flex;flex-direction:column;gap:2px"><span style="font:600 20px/1.1 var(--font-heading)">Logistique</span><sc-if value="{{ bonsMoiTxt }}"><span style="font-size:14px;font-weight:600">{{ bonsMoiTxt }}</span></sc-if></span>',1)
# légende hivernage : pas de planification « cette semaine » dans les données → deux états réels seulement
rep(r'<span style="display:flex;align-items:center;gap:6px"><span style="width:12px;height:12px;box-sizing:border-box;border:1px solid var\(--color-text\);background:repeating-linear-gradient[^"]*"></span>Cette semaine</span>','',1,regex=True)
rep('>À planifier</span>','>À faire</span>',1)
# nom lu à chaque frappe (onChange n'arrive qu'à la sortie du champ : « Confirmer » touché juste après aurait lu un nom vide)
rep('value="{{ signer }}" onChange="{{ onSigner }}"','value="{{ signer }}" onInput="{{ onSigner }}"',1)
rep('value="{{ demandeTxt }}" onChange="{{ onDemTxt }}"','value="{{ demandeTxt }}" onInput="{{ onDemTxt }}"',1)
# Hivernage : la liste de contrôle « Hivernement » (src/hivernage/checklist.js) remplace la liste de pré-hivernage de la maquette
HVTOG=lambda lst,lab,extra='':('<sc-for list="{{ %s }}" as="c"><button onClick="{{ c.toggle }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:14px;padding:10px 20px;min-height:58px;box-sizing:border-box;border-bottom:1px solid var(--color-divider)%s">'
  '<span style="width:30px;height:30px;flex:none;box-sizing:border-box;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="20" w="2.5"></sa-i></sc-if></span>'
  '<span style="font-size:16px;line-height:1.3;font-weight:{{ c.fw }}">{{ c.%s }}</span></button></sc-for>')%(lst,extra,lab)
# Étape à choix multiple (gabarit) : libellé puis une rangée de réponses, une seule sélectionnée (toucher de nouveau l’efface)
HVCHOIX=('<sc-if value="{{ c.isChoix }}"><div role="group" aria-label="{{ c.label }}" style="display:flex;flex-direction:column;gap:8px;padding:10px 20px;border-bottom:1px solid var(--color-divider)">'
  '<span style="font-size:16px;line-height:1.3;font-weight:{{ c.fw }}">{{ c.label }}</span><div style="display:flex;flex-wrap:wrap;gap:8px"><sc-for list="{{ c.opts }}" as="o">'
  '<button onClick="{{ o.go }}" aria-pressed="{{ o.pr }}" style="all:unset;cursor:pointer;min-height:44px;min-width:64px;box-sizing:border-box;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid var(--color-text);background:{{ o.bg }};color:{{ o.fg }};font-size:16px">{{ o.l }}</button>'
  '</sc-for></div></div></sc-if>')
HVH='<div style="display:flex;align-items:center;gap:10px;padding:16px 20px 8px;border-bottom:1px solid var(--color-divider)"><h2 style="margin:0;flex:1;font-size:21px;line-height:1.1">{{ s.titre }}</h2><button onClick="{{ s.all }}" style="all:unset;cursor:pointer;font-size:15px;color:var(--color-accent-700)">{{ s.allLbl }}</button></div>'
HIVF=('<sc-if value="{{ isHivForm }}"><div style="padding:12px 0 0;display:flex;flex-direction:column">'
  '<button onClick="{{ goHiv }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:4px;height:44px;padding:0 20px;font-size:16px;color:var(--color-accent-700)"><sa-i n="left" s="22"></sa-i>Hivernage</button>'
  '<div style="padding:6px 20px 12px;display:flex;flex-direction:column;gap:4px;border-bottom:1px solid var(--color-divider)"><div style="font-size:14px">Hivernement · {{ hivTypeNom }}</div>'
  '<h1 style="margin:0;font-size:32px;line-height:1.02">{{ hivSite.nom }}</h1><div style="font-size:15px">{{ hivSite.ville }} · {{ hivProgress }} cases sur {{ hivTotal }}</div>'
  '<sc-if value="{{ hivOuv }}"><div style="font-size:15px">Ouvrages : {{ hivOuv }}</div></sc-if>'
  '<div style="height:8px;background:var(--color-divider);margin-top:6px"><div style="height:100%;width:{{ hivPct }};background:var(--color-accent-700)"></div></div></div>'
  '<sc-if value="{{ hivCrit }}"><div role="alert" style="margin:12px 20px 0;padding:10px 12px;border:2px solid var(--color-text);font-size:15px;font-weight:600">{{ hivCrit }}</div></sc-if>'
  '<div style="padding:12px 20px 0"><button class="btn btn-secondary" onClick="{{ hivEditGo }}" style="min-height:48px;width:100%;font-size:17px;gap:8px"><sa-i n="edit" s="18"></sa-i>{{ hivEditLbl }}</button>'
  '<sc-if value="{{ hivEdit }}"><div style="font-size:14px;line-height:1.4;margin-top:8px">Retirez ce qui ne s’applique pas à ce site, ajoutez ce qui manque. C’est gardé pour les prochaines fois et le bureau le voit.</div></sc-if></div>'
  '<div style="padding:12px 20px 0;display:flex;flex-direction:column;gap:8px"><sc-for list="{{ hivVueOpts }}" as="g"><div role="group" aria-label="Affichage : {{ g.l }}" style="display:flex;align-items:center;gap:8px">'
  '<span style="font-size:14px;width:96px;flex:none">{{ g.l }}</span><div style="display:flex;flex:1"><sc-for list="{{ g.opts }}" as="o">'
  '<button onClick="{{ o.go }}" aria-pressed="{{ o.pr }}" style="all:unset;cursor:pointer;flex:1;min-height:40px;box-sizing:border-box;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:1.5px solid var(--color-text);border-left:{{ o.bl }};background:{{ o.bg }};color:{{ o.fg }};font-size:14px">{{ o.l }}</button>'
  '</sc-for></div></div></sc-for></div>'
  '<div role="group" aria-label="Type d’hivernement" style="padding:14px 20px 4px;display:flex;flex-direction:column;gap:8px"><b style="font-size:17px">Type d’hivernement</b><div style="display:flex;flex-wrap:wrap;gap:8px"><sc-for list="{{ hivTypes }}" as="o">'
  '<button onClick="{{ o.go }}" aria-pressed="{{ o.pr }}" style="all:unset;cursor:pointer;min-height:44px;box-sizing:border-box;padding:0 12px;display:inline-flex;align-items:center;border:1.5px solid var(--color-text);background:{{ o.bg }};color:{{ o.fg }};font-size:15px">{{ o.l }}</button></sc-for></div>'
  '<sc-if value="{{ hivAutre }}"><input class="input" value="{{ hivTypeAutre }}" onInput="{{ onHivTypeAutre }}" placeholder="Préciser le type d’intervention" aria-label="Préciser le type d’intervention" style="min-height:48px;font-size:17px"></sc-if></div>'
  '<div style="padding:16px 20px 4px"><h2 style="margin:0;font-size:21px">1. Informations générales</h2></div>'
  '<div style="padding:4px 20px 8px;display:flex;flex-direction:column;gap:10px"><sc-for list="{{ hivInfo }}" as="f"><div class="field"><label style="font-size:15px">{{ f.l }}</label><input class="input" type="{{ f.type }}" value="{{ f.v }}" onInput="{{ f.on }}" style="min-height:48px;font-size:17px"></div></sc-for></div>'
  '<sc-for list="{{ hivSecs }}" as="s"><sc-if value="{{ s.vis }}"><div data-section="{{ s.titre }}" style="display:flex;flex-direction:column">'+HVH
  +'<sc-if value="{{ s.modeSec }}"><div style="display:flex;flex-direction:column;gap:8px;padding:10px 20px;border-bottom:1px solid var(--color-divider)">'
  '<div style="font-size:15px">{{ s.compte }} cases cochées</div>'
  '<sc-if value="{{ s.secFaitLbl }}"><button class="btn btn-primary" onClick="{{ s.secFait }}" style="min-height:54px;font-size:18px;gap:8px"><sa-i n="check" s="20"></sa-i>{{ s.secFaitLbl }}</button></sc-if>'
  '<button onClick="{{ s.voir }}" style="all:unset;cursor:pointer;font-size:15px;color:var(--color-accent-700);min-height:36px">{{ s.voirLbl }}</button></div></sc-if>'
  +'<sc-if value="{{ hivNoEdit }}">'+HVTOG('s.items','label').replace('<sc-for list="{{ s.items }}" as="c"><button','<sc-for list="{{ s.items }}" as="c"><sc-if value="{{ c.isCase }}"><button',1).replace('</button></sc-for>','</button></sc-if>'+HVCHOIX+'</sc-for>',1)+'</sc-if>'
  '<sc-if value="{{ hivEdit }}"><sc-for list="{{ s.edits }}" as="c"><div style="display:flex;align-items:center;gap:10px;padding:8px 20px;min-height:52px;box-sizing:border-box;border-bottom:1px solid var(--color-divider)">'
  '<span style="flex:1;font-size:16px;line-height:1.3">{{ c.label }}</span><button onClick="{{ c.retirer }}" aria-label="Retirer pour ce site : {{ c.label }}" style="all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 10px;border:1px solid var(--color-text);font-size:14px"><sa-i n="x" s="15"></sa-i>Retirer</button></div></sc-for>'
  '<sc-if value="{{ s.canAdd }}"><div style="display:flex;gap:8px;padding:10px 20px"><input class="input" value="{{ s.addV }}" onInput="{{ s.onAdd }}" placeholder="Ajouter une étape ici" aria-label="Ajouter une étape : {{ s.titre }}" style="flex:1;min-height:46px;font-size:16px">'
  '<button class="btn btn-secondary" onClick="{{ s.add }}" aria-label="Ajouter l’étape : {{ s.titre }}" style="min-height:46px;gap:6px"><sa-i n="plus" s="18"></sa-i>Ajouter</button></div></sc-if></sc-if>'
  +'<sc-if value="{{ s.tips }}"><div style="margin:12px 20px 0;padding:10px 12px;border-left:4px solid var(--color-accent-700);font-size:15px;line-height:1.4"><b>Bon à savoir :</b><sc-for list="{{ hivTips }}" as="t"><div style="margin-top:4px">• {{ t.t }}</div></sc-for></div>'
  '<sc-if value="{{ hivAlerte }}"><div style="margin:10px 20px 0;padding:10px 12px;border:2px solid var(--color-text);font-weight:700;font-size:15px">{{ hivAlerte }}</div></sc-if></sc-if>'
  '<sc-if value="{{ s.isForm }}"><div style="padding:12px 20px 0;display:flex;flex-direction:column;gap:10px"><b style="font-size:17px">Employés formés</b>'
  '<sc-for list="{{ hivEmp }}" as="e"><div style="border:1px solid var(--color-divider);display:flex;flex-direction:column"><div style="display:flex;gap:6px;align-items:center;padding:8px">'
  '<input class="input" value="{{ e.nom }}" onInput="{{ e.onNom }}" placeholder="Employé (nom)" aria-label="Employé (nom)" style="flex:1;min-height:46px;font-size:17px">'
  '<button onClick="{{ e.del }}" aria-label="Retirer l’employé" style="all:unset;cursor:pointer;width:44px;height:44px;display:flex;align-items:center;justify-content:center"><sa-i n="x" s="20"></sa-i></button></div>'
  +HVTOG('e.tg','lbl')
  +'</div></sc-for><button class="btn btn-secondary" onClick="{{ addEmp }}" style="min-height:50px;font-size:17px;gap:8px"><sa-i n="plus" s="20"></sa-i>Ajouter un employé</button></div></sc-if>'
  '</div></sc-if></sc-for>'
  '<sc-if value="{{ hivUne }}"><div role="navigation" aria-label="Sections" style="display:flex;align-items:center;gap:8px;padding:14px 20px 0">'
  '<sc-if value="{{ hivPrevOk }}"><button class="btn btn-secondary" onClick="{{ hivPrev }}" style="min-height:52px;font-size:17px;gap:6px"><sa-i n="left" s="18"></sa-i>Précédente</button></sc-if>'
  '<span style="flex:1;text-align:center;font-size:15px">{{ hivPosTxt }}</span>'
  '<sc-if value="{{ hivNextOk }}"><button class="btn btn-primary" onClick="{{ hivNext }}" style="min-height:52px;font-size:17px;gap:6px">Suivante<sa-i n="right" s="18"></sa-i></button></sc-if></div></sc-if>'
  '<sc-if value="{{ hivEdit }}"><div style="padding:16px 20px 0;display:flex;flex-direction:column;gap:8px"><b style="font-size:17px">Nouvelle section pour ce site</b>'
  '<div style="font-size:14px;line-height:1.4">Ex. « Glissade », « Bâtiment des pompes ». Gardée pour les prochaines années ; ajoutez les autres étapes dans la section une fois créée.</div>'
  '<input class="input" value="{{ hivNewSec.titre }}" onInput="{{ hivNewSec.onTitre }}" placeholder="Titre de la section" aria-label="Titre de la nouvelle section" style="min-height:46px;font-size:16px">'
  '<input class="input" value="{{ hivNewSec.t }}" onInput="{{ hivNewSec.onT }}" placeholder="Première étape" aria-label="Première étape de la nouvelle section" style="min-height:46px;font-size:16px">'
  '<button class="btn btn-secondary" onClick="{{ hivNewSec.add }}" style="min-height:48px;gap:6px"><sa-i n="plus" s="18"></sa-i>Créer la section</button></div></sc-if>'
  '<div style="padding:18px 20px 0;display:flex;flex-direction:column;gap:10px"><h2 style="margin:0;font-size:21px">{{ hivNoTrav }}. Travaux sur mesure</h2>'
  '<div style="font-size:14px;line-height:1.4">Travaux faits en plus de la liste : réparation, remplacement, demande du client.</div>'
  '<sc-for list="{{ hivTravaux }}" as="e"><div data-travail style="border:1px solid var(--color-divider);display:flex;flex-direction:column"><div style="display:flex;gap:6px;align-items:center;padding:8px">'
  '<input class="input" value="{{ e.t }}" onInput="{{ e.onT }}" placeholder="Travail" aria-label="Travail" style="flex:1;min-height:46px;font-size:17px">'
  '<button onClick="{{ e.del }}" aria-label="Retirer le travail" style="all:unset;cursor:pointer;width:44px;height:44px;display:flex;align-items:center;justify-content:center"><sa-i n="x" s="20"></sa-i></button></div>'
  '<div style="display:flex;gap:6px;padding:0 8px 8px"><input class="input" value="{{ e.duree }}" onInput="{{ e.onDuree }}" placeholder="Heures" aria-label="Heures" inputmode="decimal" style="width:90px;min-height:44px;font-size:16px">'
  '<input class="input" value="{{ e.note }}" onInput="{{ e.onNote }}" placeholder="Note" aria-label="Note" style="flex:1;min-height:44px;font-size:16px"></div>'
  +HVTOG('e.tg','lbl')
  +'</div></sc-for><button class="btn btn-secondary" onClick="{{ addTravail }}" style="min-height:50px;font-size:17px;gap:8px"><sa-i n="plus" s="20"></sa-i>Ajouter un travail</button></div>'
  '<div style="padding:18px 20px 0;display:flex;flex-direction:column;gap:10px"><h2 style="margin:0;font-size:21px">{{ hivNoMat }}. Matériel et produits utilisés</h2>'
  '<datalist id="hivMatList"><sc-for list="{{ hivMatSugg }}" as="o"><option value="{{ o.v }}"></option></sc-for></datalist>'
  '<sc-for list="{{ hivMat }}" as="m"><div data-materiel style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--color-divider);padding:6px 0">'
  '<input class="input" value="{{ m.nom }}" onInput="{{ m.onNom }}" list="hivMatList" placeholder="Matériel ou produit" aria-label="Matériel ou produit" style="flex:1;min-width:180px;min-height:46px;font-size:17px">'
  '<input class="input" value="{{ m.qte }}" onInput="{{ m.onQte }}" placeholder="Qté" aria-label="Quantité" inputmode="decimal" style="width:80px;min-height:46px;font-size:17px">'
  '<input class="input" value="{{ m.unite }}" onInput="{{ m.onUnite }}" placeholder="Unité" aria-label="Unité" style="width:80px;min-height:46px;font-size:17px">'
  '<button onClick="{{ m.del }}" aria-label="Retirer le matériel" style="all:unset;cursor:pointer;width:44px;height:44px;display:flex;align-items:center;justify-content:center"><sa-i n="x" s="20"></sa-i></button></div></sc-for>'
  '<button class="btn btn-secondary" onClick="{{ addMat }}" style="min-height:50px;font-size:17px;gap:8px"><sa-i n="plus" s="20"></sa-i>Ajouter du matériel ou un produit</button></div>'
  '<sc-if value="{{ hivRetOk }}"><div style="padding:16px 20px 0;display:flex;flex-direction:column;gap:6px"><b style="font-size:17px">Retirées pour ce site</b>'
  '<sc-for list="{{ hivRetirees }}" as="r"><div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--color-divider);padding:6px 0"><span style="flex:1;font-size:15px;line-height:1.3">{{ r.l }}<br><span style="font-size:13px">{{ r.par }}</span></span>'
  '<button onClick="{{ r.remettre }}" style="all:unset;cursor:pointer;min-height:40px;padding:0 10px;border:1px solid var(--color-text);font-size:14px;display:inline-flex;align-items:center">Remettre</button></div></sc-for></div></sc-if>'
  '<div style="padding:18px 20px;display:flex;flex-direction:column;gap:10px"><h2 style="margin:0;font-size:21px">{{ hivNoRem }}. Remarques et anomalies</h2>'
  '<textarea class="input" value="{{ hivNoteTxt }}" onInput="{{ onHivNote }}" placeholder="Bris, pièces à commander, remarques" style="min-height:90px;font-size:17px"></textarea>'
  '<button class="btn btn-secondary" onClick="{{ hivPhoto }}" style="min-height:52px;font-size:18px;gap:10px"><sa-i n="camera" s="20"></sa-i>{{ hivPhotoLbl }}</button>'
  '<button class="btn btn-primary" onClick="{{ sendHiv }}" style="min-height:60px;font-size:21px;margin-top:6px">Envoyer au bureau</button>'
  '<div style="font-size:14px;line-height:1.4">Le bureau la vérifie, l’imprime ou l’envoie au client depuis sa-admin.</div></div>'
  '</div></sc-if>')
_hb=sc_block(M,'<sc-if value="{{ isHivForm }}">')
if _hb: M=M.replace(_hb,HIVF,1)
else: print('!! bloc isHivForm')
# Demande : photo jointe ; plus de promesse de rappel automatique (aucun répartiteur n'est avisé automatiquement)
rep('Le répartiteur est avisé immédiatement et vous rappelle.','La demande part au bureau tout de suite. Pour une urgence, appelez aussi le bureau.',1)
rep('<button class="btn btn-primary" onClick="{{ sendDemande }}"','<button class="btn btn-secondary" onClick="{{ demPhotoBtn }}" style="min-height:52px;font-size:18px;gap:10px"><sa-i n="camera" s="20"></sa-i>{{ demPhotoLbl }}</button><button class="btn btn-primary" onClick="{{ sendDemande }}"',1)
# Correction d'un punch
PEDIT=('<sc-if value="{{ isPunchEdit }}"><div style="padding:20px;display:flex;flex-direction:column;gap:16px"><h1 style="margin:0;font-size:34px;line-height:1.05">{{ pe.titre }}</h1>'
 +'<div style="font:600 20px var(--font-heading)">{{ pe.jour }}</div><sc-if value="{{ pe.avantTxt }}"><div style="font-size:15px">{{ pe.avantTxt }}</div></sc-if>'
 +FIELD('Lieu','<input class="input" value="{{ pe.lieu }}" onInput="{{ pe.onLieu }}" placeholder="Site ou lieu" style="min-height:52px;font-size:18px">')
 +'<sc-if value="{{ pe.hasSug }}"><div style="display:flex;flex-direction:column;border:1px solid var(--color-divider)"><sc-for list="{{ pe.sug }}" as="g"><button onClick="{{ g.go }}" style="all:unset;cursor:pointer;padding:10px 12px;border-bottom:1px solid var(--color-divider);font-size:17px">{{ g.nom }}</button></sc-for></div></sc-if>'
 +FIELD('Début','<input class="input" type="time" value="{{ pe.start }}" onInput="{{ pe.onStart }}" style="min-height:52px;font-size:18px">')
 +FIELD('Fin','<input class="input" type="time" value="{{ pe.end }}" onInput="{{ pe.onEnd }}" style="min-height:52px;font-size:18px">')
 +'<sc-if value="{{ pe.active }}"><div style="font-size:15px">Punch en cours : laissez la fin vide pour qu’il continue.</div></sc-if>'
 +FIELD('{{ pe.motifLbl }}','<textarea class="input" value="{{ pe.motif }}" aria-label="Motif" placeholder="Ex. : oublié de puncher, app bloquée, mauvaise heure" onInput="{{ pe.onMotif }}" style="min-height:80px;font-size:17px"></textarea>')
 +'<div style="font-size:15px;line-height:1.4">{{ pe.apresTxt }}</div>'
 +BTN('btn-primary','pe.save','check','Enregistrer')+'<sc-if value="{{ pe.canDel }}">'+BTN('btn-secondary','pe.del','x','{{ pe.delLabel }}','52px;font-size:18px')+'</sc-if>'+BTN('btn-secondary','pe.cancel','left','Annuler','52px;font-size:18px')+'</div></sc-if>\n')
anchor3='<sc-if value="{{ isLog }}">'
if anchor3 in M: M=M.replace(anchor3,PEDIT+anchor3,1)
else: print('!! ancre isLog (PEDIT)')

# Message temporaire : visible mais « traversable » — sinon il bloque 2,6 s ce qui est dessous (ex. le cadre de signature)
rep('bottom:100px;z-index:30;padding:14px 16px;','bottom:100px;z-index:30;pointer-events:none;padding:14px 16px;',1)
# --- finitions ---
rep('Punché à {{ punchAt }} · {{ cur.ville }}','{{ punchShort }} · {{ cur.ville }}',1)
rep('<span class="tag tag-outline" style="font-size:13px;padding:4px 10px;display:inline-block;white-space:nowrap">Contrat {{ cur.contrat }}</span>','<sc-if value="{{ cur.hasContrat }}"><span class="tag tag-outline" style="font-size:13px;padding:4px 10px;display:inline-block;white-space:nowrap">Contrat {{ cur.contrat }}</span></sc-if>',1)
rep('{{ hivDoneCount }}/33','{{ hivDoneCount }}/{{ hivTotalSites }}',1)


# ---------- Visite d'inspection par système (passation 3a) : Démarrer · Eau · systèmes · Résumé ----------
PZ='<span style="display:inline-flex;align-items:center;gap:6px;font-size:14px;white-space:nowrap"><i style="width:14px;height:14px;box-sizing:border-box;display:inline-block;border:1.5px {{ %s.pzBd }};background:{{ %s.pzBg }}"></i>{{ %s.lib }}</span>'
i=M.find('<div style="padding:22px 20px 6px;display:flex;align-items:baseline;justify-content:space-between"><h3 style="margin:0;font-size:24px">Relevés</h3>')
j=M.find('<div style="padding:26px 20px 8px"><h3 style="margin:0;font-size:24px">Vérifications</h3></div>')
k=M.find('<div style="padding:26px 20px 8px"><h3 style="margin:0;font-size:24px">Produits ajoutés</h3></div>')
f=M.find('<div style="position:sticky;bottom:0;padding:14px 20px 16px')
assert 0<i<j<k<f, (i,j,k,f)
START=('<sc-if value="{{ stStart }}"><div style="padding:18px 20px 8px;display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;font-size:15px"><b>{{ cur.nSysDone }} systèmes sur {{ cur.nSys }}</b><span>{{ cur.reste }}</span></div>'
  '<div style="height:8px;border:1px solid var(--color-text)"><div style="height:100%;width:{{ cur.pct }}%;background:var(--color-text)"></div></div></div>'
  '<sc-for list="{{ sysRows }}" as="y"><button onClick="{{ y.go }}" style="all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:62px;padding:8px 20px;border-bottom:1px solid var(--color-divider)"><sa-i n="{{ y.icone }}" s="24"></sa-i>'
  '<span style="flex:1;min-width:0;display:flex;flex-direction:column"><span style="font-size:17px;font-weight:600">{{ y.nom }}</span><span style="font-size:14px">{{ y.txt }}</span></span>'+PZ%('y','y','y')+'<sa-i n="right" s="20"></sa-i></button></sc-for></sc-if>')
SYS=('<sc-if value="{{ stSys }}"><div style="padding:20px 20px 8px;display:flex;align-items:center;gap:10px"><sa-i n="{{ sysCur.icone }}" s="26"></sa-i><h3 style="margin:0;font-size:24px;flex:1">{{ sysCur.nom }}</h3>'
  '<button onClick="{{ sysCur.editGo }}" style="all:unset;cursor:pointer;font-size:15px;color:var(--color-accent-700);min-height:44px;display:flex;align-items:center">{{ sysCur.editLbl }}</button></div>'
  '<sc-if value="{{ sysCur.canAll }}"><div style="padding:0 20px 12px"><button class="btn btn-secondary" onClick="{{ sysCur.allOk }}" style="min-height:52px;width:100%;font-size:18px;gap:8px"><sa-i n="check" s="20" w="2"></sa-i>Tout est conforme</button></div></sc-if>'
  '<sc-for list="{{ sysPts }}" as="q"><div style="padding:12px 20px 14px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:10px">'
  '<div style="display:flex;gap:8px;align-items:baseline"><span style="font-size:17px;font-weight:500;flex:1">{{ q.libelle }}</span><sc-if value="{{ q.req }}"><span style="font-size:13px;padding:2px 8px;border:1px dashed var(--color-text);white-space:nowrap">Obligatoire</span></sc-if></div>'
  '<sc-if value="{{ sysCur.edit }}"><button onClick="{{ q.retirer }}" style="all:unset;cursor:pointer;align-self:flex-start;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid var(--color-text);font-size:15px"><sa-i n="x" s="16"></sa-i>Ne s’applique pas ici</button></sc-if>'
  '<div role="group" aria-label="{{ q.libelle }}" style="display:flex;border:1.5px solid var(--color-text)"><sc-for list="{{ q.opts }}" as="o"><button onClick="{{ o.go }}" aria-pressed="{{ o.on }}" style="all:unset;cursor:pointer;flex:1;text-align:center;min-height:44px;line-height:44px;font:600 15px var(--font-body);background:{{ o.bg }};color:{{ o.fg }};border-left:1px solid var(--color-divider)">{{ o.label }}</button></sc-for></div>'
  '<sc-if value="{{ q.isMesure }}"><input class="input" inputmode="decimal" value="{{ q.valeur }}" onChange="{{ q.onVal }}" placeholder="Mesure ({{ q.unite }})" aria-label="Mesure : {{ q.libelle }}" style="font:600 20px var(--font-heading);min-height:40px"></sc-if>'
  '<sc-if value="{{ q.bad }}"><textarea class="input" value="{{ q.note }}" onInput="{{ q.onNote }}" placeholder="{{ q.notePh }}" aria-label="Note : {{ q.libelle }}" style="min-height:64px;font-size:16px"></textarea>'
  '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><sc-for list="{{ q.thumbs }}" as="t"><img src="{{ t.src }}" alt="Photo" style="width:52px;height:52px;object-fit:cover;border:1px solid var(--color-divider)"></sc-for>'
  '<button onClick="{{ q.addPhoto }}" style="all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--color-text)"><sa-i n="camera" s="20"></sa-i>Photo</button></div>'
  '<button onClick="{{ q.toggleWo }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;min-height:44px"><span style="width:26px;height:26px;box-sizing:border-box;border:1.5px solid var(--color-text);background:{{ q.woBg }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ q.wo }}"><sa-i n="check" s="18" w="2.5"></sa-i></sc-if></span><span style="font-size:16px">Créer un bon de travail urgent</span></button></sc-if>'
  '</div></sc-for>'
  '<sc-if value="{{ sysCur.edit }}"><div style="padding:14px 20px;display:flex;flex-direction:column;gap:8px"><b style="font-size:16px">Ajouter un point pour ce site</b>'
  '<input class="input" value="{{ sysCur.addV }}" onInput="{{ sysCur.onAdd }}" placeholder="ex. Buses de la fontaine dégagées" aria-label="Nouveau point pour ce site" style="min-height:48px;font-size:17px">'
  '<button class="btn btn-secondary" onClick="{{ sysCur.add }}" style="min-height:50px;font-size:17px;gap:8px"><sa-i n="plus" s="20"></sa-i>Ajouter le point</button>'
  '<div style="font-size:14px;line-height:1.4">Les points retirés ou ajoutés valent pour les prochaines visites de ce site. Le bureau les voit dans sa-admin.</div></div></sc-if>'
  '</sc-if>')
RES=('<sc-if value="{{ stResume }}"><div style="padding:20px 20px 6px;display:flex;flex-direction:column;gap:10px"><h3 style="margin:0;font-size:24px">Résumé</h3><p style="margin:0;font-size:16px;line-height:1.45">{{ resumeTxt }}</p></div>'
  '<sc-for list="{{ sysRows }}" as="y"><div style="display:flex;align-items:center;gap:10px;padding:10px 20px;border-bottom:1px solid var(--color-divider)"><sa-i n="{{ y.icone }}" s="20"></sa-i><span style="flex:1">{{ y.nom }}</span>'+PZ%('y','y','y')+'</div></sc-for>')
M=M[:i]+'<sc-if value="{{ stEau }}">'+M[i:j]+'</sc-if>'+START+SYS+RES+M[k:f]+'</sc-if>'+M[f:]
# Niveau des produits sur place (réapprovisionnement) — section du Résumé, juste après « Produits ajoutés »
NIV=('<sc-if value="{{ hasNiv }}"><div style="padding:26px 20px 4px;display:flex;flex-direction:column;gap:6px"><h3 style="margin:0;font-size:24px">Niveau des produits sur place</h3>'
  '<div style="font-size:15px;line-height:1.4">Ce qui reste chez le client (bidons, sacs, chaudières). Laissez vide un produit non vérifié ; touchez « Bas » s’il faut en livrer.</div></div>'
  '<sc-for list="{{ niveaux }}" as="n"><div style="display:flex;align-items:center;gap:10px;padding:10px 20px;border-bottom:1px solid var(--color-divider)">'
  '<div style="flex:1;min-width:0;font-size:16px;line-height:1.25">{{ n.nom }}</div>'
  '<div style="display:flex;align-items:center;gap:6px"><input class="input" inputmode="decimal" value="{{ n.val }}" onChange="{{ n.onVal }}" placeholder="—" aria-label="{{ n.aria }}" style="width:76px;min-height:48px;text-align:center;font:600 20px var(--font-heading);padding:4px 6px"><span style="font-size:13px;min-width:22px">{{ n.unite }}</span></div>'
  '<button onClick="{{ n.toggleBas }}" aria-pressed="{{ n.bas }}" aria-label="{{ n.basAria }}" style="all:unset;cursor:pointer;min-height:48px;padding:0 12px;display:flex;align-items:center;border:1.5px solid var(--color-text);font:600 15px var(--font-body);background:{{ n.basBg }};color:{{ n.basFg }}">Bas</button>'
  '</div></sc-for></sc-if>')
_h=re.search(r'<div style="padding:26px 20px 20px;display:flex;flex-direction:column;gap:12px">\s*<h3 style="margin:0;font-size:24px">Photo et notes</h3>',M)
assert _h, 'ancre Photo et notes (niveaux)'
M=M[:_h.start()]+NIV+M[_h.start():]
rep('<span style="font:600 28px/1 var(--font-heading)">{{ cur.nChecks }}/{{ cur.nChecksTotal }}</span><span style="font-size:13px">vérifs</span>','<span style="font:600 28px/1 var(--font-heading)">{{ cur.nSysDone }}/{{ cur.nSys }}</span><span style="font-size:13px">systèmes</span>',1)
rep('<div style="font-size:13px;color:var(--color-neutral-700)">Dernier relevé : {{ f.lastTxt }}</div>','<div style="font-size:13px;color:var(--color-neutral-700)">Dernier relevé : {{ f.lastTxt }}</div><sc-if value="{{ f.bad }}"><div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:14px;font-weight:600">Qu’avez-vous fait ?</span><div style="display:flex;flex-wrap:wrap;gap:6px"><sc-for list="{{ f.acts }}" as="a"><button onClick="{{ a.go }}" aria-pressed="{{ a.on }}" style="all:unset;cursor:pointer;padding:8px 12px;min-height:28px;border:1.5px solid var(--color-text);font-size:15px;background:{{ a.bg }};color:{{ a.fg }}">{{ a.label }}</button></sc-for></div></div></sc-if>',1)
rep('<button class="btn btn-primary" onClick="{{ validate }}" style="min-height:60px;font-size:21px;width:100%">Valider la fiche</button>','<sc-if value="{{ stResume }}"><button class="btn btn-primary" onClick="{{ validate }}" style="min-height:60px;font-size:21px;width:100%">{{ validateLbl }}</button></sc-if><sc-if value="{{ notResume }}"><div style="display:flex;gap:8px"><sc-if value="{{ notStart }}"><button class="btn btn-secondary" onClick="{{ stepBack }}" aria-label="Étape précédente" style="min-height:60px;width:64px"><sa-i n="left" s="24"></sa-i></button></sc-if><button class="btn btn-primary" onClick="{{ stepNext }}" style="min-height:60px;font-size:19px;flex:1">{{ nextLbl }}</button></div></sc-if>',1)

# ---------- Affichage configurable (sa-admin › Affichage des apps ; catalogue : src/affichage/affichage.js) ----------
# data-aff="<clé>" sur chaque bloc masquable ; la règle CSS est produite par SAAff.appliquer
def AFF(anchor,key,tag='div',tous=False):
    global M
    n=0;a=0
    while True:
        i=M.find(anchor,a)
        if i<0: break
        j=M.rfind('<'+tag,0,i); k=j+1+len(tag); M=M[:k]+' data-aff="%s"'%key+M[k:]; n+=1; a=i+len(' data-aff="%s"'%key)+len(anchor)
        if not tous: break
    assert n, ('bloc masquable introuvable',anchor)
M=M.replace('display:grid;grid-template-columns:repeat(6,minmax(0,1fr));border-top:1px solid var(--color-text)','display:grid;grid-template-columns:repeat({{ nTabs }},minmax(0,1fr));border-top:1px solid var(--color-text)',1)
assert '{{ nTabs }}' in M, 'barre du bas (nTabs)'
AFF('<h3 style="margin:0;font-size:24px">Tournée</h3>','accueil.tournee')
AFF('onClick="{{ goComm }}"','accueil.comm','button',tous=True)
AFF('onClick="{{ goLog }}"','accueil.logistique','button')
AFF('onClick="{{ goHiv }}" style="all:unset;cursor:pointer;background:var(--color-bg)','accueil.hivernage','button')
AFF('onClick="{{ goDemandes }}" style="all:unset;cursor:pointer;background:var(--color-bg)','accueil.demande','button')
AFF('href="tel:{{ bureauTel }}" style="text-decoration:none;color:inherit;background:var(--color-bg)','accueil.bureau','a')
AFF('<div style="display:flex;align-items:center;gap:8px;margin:0 0 6px">','temps.semaine')
AFF('<h3 style="margin:0;font-size:24px">Mes visites récurrentes</h3>','planning.recurrentes')
AFF('<h3 style="margin:0 0 6px;font-size:24px">Mes demandes</h3>','demandes.historique')
open(os.path.join(OUT,'terrain.markup.html'),'w',encoding='utf-8').write(M)
ds=open(os.path.join(SRC,'design')+'/ds/styles.css',encoding='utf-8').read()
ds=re.sub(r"@import url\([^)]*\);\s*",'',ds)
icons=open(os.path.join(SRC,'design')+'/sa-icons.js',encoding='utf-8').read()
insp=open(os.path.join(SRC,'inspection','model.js'),encoding='utf-8').read(); assert '</script' not in insp.lower()
hiv=open(os.path.join(SRC,'hivernage','checklist.js'),encoding='utf-8').read(); assert '</script' not in hiv.lower()
aff=open(os.path.join(SRC,'affichage','affichage.js'),encoding='utf-8').read(); assert '</script' not in aff.lower()
garde=open(os.path.join(SRC,'garde','garde.js'),encoding='utf-8').read(); assert '</script' not in garde.lower()
rt=open(os.path.join(HERE,'runtime.js'),encoding='utf-8').read(); app=open(os.path.join(HERE,'app.js'),encoding='utf-8').read()
# ---------- FICHE : « À faire » — description, notes et tâches du bon de travail saisis au bureau, avant les relevés ----------
TODO_ITEM=('<div style="display:flex;flex-direction:column;gap:8px;padding:12px 0;border-top:1px solid var(--color-divider)">'
  '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font:600 18px var(--font-heading)">{{ t.titre }}</b><span style="font-size:13px">{{ t.quoi }}</span>'
  '<sc-if value="{{ t.hasTasks }}"><span style="margin-left:auto;font-size:13px;padding:3px 8px;border:1px solid var(--color-accent);color:var(--color-accent-700);white-space:nowrap">{{ t.nTxt }}</span></sc-if></div>'
  '<sc-if value="{{ t.hasDescr }}"><div style="font-size:16px;line-height:1.4;white-space:pre-wrap">{{ t.descr }}</div></sc-if>'
  '<sc-if value="{{ t.hasTasks }}"><div style="display:flex;flex-direction:column;gap:2px"><sc-for list="{{ t.tasks }}" as="k">'
  '<button role="checkbox" aria-checked="{{ k.on }}" aria-label="{{ k.aria }}" onClick="{{ k.go }}" style="all:unset;cursor:pointer;display:flex;gap:12px;align-items:center;min-height:44px;opacity:{{ k.op }}"><span aria-hidden="true" style="flex:none;width:28px;height:28px;border:2px solid var(--color-text);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px">{{ k.mark }}</span>'
  '<sc-if value="{{ k.num }}"><span style="flex:none;font-size:17px;font-weight:700;min-width:22px">{{ k.num }}</span></sc-if><span style="font-size:17px;line-height:1.3;text-decoration:{{ k.deco }}">{{ k.label }}</span></button></sc-for></div></sc-if>'
  '<sc-if value="{{ t.hasNotes }}"><div style="font-size:15px;line-height:1.4;white-space:pre-wrap;padding:8px 10px;background:var(--color-accent-100)"><b>Notes du bureau :</b> {{ t.notes }}</div></sc-if></div>')
TODO=('<sc-if value="{{ cur.hasTodos }}"><div data-todo style="padding:18px 20px 10px;display:flex;flex-direction:column;border-bottom:1px solid var(--color-divider)">'
  '<h3 style="margin:0 0 6px;font-size:24px;display:flex;align-items:center;gap:8px"><sa-i n="clipboard" s="22"></sa-i>À faire sur ce site</h3>'
  '<sc-for list="{{ cur.todos }}" as="t">'+TODO_ITEM+'</sc-for></div></sc-if>')
_g='<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid var(--color-divider)">'
if M.count(_g)==1: M=M.replace(_g,TODO+_g,1)
else: print('!! fiche : ancre « À faire »',M.count(_g))
# Planning : tâches et notes de chaque travail sous sa ligne
rep('<span style="font-size:14px">{{ p.tache }} · {{ p.ville }}</span>',
  '<span style="font-size:14px">{{ p.tache }} · {{ p.ville }}</span><sc-if value="{{ p.hasTodo }}"><div data-todo-plan style="display:flex;flex-direction:column;gap:3px;margin-top:2px">'
  '<sc-for list="{{ p.todo.tasks }}" as="k"><span style="font-size:15px;line-height:1.3;text-decoration:{{ k.deco }};opacity:{{ k.op }}">{{ k.box }} {{ k.label }}</span></sc-for>'
  '<sc-if value="{{ p.todo.hasNotes }}"><span style="font-size:14px;line-height:1.3;white-space:pre-wrap"><b>Notes :</b> {{ p.todo.notes }}</span></sc-if></div></sc-if>',1)
# ---------- FICHE : Bureau / Entrepôt = travail interne, aucun bassin → pas de relevé ----------
_a='<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid var(--color-divider)">'
_e=re.search(r'\n\s*</div>\n\s*</sc-if>\n\s*<!-- ═════ LOGISTIQUE',M)
if M.count(_a)==1 and _e and M.find(_a)<_e.start():
    INT=('<sc-if value="{{ cur.isInterne }}"><div style="padding:22px 20px;display:flex;flex-direction:column;gap:14px">'
      '<div style="display:flex;gap:10px;align-items:flex-start"><sa-i n="building" s="28"></sa-i><div style="display:flex;flex-direction:column;gap:4px">'
      '<b style="font:600 22px var(--font-heading)">Travail de bureau / entrepôt</b><span style="font-size:16px;line-height:1.4">Aucun bassin ici : pas de relevé à faire. Votre temps est compté sur ce punch ; il sera validé par le bureau.</span></div></div>'
      '<button class="btn btn-primary" onClick="{{ depunch }}" style="min-height:60px;font-size:21px;width:100%;gap:10px"><sa-i n="logout" s="24"></sa-i>Retour à la tournée</button></div></sc-if>')
    k=M.find(_a);M=M[:k]+INT+'<sc-if value="{{ cur.isBassin }}">'+M[k:_e.start()]+'</sc-if>'+M[_e.start():]
else: print('!! fiche : ancres bureau/entrepôt',M.count(_a),bool(_e))
html='''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="SA Terrain"><meta name="theme-color" content="#f2f2f3">
<title>SA Terrain — La Tournée</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;700&family=Barlow+Condensed:wght@400;600&display=swap" rel="stylesheet">
<style>
'''+ds+'''
html,body{margin:0;height:100%;background:var(--color-bg);-webkit-text-size-adjust:100%;overscroll-behavior:none}
#app{position:fixed;inset:0}
#app>div{height:100%}
button{font-family:inherit}
#login{position:fixed;inset:0;background:var(--color-bg);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px;z-index:50;overflow:auto}
#login::before{content:"";position:absolute;left:0;right:0;top:0;height:38%;background:#004987;z-index:-1}
#login form{width:100%;max-width:380px;display:flex;flex-direction:column;gap:16px;background:var(--color-bg);padding:26px 24px 22px;box-shadow:0 8px 30px rgba(0,30,60,.18);box-sizing:border-box}
#login .logo{width:132px;height:132px;display:block;margin:0 auto 18px;border:4px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#welcome{position:fixed;inset:0;z-index:60;background:#004987;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;transition:opacity .5s}
#welcome img{width:120px;height:120px;border:4px solid #fff}
#welcome h1{margin:0;font:600 38px/1.1 var(--font-heading)}
#login h1{margin:0;font-size:44px;line-height:1}
#login .input{font-size:18px;min-height:52px}
'''+'\n'.join(css)+'''
</style></head><body>
<div id="app"></div>
<div id="login"><img class="logo" src="'''+LOGO+'''" alt="Soucy Aquatik"><form id="loginForm" autocomplete="on">
<div style="font:400 14px var(--font-body);color:var(--color-accent-700)">Soucy Aquatik · application terrain</div>
<h1>La Tournée</h1>
<div style="font-size:15px;line-height:1.4">Bienvenue ! Connectez-vous avec votre identifiant SA Platform pour voir votre tournée, puncher et saisir vos relevés.</div>
<div class="field"><label style="font-size:15px">Identifiant</label><input id="lu" class="input" autocomplete="username" autocapitalize="off" autocorrect="off"></div>
<div class="field"><label style="font-size:15px">Mot de passe</label><input id="lp" class="input" type="password" autocomplete="current-password"></div>
<div id="le" style="min-height:22px;font-size:15px"></div>
<button class="btn btn-primary" type="submit" style="min-height:58px;font-size:20px">Se connecter</button>
</form><form id="mdpForm" style="display:none" autocomplete="off">
<h1 style="font-size:30px">Choisissez votre nouveau mot de passe</h1>
<div style="font-size:15px;line-height:1.4">Votre mot de passe actuel est temporaire. Choisissez-en un nouveau pour continuer.</div>
<div class="field"><label style="font-size:15px" for="ln">Nouveau mot de passe (8 caractères minimum)</label><input id="ln" class="input" type="password" autocomplete="new-password"></div>
<div class="field"><label style="font-size:15px" for="lc">Confirmer le nouveau mot de passe</label><input id="lc" class="input" type="password" autocomplete="new-password"></div>
<div id="lme" aria-live="polite" style="min-height:22px;font-size:15px"></div>
<button class="btn btn-primary" type="submit" style="min-height:58px;font-size:20px">Enregistrer et continuer</button>
<button class="btn btn-secondary" type="button" id="mdpRetour" style="min-height:48px">Retour</button>
</form><div style="margin-top:18px;font-size:13px;color:var(--color-accent-700);text-align:center">Mot de passe oublié ? Demandez à votre superviseur.</div><div class="sa-sig" title="Créé par Charles-William Weil (Central+)" style="font-size:11px;line-height:1.4;color:var(--color-neutral-500);text-align:center;letter-spacing:.3px;cursor:default;user-select:none;position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom))">By Central+ · CW</div></div>
<input id="photoInput" type="file" accept="image/*" capture="environment" style="display:none">
<template id="tpl">'''+M+'''</template>
<script>'''+icons+'''</script>
<script>'''+insp+'''</script><script>'''+hiv+'''</script><script>'''+aff+'''</script><script>'''+garde+'''</script><script>'''+rt+'''</script>
<script>'''+app+'''</script>
</body></html>'''
open(os.path.join(OUT,'terrain.html'),'w',encoding='utf-8').write(html)
print('taille',len(html),'règles hover/active',len(css))
