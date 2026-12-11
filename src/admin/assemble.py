import re
import os
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);OUT=os.path.join(SRC,'build')
M=open(os.path.join(OUT,'admin_markup.txt'),encoding='utf-8').read()
def block(M,name):
    i=M.find('<sc-if value="{{ %s }}"'%name)
    if i<0: return None
    depth=0
    for m in re.finditer(r'<sc-if\b|</sc-if>',M[i:]):
        depth+= 1 if m.group(0).startswith('<sc-if') else -1
        if depth==0: return M[i:i+m.end()]
for n in ['isCommunication']:
    b=block(M,n)
    if b: M=M.replace(b,'',1)
    else: print('!! absent',n)
M=re.sub(r'<helmet>.*?</helmet>','',M,flags=re.S)
M=re.sub(r'\s+hint-[a-z-]+="[^"]*"','',M)
css=[];k=[0]
def sty(m):
    kind=m.group(1);decl=m.group(2);k[0]+=1
    css.append('[data-%s="%d"]:%s{%s}'%('hv' if kind=='hover' else 'ac',k[0],'hover' if kind=='hover' else 'active',';'.join(d.strip()+' !important' for d in decl.split(';') if d.strip())))
    return ' data-%s="%d"'%('hv' if kind=='hover' else 'ac',k[0])
M=re.sub(r'\s+style-(hover|active)="([^"]*)"',sty,M)
def rep(a,b,c=None):
    global M
    n=M.count(a)
    if n==0: print('!! introuvable:',a[:60]); return
    M=M.replace(a,b)
rep('En direct · jeu 1er oct. · 09:42','{{ liveTxt }}')
# Facturation SANS AUCUN PRIX (directive de la direction, 2026-11-19) : colonnes Prix calculé / Prix facturé / Écart et totaux en $ retirés.
# Le module garde le suivi des dossiers : ODT, PO, client, date, statut.
_fa=M.find('value="{{ isFacturation }}"'); _fb=M.find('<!-- ═════ SONDAGES',_fa); assert 0<_fa<_fb, 'bloc Facturation'
_F=M[_fa:_fb]; _n0=len(_F)
for _h in ('Prix calculé','Prix facturé','Écart'):
    _F,_c=re.subn(r'<th[^>]*>'+_h+r'</th>','',_F); assert _c==1, ('en-tête facturation',_h)
for _v in ('calc','fact'):
    _F,_c=re.subn(r'<td[^>]*>\{\{ b\.'+_v+r' \}\}</td>\s*','',_F); assert _c==1, ('cellule facturation',_v)
_F,_c=re.subn(r'<td[^>]*><span[^>]*>\{\{ b\.ecart \}\}</span></td>\s*','',_F); assert _c==1, 'cellule écart'
_F,_c=re.subn(r'<tfoot>.*?</tfoot>','<tfoot><tr><td colspan="5" style="padding:12px 8px 12px 18px;font:600 16px var(--font-heading);border-top:1px solid var(--color-text)">Total · {{ factCount }} ODT</td></tr></tfoot>',_F,flags=re.S); assert _c==1, 'pied facturation'
assert not re.search(r'factTot|b\.calc|b\.fact\b|b\.ecart|Prix',_F), 'prix restants dans Facturation'
M=M[:_fa]+_F+M[_fb:]
# Recherche du haut : résultats pendant la frappe (oninput ; « change » ne part qu'à Entrée ou à la sortie du champ), Échap ferme la liste
rep('<input class="input" value="{{ q }}" onChange="{{ onQ }}"','<input class="input" value="{{ q }}" onInput="{{ onQ }}" onKeyDown="{{ onQKey }}" aria-label="Recherche"')
rep('Geneviève Lemieux','{{ meNom }}'); rep('>GL<','>{{ meIni }}<'); rep('>Coordination<','>{{ meRole }}<')
# nav: ajout du lien de déconnexion sous le profil
m=re.search(r'(<span style="font-weight:500">\{\{ meNom \}\}</span><span style="font-size:12px">\{\{ meRole \}\}</span>)',M)
if m: M=M.replace(m.group(1),m.group(1)+'<button onClick="{{ logout }}" style="all:unset;cursor:pointer;font-size:12px;text-decoration:underline;margin-top:2px">Se déconnecter</button><div class="sa-sig" title="Créé par Charles-William Weil (Central+)" style="font-size:11px;line-height:1.4;color:var(--color-neutral-500);text-align:center;letter-spacing:.3px;cursor:default;user-select:none;text-align:left;margin-top:6px">By Central+ · CW</div>',1)
else: print('!! bloc profil')
# écrans ajoutés : chargement/erreur et « Bientôt »
LOAD='<sc-if value="{{ isLoading }}"><div style="padding:32px 28px;font-size:16px">Chargement des données réelles…<br><span style="font-size:14px">{{ loadErr }}</span></div></sc-if>\n'
SOON='''<sc-if value="{{ isSoon }}"><div style="padding:28px;max-width:640px;display:flex;flex-direction:column;gap:14px">
<h2 style="margin:0;font-size:34px">{{ soonTitle }}</h2>
<p style="margin:0;font-size:16px;line-height:1.5">Ce module arrive dans une prochaine version de sa-admin.</p></div></sc-if>
'''
WARN='<sc-if value="{{ hasWarn }}"><div role="alert" style="margin:0 0 16px;padding:10px 14px;border:2px solid var(--color-accent-900);font-size:14px;line-height:1.4;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:240px">{{ warnTxt }}</span><button onClick="{{ retry }}" class="btn" style="min-height:32px">Réessayer</button></div></sc-if>\n'
mm=re.search(r'<main[^>]*>',M)
# Bandeau des demandes du terrain ouvertes (OK du superviseur / déblocage, urgences…), visible sur tous les écrans (07/12/2026)
DEMBAN=('<sc-if value="{{ hasDemBan }}"><section data-demban="1" role="status" aria-live="polite" style="margin:0 0 16px;padding:12px 16px;background:var(--color-accent-900);color:#ffffff;display:flex;flex-direction:column;gap:8px">'
  '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><b style="font:600 18px var(--font-heading);flex:1;min-width:220px">{{ demBanTitre }}</b>'
  '<button onClick="{{ demBanVoir }}" style="all:unset;cursor:pointer;font-size:14px;text-decoration:underline">Voir dans Monitoring</button></div>'
  '<sc-for list="{{ demBan }}" as="d"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:6px 0;border-top:1px solid rgba(255,255,255,.25)">'
  '<div style="flex:1;min-width:240px;display:flex;flex-direction:column;gap:2px"><span><b>{{ d.type }}</b> · {{ d.who }} · {{ d.site }} · <span style="font-variant-numeric:tabular-nums">{{ d.h }}</span></span>'
  '<sc-if value="{{ d.hasTxt }}"><span style="font-size:13px;opacity:.9">{{ d.txt }}</span></sc-if></div>'
  '<sc-if value="{{ d.hasPhoto }}"><button onClick="{{ d.openPhoto }}" style="all:unset;cursor:pointer;font-size:14px;text-decoration:underline">Photo</button></sc-if>'
  '<button onClick="{{ d.ok }}" style="all:unset;cursor:pointer;box-sizing:border-box;min-height:34px;padding:6px 14px;background:#ffffff;color:var(--color-accent-900);font-weight:600">{{ d.okLbl }}</button>'
  '<sc-if value="{{ d.canRef }}"><button onClick="{{ d.ref }}" style="all:unset;cursor:pointer;box-sizing:border-box;min-height:34px;padding:6px 14px;border:1px solid #ffffff">Refuser</button></sc-if></div></sc-for>'
  '<sc-if value="{{ hasDemBanPlus }}"><span style="font-size:13px">{{ demBanPlus }}</span></sc-if></section></sc-if>\n')
if mm: M=M[:mm.end()]+WARN+DEMBAN+LOAD+SOON+M[mm.end():]
else: print('!! <main> introuvable')

# ---------- Temps + Planning : navigation de semaine, libellés dynamiques ----------
NAV=lambda p,n,l:('<div style="display:flex;align-items:center;gap:8px"><button class="btn btn-secondary btn-icon" aria-label="Semaine précédente" onClick="{{ %s }}"><sa-i n="left" s="18"></sa-i></button><span style="font:600 20px var(--font-heading);padding:0 8px">{{ %s }}</span><button class="btn btn-secondary btn-icon" aria-label="Semaine suivante" onClick="{{ %s }}"><sa-i n="right" s="18"></sa-i></button></div>'%(p,l,n))
# Temps : navigation de semaine juste après l'ouverture du bloc
mt=re.search(r'(<sc-if value="\{\{ isTemps \}\}"[^>]*>\s*<div style="display:flex;flex-direction:column;gap:18px">)',M)
if mt: M=M.replace(mt.group(1),mt.group(1)+NAV('tPrev','tNext','tLabel'),1)
else: print('!! Temps intro')
# Cumul : en-tête dynamique (1re occurrence de Semaine 40 = Planning, 2e = Cumul, selon l'ordre du gabarit)
ip=M.find('value="{{ isPlanning }}"'); it=M.find('value="{{ isTemps }}"')
def swap_first(start,new_txt):
    k=M.find('Semaine 40',start); return M[:k]+new_txt+M[k+len('Semaine 40'):] if k>=0 else M
M=swap_first(ip if ip>=0 else 0,'{{ pLabel }}')
M=swap_first(M.find('value="{{ isCumulTab }}"'),'{{ tLabel }}')
# flèches du planning
def arrow(label,fn):
    global M
    k=M.find('aria-label="%s"'%label,ip)
    if k>=0: M=M[:k]+'onClick="{{ %s }}" '%fn+M[k:]
    else: print('!! flèche',label)
arrow('Semaine précédente','pPrev'); arrow('Semaine suivante','pNext')
rep('{{ r.hours }} h planifiées','{{ r.hours }}')
# Planning : couleur de l'employé (trait + fond du nom) et heures restantes sur le quota hebdomadaire
rep('display:flex;flex-direction:column;line-height:1.25;opacity:{{ r.op }}"><span style="font-weight:500">{{ r.nom }}</span><span style="font-size:12px">{{ r.hours }}</span></div>',
  'display:flex;flex-direction:column;gap:2px;line-height:1.25;opacity:{{ r.op }};border-left:6px solid {{ r.col }};background:{{ r.tete }}" data-emp-row><span style="font-weight:600">{{ r.nom }}</span><span style="font-size:12px">{{ r.hours }}</span>'
  '<sc-if value="{{ r.reste }}"><span data-quota style="font-size:12px;font-weight:600;color:{{ r.resteFg }}">{{ r.reste }}</span><span style="height:4px;background:rgba(0,0,0,.08);border-radius:2px;overflow:hidden;margin-top:2px"><span style="display:block;height:100%;width:{{ r.pct }}%;background:{{ r.col }}"></span></span></sc-if></div>')
rep('Valeurs produites par le calcul existant — affichage seulement, aucune règle modifiée','Lecture seule · heures des punchs terminés (● = punch en cours) · banque et heures sup. : SA Platform › Cumul')


# ---------- ÉTAPES 1-2 : dialogues de modification (WO/créneau/tâche) et fiche de site ----------
# Gradateur de livraison (bons de livraison non livrés) : une ligne par bon, 4 étapes
LIVROW=lambda v:('<button onClick="{{ %s.open }}" data-livraison="{{ %s.no }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:{{ %s.bd }};box-sizing:border-box;width:100%%">'
  '<span style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:15px">{{ %s.no }}</b><span style="flex:1;min-width:120px">{{ %s.client }}</span><span style="font-size:13px;font-weight:{{ %s.etFw }}">{{ %s.etape }}</span></span>'
  '<span role="img" aria-label="Étape : {{ %s.etape }}" style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px"><sc-for list="{{ %s.steps }}" as="st"><span style="display:flex;flex-direction:column;gap:3px"><i style="display:block;height:7px;background:{{ st.bg }}"></i><span style="font-size:11px;font-weight:{{ st.fw }}">{{ st.l }}</span></span></sc-for></span>'
  '<span style="font-size:12px">{{ %s.date }} · {{ %s.tech }} · {{ %s.art }}</span></button>')%((v,)*12)
LIVPANEL=lambda titre:('<sc-if value="{{ livOn }}"><section class="blueprint" data-livraisons style="display:flex;flex-direction:column"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>'
  '<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:10px;flex-wrap:wrap"><sa-i n="truck" s="18"></sa-i><span style="font:600 20px var(--font-heading)">'+titre+'</span><span style="flex:1;font-size:13px">{{ livResume }}</span><button class="btn btn-ghost" onClick="{{ livGo }}">Logistique</button></div>'
  '<div style="padding:12px 18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px"><sc-if value="{{ livNone }}"><span style="font-size:14px">Aucun bon de livraison en cours.</span></sc-if><sc-for list="{{ livRows }}" as="lv">'+LIVROW('lv')+'</sc-for></div></section></sc-if>')
FL=lambda lab,inner: '<div class="field"><label>%s</label>%s</div>'%(lab,inner)
SEL=lambda opts,fn:'<select class="input" onChange="{{ %s }}"><template data-sc="for" list="{{ %s }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'%(fn,opts)
SEG=lambda lst:'<div style="display:flex;border:1px solid var(--color-divider);align-self:flex-start"><template data-sc="for" list="{{ %s }}" as="t"><button onClick="{{ t.go }}" style="all:unset;cursor:pointer;white-space:nowrap;padding:7px 14px;font:600 15px var(--font-heading);border-right:1px solid var(--color-divider);background:{{ t.bg }};color:{{ t.fg }}">{{ t.label }}</button></template></div>'%lst
IF=lambda v,inner:'<template data-sc="if" value="{{ %s }}">%s</template>'%(v,inner)
BTNX=lambda cls,fn,txt:'<button class="btn %s" onClick="{{ %s }}" style="white-space:nowrap">%s</button>'%(cls,fn,txt)
DLGHEAD=lambda title,close:'<div style="display:flex;align-items:center;justify-content:space-between"><span class="dialog-title" style="font-size:24px">{{ %s }}</span><button class="btn btn-ghost btn-icon" onClick="{{ %s }}" aria-label="Fermer"><sa-i n="x" s="20"></sa-i></button></div>'%(title,close)
WRAP=lambda flag,bg,inner:'<template data-sc="if" value="{{ %s }}"><div class="dialog-backdrop" onClick="{{ %s }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(560px,100%%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:16px;padding:22px 24px;border:1px solid var(--color-text)">%s</div></div></template>\n'%(flag,bg,inner)
EDIT=WRAP('edOpen','edCloseBg',DLGHEAD('edTitle','edClose')+IF('edLoading','<div>Chargement…</div>')+IF('edReady',
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+IF('edCanDate',FL('Date','<input class="input" type="date" value="{{ edDate }}" onChange="{{ onEdDate }}">'))+IF('edShowHeure',FL('Heure','<input class="input" type="time" value="{{ edHeure }}" onChange="{{ onEdHeure }}">'))+'</div>'
  +IF('edMultiJour','<div style="font-size:13px">Tâche sur plusieurs jours : les dates se modifient dans SA Platform.</div>')
  +IF('edMulti','<div style="font-size:13px">Plusieurs techniciens assignés : la réassignation se fait dans SA Platform.</div>')
  +'<template data-sc="if" value="{{ edMultiFalse }}"></template>'
  +FL('Technicien',SEL('edTechOpts','onEdTech'))+FL('Statut',SEG('edStatuts'))
  +IF('edC0','<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+BTNX('btn-secondary','edAsk1','Supprimer')+IF('edSerie',BTNX('btn-secondary','edAsk2','Supprimer la série à venir'))+BTNX('btn-primary','edSave','Enregistrer')+'</div>')
  +IF('edC1','<div style="border:1px solid var(--color-text);padding:12px;font-size:15px">Supprimer cet élément ? Une copie de sécurité est conservée.</div><div class="dialog-actions" style="margin-top:0">'+BTNX('btn-secondary','edBack','Annuler')+BTNX('btn-primary','edDo1','Oui, supprimer')+'</div>')
  +IF('edC2','<div style="border:1px solid var(--color-text);padding:12px;font-size:15px">Supprimer les <b>{{ edSerieN }}</b> occurrences à venir de cette série (seulement celles non commencées) ? Une copie de sécurité est conservée.</div><div class="dialog-actions" style="margin-top:0">'+BTNX('btn-secondary','edBack','Annuler')+BTNX('btn-primary','edDo2','Oui, supprimer la série')+'</div>')))
SITE=WRAP('sdOpen','sdCloseBg',DLGHEAD('sdNom','sdClose')
  +FL('Nom du site','<input class="input" value="{{ sdNom }}" onChange="{{ onSdNom }}">')+FL('Adresse','<input class="input" value="{{ sdAddr }}" onChange="{{ onSdAddr }}">')
  +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+FL('Type de bassin',SEL('sdTypes','onSdType'))+FL('N° de contrat (optionnel)','<input class="input" value="{{ sdCode }}" onChange="{{ onSdCode }}">')+'</div>'
  +'<div style="font-size:13px">Le nom sert à relier les bons de travail : ne le changez que pour corriger une faute.</div>'
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+BTNX('btn-secondary','sdRelevés','Voir les relevés')+BTNX('btn-primary','sdSave','Enregistrer')+'</div>')
M=M.rstrip()+'\n'+EDIT+SITE
# créneaux/tâches/WO : cliquables dans la grille et dans les dossiers
ms=re.search(r'<div style="padding:5px 7px;border:1px solid var\(--color-text\);background:\{\{ s\.bg \}\}',M)
if ms: M=M.replace(ms.group(0),'<div onClick="{{ s.open }}" style="cursor:pointer;padding:5px 7px;border:1px solid var(--color-text);border-left:5px solid {{ s.col }};background:{{ s.bg }}',1)
else: print('!! slot')
mv=re.search(r'<tr>(<td style="padding:var\(--sa-row,8px\) 8px;white-space:nowrap;font-weight:500">\{\{ v\.date \}\})',M)
if mv: M=M.replace(mv.group(0),'<tr onClick="{{ v.open }}" style="cursor:pointer">'+mv.group(1),1)
else: print('!! visite')


# ---------- Sondages : saisie de clé, résultats masqués tant qu'elle n'est pas fournie ----------
# remplacé en entier par sondages.tpl.html (création, réutilisation, modification, résultats ; logique : sondages.js)
_b=block(M,'isSondages'); assert _b, 'ancre isSondages'
STPL=open(os.path.join(HERE,'sondages.tpl.html'),encoding='utf-8').read(); STPL=STPL[STPL.index('-->')+3:].strip()
M=M.replace(_b,STPL,1)
rep("this.setState({ dlg: true })","self.openDlg({})") if False else None


FL2=lambda lab,inner: '<div class="field"><label>%s</label>%s</div>'%(lab,inner)
FIX=('<template data-sc="if" value="{{ fxOpen }}"><div class="dialog-backdrop" onClick="{{ fxCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(460px,100%);background:var(--color-bg);padding:22px 24px;border:1px solid var(--color-text);display:flex;flex-direction:column;gap:14px">'
 '<div style="display:flex;align-items:center;justify-content:space-between"><span class="dialog-title" style="font-size:22px">Corriger un punch</span><button class="btn btn-ghost btn-icon" onClick="{{ fxClose }}" aria-label="Fermer"><sa-i n="x" s="20"></sa-i></button></div>'
 '<div style="font-size:14px">{{ fxTitle }}</div>'
 +FL2('Lieu','<input class="input" value="{{ fxLieu }}" onChange="{{ onFxLieu }}">')
 +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+FL2('Entrée','<input class="input" type="time" value="{{ fxEntree }}" onChange="{{ onFxEntree }}">')+FL2('Sortie','<input class="input" type="time" value="{{ fxSortie }}" onChange="{{ onFxSortie }}">')+'</div>'
 +'<div class="dialog-actions" style="margin-top:0"><button class="btn btn-secondary" onClick="{{ fxClose }}">Annuler</button><button class="btn btn-primary" onClick="{{ fxSave }}">Enregistrer</button></div></div></div></template>\n')
M=M.rstrip()+'\n'+FIX

b=block(M,'isInspections')
if b:
    nb=b.replace('<sc-if value="{{ isInspections }}">','<sc-if value="{{ isInspections }}"><sc-if value="{{ noHist }}"><div style="margin:12px 28px 0;padding:12px 14px;border:1px dashed var(--color-text);font-size:15px">{{ histMsg }}</div></sc-if>',1)
    M=M.replace(b,nb,1)
b=block(M,'isOperations')
if b:
    nb=b.replace('<sc-if value="{{ isOperations }}">','<sc-if value="{{ isOperations }}"><div style="margin:12px 28px 0">'+LIVPANEL('Livraisons en cours (tous les clients)')+'</div><sc-if value="{{ noDossier }}"><div style="margin:12px 28px 0;padding:12px 14px;border:1px dashed var(--color-text);font-size:15px">Aucun dossier pour ce filtre.</div></sc-if>',1)
    M=M.replace(b,nb,1)
_dl='<div style="font-size:12px">Contrat {{ d.contrat }} · sites</div>'
if M.count(_dl)==1: M=M.replace(_dl,'<sc-if value="{{ d.livs }}"><div data-dossier-livraisons style="display:flex;flex-direction:column;gap:6px"><div style="font-size:12px;font-weight:600">Livraisons en cours pour ce client</div><sc-for list="{{ d.livs }}" as="lv">'+LIVROW('lv')+'</sc-for></div></sc-if>'+_dl,1)
else: print('!! ancre dossier (livraisons)')
b=block(M,'isSites')
if b:
    nb=b.replace('<sc-if value="{{ isSites }}">','<sc-if value="{{ isSites }}"><sc-if value="{{ noNouveaux }}"><div style="margin:12px 28px 0;padding:12px 14px;border:1px dashed var(--color-text);font-size:15px">Aucun site détecté automatiquement en attente.</div></sc-if>',1)
    M=M.replace(b,nb,1)


# ---------- TEMPS · PAIE (gestion complète, comme SA Platform) et STATS ----------
TH='<th style="text-transform:none;letter-spacing:0;font-size:12px;%s">%s</th>'
TD='<td style="padding:var(--sa-row,10px) 8px;%s">%s</td>'
CARD=lambda inner,st='': '<section class="blueprint" style="display:flex;flex-direction:column;%s"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>%s</section>'%(st,inner)
NAV=lambda prev,lab,nxt,today: ('<div style="display:flex;align-items:center;gap:8px"><button class="btn btn-secondary btn-icon" aria-label="Semaine précédente" onClick="{{ %s }}"><sa-i n="left" s="18"></sa-i></button>'
  '<span style="font:600 20px var(--font-heading);padding:0 8px">{{ %s }}</span><button class="btn btn-secondary btn-icon" aria-label="Semaine suivante" onClick="{{ %s }}"><sa-i n="right" s="18"></sa-i></button>'
  '<button class="btn btn-ghost" onClick="{{ %s }}">Cette semaine</button></div>')%(prev,lab,nxt,today)
TABS=('<div style="display:flex;border:1px solid var(--color-divider)"><sc-for list="{{ tempsTabs }}" as="t"><button onClick="{{ t.go }}" style="all:unset;cursor:pointer;white-space:nowrap;padding:8px 18px;font:600 16px var(--font-heading);border-right:1px solid var(--color-divider);background:{{ t.bg }};color:{{ t.fg }}">{{ t.label }} <span style="font-weight:400">{{ t.n }}</span></button></sc-for></div>')
SEMAINE=CARD('<div style="padding:12px 18px;border-bottom:1px solid var(--color-divider);display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><span style="font:600 22px var(--font-heading)">Équipe : {{ tTeam }}</span><span style="font-size:14px">{{ tTeamSupp }}</span></div>'
  '<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Technicien')+'<sc-for list="{{ tDays }}" as="w">'+TH%('text-align:center;background:{{ w.bg }}','{{ w.label }}')+'</sc-for>'
  +TH%('text-align:right','Total')+TH%('text-align:right','Régulières')+TH%('text-align:right','Supp.')+TH%('','État')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ tRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:500;white-space:nowrap"><button onClick="{{ r.fiche }}" title="Ouvrir la feuille de cet employé" style="all:unset;cursor:pointer;text-decoration:underline;text-underline-offset:3px">{{ r.nom }}</button></td>'
  '<sc-for list="{{ r.jours }}" as="j"><td style="padding:2px;text-align:center"><button onClick="{{ j.open }}" style="all:unset;cursor:pointer;display:block;min-width:58px;padding:7px 4px;background:{{ j.bg }};font-variant-numeric:tabular-nums">{{ j.txt }} <b>{{ j.ok }}</b></button></td></sc-for>'
  +TD%('text-align:right;font:600 16px var(--font-heading);white-space:nowrap','{{ r.total }}')+TD%('text-align:right;white-space:nowrap','{{ r.reg }}')+TD%('text-align:right;white-space:nowrap;color:{{ r.suppFg }}','{{ r.supp }}')
  +TD%('font-size:13px;white-space:nowrap','{{ r.etat }}')+'<td style="padding:4px 18px 4px 8px"><sc-if value="{{ r.canApprove }}"><button class="btn btn-secondary" onClick="{{ r.approve }}" style="white-space:nowrap">Approuver la semaine</button></sc-if></td></tr></sc-for></tbody></table>'
  '<sc-if value="{{ noTRows }}"><div style="padding:14px 18px">Aucun employé actif.</div></sc-if>'
  '<div style="padding:10px 18px;font-size:13px;border-top:1px solid var(--color-divider)">Touchez une journée pour voir, corriger, ajouter ou supprimer des punchs. ● = punch en cours · ✓ = journée approuvée · 40 h régulières, le surplus en supplémentaires.</div>','overflow-x:auto')
PAIE=('<div data-paie-debut style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600">Semaine de paie</span>'+SEG('paieDebuts')+'<span style="font-size:13px;flex:1;min-width:220px">{{ paieDebutTxt }}</span></div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:14px">{{ paieCount }}</span><button class="btn btn-ghost" onClick="{{ paieAll }}">Tout</button><button class="btn btn-ghost" onClick="{{ paieNoneSel }}">Aucun</button>'
  +SEG('paieModes')+'<span style="flex:1"></span><button class="btn btn-primary" onClick="{{ paieXlsx }}" style="gap:8px"><sa-i n="download" s="17"></sa-i>Télécharger Excel</button>'
  '<button class="btn btn-secondary" onClick="{{ paiePrint }}">Imprimer</button><button class="btn btn-secondary" onClick="{{ paieSent }}">Marquer envoyée(s) à la paie</button></div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label style="font-size:14px" for="emailPaie">Courriel de la paie</label><input id="emailPaie" class="input" type="email" placeholder="paie@exemple.com" value="{{ emailPaie }}" onInput="{{ onEmailPaie }}" style="max-width:280px">'
  '<button class="btn btn-secondary" onClick="{{ paieMail }}" style="gap:8px"><sa-i n="send" s="16"></sa-i>Préparer le courriel à la paie</button><span style="font-size:13px">Télécharge l’Excel, ouvre votre logiciel de courriel avec le résumé et marque les feuilles envoyées — il reste à joindre le fichier.</span></div>'
  '<div style="font-size:13px">Heures en décimal pour la paie (7,25 = 7 h 15). La feuille regroupe les punchs d’une même journée sur un même lieu et ODT ; le journal les montre un par un. Le fichier Excel contient un sommaire, une feuille par employé et le journal complet.</div>'
  +CARD('<sc-for list="{{ paie }}" as="p"><div style="display:grid;grid-template-columns:40px minmax(160px,1.4fr) repeat(3,90px) 70px minmax(160px,1.6fr) 44px;gap:10px;align-items:center;padding:10px 18px;border-bottom:1px solid var(--color-divider)">'
  '<button onClick="{{ p.toggle }}" aria-label="Sélectionner" style="all:unset;cursor:pointer;width:24px;height:24px;border:1.5px solid var(--color-text);background:{{ p.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ p.on }}"><sa-i n="check" s="16" w="2.5"></sa-i></sc-if></button>'
  '<span style="font-weight:500">{{ p.nom }}</span><span style="text-align:right;font:600 16px var(--font-heading)">{{ p.total }} h</span><span style="text-align:right">{{ p.reg }} rég.</span><span style="text-align:right">{{ p.supp }} supp.</span><span style="text-align:right">{{ p.punchs }}</span>'
  '<span style="font-size:13px">{{ p.statut }}</span><button class="btn btn-ghost btn-icon" onClick="{{ p.expand }}" aria-label="Détail"><sa-i n="{{ p.chev }}" s="18"></sa-i></button></div>'
  '<sc-if value="{{ p.open }}"><div style="padding:6px 18px 14px 68px;border-bottom:1px solid var(--color-divider);background:var(--color-accent-100)"><button class="btn btn-ghost" onClick="{{ p.mail }}" style="gap:6px;margin-top:4px"><sa-i n="send" s="15"></sa-i>{{ p.mailLbl }}</button><sc-for list="{{ p.detail }}" as="d"><div style="font:600 15px var(--font-heading);margin-top:8px">{{ d.jour }}</div>'
  '<sc-for list="{{ d.lines }}" as="l"><div style="display:grid;grid-template-columns:minmax(160px,2fr) 90px 120px 70px minmax(120px,1.4fr);gap:10px;font-size:14px;padding:3px 0"><span>{{ l.lieu }}</span><span>{{ l.odt }}</span><span>{{ l.debut }} → {{ l.fin }}</span><span style="text-align:right">{{ l.h }}</span><span style="font-size:12px">{{ l.note }}</span></div></sc-for></sc-for></div></sc-if></sc-for>'
  '<sc-if value="{{ paieNone }}"><div style="padding:14px 18px">Aucune heure cette semaine.</div></sc-if>','overflow-x:auto'))
# Corrections des heures par les employés : réglages communs + historique (qui, quand, avant / après, motif)
CORR=('<div data-corr style="display:flex;flex-direction:column;gap:14px">'
  +CARD('<div style="padding:14px 18px;display:flex;flex-direction:column;gap:10px"><h3 style="margin:0;font-size:20px">Corrections des heures par les techniciens</h3>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600;min-width:190px">Corrections dans sa-terrain</span>'+SEG('corrActifs')+'</div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600;min-width:190px">Jusqu’à combien de jours</span>'+SEG('corrDelais')+'</div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600;min-width:190px">Approbation du superviseur</span>'+SEG('corrApprobs')+'</div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600;min-width:190px">Motif</span>'+SEG('corrMotifs')+'</div>'
  '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-weight:600;min-width:190px">Pas de motif exigé pour</span>'+SEG('corrDispenses')+'<span style="font-size:13px">{{ corrDispTxt }}</span></div>'
  '<div style="font-size:13px">{{ corrRegTxt }}</div></div>')
  +'<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h3 style="margin:0;font-size:20px">Historique des corrections</h3><span style="font-size:14px">{{ corrCount }}</span><span style="flex:1"></span>'
  '<select class="input" aria-label="Employé" onChange="{{ onCorrQ }}" style="max-width:240px"><template data-sc="for" list="{{ corrEmps }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select></div>'
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Quand')+TH%('','Employé')+TH%('','Jour')+TH%('','Action')+TH%('','Avant')+TH%('','Après')+TH%('','Motif')+TH%('','Par')+TH%('','État')+'</tr></thead><tbody>'
  '<sc-for list="{{ corrRows }}" as="r"><tr style="background:{{ r.bg }}"><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;white-space:nowrap">{{ r.quand }}</td>'
  '<td style="padding:4px 8px;white-space:nowrap"><button onClick="{{ r.open }}" title="Ouvrir la journée" style="all:unset;cursor:pointer;text-decoration:underline;text-underline-offset:3px">{{ r.emp }}</button></td>'
  +TD%('white-space:nowrap','{{ r.jour }}')+TD%('','{{ r.action }}')+TD%('','{{ r.avant }}')+TD%('','{{ r.apres }}')+TD%('','{{ r.motif }}')+TD%('font-size:13px','{{ r.par }}')+TD%('font-size:13px;white-space:nowrap','{{ r.etat }}')+'</tr></sc-for></tbody></table>'
  '<sc-if value="{{ corrNone }}"><div style="padding:14px 18px">Aucune correction cette semaine.</div></sc-if>'
  '<div style="padding:10px 18px;font-size:13px;border-top:1px solid var(--color-divider)">Chaque ajout, correction ou suppression d’un punch (par l’employé ou au bureau) garde l’heure d’avant, la nouvelle heure, le motif, qui et quand. Touchez un nom pour ouvrir la journée.</div>','overflow-x:auto')
  +'</div>')
CUMUL=CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Technicien')+TH%('text-align:right','{{ tLabel }}')+TH%('text-align:right','Cumul saison')+'</tr></thead><tbody><sc-for list="{{ tempsRows }}" as="r"><tr style="opacity:{{ r.op }}">'
  '<td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:500">{{ r.nom }}</td>'+TD%('text-align:right','{{ r.semaine }}')+TD%('text-align:right;font:600 16px var(--font-heading);padding-right:18px','{{ r.cumul }}')+'</tr></sc-for></tbody></table>','overflow-x:auto')
EMP=('<div style="display:flex;flex-direction:column;gap:14px">'
  '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><label for="eUid" style="font-weight:600">Employé</label><select id="eUid" class="input" onChange="{{ onEUid }}" style="max-width:280px;font-weight:600"><template data-sc="for" list="{{ eEmps }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
  '<button class="btn btn-secondary" onClick="{{ eYest }}">Hier</button><button class="btn btn-secondary" onClick="{{ eToday }}">Aujourd’hui</button><span style="flex:1"></span><span style="font-weight:600">{{ eEtat }}</span></div>'
  +SEG('eChips')
  +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px"><sc-for list="{{ eSum }}" as="k">'+CARD('<div style="padding:10px 14px;display:flex;flex-direction:column"><span style="font-size:13px">{{ k.l }}</span><span style="font:600 26px/1.1 var(--font-heading)">{{ k.v }}</span></div>')+'</sc-for></div>'
  +'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" onClick="{{ ePrint }}">Imprimer la feuille</button><button class="btn btn-secondary" onClick="{{ eXlsx }}" style="gap:6px"><sa-i n="download" s="16"></sa-i>Excel</button>'
  '<button class="btn btn-secondary" onClick="{{ eMailEmp }}" style="gap:6px"><sa-i n="send" s="16"></sa-i>Courriel à l’employé</button><button class="btn btn-secondary" onClick="{{ eMailPaie }}" style="gap:6px"><sa-i n="send" s="16"></sa-i>Courriel à la paie</button>'
  '<button class="btn btn-secondary" onClick="{{ eSent }}">Marquer envoyée à la paie</button><sc-if value="{{ eCanApprove }}"><button class="btn btn-secondary" onClick="{{ eApprove }}">Approuver la semaine</button></sc-if>'
  '<span style="flex:1"></span><button class="btn btn-secondary" onClick="{{ eAdd }}">+ Ajouter un punch</button><button class="btn btn-secondary" onClick="{{ eOdt }}">+ Bon de travail assigné</button></div>'
  '<sc-if value="{{ eLoading }}"><div>Chargement de la feuille…</div></sc-if><sc-if value="{{ eNoRow }}"><div style="border:1px dashed var(--color-text);padding:12px">Aucune feuille cette semaine pour cet employé. « Ajouter un punch » la crée.</div></sc-if>'
  '<sc-for list="{{ eDays }}" as="d">'+CARD('<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span style="font:600 20px var(--font-heading)">{{ d.jour }}</span><span style="font:600 18px var(--font-heading)">{{ d.tot }}</span><span style="flex:1"></span>'
    '<sc-if value="{{ d.canApprove }}"><button class="btn btn-ghost" onClick="{{ d.approve }}">Approuver la journée</button></sc-if><button class="btn btn-ghost" onClick="{{ d.add }}">+ Punch</button></div>'
    '<sc-if value="{{ d.none }}"><div style="padding:10px 18px;font-size:14px">Aucun punch.</div></sc-if>'
    '<sc-for list="{{ d.punchs }}" as="p"><div style="padding:10px 18px 10px 14px;border-bottom:1px solid var(--color-divider);border-left:4px solid {{ p.bd }};display:flex;flex-direction:column;gap:4px">'
    '<div style="display:flex;gap:12px;align-items:baseline;flex-wrap:wrap"><span style="font:600 16px var(--font-heading);min-width:120px">{{ p.h }}</span><b style="font-size:15px">{{ p.lieu }}</b><span>{{ p.odt }}</span><span style="flex:1"></span><span style="font:600 16px var(--font-heading)">{{ p.dur }}</span></div>'
    '<sc-if value="{{ p.detail }}"><div style="font-size:14px">{{ p.detail }}</div></sc-if>'
    '<sc-if value="{{ p.hasNotes }}"><div style="font-size:14px"><b>Commentaire :</b> {{ p.notes }}</div></sc-if>'
    '<sc-if value="{{ p.hasMes }}"><div style="font-size:14px"><b>Mesures :</b> {{ p.mes }}</div></sc-if>'
    '<sc-if value="{{ p.hasFiles }}"><div style="font-size:13px"><b>Pièces :</b> {{ p.files }}</div></sc-if>'
    '<sc-if value="{{ p.hasLien }}"><div style="font-size:13px">{{ p.lien }}</div></sc-if><sc-if value="{{ p.hasKm }}"><div style="font-size:13px">{{ p.km }}</div></sc-if>'
    '<sc-if value="{{ p.hasHist }}"><div style="font-size:13px;border-left:2px solid var(--color-divider);padding-left:8px"><b>Historique :</b><sc-for list="{{ p.hist }}" as="h"><div>{{ h.t }}</div></sc-for></div></sc-if>'
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="font-size:12px;flex:1">{{ p.tags }}</span><sc-if value="{{ p.hasGps }}"><a href="{{ p.gps }}" target="_blank" rel="noopener" style="font-size:13px">{{ p.gpsLbl }}</a></sc-if>'
    '<button class="btn btn-ghost" onClick="{{ p.odtNew }}">Créer un ODT / bon de travail</button><button class="btn btn-secondary" onClick="{{ p.edit }}">Corriger</button></div></div></sc-for>')+'</sc-for>'
  '</div>')
bt=block(M,'isTemps')
if bt:
    SUIVI=block(bt,'isSuiviTab')
    TEMPS=('<sc-if value="{{ isTemps }}"><div style="display:flex;flex-direction:column;gap:18px"><div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">'
      +NAV('tPrev','tLabel','tNext','tToday')+TABS+'</div>'
      '<sc-if value="{{ tWeekLoading }}"><div>Chargement de la semaine…</div></sc-if><sc-if value="{{ tWeekErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ tWeekErr }}</div></sc-if>'
      '<sc-if value="{{ isTempsTab }}">'+SEMAINE+'</sc-if><sc-if value="{{ isEmpTab }}">'+EMP+'</sc-if>'+(SUIVI or '')+'<sc-if value="{{ isCorrTab }}">'+CORR+'</sc-if><sc-if value="{{ isPaieTab }}">'+PAIE+'</sc-if><sc-if value="{{ isCumulTab }}">'+CUMUL+'</sc-if></div></sc-if>')
    if not SUIVI: print('!! bloc isSuiviTab')
    STATS=('<sc-if value="{{ isStats }}"><div style="display:flex;flex-direction:column;gap:18px">'+NAV('sPrev','sLabel','sNext','sToday')
      +'<sc-if value="{{ sLoading }}"><div>Chargement…</div></sc-if>'
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px"><sc-for list="{{ sKpis }}" as="k">'+CARD('<div style="padding:14px 18px;display:flex;flex-direction:column;gap:4px"><span style="font-size:13px">{{ k.l }}</span><span style="font:600 34px/1 var(--font-heading)">{{ k.v }}</span><span style="font-size:12px">{{ k.s }}</span></div>')+'</sc-for></div>'
      +CARD('<h3 style="margin:0;padding:14px 18px 6px;font-size:20px">Heures par employé</h3><sc-for list="{{ sBars }}" as="b"><button onClick="{{ b.open }}" style="all:unset;cursor:pointer;display:grid;grid-template-columns:minmax(140px,220px) minmax(0,1fr) 150px;gap:12px;align-items:center;padding:6px 18px">'
      '<span style="font-weight:500">{{ b.nom }}</span><span style="height:18px;background:var(--color-accent-100);position:relative"><span style="position:absolute;left:0;top:0;bottom:0;width:{{ b.w }}%;background:{{ b.bg }}"></span></span><span style="text-align:right;font-variant-numeric:tabular-nums">{{ b.h }} <span style="font-size:12px">{{ b.sub }}</span></span></button></sc-for>'
      '<sc-if value="{{ sNoBars }}"><div style="padding:6px 18px 14px">Aucune heure cette semaine.</div></sc-if><div style="height:10px"></div>')
      +CARD('<h3 style="margin:0;padding:14px 18px 6px;font-size:20px">Bons de travail par statut</h3><div style="display:flex;gap:28px;padding:4px 18px 16px;flex-wrap:wrap"><sc-for list="{{ sWo }}" as="w"><div style="display:flex;flex-direction:column"><span style="font-size:13px">{{ w.l }}</span><span style="font:600 28px var(--font-heading)">{{ w.n }}</span></div></sc-for></div>')
      +CARD('<h3 style="margin:0;padding:14px 18px 6px;font-size:20px">Analyse par Claude · rapport de l’équipe</h3><div style="padding:0 18px 16px;display:flex;flex-direction:column;gap:10px"><span style="font-size:14px">Toutes les heures de la semaine (une ligne par punch, totaux, comparaison avec la semaine précédente), les bons de travail ouverts et le stock bas — au même format que SA Platform. « Analyser avec Claude » copie le rapport avec une demande d’analyse (heures supplémentaires, anomalies, charge, actions) et ouvre Claude : il reste à coller.</span>'
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" onClick="{{ sClaude }}" style="gap:8px"><sa-i n="send" s="16"></sa-i>Analyser avec Claude</button><button class="btn btn-secondary" onClick="{{ sCopyPrompt }}">Copier avec la demande d’analyse</button><button class="btn btn-secondary" onClick="{{ sCopy }}">Copier les données seules</button><button class="btn btn-secondary" onClick="{{ sDownload }}">Télécharger (.txt)</button><button class="btn btn-secondary" onClick="{{ sXlsx }}">Feuilles de temps Excel</button></div></div>')
      +'</div></sc-if>\n')
    M=M.replace(bt,TEMPS+STATS,1)
else: print('!! bloc isTemps')
HJ=WRAP('hjOpen','hjCloseBg',DLGHEAD('hjTitle','hjClose')+IF('hjLoading','<div>Chargement…</div>')
  +'<div style="display:flex;gap:10px;align-items:baseline"><span style="font:600 28px var(--font-heading)">{{ hjTotal }}</span><span>{{ hjCount }}</span></div>'
  +'<sc-for list="{{ hjTasks }}" as="t"><button onClick="{{ t.edit }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--color-divider);border-left:4px solid {{ t.bd }}">'
  '<span style="display:flex;justify-content:space-between;gap:10px"><b>{{ t.lieu }}</b><span style="font:600 16px var(--font-heading)">{{ t.dur }}</span></span><span style="font-size:14px">{{ t.h }} {{ t.detail }}</span><span style="font-size:12px">{{ t.tags }}</span></button></sc-for>'
  +IF('hjEmpty','<div>Aucun punch ce jour.</div>')
  +IF('hpOpen','<div style="border:1px solid var(--color-text);padding:14px;display:flex;flex-direction:column;gap:12px"><b style="font-size:18px">{{ hpTitle }}</b>'
    +FL('Lieu / site','<input class="input" value="{{ hpLieu }}" onInput="{{ onHpLieu }}">')
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+FL('Début','<input class="input" type="time" value="{{ hpStart }}" onInput="{{ onHpStart }}">')+FL('Fin','<input class="input" type="time" value="{{ hpEnd }}" onInput="{{ onHpEnd }}">')+'</div>'
    +'<div style="display:grid;grid-template-columns:1fr 2fr;gap:12px">'+FL('ODT','<input class="input" value="{{ hpOdt }}" onInput="{{ onHpOdt }}">')+FL('Détail','<input class="input" value="{{ hpDetail }}" onInput="{{ onHpDetail }}">')+'</div>'
    +IF('hpActive','<div style="font-size:13px">Punch en cours : laissez la fin vide pour qu’il continue.</div>')
    +'<div style="font-size:13px">Chaque correction est inscrite au journal d’audit (qui, quoi, quand).</div>'
    +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+BTNX('btn-secondary','hpCancel','Annuler')+IF('hpCanDel',BTNX('btn-secondary','hpDel','{{ hpDelLbl }}'))+BTNX('btn-primary','hpSave','Enregistrer')+'</div></div>')
  +IF('hpClosed','<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+BTNX('btn-secondary','hjAdd','Ajouter un punch')+IF('hjCanApprove',BTNX('btn-primary','hjApprove','Approuver la journée'))+'</div>'))
M=M.rstrip()+'\n'+HJ

rep('<span>Nouveau créneau ou série</span></button>','<span>Nouveau bon, créneau ou tâche</span></button>',1)
M=M.replace('<button class="btn btn-primary blueprint" onClick="{{ openDlg }}"','<button class="btn btn-secondary" onClick="{{ pPrint }}" style="white-space:nowrap">Imprimer la semaine</button><button class="btn btn-primary blueprint" onClick="{{ openDlg }}"',1)
# ---------- ÉDITEUR COMPLET : bon de travail · créneau · tâche planning ----------
CHK=lambda lst,lab: ('<div style="display:flex;flex-wrap:wrap;gap:6px"><sc-for list="{{ %s }}" as="c"><button onClick="{{ c.go }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--color-divider)">'
  '<span style="width:16px;height:16px;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="12" w="3"></sa-i></sc-if></span>{{ c.%s }}</button></sc-for></div>')%(lst,lab)
CBX=lambda val,fn,txt:'<label style="display:flex;align-items:center;gap:8px;font-size:14px"><input type="checkbox" checked="{{ %s }}" onChange="{{ %s }}">%s</label>'%(val,fn,txt)
G2=lambda a,b:'<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+a+b+'</div>'
INP=lambda val,fn,t='text',extra='':'<input class="input" type="%s" value="{{ %s }}" onInput="{{ %s }}"%s>'%(t,val,fn,extra)
TXT=lambda val,fn,ph:'<textarea class="input" value="{{ %s }}" onInput="{{ %s }}" placeholder="%s" style="min-height:70px"></textarea>'%(val,fn,ph)
WHEN=(IF('feNew',FL('Quand ?',SEG('whenModes'))
   +IF('whenJour',FL('Date',INP('wDebut','onWDebut','date')))
   +IF('whenPlage',G2(FL('Du',INP('wDebut','onWDebut','date')),FL('Au',INP('wFin','onWFin','date'))))
   # Bon de travail sur plusieurs journées : chaque journée réglée dès la création (heures, techniciens), retirable
   +IF('woPlage',FL('Journées de travail','<div style="display:flex;flex-direction:column"><sc-for list="{{ woPlageJours }}" as="j"><div style="display:flex;flex-direction:column;gap:6px;padding:8px 0;border-bottom:1px solid var(--color-divider);opacity:{{ j.op }}">'
     '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button onClick="{{ j.toggle }}" aria-label="Garder cette journée" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;min-width:230px;font-weight:600;font-size:14px">'
     '<span style="width:18px;height:18px;border:1.5px solid var(--color-text);background:{{ j.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ j.on }}"><sa-i n="check" s="12" w="3"></sa-i></sc-if></span>{{ j.l }}</button>'
     '<sc-if value="{{ j.on }}"><label style="display:flex;align-items:center;gap:6px;font-size:13px">Début<input class="input" type="time" value="{{ j.hd }}" onChange="{{ j.onHD }}" style="width:120px"></label>'
     '<label style="display:flex;align-items:center;gap:6px;font-size:13px">Fin<input class="input" type="time" value="{{ j.hf }}" onChange="{{ j.onHF }}" style="width:120px"></label></sc-if></div>'
     '<sc-if value="{{ j.on }}"><div style="display:flex;flex-wrap:wrap;gap:6px"><sc-for list="{{ j.techs }}" as="c"><button onClick="{{ c.go }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--color-divider);font-size:13px">'
     '<span style="width:14px;height:14px;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="10" w="3"></sa-i></sc-if></span>{{ c.l }}</button></sc-for></div></sc-if></div></sc-for></div>'))
   +IF('whenRec',G2(FL('Première date',INP('wDebut','onWDebut','date')),FL('Jusqu’au',INP('wFin','onWFin','date')))+SEG('recOpts')
       +'<div style="display:flex;gap:6px"><sc-for list="{{ dayToggles }}" as="d"><button onClick="{{ d.go }}" style="all:unset;cursor:pointer;width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-weight:600;background:{{ d.bg }};color:{{ d.fg }}">{{ d.l }}</button></sc-for></div>')
   +'<div style="font-size:13px">{{ whenCount }}</div>'))
FEDLG=('<template data-sc="if" value="{{ feOpen }}"><div class="dialog-backdrop" onClick="{{ feCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(720px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('feTitle','feClose')+IF('feLoading','<div>Chargement…</div>')
  +IF('feReady',IF('feNew',SEG('feKinds'))
    +'<datalist id="saSites"><sc-for list="{{ sitesList }}" as="s"><option value="{{ s.v }}"></option></sc-for></datalist>'
    +IF('isWO',G2(FL('Client','<input class="input" list="saSites" value="{{ fClient }}" onInput="{{ onClient }}" placeholder="Nom du client ou du site">'),FL('Site / adresse',INP('fSite','onSite')))+IF('woEntOn',CBX('woEnt','onWoEnt','Contrat d’entretien (site sous gestion) — « {{ woEntSite }} » toujours affiché au mur de contrôle'))
       +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+FL('Type',SEL('fTypes','onType'))+FL('Priorité',SEL('fPrios','onPrio'))+FL('Statut',SEL('fStats','onStat'))+'</div>'
       +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+FL('Heure début',INP('fHD','onHD','time'))+FL('Heure fin',INP('fHF','onHF','time'))+FL('Ordre','<input class="input" type="number" min="1" step="1" inputmode="numeric" value="{{ fOrdre }}" onInput="{{ onOrdre }}" placeholder="1, 2, 3…">')+'</div>'
       +FL('{{ odtLbl }}',INP('fOdt','onOdt','text',' placeholder="N° d’ODT (ex. 24-1187)"'))
       +IF('hasWoOdtAvert','<div role="alert" style="font-size:13px;border-left:3px solid var(--color-accent-900);padding:4px 10px">{{ woOdtAvert }}</div>')
       +IF('hasWoBl','<button class="btn btn-secondary" onClick="{{ woBl }}" style="align-self:flex-start;gap:6px"><sa-i n="truck" s="16"></sa-i>{{ woBlLbl }}</button>')
       +IF('isHivWO','<div style="font-size:13px;border-left:3px solid var(--color-text);padding:4px 10px">{{ hivWoNote }}</div>'))
    +IF('isPlanF',G2(FL('Client / site','<input class="input" list="saSites" value="{{ fClient }}" onInput="{{ onClient }}">'),FL('Adresse',INP('fAddr','onAddr')))
       +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+FL('Heure début',INP('fHeure','onHeure','time'))+FL('Heure fin',INP('fHF','onHF','time'))+FL('Ordre','<input class="input" type="number" min="1" step="1" inputmode="numeric" value="{{ fOrdre }}" onInput="{{ onOrdre }}" placeholder="1, 2, 3…">')+'</div>'
       +G2(FL('Type',SEL('fTypes','onType')),FL('Statut',SEL('fStats','onStat')))
       +IF('hasWoLinks',FL('Bon de travail lié (optionnel)','<select class="input" onChange="{{ onWo }}"><option value="">— Aucun —</option><sc-for list="{{ fWo }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>')))
    +IF('isPT',G2(FL('Titre',INP('fTitre','onTitre')),FL('Site (optionnel)','<input class="input" list="saSites" value="{{ fSiteNom }}" onInput="{{ onSiteNom }}">'))
       +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+FL('Heure début',INP('fHD','onHD','time'))+FL('Heure fin',INP('fHF','onHF','time'))+FL('Ordre','<input class="input" type="number" min="1" step="1" inputmode="numeric" value="{{ fOrdre }}" onInput="{{ onOrdre }}" placeholder="1, 2, 3…">')+'</div>'
       +FL('Statut',SEL('fStats','onStat')))
    +WHEN
    +IF('feEditDate',IF('isPT',G2(FL('Du',INP('fDD','onDD','date')),FL('Au',INP('fDF','onDF','date'))))+IF('isNotPT',FL('Date',INP('fDate','onDate','date'))))
    # Bon de travail prolongé : journées de plus (tâches planning liées), sans dupliquer le bon
    +IF('woSuiteShow',FL('Journées de travail','<div style="display:flex;flex-direction:column;gap:8px">'
        '<div style="font-size:13px">{{ woSuiteAide }}</div>'
        +IF('woSuiteLoading','<div style="font-size:13px">Chargement…</div>')
        +IF('woSuiteReady','<div style="display:flex;flex-direction:column"><sc-for list="{{ woSuite }}" as="j"><div style="display:flex;flex-direction:column;gap:6px;padding:6px 0;border-bottom:1px solid var(--color-divider)"><div style="display:flex;align-items:center;gap:8px;min-height:30px"><span style="flex:1;font-size:14px;font-weight:600">{{ j.l }}</span><sc-if value="{{ j.canDel }}"><button class="btn btn-ghost btn-icon" onClick="{{ j.del }}" aria-label="Retirer cette journée" title="Retirer cette journée"><sa-i n="x" s="16"></sa-i></button></sc-if></div>'
          '<sc-if value="{{ j.edit0 }}"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label style="display:flex;align-items:center;gap:6px;font-size:13px">Date<input class="input" type="date" value="{{ j.d }}" onChange="{{ j.onD }}" style="width:160px"></label>'
          '<label style="display:flex;align-items:center;gap:6px;font-size:13px">Début<input class="input" type="time" value="{{ j.hd }}" onChange="{{ j.onHD }}" style="width:120px"></label>'
          '<label style="display:flex;align-items:center;gap:6px;font-size:13px">Fin<input class="input" type="time" value="{{ j.hf }}" onChange="{{ j.onHF }}" style="width:120px"></label></div></sc-if>'
          '<sc-if value="{{ j.hasSous }}"><div style="font-size:13px">{{ j.sous }}</div></sc-if>'
          '<sc-if value="{{ j.edit }}"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label style="display:flex;align-items:center;gap:6px;font-size:13px">Début<input class="input" type="time" value="{{ j.hd }}" onChange="{{ j.onHD }}" style="width:120px"></label>'
          '<label style="display:flex;align-items:center;gap:6px;font-size:13px">Fin<input class="input" type="time" value="{{ j.hf }}" onChange="{{ j.onHF }}" style="width:120px"></label></div>'
          '<div style="display:flex;flex-wrap:wrap;gap:6px"><sc-for list="{{ j.techs }}" as="c"><button onClick="{{ c.go }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--color-divider);font-size:13px">'
          '<span style="width:14px;height:14px;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="10" w="3"></sa-i></sc-if></span>{{ c.l }}</button></sc-for></div></sc-if></div></sc-for></div>'
          '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="input" type="date" value="{{ woSuiteDate }}" onInput="{{ onWoSuiteDate }}" aria-label="Journée à ajouter" style="flex:1;min-width:150px">'
          '<input class="input" type="time" value="{{ woSuiteHD }}" onInput="{{ onWoSuiteHD }}" aria-label="Heure de début (optionnelle)" title="Heure de début (optionnelle)" style="width:120px"><input class="input" type="time" value="{{ woSuiteHF }}" onInput="{{ onWoSuiteHF }}" aria-label="Heure de fin (optionnelle)" title="Heure de fin (optionnelle)" style="width:120px">'
          '<button class="btn btn-secondary" onClick="{{ woProlonger }}">{{ woProlongerLbl }}</button></div>'
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span style="font-size:13px">Répéter</span><select class="input" onChange="{{ onWoSuiteRec }}" aria-label="Répéter la journée" style="width:auto"><sc-for list="{{ woSuiteRecs }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>'
          '<sc-if value="{{ woSuiteRepete }}"><label style="display:flex;align-items:center;gap:6px;font-size:13px">jusqu’au<input class="input" type="date" value="{{ woSuiteFin }}" onInput="{{ onWoSuiteFin }}" style="width:160px"></label></sc-if></div>'
          '<sc-if value="{{ woSuiteRepete }}"><div style="font-size:13px">{{ woSuiteRecTxt }}</div></sc-if>')+'</div>'))
    # Bon récurrent modifiable après sa création : visites de la série, portée de l'enregistrement, règle, ajout, arrêt, détacher
    +IF('woSerieShow',FL('Série récurrente','<div style="display:flex;flex-direction:column;gap:10px">'
        +IF('serieLoading','<div style="font-size:13px">Chargement…</div>')
        +IF('serieReady','<div style="font-size:14px;font-weight:600">{{ serieTitre }}</div>'
          '<div style="display:flex;flex-direction:column;max-height:220px;overflow-y:auto;border:1px solid var(--color-divider)"><sc-for list="{{ serieVisites }}" as="v"><button onClick="{{ v.open }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:6px 10px;border-left:4px solid {{ v.bd }};border-bottom:1px solid var(--color-divider)">'
          '<span style="font-size:14px;font-weight:{{ v.fw }}">{{ v.l }}</span><span style="font-size:12px">{{ v.sous }}</span></button></sc-for></div>'
          '<div style="font-size:13px">Touchez une visite pour l’ouvrir et la modifier.</div>'
          +FL('Enregistrer pour',SEG('porteeOpts'))
          +'<div style="display:flex;gap:8px;flex-wrap:wrap">'+BTNX('btn-secondary','serieEdit','{{ serieEditLbl }}')+BTNX('btn-secondary','serieArreter','{{ serieArreterLbl }}')+BTNX('btn-ghost','serieDetacher','Sortir cette visite de la série')+'</div>'
          +IF('serieEditOpen','<div style="display:flex;flex-direction:column;gap:10px;border:1px solid var(--color-text);padding:12px">'
            '<div style="font-size:13px">Nouvelle règle à partir de cette visite. Elle remplace les visites à venir pas encore commencées ; cette visite et le passé ne changent pas.</div>'
            +FL('Jusqu’au',INP('rFin','onRFin','date'))+SEG('rFreq')
            +'<div style="display:flex;gap:6px"><sc-for list="{{ rJours }}" as="d"><button onClick="{{ d.go }}" style="all:unset;cursor:pointer;width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-weight:600;background:{{ d.bg }};color:{{ d.fg }}">{{ d.l }}</button></sc-for></div>'
            +G2(FL('Heure début des visites',INP('rHD','onRHD','time')),FL('Heure fin des visites',INP('rHF','onRHF','time')))
            +FL('Technicien(s) des visites',CHK('rTechs','l'))
            +'<div style="font-size:13px;font-weight:600">{{ rCount }}</div>'+BTNX('btn-primary','serieAppliquer','{{ serieAppliquerLbl }}')+'</div>')
          +'<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="input" type="date" value="{{ serieDate }}" onInput="{{ onSerieDate }}" aria-label="Date de la visite à ajouter" style="flex:1;min-width:150px">'+BTNX('btn-secondary','serieAjouter','Ajouter une visite à la série')+'</div>')
        +'</div>'))
    # Bon temporaire → récurrent : dates, heures et techniciens des visites ; tâches obligatoires à chaque visite
    +IF('woRecShow',FL('Récurrence','<div style="display:flex;flex-direction:column;gap:10px"><button class="btn btn-secondary" onClick="{{ woRecToggle }}" style="align-self:flex-start;gap:6px"><sa-i n="repeat" s="16"></sa-i>{{ woRecToggleLbl }}</button>'
        +IF('woRecOpen','<div style="display:flex;flex-direction:column;gap:10px;border:1px solid var(--color-text);padding:12px">'
          '<div style="font-size:13px">Ce bon devient la 1re visite d’une série. Chaque visite suivante reprend le client, l’ODT, la description, les notes, les exigences et la liste de tâches (à refaire à chaque visite).</div>'
          +G2(FL('Prochaine visite',INP('rDebut','onRDebut','date')),FL('Jusqu’au',INP('rFin','onRFin','date')))+SEG('rFreq')
          +'<div style="display:flex;gap:6px"><sc-for list="{{ rJours }}" as="d"><button onClick="{{ d.go }}" style="all:unset;cursor:pointer;width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-weight:600;background:{{ d.bg }};color:{{ d.fg }}">{{ d.l }}</button></sc-for></div>'
          +G2(FL('Heure début des visites',INP('rHD','onRHD','time')),FL('Heure fin des visites',INP('rHF','onRHF','time')))
          +FL('Technicien(s) des visites',CHK('rTechs','l'))
          +'<div style="font-size:13px">{{ rNbTaches }}</div><div style="font-size:13px;font-weight:600">{{ rCount }}</div>'
          +BTNX('btn-primary','rCreer','{{ rCreerLbl }}')+'</div>')+'</div>'))
    +FL('Technicien(s)',CHK('fTechs','l'))+IF('showIndep','<button class="btn btn-ghost" onClick="{{ toggleIndep }}" style="align-self:flex-start">{{ indepLbl }} (changer)</button>')
    +FL('Description / travaux à effectuer','<textarea class="input" value="{{ fDescr }}" onInput="{{ onDescr }}" spellcheck="{{ fSpell }}" lang="{{ fLang }}" placeholder="Décrivez les travaux…" style="min-height:70px"></textarea>')
    +IF('isWO',FL('Liste de tâches (obligatoires avant de dépuncher)','<div data-taches style="display:flex;flex-direction:column;gap:4px"><sc-if value="{{ woSerieNote }}"><div style="font-size:13px;border-left:3px solid var(--color-text);padding:4px 10px">{{ woSerieNote }}</div></sc-if><sc-for list="{{ fTasks }}" as="t"><div data-tache draggable="true" onDragStart="{{ t.dragStart }}" onDragOver="{{ t.dragOver }}" onDrop="{{ t.drop }}" onDragEnd="{{ t.dragEnd }}" style="display:flex;align-items:center;gap:6px;background:{{ t.bg }}">'
        '<span aria-hidden="true" title="Glisser pour déplacer" style="cursor:grab;color:var(--color-text-muted,#777);font-size:18px;line-height:1;padding:0 2px">⠿</span>'
        '<button onClick="{{ t.toggle }}" aria-label="Cocher" style="all:unset;cursor:pointer;flex:none;width:20px;height:20px;border:1.5px solid var(--color-text);background:{{ t.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ t.on }}"><sa-i n="check" s="14" w="3"></sa-i></sc-if></button>'
        '<sc-if value="{{ t.num }}"><span data-tache-num style="flex:none;min-width:24px;text-align:right;font-weight:600">{{ t.num }}</span></sc-if>'
        '<input class="input" data-tache-texte value="{{ t.label }}" onInput="{{ t.onLabel }}" aria-label="{{ t.aria }}" spellcheck="{{ fSpell }}" lang="{{ fLang }}" style="flex:1;min-width:0">'
        '<button class="btn btn-ghost btn-icon" onClick="{{ t.up }}" disabled="{{ t.upDis }}" aria-label="Monter"><span style="display:flex;transform:rotate(180deg)"><sa-i n="down" s="16"></sa-i></span></button>'
        '<button class="btn btn-ghost btn-icon" onClick="{{ t.down }}" disabled="{{ t.downDis }}" aria-label="Descendre"><sa-i n="down" s="16"></sa-i></button>'
        '<button class="btn btn-ghost btn-icon" onClick="{{ t.del }}" aria-label="Retirer"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
        '<div style="display:flex;gap:8px"><input class="input" value="{{ taskIn }}" onInput="{{ onTaskIn }}" onKeyDown="{{ onTaskKey }}" onPaste="{{ onTaskPaste }}" spellcheck="{{ fSpell }}" lang="{{ fLang }}" placeholder="Ajouter une tâche… (Entrée pour ajouter, collez une liste pour tout ajouter)" style="flex:1"><button class="btn btn-secondary" onClick="{{ addTask }}">Ajouter</button></div>'
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><sc-if value="{{ orthoOn }}"><button class="btn btn-secondary" onClick="{{ orthoGo }}" disabled="{{ orthoBusy }}">{{ orthoLbl }}</button></sc-if>'
        '<button class="btn btn-ghost" onClick="{{ bonsRegToggle }}" style="font-size:13px">Réglages de rédaction</button></div>'
        '<sc-if value="{{ orthoErr }}"><div role="alert" style="font-size:13px;border-left:3px solid var(--color-danger,#b00);padding:4px 10px">{{ orthoErr }}</div></sc-if>'
        '<sc-if value="{{ orthoOk }}"><div data-ortho-ok style="font-size:13px;border-left:3px solid var(--color-success,#2a7);padding:4px 10px">{{ orthoOkTxt }}</div></sc-if>'
        '<sc-if value="{{ orthoHas }}"><div data-ortho style="display:flex;flex-direction:column;gap:6px;border:1px solid var(--color-divider);padding:10px 12px">'
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1">{{ orthoNb }}</b><button class="btn btn-secondary" onClick="{{ orthoTout }}">Tout corriger</button><button class="btn btn-ghost" onClick="{{ orthoFermer }}">Fermer</button></div>'
          '<sc-for list="{{ orthoIssues }}" as="o"><div data-ortho-item style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14px;border-top:1px solid var(--color-divider);padding-top:6px">'
            '<span style="min-width:90px;font-weight:600">{{ o.nom }}</span><span style="text-decoration:underline wavy var(--color-danger,#b00)">{{ o.mot }}</span><span>→</span>'
            '<sc-for list="{{ o.reps }}" as="r"><button class="btn btn-secondary" onClick="{{ r.go }}" style="padding:3px 10px;min-height:0">{{ r.v }}</button></sc-for>'
            '<button class="btn btn-ghost" onClick="{{ o.ign }}" style="padding:3px 10px;min-height:0">Ignorer</button>'
            '<span style="flex-basis:100%;font-size:12px;opacity:.75">{{ o.msg }}</span></div></sc-for></div></sc-if>'
        '<sc-if value="{{ bonsRegOuvert }}"><div data-bons-reglages style="display:flex;flex-direction:column;gap:8px;border:1px solid var(--color-divider);padding:10px 12px">'
          '<div style="font-size:13px">Réglages pour toute l’équipe. Le soulignement utilise le correcteur du navigateur (hors ligne). Le bouton « Vérifier l’orthographe » envoie la description et les tâches au service gratuit LanguageTool, seulement quand on clique.</div>'
          '<sc-for list="{{ bonsReg }}" as="c"><button onClick="{{ c.go }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:14px"><span style="width:18px;height:18px;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="12" w="3"></sa-i></sc-if></span>{{ c.l }}</button></sc-for>'
          '<div style="font-size:13px;font-weight:600">Langue du correcteur</div>'+SEG('bonsLangues')+'</div></sc-if></div>')
       +FL('Photos / documents','<div style="display:flex;flex-direction:column;gap:4px"><sc-for list="{{ fFiles }}" as="x"><div style="display:flex;align-items:center;gap:8px"><button onClick="{{ x.open }}" style="all:unset;cursor:pointer;text-decoration:underline;flex:1">{{ x.name }}</button><button class="btn btn-ghost btn-icon" onClick="{{ x.del }}" aria-label="Retirer"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
        '<button class="btn btn-secondary" onClick="{{ addFile }}" style="align-self:flex-start">Joindre une photo ou un PDF</button></div>')
       +FL('Notes techniques',TXT('fNotes','onNotes','Notes, références équipements…'))
       +FL('Exigences obligatoires au punch',CBX('fReqB','onReqB','Relevés de bassin (chlore, pH…)')+CBX('fReqP','onReqP','Photo')+CBX('fReqN','onReqN','Notes')))
    +IF('isPlanF',FL('Notes',TXT('fNotes','onNotes','')))
    +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('feCanDel',BTNX('btn-secondary','feDel1','{{ feDel1Lbl }}'))+IF('feHasSerie',BTNX('btn-secondary','feDel2','{{ feDel2Lbl }}'))
      +IF('canPrint',BTNX('btn-secondary','fePrint','Imprimer'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','feClose','Annuler')+BTNX('btn-primary','feSave','{{ feSaveLbl }}')+'</div>')
  +'</div></div></template>\n')
M=M.rstrip()+'\n'+FEDLG

# ---------- PLAN DE MATCH ----------
PMMSCR=('<sc-if value="{{ isPlanMatch }}"><div style="display:flex;flex-direction:column;gap:18px">'
  '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><button class="btn btn-secondary btn-icon" aria-label="Jour précédent" onClick="{{ pmmPrev }}"><sa-i n="left" s="18"></sa-i></button>'
  '<span style="font:600 20px var(--font-heading);padding:0 8px">{{ pmmLabel }}</span><button class="btn btn-secondary btn-icon" aria-label="Jour suivant" onClick="{{ pmmNext }}"><sa-i n="right" s="18"></sa-i></button>'
  '<button class="btn btn-ghost" onClick="{{ pmmToday }}">Aujourd’hui</button><input class="input" type="date" value="{{ pmmDateVal }}" onChange="{{ onPmmDate }}" style="width:auto">'
  '<span style="flex:1"></span><span style="font-size:14px">{{ pmmCount }}</span><button class="btn btn-secondary" onClick="{{ pmmPrint }}">Imprimer la journée de l’équipe</button><button class="btn btn-primary" onClick="{{ pmmNew }}">Nouveau Plan de Match</button></div>'
  '<sc-if value="{{ pmmLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ pmmErrTxt }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ pmmErrTxt }}</div></sc-if>'
  '<div class="blueprint" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i><sc-for list="{{ pmmSum }}" as="k"><div style="padding:12px 16px;border-right:1px solid var(--color-divider);background:{{ k.bg }};color:{{ k.fg }};display:flex;flex-direction:column"><span style="font-size:13px">{{ k.l }}</span><span style="font:600 32px/1.1 var(--font-heading)">{{ k.v }}</span></div></sc-for></div>'
  '<sc-if value="{{ pmmHasUna }}">'+CARD('<div style="padding:10px 18px;display:flex;flex-direction:column;gap:6px"><b style="font:600 18px var(--font-heading)">Travaux sans personne assignée</b><sc-for list="{{ pmmUna }}" as="j"><button onClick="{{ j.open }}" style="all:unset;cursor:pointer;padding:6px 10px;border-left:4px solid var(--color-accent-900);font-size:14px">{{ j.txt }}</button></sc-for></div>')+'</sc-if>'
  '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px"><sc-for list="{{ pmmCards }}" as="c">'
  +CARD('<div style="padding:14px 18px;display:flex;flex-direction:column;gap:8px">'
    '<div style="display:flex;align-items:center;gap:10px"><b style="font:600 20px var(--font-heading);flex:1">{{ c.nom }}</b><button class="btn btn-secondary" onClick="{{ c.edit }}" style="white-space:nowrap">{{ c.editLbl }}</button></div>'
    '<div style="padding:6px 10px;border-left:4px solid {{ c.liveBd }};font-size:14px;font-weight:{{ c.liveFw }}">{{ c.live }}</div>'
    '<sc-if value="{{ c.noPlan }}"><div style="font-size:14px">Aucun plan pour cette journée.</div></sc-if>'
    '<sc-if value="{{ c.hasPlan }}"><div style="font-size:13px">{{ c.meta }}</div><sc-if value="{{ c.resume }}"><div style="font-size:14px">{{ c.resume }}</div></sc-if>'
    '<div style="display:flex;align-items:center;gap:10px"><span style="flex:1;height:8px;background:var(--color-accent-100);position:relative"><span style="position:absolute;left:0;top:0;bottom:0;width:{{ c.pct }}%;background:var(--color-accent-700)"></span></span><span style="font-size:13px">{{ c.prog }}</span></div>'
    '<sc-for list="{{ c.sections }}" as="s"><div style="display:flex;flex-direction:column"><div style="background:{{ s.bg }};color:#fff;padding:4px 10px;font:600 15px var(--font-heading)">{{ s.title }}</div>'
    '<sc-if value="{{ s.hasNote }}"><div style="border:1px solid var(--color-accent-900);padding:4px 10px;font-size:13px">{{ s.note }}</div></sc-if>'
    '<sc-for list="{{ s.tasks }}" as="t"><div style="display:flex;align-items:center;gap:8px;padding:5px 10px;border:1px solid var(--color-divider);border-top:0">'
    '<span style="width:16px;height:16px;flex:none;border:1.5px solid var(--color-text);background:{{ t.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ t.on }}"><sa-i n="check" s="12" w="3"></sa-i></sc-if></span>'
    '<span style="flex:1;font-size:14px">{{ t.label }}</span><span style="font-size:12px">{{ t.etat }}</span><sc-if value="{{ t.canVal }}"><button class="btn btn-secondary" onClick="{{ t.valider }}" style="min-height:28px;padding:2px 10px">Valider</button></sc-if></div></sc-for></div></sc-for>'
    '<sc-if value="{{ c.hasFF }}"><div style="font-size:13px"><b>Obstacles :</b> {{ c.obstacles }}<br><b>Bons coups :</b> {{ c.bonscoups }}</div></sc-if></sc-if>'
    '<div style="border-top:1px solid var(--color-divider);padding-top:6px;display:flex;flex-direction:column;gap:3px"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">Travaux du jour</b><span style="font-size:13px">{{ c.jobsSum }}</span></div>'
    '<sc-if value="{{ c.noJobs }}"><div style="font-size:13px">Aucun bon de travail, créneau ou tâche.</div></sc-if>'
    +''.join('<sc-for list="{{ c.%s }}" as="j"><button onClick="{{ j.open }}" style="all:unset;cursor:pointer;display:flex;gap:8px;align-items:baseline;padding:4px 8px;border-left:4px solid {{ j.bd }};opacity:{{ j.op }};font-size:13px"><b style="white-space:nowrap;font-size:12px">{{ j.etat }}</b><span>{{ j.txt }}</span></button></sc-for>'%k for k in ('jobsCur','jobsLate','jobsTodo','jobsDone'))
    +'</div>'
    '</div>')
  +'</sc-for></div></div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+PMMSCR,1)
else: print('!! ancre isStats (PMM)')
PB=WRAP('pbOpen','pbCloseBg',DLGHEAD('pbTitle','pbClose')
  +'<datalist id="saVeh"><sc-for list="{{ vehList }}" as="v"><option value="{{ v.v }}"></option></sc-for></datalist>'
  +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+FL('Date','<input class="input" type="date" value="{{ pbDate }}" onInput="{{ onPbDate }}">')+FL('Véhicule','<input class="input" list="saVeh" value="{{ pbVeh }}" onInput="{{ onPbVeh }}">')+FL('Superviseur','<input class="input" value="{{ pbSup }}" onInput="{{ onPbSup }}">')+'</div>'
  +FL('Employé(s)',CHK('pbTechs','l'))+FL('Résumé de la journée','<input class="input" value="{{ pbRes }}" onInput="{{ onPbRes }}" placeholder="Ex. Tournée Rive-Sud, fermetures">')
  +'<sc-for list="{{ pbSecs }}" as="s"><div style="border:1px solid var(--color-divider);border-top:4px solid {{ s.bar }};padding:10px;display:flex;flex-direction:column;gap:8px">'
  '<div style="display:flex;gap:8px"><input class="input" value="{{ s.title }}" onInput="{{ s.onTitle }}" placeholder="Titre de la section (ex. SDC3 — ~2 h)" style="flex:1">'
  '<select class="input" onChange="{{ s.onColor }}" style="width:auto"><sc-for list="{{ s.colors }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>'
  '<button class="btn btn-ghost btn-icon" onClick="{{ s.del }}" aria-label="Supprimer la section"><sa-i n="x" s="16"></sa-i></button></div>'
  '<input class="input" value="{{ s.note }}" onInput="{{ s.onNote }}" placeholder="Note / alerte pour cette section (optionnelle)">'
  '<sc-for list="{{ s.tasks }}" as="t"><div style="display:flex;gap:8px;align-items:center"><input class="input" value="{{ t.label }}" onInput="{{ t.onLabel }}" placeholder="Tâche…" style="flex:1">'
  '<input class="input" value="{{ t.est }}" onInput="{{ t.onEst }}" placeholder="min" style="width:70px"><span style="font-size:12px;width:28px">{{ t.done }}</span><button class="btn btn-ghost btn-icon" onClick="{{ t.del }}" aria-label="Retirer la tâche"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
  '<button class="btn btn-ghost" onClick="{{ s.addTask }}" style="align-self:flex-start">Ajouter une tâche</button></div></sc-for>'
  +'<button class="btn btn-secondary" onClick="{{ pbAddSec }}" style="align-self:flex-start">Ajouter une section</button>'
  +'<div style="font-size:13px">Ce que le technicien a déjà coché ou noté est conservé à l’enregistrement.</div>'
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('pbCanDel',BTNX('btn-secondary','pbDel','{{ pbDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','pbClose','Annuler')+BTNX('btn-primary','pbSave','{{ pbSaveLbl }}')+'</div>')
M=M.rstrip()+'\n'+PB

# ---------- COMPTES ----------
CPT=('<sc-if value="{{ isComptes }}"><div style="display:flex;flex-direction:column;gap:18px">'
  '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:14px">{{ cCount }}</span><span style="flex:1"></span>'
  '<button class="btn btn-secondary" onClick="{{ cExport }}">Sauvegarde complète (.json)</button>'
  '<button class="btn btn-secondary" onClick="{{ cHoursCsv }}">Heures (.csv)</button>'
  '<button class="btn btn-secondary" onClick="{{ cInst }}" style="gap:8px"><sa-i n="send" s="16"></sa-i>Lien d’installation</button>'
  '<sc-if value="{{ cVaultShow }}"><button class="btn btn-secondary" onClick="{{ cVault }}" title="Récupère les lignes manquantes depuis la dernière sauvegarde locale de ce navigateur (sans toucher aux données existantes, sans les photos)">{{ cVaultLbl }}</button></sc-if>'
  '<sc-if value="{{ cCanEdit }}"><button class="btn btn-primary" onClick="{{ cNew }}">Nouveau compte</button></sc-if></div>'
  '<sc-if value="{{ cReadOnly }}"><div style="font-size:14px;border:1px dashed var(--color-text);padding:10px 14px">Lecture seule : seul un administrateur peut créer ou modifier des comptes.</div></sc-if>'
  '<sc-if value="{{ cLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ cErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ cErr }}</div></sc-if>'
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Nom')+TH%('','Identifiant')+TH%('','Rôle')+TH%('','Département')+TH%('','État')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ cRows }}" as="r"><tr style="opacity:{{ r.op }}"><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:500">{{ r.nom }}</td>'+TD%('','{{ r.id }}')+TD%('','{{ r.role }}')+TD%('','{{ r.dept }}')+TD%('','{{ r.etat }}')
  +'<td style="padding:4px 18px 4px 8px;text-align:right"><button class="btn btn-secondary" onClick="{{ r.open }}">Ouvrir</button></td></tr></sc-for></tbody></table>','overflow-x:auto')
  +'</div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+CPT,1)
else: print('!! ancre isStats (Comptes)')
CE=WRAP('ceOpen','ceCloseBg',DLGHEAD('ceTitle','ceClose')
  +G2(FL('Prénom',INP('cePrenom','onCePrenom')),FL('Nom',INP('ceNom','onCeNom')))
  +G2(IF('ceNew',FL('Identifiant de connexion',INP('ceId','onCeId','text',' autocapitalize="off" placeholder="ex. jtremblay"')))+'<sc-if value="{{ ceNotNewId }}"><div class="field"><label>Identifiant de connexion</label><div style="padding:8px 0;font-weight:600">{{ ceId }}</div></div></sc-if>',FL('Département',INP('ceDept','onCeDept')))
  +G2(FL('Courriel',INP('ceEmail','onCeEmail','email')),FL('Téléphone',INP('ceTel','onCeTel','tel')))
  +G2(FL('Rôle',SEL('ceRoles','onCeRole')),FL('Statut',SEL('ceStatuts','onCeStatut')))
  +CBX('ceSais','onCeSais','Employé saisonnier')
  +IF('ceNotAdmin',FL('Droits d’accès (SA Platform)',CHK('ceDroits','l')))+IF('ceIsAdmin','<div style="font-size:13px">Un administrateur a tous les droits.</div>')
  +IF('ceCanEdit','<div style="border:1px solid var(--color-divider);padding:12px;display:flex;flex-direction:column;gap:10px"><b>{{ cePwLbl }}</b>'
    +G2(FL('Mot de passe (8 caractères min.)',INP('cePw1','onCePw1','password',' autocomplete="new-password"')),FL('Confirmer',INP('cePw2','onCePw2','password',' autocomplete="new-password"')))
    +FL('Votre mot de passe administrateur (confirmation)',INP('ceAdminPw','onCeAdminPw','password',' autocomplete="current-password"'))
    +'<div style="font-size:13px">L’employé devra choisir son propre mot de passe à sa première connexion. Le mot de passe n’est jamais stocké en clair.</div></div>')
  +IF('instShow','<div data-bloc="installation" style="border:1px solid var(--color-divider);padding:12px;display:flex;flex-direction:column;gap:10px"><b>Installer sa-terrain sur son téléphone</b>'
    '<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap"><img src="{{ instQr }}" alt="Code QR du lien de sa-terrain" width="132" height="132" style="border:1px solid var(--color-divider);background:#fff;flex:none">'
    '<div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px;font-size:13px"><div>À chaque installation ou réinstallation : l’employé scanne ce code avec l’appareil photo, ou reçoit le lien par texto ou courriel.</div>'
    '<div>Identifiant à lui rappeler : <b>{{ instIdent }}</b> (jamais le mot de passe).</div>'
    '<div>iPhone : ouvrir dans Safari › Partager › « Sur l’écran d’accueil ». Android : Chrome › menu ⋮ › « Ajouter à l’écran d’accueil ».</div></div></div>'
    '<div style="display:flex;gap:6px"><input class="input" readonly value="{{ instLien }}" aria-label="Lien d’installation de sa-terrain" style="flex:1;font-size:12px"><button class="btn btn-secondary" onClick="{{ instCopy }}">Copier</button></div>'
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-secondary" onClick="{{ instSms }}">{{ instSmsLbl }}</button><button class="btn btn-secondary" onClick="{{ instMail }}">{{ instMailLbl }}</button>'
    '<button class="btn btn-ghost" onClick="{{ instCopyMsg }}">Copier le message</button><sc-if value="{{ instCanShare }}"><button class="btn btn-ghost" onClick="{{ instShare }}">Partager…</button></sc-if></div></div>')
  +IF('calShow','<div style="border:1px solid var(--color-divider);padding:12px;display:flex;flex-direction:column;gap:8px"><b>Planning dans Outlook / Gmail</b>'
    '<div style="font-size:13px">Un lien personnel : l’employé s’y abonne une fois et voit ses tâches, bons de travail et créneaux dans son calendrier (mise à jour toutes les 30 min environ).</div>'
    '<sc-if value="{{ calLoading }}"><div>Chargement…</div></sc-if>'
    '<sc-if value="{{ calOn }}"><div class="field"><label>Outlook (webcal)</label><div style="display:flex;gap:6px"><input class="input" readonly value="{{ calWebcal }}" aria-label="Lien webcal" style="flex:1;font-size:12px"><button class="btn btn-secondary" onClick="{{ calCopyW }}">Copier</button></div></div>'
    '<div class="field"><label>Gmail / lien direct (https)</label><div style="display:flex;gap:6px"><input class="input" readonly value="{{ calHttps }}" aria-label="Lien https" style="flex:1;font-size:12px"><button class="btn btn-secondary" onClick="{{ calCopyH }}">Copier</button></div></div>'
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-secondary" onClick="{{ calMail }}">Envoyer le lien par courriel</button><button class="btn btn-ghost" onClick="{{ calRevoke }}">Révoquer</button></div></sc-if>'
    '<sc-if value="{{ calOff }}"><div style="font-size:13px">Aucun lien actif.</div></sc-if>'
    '<button class="btn btn-secondary" onClick="{{ calGen }}" style="align-self:flex-start">{{ calGenLbl }}</button></div>')
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('ceCanDel',BTNX('btn-secondary','ceDel','{{ ceDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','ceClose','Fermer')+IF('ceCanEdit',BTNX('btn-primary','ceSave','{{ ceSaveLbl }}'))+'</div>')
M=M.rstrip()+'\n'+CE
INST=WRAP('instOpen','instCloseBg','<div style="display:flex;align-items:center;justify-content:space-between"><span class="dialog-title" style="font-size:24px">Lien d’installation de sa-terrain</span><button class="btn btn-ghost btn-icon" onClick="{{ instClose }}" aria-label="Fermer"><sa-i n="x" s="20"></sa-i></button></div>'
  +'<div style="font-size:14px">À donner à l’employé à chaque installation ou réinstallation de l’app. Il scanne ce code avec l’appareil photo de son téléphone. Pour l’envoyer à une personne précise (avec son identifiant), ouvrez sa fiche dans Comptes.</div>'
  +'<div style="display:flex;justify-content:center"><img src="{{ instGQr }}" alt="Code QR du lien de sa-terrain" width="220" height="220" style="border:1px solid var(--color-divider);background:#fff"></div>'
  +'<div style="display:flex;gap:6px"><input class="input" readonly value="{{ instGLien }}" aria-label="Lien actuel de sa-terrain" style="flex:1;font-size:13px"><button class="btn btn-secondary" onClick="{{ instGCopy }}">Copier</button></div>'
  +'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-secondary" onClick="{{ instGMail }}">Courriel</button><button class="btn btn-ghost" onClick="{{ instGCopyMsg }}">Copier le message</button><sc-if value="{{ instGCanShare }}"><button class="btn btn-ghost" onClick="{{ instGShare }}">Partager…</button></sc-if></div>'
  +IF('instAdm','<div data-bloc="installation-reglages" style="border:1px solid var(--color-divider);padding:12px;display:flex;flex-direction:column;gap:10px"><b>Réglages (pour toute l’équipe)</b>'
    +FL('Lien de l’app terrain',INP('instUrl','onInstUrl','url',' autocapitalize="off" spellcheck="false"'))
    +FL('Message envoyé à l’employé','<textarea class="input" value="{{ instMsg }}" onInput="{{ onInstMsg }}" aria-label="Message envoyé à l’employé" style="min-height:170px;font-size:13px"></textarea>')
    +'<div style="font-size:12px">Mots remplacés automatiquement : {prenom}, {nom}, {identifiant}, {lien}. Le mot de passe n’est jamais envoyé.</div>'
    +'<sc-if value="{{ instQuand }}"><div style="font-size:12px">{{ instQuand }}</div></sc-if>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">'+IF('instPerso',BTNX('btn-ghost','instReset','{{ instResetLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-primary','instSave','{{ instSaveLbl }}')+'</div></div>')
  +IF('instLecture','<div style="font-size:13px">Seul un administrateur peut changer le lien ou le message.</div>')
  +'<div class="dialog-actions" style="margin-top:0"><span style="flex:1"></span>'+BTNX('btn-secondary','instClose','Fermer')+'</div>')
M=M.rstrip()+'\n'+INST

# ---------- LOGISTIQUE + HIVERNAGE (côté bureau) ----------
DOCLIST=lambda flag,head:('<sc-if value="{{ %s }}"><div style="display:flex;flex-direction:column;gap:18px">'%flag+head
  +'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('docFilters')+'<input class="input" type="search" placeholder="Rechercher (n°, client, site, technicien)…" value="{{ docQ }}" onInput="{{ onDocQ }}" style="max-width:320px"><span style="flex:1"></span>'
  +'<button class="btn btn-primary" onClick="{{ docNew }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>{{ docNewLbl }}</button></div>'
  '<sc-if value="{{ docLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ docErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ docErr }}</div></sc-if>'
  '<sc-if value="{{ docNone }}"><div style="font-size:15px;border:1px dashed var(--color-text);padding:14px">Aucun document pour ce filtre.</div></sc-if>'
  +CARD('<table class="table" style="font-size:14px"><tbody><sc-for list="{{ docRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:600">{{ r.a }}</td>'+TD%('','{{ r.b }}')+TD%('','{{ r.c }}')+TD%('','{{ r.d }}')+TD%('font-weight:600','{{ r.etat }}')
  +'<td style="padding:4px 18px 4px 8px;text-align:right;white-space:nowrap"><sc-for list="{{ r.acts }}" as="x"><button class="btn btn-ghost" onClick="{{ x.go }}" style="margin-right:4px">{{ x.l }}</button></sc-for><button class="btn btn-secondary" onClick="{{ r.open }}">Ouvrir</button></td></tr></sc-for></tbody></table>','overflow-x:auto')
  +'</div></sc-if>\n')
LOGI=DOCLIST('isLogDocs',SEG('logTabs'))
# Entrepôt : responsables qui reçoivent les courriels automatiques (logistique_config, clé entrepot_courriels)
LOGI+=('<sc-if value="{{ isLogEnt }}"><div style="display:flex;flex-direction:column;gap:18px">'+SEG('logTabs')
  +'<sc-if value="{{ entLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ entErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ entErr }}</div></sc-if>'
  +'<sc-if value="{{ entReady }}">'+CARD('<div style="padding:16px 18px;display:flex;flex-direction:column;gap:14px;max-width:820px">'
    '<span style="font:600 20px var(--font-heading)">Responsables de l’entrepôt</span>'
    '<div style="font-size:14px;line-height:1.45">Ils reçoivent un courriel automatique, envoyé par le serveur, quand une sortie d’inventaire est émise (depuis sa-admin ou sa-terrain) et, si coché, quand une livraison est confirmée sur le terrain.</div>'
    '<sc-if value="{{ entNone }}"><div style="font-size:14px;border:1px dashed var(--color-text);padding:10px 14px">Aucun responsable : aucun courriel n’est envoyé.</div></sc-if>'
    '<sc-for list="{{ entRows }}" as="r"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    '<input class="input" value="{{ r.nom }}" onInput="{{ r.onNom }}" placeholder="Nom" aria-label="Nom du responsable" style="flex:1;min-width:160px">'
    '<input class="input" type="email" value="{{ r.courriel }}" onInput="{{ r.onCourriel }}" placeholder="courriel@soucyaquatik.com" aria-label="Courriel du responsable" style="flex:1.4;min-width:200px">'
    '<sc-if value="{{ r.bad }}"><span role="alert" style="font-size:13px;font-weight:600">Courriel invalide</span></sc-if>'
    '<button class="btn btn-ghost btn-icon" onClick="{{ r.del }}" aria-label="Retirer le responsable"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn btn-ghost" onClick="{{ entAdd }}">+ Ajouter un responsable</button>'
    '<sc-if value="{{ hasEntComptes }}">'+SEL('entComptes','onEntCompte').replace('<select class="input"','<select class="input" aria-label="Ajouter depuis les comptes" style="width:auto"')+'</sc-if></div>'
    +CBX('entSortie','onEntSortie','À chaque sortie d’inventaire émise')+CBX('entLiv','onEntLiv','À chaque livraison confirmée (bon signé ou validé sur le terrain)')
    +'<sc-if value="{{ entDirty }}"><div style="display:flex;gap:8px;justify-content:flex-end">'+BTNX('btn-secondary','entCancel','Annuler')+BTNX('btn-primary','entSave','{{ entSaveLbl }}')+'</div></sc-if>'
    '<div style="font-size:12px">Envoi par la fonction serveur « logistique-courriel » (service Resend, comme les codes du portail). Sans service de courriel : bouton « Courriel à l’entrepôt » sur chaque sortie.</div></div>')+'</sc-if>'
  +'</div></sc-if>\n')
HIVB=DOCLIST('isHivB','<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:14px">Les étapes de chaque liste viennent du gabarit de chaque ouvrage (piscine, jeux d’eau, fontaine…), ajusté dans la fiche du site.</span><span style="flex:1"></span><button class="btn btn-secondary" onClick="{{ gbGo }}" style="gap:8px"><sa-i n="settings" s="16"></sa-i>Gabarits d’hivernage</button></div>')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+LOGI+HIVB,1)
else: print('!! ancre isStats (Logistique)')
CELL='<input class="input" value="{{ c.v }}" onInput="{{ c.on }}" placeholder="{{ c.ph }}" aria-label="{{ c.ph }}" style="flex:{{ c.w }};min-width:60px;padding:6px 8px">'
DELB=lambda fn:'<button class="btn btn-ghost btn-icon" onClick="{{ %s }}" aria-label="Retirer"><sa-i n="x" s="16"></sa-i></button>'%fn
ROWED=lambda lst,title,addfn,addlbl,extra='':('<div style="display:flex;flex-direction:column;gap:6px"><b>%s</b><sc-for list="{{ %s }}" as="r"><div style="display:flex;gap:6px;align-items:center"><sc-for list="{{ r.cells }}" as="c">'%(title,lst)
  +CELL+'</sc-for>'+extra+DELB('r.del')+'</div></sc-for><button class="btn btn-ghost" onClick="{{ %s }}" style="align-self:flex-start">+ %s</button></div>'%(addfn,addlbl))
PHOTOS=lambda lst,addfn:('<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><sc-for list="{{ %s }}" as="p"><span style="display:flex;align-items:center;gap:4px;border:1px solid var(--color-divider);padding:2px 4px 2px 8px;font-size:13px">'
  '<button onClick="{{ p.open }}" style="all:unset;cursor:pointer;text-decoration:underline">{{ p.name }}</button>'%lst+DELB('p.del')+'</span></sc-for><button class="btn btn-ghost" onClick="{{ %s }}" style="gap:6px"><sa-i n="camera" s="16"></sa-i>Ajouter une photo</button></div>'%addfn)
TECHSEL='<select class="input" onChange="{{ onDTech }}"><option value="">—</option><template data-sc="for" list="{{ dTechs }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
DE_BL=IF('isBL','<datalist id="odtConnus"><sc-for list="{{ odtList }}" as="o"><option value="{{ o.v }}">{{ o.l }}</option></sc-for></datalist>'
  +FL('ODT',INP('dOdt.v','onDOdt','text',' list="odtConnus" placeholder="N° d’ODT (ex. 24-1187)" autocomplete="off"'))
  +'<div style="font-size:13px;border-left:3px solid var(--color-text);padding:4px 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>{{ dOdtLien }}</span>'+IF('hasOdtWo','<button class="btn btn-ghost" onClick="{{ dOdtWo }}" style="padding:2px 8px">Ouvrir le bon de travail</button>')+'</div>'
  +'<sc-for list="{{ dOdtDoublons }}" as="x"><div role="alert" style="font-size:13px;border-left:3px solid var(--color-accent-900);padding:4px 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>{{ x.txt }}</b><button class="btn btn-ghost" onClick="{{ x.open }}" style="padding:2px 8px">Ouvrir ce bon</button></div></sc-for>'
  +G2(FL('Client',INP('dClient.v','dClient.on','text',' list="deSites"')),FL('Téléphone',INP('dTel.v','dTel.on','tel')))
  +FL('Adresse de livraison',INP('dAdr.v','dAdr.on'))
  +G2(G2(FL('Date',INP('dDate.v','dDate.on','date')),FL('Heure',INP('dHeure.v','dHeure.on','time'))),FL('Technicien / livreur',TECHSEL))
  +'<label style="display:flex;align-items:center;gap:8px;font-size:14px"><input type="checkbox" checked="{{ dUrg.v }}" onChange="{{ dUrg.on }}">Livraison urgente</label>'
  +ROWED('rLiv','Articles à livrer','addLiv','Ajouter un article')+ROWED('rRet','Articles récupérés chez le client','addRet','Ajouter un article récupéré')
  +FL('Photos et signatures',PHOTOS('blPhotos','addBlPhoto')))
DE_SO=IF('isSO',G2(FL('Client / projet',INP('dClient.v','dClient.on','text',' list="deSites"')),G2(FL('ODT',INP('dOdt.v','dOdt.on','text',' placeholder="N° d’ODT"')),FL('Date',INP('dDate.v','dDate.on','date'))))
  +G2(FL('Employé',TECHSEL),G2(FL('N° employé',INP('dNoEmp.v','dNoEmp.on')),FL('Département',INP('dDept.v','dDept.on'))))
  +ROWED('rLig','Articles sortis','addLig','Ajouter une ligne'))
PRIO='<select class="input" onChange="{{ r.onPrio }}" aria-label="Priorité" style="flex:1.2;padding:6px 8px"><template data-sc="for" list="{{ r.prio }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
DE_HV=IF('isHVold',G2(FL('Site',INP('dSite.v','dSite.on','text',' list="deSites"')),FL('Client',INP('dClient.v','dClient.on')))
  +G2(FL('Titre',INP('dTitre.v','dTitre.on')),FL('Objet',INP('dObjet.v','dObjet.on')))
  +G2(G2(FL('Date d’inspection',INP('dDI.v','dDI.on','date')),FL('Date du rapport',INP('dDR.v','dDR.on','date'))),G2(FL('Préparé par',INP('dPrep.v','dPrep.on')),FL('Technicien',TECHSEL)))
  +'<div style="display:flex;flex-direction:column;gap:10px"><b>Constats par section</b><sc-for list="{{ dSecs }}" as="s"><div style="border:1px solid var(--color-divider);padding:10px;display:flex;flex-direction:column;gap:8px">'
    '<div style="display:flex;gap:8px;align-items:center"><input class="input" value="{{ s.title }}" onInput="{{ s.onTitle }}" placeholder="Titre de la section" aria-label="Titre de la section" style="flex:2;font-weight:600">'
    +SEL('s.tags','s.onTag').replace('<select class="input"','<select class="input" aria-label="Priorité de la section" style="flex:1"')+DELB('s.del')+'</div>'
    '<sc-for list="{{ s.items }}" as="it"><div style="display:flex;gap:6px"><input class="input" value="{{ it.v }}" onInput="{{ it.on }}" placeholder="Constat…" aria-label="Constat" style="flex:1;padding:6px 8px">'+DELB('it.del')+'</div></sc-for>'
    '<button class="btn btn-ghost" onClick="{{ s.addItem }}" style="align-self:flex-start">+ Ajouter un constat</button>'+PHOTOS('s.photos','s.addPhoto')+'</div></sc-for>'
    '<button class="btn btn-ghost" onClick="{{ addSec }}" style="align-self:flex-start">+ Ajouter une section</button></div>'
  +ROWED('rPlan','Prévisionnel des travaux','addPlan','Ajouter une ligne',PRIO)
  +'<div style="display:flex;flex-direction:column;gap:6px"><b>Suivi</b><sc-for list="{{ rSuivi }}" as="r"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input class="input" value="{{ r.el }}" onInput="{{ r.onEl }}" placeholder="Élément" aria-label="Élément suivi" style="flex:2;min-width:140px;padding:6px 8px">'
    +CHK('r.cks','l')+'<input class="input" value="{{ r.who }}" onInput="{{ r.onWho }}" placeholder="Date / responsable" aria-label="Date / responsable" style="flex:1;min-width:120px;padding:6px 8px">'+DELB('r.del')+'</div></sc-for>'
    '<button class="btn btn-ghost" onClick="{{ addSuivi }}" style="align-self:flex-start">+ Ajouter un suivi</button></div>'
  +FL('Calendrier prévisionnel','<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px"><sc-for list="{{ dQ }}" as="q"><input class="input" value="{{ q.v }}" onInput="{{ q.on }}" placeholder="{{ q.l }}" aria-label="{{ q.l }}"></sc-for></div>')
  +FL('Recommandation générale',TXT('dCall.v','dCall.on','Texte mis en évidence dans le rapport'))
  +G2(FL('Signataire Soucy Aquatik',INP('dSSA.v','dSSA.on')),FL('Signataire client',INP('dSCl.v','dSCl.on'))))
# Hivernage : liste de contrôle « Hivernement » (src/hivernage/checklist.js) — même contenu que le formulaire papier
HVH=lambda t:'<h3 style="margin:0;padding:6px 10px;background:var(--color-text);color:var(--color-bg);font:600 15px var(--font-heading);text-transform:uppercase;letter-spacing:.5px;display:flex;align-items:center;gap:10px">%s</h3>'%t
HVBOX=('<sc-if value="{{ it.isChoix }}"><div role="group" aria-label="{{ it.t }}" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:7px 4px;border-bottom:1px solid var(--color-divider);font-size:14px;line-height:1.35">'
  '<span style="width:{{ it.nw }};flex:none;font-weight:600;text-align:center;overflow:hidden">{{ it.n }}</span><span style="flex:1;min-width:200px;font-weight:{{ it.fw }}">{{ it.t }}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><sc-for list="{{ it.opts }}" as="o">'
  '<button onClick="{{ o.go }}" aria-pressed="{{ o.pr }}" style="all:unset;cursor:pointer;padding:4px 12px;border:1px solid var(--color-text);background:{{ o.bg }};color:{{ o.fg }};font-size:14px">{{ o.l }}</button></sc-for></span>'
  '<sc-if value="{{ it.noteOn }}"><input class="input" value="{{ it.note }}" onInput="{{ it.onNote }}" placeholder="Déficience constatée, correctif à faire" aria-label="Note : {{ it.t }}" style="flex-basis:100%;padding:6px 8px"></sc-if></div></sc-if>'
  '<sc-if value="{{ it.isCase }}"><label style="display:flex;gap:10px;align-items:flex-start;padding:7px 4px;border-bottom:1px solid var(--color-divider);cursor:pointer;font-size:14px;line-height:1.35;opacity:{{ it.op }}">'
  '<input type="checkbox" checked="{{ it.on }}" onChange="{{ it.go }}" style="width:18px;height:18px;flex:none;margin:1px 0 0">'
  '<span style="width:{{ it.nw }};flex:none;font-weight:600;text-align:center;overflow:hidden">{{ it.n }}</span><span style="flex:1;font-weight:{{ it.fw }}">{{ it.t }}</span></label></sc-if>')
DE_HV2=IF('isHV2','<datalist id="deTechs"><sc-for list="{{ hvTechs }}" as="o"><option value="{{ o.v }}"></option></sc-for></datalist>'
  '<div role="status" style="position:sticky;top:-22px;z-index:2;background:var(--color-bg);display:flex;align-items:center;gap:12px;padding:8px 12px;border:1px solid var(--color-text);font-weight:600">'
  '<span>{{ hvProg }}</span><div style="flex:1;height:10px;background:var(--color-divider)"><div style="height:100%;width:{{ hvPct }};background:var(--color-accent-700)"></div></div></div>'
  '<sc-if value="{{ hvCrit }}"><div role="alert" style="padding:8px 12px;border:2px solid var(--color-accent-900);font-size:14px;font-weight:600">{{ hvCrit }}</div></sc-if>'
  '<sc-if value="{{ hvOuv }}"><div style="font-size:14px">{{ hvOuv }}</div></sc-if>'
  +'<sc-if value="{{ hvAC }}"><div role="status" style="padding:8px 12px;border:2px solid var(--color-accent-900);font-weight:600">{{ hvAC }}</div></sc-if>'
  +IF('hvIsHiv',G2(FL('Type d’hivernement',SEL('hvTypes','onHvType').replace('<select ','<select aria-label="Type d’hivernement" ',1)),IF('hvAutre',FL('Préciser le type',INP('hvTypeNom.v','hvTypeNom.on','text',' placeholder="ex. Fermeture des jeux d’eau seulement"')))))
  +HVH('1. Informations générales')
  +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 14px"><sc-for list="{{ hvInfo }}" as="f"><div class="field" style="grid-column:{{ f.span }}"><label>{{ f.l }}</label>'
  '<input class="input" type="{{ f.type }}" value="{{ f.v }}" onInput="{{ f.on }}" list="{{ f.list }}"></div></sc-for></div>'
  +'<sc-for list="{{ hvSecs }}" as="s"><div style="display:flex;flex-direction:column;gap:4px">'
  +HVH('<span style="flex:1">{{ s.titre }}</span><button onClick="{{ s.all }}" style="all:unset;cursor:pointer;font:500 13px var(--font-body);text-transform:none;letter-spacing:0;text-decoration:underline">{{ s.allLbl }}</button>')
  +'<div style="display:grid;grid-template-columns:{{ s.cols }};gap:0 18px"><sc-for list="{{ s.groups }}" as="g"><div style="display:flex;flex-direction:column"><sc-if value="{{ g.head }}"><b style="font-size:13px;padding:6px 4px 2px">{{ g.head }}</b></sc-if>'
  '<sc-for list="{{ g.items }}" as="it">'+HVBOX+'</sc-for></div></sc-for></div>'
  '<sc-if value="{{ s.tips }}"><div style="border-left:4px solid var(--color-accent-700);padding:8px 12px;margin-top:8px;font-size:14px"><b>Bon à savoir :</b><ul style="margin:4px 0 0 18px;padding:0"><sc-for list="{{ hvTips }}" as="t"><li>{{ t.t }}</li></sc-for></ul></div>'
  '<sc-if value="{{ hvAlerte }}"><div style="border:2px solid var(--color-accent-900);padding:10px 12px;font-weight:700;font-size:14px;margin-top:6px">{{ hvAlerte }}</div></sc-if></sc-if>'
  '<sc-if value="{{ s.isForm }}"><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px"><b>Employés formés</b><sc-for list="{{ hvEmp }}" as="e"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">'
  '<input class="input" value="{{ e.nom }}" onInput="{{ e.onNom }}" placeholder="Employé (nom)" aria-label="Employé (nom)" style="flex:1;min-width:160px;padding:6px 8px">'
  '<label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" checked="{{ e.formation }}" onChange="{{ e.onForm }}">Formation complétée</label>'
  '<label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" checked="{{ e.demo }}" onChange="{{ e.onDemo }}">Démonstration réussie</label>'+DELB('e.del')+'</div></sc-for>'
  '<button class="btn btn-ghost" onClick="{{ addEmp }}" style="align-self:flex-start">+ Ajouter un employé</button></div></sc-if>'
  '</div></sc-for>'
  +'<sc-if value="{{ hvIsHiv }}">'+HVH('{{ hvNoTrav }}')+'<div style="font-size:13px">Travaux propres à cette intervention, en plus de la liste (réparation, remplacement, demande du client…). Ils ne changent pas le gabarit.</div>'
  '<sc-for list="{{ hvTravaux }}" as="w"><div data-travail style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--color-divider);padding:4px 0">'
  '<label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" checked="{{ w.fait }}" onChange="{{ w.onFait }}" aria-label="Travail fait">Fait</label>'
  '<input class="input" value="{{ w.t }}" onInput="{{ w.onT }}" placeholder="Travail réalisé ou à faire" aria-label="Travail" style="flex:2;min-width:200px;padding:6px 8px">'
  '<input class="input" value="{{ w.duree }}" onInput="{{ w.onDuree }}" placeholder="Heures" aria-label="Heures" inputmode="decimal" style="width:80px;padding:6px 8px">'
  '<input class="input" value="{{ w.note }}" onInput="{{ w.onNote }}" placeholder="Note" aria-label="Note" style="flex:1;min-width:140px;padding:6px 8px">'+DELB('w.del')+'</div></sc-for>'
  '<button class="btn btn-ghost" onClick="{{ addTravail }}" style="align-self:flex-start">+ Ajouter un travail</button>'
  +HVH('{{ hvNoMat }}')+'<datalist id="hvMatList"><sc-for list="{{ hvMatSugg }}" as="o"><option value="{{ o.v }}"></option></sc-for></datalist>'
  '<sc-for list="{{ hvMat }}" as="m"><div data-materiel style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--color-divider);padding:4px 0">'
  '<input class="input" value="{{ m.nom }}" onInput="{{ m.onNom }}" list="hvMatList" placeholder="Matériel ou produit (ex. antigel biodégradable)" aria-label="Matériel ou produit" style="flex:2;min-width:220px;padding:6px 8px">'
  '<input class="input" value="{{ m.qte }}" onInput="{{ m.onQte }}" placeholder="Qté" aria-label="Quantité" inputmode="decimal" style="width:80px;padding:6px 8px">'
  '<input class="input" value="{{ m.unite }}" onInput="{{ m.onUnite }}" list="hvUnites" placeholder="Unité" aria-label="Unité" style="width:100px;padding:6px 8px">'+DELB('m.del')+'</div></sc-for>'
  '<datalist id="hvUnites"><option value="L"></option><option value="kg"></option><option value="unité"></option><option value="sac"></option><option value="boîte"></option><option value="m"></option></datalist>'
  '<button class="btn btn-ghost" onClick="{{ addMat }}" style="align-self:flex-start">+ Ajouter du matériel ou un produit</button></sc-if>'
  +HVH('{{ hvNoRem }}')+FL('Remarques et anomalies',TXT('hvRem.v','hvRem.on','Bris, pièces à commander, anomalies constatées'))+FL('Photos',PHOTOS('hvPhotos','addHvPhoto'))
  +HVH('{{ hvNoVal }}')+G2(FL('Responsable',INP('hvResp.v','hvResp.on')),FL('Client',INP('dClient.v','dClient.on')))
  +FL('Courriel du client',INP('hvMail.v','hvMail.on','text',' placeholder="courriel@client.ca (plusieurs : séparer par des virgules)"'))
  +'<sc-if value="{{ hvEnvoisTxt }}"><div style="font-size:14px">{{ hvEnvoisTxt }}</div></sc-if>')
DEDLG=('<template data-sc="if" value="{{ deOpen }}"><div class="dialog-backdrop" onClick="{{ deCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(860px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('deTitle','deClose')+'<datalist id="deSites"><sc-for list="{{ sitesList2 }}" as="o"><option value="{{ o.v }}"></option></sc-for></datalist>'
  +'<sc-if value="{{ deDone }}"><div style="padding:8px 12px;border:1px solid var(--color-text);font-weight:600;display:flex;align-items:center;gap:10px">{{ deDoneTxt }}<span style="flex:1"></span><button class="btn btn-ghost" onClick="{{ deReopen }}">Remettre en brouillon</button></div></sc-if>'
  +DE_BL+DE_SO+DE_HV+DE_HV2
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('deCanDel',BTNX('btn-secondary','deDel','{{ deDelLbl }}'))+BTNX('btn-secondary','dePrint','Imprimer')+IF('deCanSend',BTNX('btn-secondary','deSend','Envoyer au client'))+IF('deCanBL',BTNX('btn-secondary','deBL','Passer en bon de livraison'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','deClose','Fermer')
  +IF('deNotDone',BTNX('btn-secondary','deFinal','{{ deFinalLbl }}'))+BTNX('btn-primary','deSave','{{ deSaveLbl }}')+'</div></div></div></template>\n')
M=M.rstrip()+'\n'+DEDLG
SBDLG=WRAP('sbOpen','sbCloseBg',DLGHEAD('sbTitle','sbLater')+'<div style="font-size:15px;line-height:1.45">{{ sbTxt }}</div>'
  +FL('Livreur (voit le bon dans sa-terrain)',SEL('sbTechs','onSbTech'))
  +'<div class="dialog-actions" style="margin-top:0"><span style="flex:1"></span>'+BTNX('btn-secondary','sbLater','Plus tard')+BTNX('btn-primary','sbGo','{{ sbGoLbl }}')+'</div>')
M=M.rstrip()+'\n'+SBDLG

# ---------- STOCK + FLOTTE ----------
STKHEAD=lambda extra:('<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><input class="input" type="search" placeholder="Rechercher…" value="{{ stkQ }}" onInput="{{ onStkQ }}" style="max-width:280px">%s</div>'
  '<sc-if value="{{ stkLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ stkErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ stkErr }}</div></sc-if>'
  '<sc-if value="{{ stkNone }}"><div style="font-size:15px;border:1px dashed var(--color-text);padding:14px">Aucun élément pour ce filtre.</div></sc-if>')%extra
OPENTD='<td style="padding:4px 18px 4px 8px;text-align:right"><button class="btn btn-secondary" onClick="{{ r.open }}">Ouvrir</button></td>'
STK=('<sc-if value="{{ isStock }}"><div style="display:flex;flex-direction:column;gap:14px">'
  +STKHEAD('<span style="font-size:14px">{{ stkSum }}</span><span style="flex:1"></span><button class="btn btn-secondary" onClick="{{ stkExport }}" style="gap:8px"><sa-i n="download" s="17"></sa-i>Excel</button><button class="btn btn-primary" onClick="{{ stkNew }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>Nouveau produit</button>')
  +SEG('stkCats')
  +'<sc-if value="{{ stkAlert }}"><div role="status" style="padding:10px 14px;border:2px solid var(--color-accent-900);font-weight:600">{{ stkAlert }}</div></sc-if>'
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Produit')+TH%('','Catégorie')+TH%('text-align:right','En stock')+TH%('text-align:right','Seuil')+TH%('','')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ iRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:{{ r.fw }}">{{ r.nom }}</td>'+TD%('','{{ r.cat }}')+TD%('text-align:right;font-weight:{{ r.fw }}','{{ r.qte }}')+TD%('text-align:right','{{ r.seuil }}')+TD%('font-weight:700','{{ r.etat }}')
  +OPENTD+'</tr></sc-for></tbody></table>','overflow-x:auto')+'</div></sc-if>\n')
FLT=('<sc-if value="{{ isFlotte }}"><div style="display:flex;flex-direction:column;gap:14px">'
  +STKHEAD('<span style="font-size:14px">{{ fSum }}</span><span style="flex:1"></span><button class="btn btn-primary" onClick="{{ fltNew }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>Nouveau véhicule</button>')
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Véhicule')+TH%('','Plaque')+TH%('','Année')+TH%('','Couleur')+TH%('text-align:right','Kilométrage')+TH%('','Assigné à')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ fRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:600">{{ r.nom }}</td>'+TD%('','{{ r.plaque }}')+TD%('','{{ r.annee }}')+TD%('','{{ r.couleur }}')+TD%('text-align:right','{{ r.km }}')+TD%('','{{ r.assigne }}')
  +OPENTD+'</tr></sc-for></tbody></table>','overflow-x:auto')+'</div></sc-if>\n')
# Produits chez les clients : chiffres clés, vue Par produit (défaut) ou Par client, sections repliables
NIVTAB=lambda avecSite:(CARD('<table class="table" style="font-size:14px"><thead><tr>'+(TH%('padding-left:18px','Client / site') if avecSite else TH%('padding-left:18px','Produit'))+TH%('text-align:right','Sur place')+TH%('','')+TH%('','Relevé le')+TH%('','Par')+TH%('','Relevé précédent')+TH%('text-align:right','Consommé')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ g.rows }}" as="r"><tr><td style="padding:var(--sa-row,8px) 8px var(--sa-row,8px) 18px;font-weight:{{ r.fw }}">'+('{{ r.site }}' if avecSite else '{{ r.produit }}')+'</td>'+TD%('text-align:right;font-weight:{{ r.fw }}','{{ r.qte }}')+TD%('font-weight:700','{{ r.etat }}')
  +TD%('','{{ r.date }}')+TD%('','{{ r.par }}')+TD%('','{{ r.prev }}')+TD%('text-align:right','{{ r.conso }}')
  +'<td style="padding:4px 12px 4px 8px;text-align:right"><button class="btn btn-secondary" onClick="{{ r.ajuster }}" aria-label="{{ r.aria }}" title="Apport, retrait ou nouvelle quantité" style="white-space:nowrap;min-height:32px;padding:2px 10px">± Ajuster</button></td></tr></sc-for></tbody></table>','overflow-x:auto;margin:0 0 4px 34px'))
NIVHEAD=lambda titre,sous,bas:('<button onClick="{{ g.toggle }}" aria-expanded="{{ g.open }}" style="all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--color-divider);background:var(--color-bg)">'
  '<sa-i n="{{ g.chev }}" s="18"></sa-i><span style="flex:1;min-width:0;display:flex;flex-direction:column"><span style="font:600 17px var(--font-heading)">'+titre+'</span><span style="font-size:13px">'+sous+'</span></span>'
  '<sc-if value="{{ g.bas }}"><span style="padding:3px 10px;background:var(--color-accent-900);color:#ffffff;font-weight:600;font-size:13px;white-space:nowrap">'+bas+'</span></sc-if></button>')
NIVX=('<sc-if value="{{ isNiveaux }}"><div style="display:flex;flex-direction:column;gap:14px">'
  '<div class="blueprint" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr))"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>'
  '<sc-for list="{{ nivKpis }}" as="k"><div style="padding:14px 18px;border-right:1px solid var(--color-divider);display:flex;flex-direction:column;gap:2px"><span style="font-size:13px">{{ k.l }}</span><span style="font:600 30px/1.05 var(--font-heading)">{{ k.v }}</span><span style="font-size:12px">{{ k.s }}</span></div></sc-for></div>'
  '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('nivVues')
  +'<button onClick="{{ nivBasBtn.go }}" aria-pressed="{{ nivBasBtn.on }}" style="all:unset;cursor:pointer;white-space:nowrap;padding:7px 14px;font:600 15px var(--font-heading);border:1px solid var(--color-divider);background:{{ nivBasBtn.bg }};color:{{ nivBasBtn.fg }}">{{ nivBasBtn.label }}</button>'
  '<input class="input" type="search" placeholder="Rechercher un client ou un produit…" value="{{ nivQ }}" onInput="{{ onNivQ }}" aria-label="Rechercher un client ou un produit" style="max-width:300px">'
  '<select class="input" aria-label="Catégorie de produits" onChange="{{ onNivCat }}" style="max-width:230px"><template data-sc="for" list="{{ nivCats }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
  '<span style="flex:1"></span><button class="btn btn-primary" onClick="{{ nivAjout }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>Ajouter ou retirer un produit</button><button class="btn btn-secondary" onClick="{{ nivCatalogue }}">Catégories et produits</button></div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:-6px"><span style="flex:1"></span><button class="btn btn-ghost" onClick="{{ nivOuvrirTout }}">Tout ouvrir</button><button class="btn btn-ghost" onClick="{{ nivFermerTout }}">Tout fermer</button>'
  '<button class="btn btn-secondary" onClick="{{ nivReload }}">Actualiser</button><button class="btn btn-primary" onClick="{{ nivExport }}" style="gap:8px"><sa-i n="download" s="17"></sa-i>Excel de réapprovisionnement</button></div>'
  '<sc-if value="{{ nivLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ nivErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ nivErr }}</div></sc-if>'
  '<sc-if value="{{ nivAlert }}"><div role="status" style="padding:10px 14px;border:2px solid var(--color-accent-900);font-weight:600">{{ nivAlert }}</div></sc-if>'
  '<sc-if value="{{ nivNone }}"><div style="font-size:15px;border:1px dashed var(--color-text);padding:14px">{{ nivNoneTxt }}</div></sc-if>'
  '<sc-if value="{{ nivParProd }}"><div style="display:flex;flex-direction:column;gap:6px" data-niv="produits"><sc-for list="{{ nivProds }}" as="g"><div style="display:flex;flex-direction:column;gap:6px">'
  +NIVHEAD('{{ g.nom }}','{{ g.nSites }} · total sur place {{ g.total }} · {{ g.basTxt }}','À livrer')
  +'<sc-if value="{{ g.open }}">'+NIVTAB(True)+'</sc-if></div></sc-for></div></sc-if>'
  '<sc-if value="{{ nivParSite }}"><div style="display:flex;flex-direction:column;gap:6px" data-niv="clients"><sc-for list="{{ nivSites }}" as="g"><div style="display:flex;flex-direction:column;gap:6px">'
  +NIVHEAD('{{ g.nom }}','{{ g.n }} · {{ g.date }}','{{ g.basTxt }}')
  +'<sc-if value="{{ g.open }}">'+NIVTAB(False)+'</sc-if></div></sc-for></div></sc-if>'
  '</div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+STK+NIVX+FLT,1)
else: print('!! ancre isStats (Stock)')
SE=WRAP('seOpen','seCloseBg',DLGHEAD('seTitle','seClose')
  +IF('seInv',FL('Nom du produit',INP('sNom.v','sNom.on'))
    +G2(FL('Catégorie',SEL('sCats','onSCat')),FL('Unité',SEL('sUnits','onSUnit')))
    +G2(FL('Qté en stock',INP('sQte.v','sQte.on','number',' min="0" step="0.1"')),FL('Seuil d’alerte',INP('sSeuil.v','sSeuil.on','number',' min="0" step="0.1"')))
    +IF('seCanAdj','<div style="border:1px solid var(--color-divider);padding:12px;display:flex;flex-direction:column;gap:8px"><b>Entrée ou sortie de stock</b><div style="display:flex;gap:8px;align-items:center">'
      +'<input class="input" type="number" min="0" step="0.1" value="{{ seDelta }}" onInput="{{ onSeDelta }}" aria-label="Quantité à ajuster" placeholder="Quantité" style="max-width:140px">'
      +BTNX('btn-secondary','seIn','+ Entrée')+BTNX('btn-secondary','seOut','− Sortie')+'</div><div style="font-size:13px">Appliqué tout de suite sur la quantité du serveur (sans écraser un mouvement fait ailleurs au même moment).</div></div>'))
  +IF('seFl',G2(FL('Nom / modèle',INP('sNom.v','sNom.on')),FL('Plaque',INP('sPlaque.v','sPlaque.on')))
    +G2(G2(FL('Année',INP('sAnnee.v','sAnnee.on')),FL('Couleur',INP('sCouleur.v','sCouleur.on'))),FL('Kilométrage',INP('sKm.v','sKm.on','number',' min="0"')))
    +FL('Assigné à',SEL('sAssignes','onSAssigne')))
  +FL('Notes',TXT('sNotes.v','sNotes.on',''))
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('seCanDel',BTNX('btn-secondary','seDel','{{ seDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','seClose','Fermer')+BTNX('btn-primary','seSave','{{ seSaveLbl }}')+'</div>')
M=M.rstrip()+'\n'+SE
# Produits chez les clients : apport / retrait / nouvelle quantité (pm) et catalogue catégories + produits (pcat) — produits.js
PM=WRAP('pmOpen','pmCloseBg',DLGHEAD('pmTitle','pmClose')
  +FL('Client / site','<select class="input" aria-label="Client / site" onChange="{{ pmSites_on }}"><template data-sc="for" list="{{ pmSites }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'.replace('pmSites_on','onPmSite'))
  +FL('Produit','<select class="input" aria-label="Produit" onChange="{{ onPmProd }}"><template data-sc="for" list="{{ pmProds }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>')
  +IF('pmAutre',FL('Nom du nouveau produit','<input class="input" aria-label="Nom du nouveau produit" value="{{ pmAutreV }}" onInput="{{ onPmAutre }}">'))
  +'<div role="status" style="font-size:14px;padding:8px 12px;border:1px dashed var(--color-divider)">{{ pmActuel }}</div>'
  +SEG('pmModes')
  +G2(FL('{{ pmQLbl }}','<input class="input" type="number" min="0" step="0.01" aria-label="Quantité" value="{{ pmQ }}" onInput="{{ onPmQ }}">'),FL('Date','<input class="input" type="date" aria-label="Date du mouvement" value="{{ pmDate }}" onInput="{{ onPmDate }}">'))
  +'<label style="display:flex;align-items:center;gap:8px;font-size:15px"><input type="checkbox" checked="{{ pmBas }}" onChange="{{ onPmBas }}">À réapprovisionner (« Bas »)</label>'
  +FL('Note (facultatif)','<input class="input" aria-label="Note" placeholder="Ex. : livré avec le bon 1234, retour d’un bidon entamé…" value="{{ pmNote }}" onInput="{{ onPmNote }}">')
  +'<div style="font-weight:600">{{ pmApres }}</div>'
  +'<div class="dialog-actions" style="margin-top:0"><span style="flex:1"></span>'+BTNX('btn-secondary','pmClose','Fermer')+BTNX('btn-primary','pmSave','{{ pmSaveLbl }}')+'</div>')
PCAT=WRAP('pcatOpen','pcatCloseBg',DLGHEAD('pcatTitle','pcatClose')
  +'<div style="font-size:14px">Les produits des types de bassin y sont d’office (on change leur catégorie et leur unité ici, leur liste par type dans « Paramètres de relevé »). Ajoutez ici les autres produits que vous laissez chez les clients.</div>'
  +'<b style="font:600 18px var(--font-heading)">Catégories</b>'
  +'<sc-for list="{{ pcatCats }}" as="c"><div style="display:flex;gap:8px;align-items:center"><input class="input" aria-label="{{ c.aria }}" value="{{ c.nom }}" onInput="{{ c.on }}" style="flex:1"><span style="font-size:13px;white-space:nowrap">{{ c.n }}</span><button class="btn btn-ghost btn-icon" onClick="{{ c.del }}" aria-label="Supprimer la catégorie {{ c.nom }}"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
  +'<div style="display:flex;gap:8px"><input class="input" aria-label="Nouvelle catégorie" placeholder="Nouvelle catégorie" value="{{ pcatNCat }}" onInput="{{ onPcatNCat }}" style="flex:1">'+BTNX('btn-secondary','pcatAddCat','+ Ajouter la catégorie')+'</div>'
  +'<b style="font:600 18px var(--font-heading)">Produits</b>'
  +'<sc-for list="{{ pcatProds }}" as="p"><div style="display:grid;grid-template-columns:minmax(0,2.4fr) 70px minmax(0,1.6fr) 36px;gap:8px;align-items:center;border-bottom:1px solid var(--color-divider);padding-bottom:6px">'
  +'<div style="display:flex;flex-direction:column;min-width:0"><sc-if value="{{ p.fixe }}"><span style="font-weight:600">{{ p.nom }}</span></sc-if><sc-if value="{{ p.neuf }}"><input class="input" aria-label="Nom du produit" placeholder="Nom du produit" value="{{ p.nom }}" onInput="{{ p.onNom }}"></sc-if><span style="font-size:12px">{{ p.orig }}</span></div>'
  +'<input class="input" aria-label="Unité : {{ p.aria }}" value="{{ p.unite }}" onInput="{{ p.onUnite }}">'
  +'<select class="input" aria-label="Catégorie : {{ p.aria }}" onChange="{{ p.onCat }}"><template data-sc="for" list="{{ p.cats }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
  +'<sc-if value="{{ p.peutSuppr }}"><button class="btn btn-ghost btn-icon" onClick="{{ p.del }}" aria-label="Retirer {{ p.aria }}"><sa-i n="x" s="16"></sa-i></button></sc-if></div></sc-for>'
  +BTNX('btn-secondary','pcatAddProd','+ Nouveau produit')
  +'<div class="dialog-actions" style="margin-top:0"><span style="flex:1"></span>'+BTNX('btn-secondary','pcatClose','Fermer')+BTNX('btn-primary','pcatSave','{{ pcatSaveLbl }}')+'</div>')
M=M.rstrip()+'\n'+PM+PCAT

# ---------- OUTILS · QR + EMPLACEMENTS + CONFIGURATION ----------
OT_LIST=IF('otOutils','<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('outFilters')+'<input class="input" type="search" placeholder="Rechercher (nom, repérage, détenteur)…" value="{{ outQ }}" onInput="{{ onOutQ }}" style="max-width:300px"><span style="flex:1"></span>'
  +BTNX('btn-secondary','oPrintAll','Imprimer les étiquettes')+'<button class="btn btn-primary" onClick="{{ oNew }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>Nouvel outil</button></div>'
  '<sc-if value="{{ oNone }}"><div style="font-size:15px;border:1px dashed var(--color-text);padding:14px">Aucun outil pour ce filtre.</div></sc-if>'
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Outil')+TH%('','Repérage')+TH%('','Catégorie')+TH%('','État')+TH%('','Emplacement')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ oRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:600">{{ r.nom }}</td>'+TD%('font-family:monospace','{{ r.rep }}')+TD%('','{{ r.cat }}')+TD%('font-weight:{{ r.fw }}','{{ r.etat }}')+TD%('','{{ r.emp }}')
  +'<td style="padding:4px 18px 4px 8px;text-align:right"><button class="btn btn-secondary" onClick="{{ r.open }}">Ouvrir</button></td></tr></sc-for></tbody></table>','overflow-x:auto'))
OT_EMP=IF('otEmp','<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:14px">Chaque étagère a son étiquette QR : scannée sur le terrain, elle montre ce qui devrait s’y trouver.</span><span style="flex:1"></span>'
  +BTNX('btn-secondary','empPrintAll','Imprimer toutes les étiquettes')+'<button class="btn btn-primary" onClick="{{ empNew }}" style="gap:8px"><sa-i n="plus" s="17"></sa-i>Nouvel emplacement</button></div>'
  '<sc-if value="{{ empSans }}"><div role="status" style="padding:10px 14px;border:1px dashed var(--color-text)">{{ empSans }}</div></sc-if>'
  '<sc-for list="{{ empGroups }}" as="g">'+CARD('<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);font:600 20px var(--font-heading)">{{ g.bat }}</div><table class="table" style="font-size:14px"><tbody>'
  '<sc-for list="{{ g.rows }}" as="e"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px"><div style="font-weight:600">{{ e.nom }}</div><div style="font-size:12px">{{ e.zone }}</div></td>'+TD%('font-family:monospace','{{ e.id }}')+TD%('','{{ e.n }}')+TD%('font-size:13px','{{ e.items }}')
  +'<td style="padding:4px 18px 4px 8px;text-align:right;white-space:nowrap"><button class="btn btn-ghost" onClick="{{ e.print }}">Étiquette</button><button class="btn btn-secondary" onClick="{{ e.edit }}">Modifier</button></td></tr></sc-for></tbody></table>','overflow-x:auto')+'</sc-for>')
CFGLIST=lambda title,lst,addfn,cols:CARD('<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:10px"><span style="font:600 20px var(--font-heading);flex:1">%s</span><button class="btn btn-ghost" onClick="{{ %s }}">+ Ajouter</button></div><table class="table" style="font-size:14px"><tbody><sc-for list="{{ %s }}" as="c"><tr>%s<td style="padding:4px 18px 4px 8px;text-align:right"><button class="btn btn-secondary" onClick="{{ c.edit }}">Modifier</button></td></tr></sc-for></tbody></table>'%(title,addfn,lst,cols))
OT_CFG=IF('otCfg','<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:18px;align-items:start">'
  +CFGLIST('Catégories d’outils','cfgCats','catNew','<td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;width:30px">{{ c.icon }}</td>'+TD%('font-weight:600','{{ c.label }}')+TD%('','{{ c.n }}'))
  +CFGLIST('Préfixes de repérage','cfgPres','preNew','<td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-family:monospace;font-weight:700">{{ c.id }}</td>'+TD%('','{{ c.label }}')+TD%('','{{ c.n }}'))
  +CARD('<div style="padding:14px 18px;display:flex;flex-direction:column;gap:10px"><span style="font:600 20px var(--font-heading)">Préfixe QR global</span>'+FL('Préfixe',INP('qrIn','onQrIn','text',' aria-label="Préfixe QR"'))+'<div style="font-size:13px;font-family:monospace">{{ qrFmt }}</div>'+BTNX('btn-primary','qrSave','Enregistrer le préfixe').replace('style="white-space:nowrap"','style="white-space:nowrap;align-self:flex-start"')+'</div>')
  +'</div>')
OUTSCR=('<sc-if value="{{ isOutils }}"><div style="display:flex;flex-direction:column;gap:14px">'+SEG('outTabs')
  +'<sc-if value="{{ outLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ outErr }}"><div role="alert" style="padding:10px 14px;border:2px solid var(--color-accent-900)">{{ outErr }}</div></sc-if>'
  +OT_LIST+OT_EMP+OT_CFG+'</div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+OUTSCR,1)
else: print('!! ancre isStats (Outils)')
TE=WRAP('teOpen','teCloseBg',DLGHEAD('teTitle','teClose')
  +IF('teHasEtat','<div style="padding:8px 12px;border:1px solid var(--color-text);font-weight:600">{{ teEtat }}</div>')
  +G2(G2(FL('Préfixe',SEL('tePres','onTePre')),FL('Numéro',INP('teNum','onTeNum'))),FL('Catégorie',SEL('teCats','onTeCat')))
  +FL('Nom de l’outil',INP('teNom','onTeNom'))+FL('Emplacement',SEL('teEmps','onTeEmp'))+FL('Notes',TXT('teNotes','onTeNotes',''))
  +FL('Photos','<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><sc-for list="{{ tePhotos }}" as="p"><span style="display:flex;align-items:center;gap:4px;border:1px solid var(--color-divider);padding:2px 4px 2px 8px;font-size:13px"><button onClick="{{ p.open }}" style="all:unset;cursor:pointer;text-decoration:underline">{{ p.name }}</button><button class="btn btn-ghost btn-icon" onClick="{{ p.del }}" aria-label="Retirer"><sa-i n="x" s="16"></sa-i></button></span></sc-for><button class="btn btn-ghost" onClick="{{ teAddPhoto }}" style="gap:6px"><sa-i n="camera" s="16"></sa-i>Ajouter une photo</button></div>')
  +'<div style="font-size:13px">Repérage <b style="font-family:monospace">{{ teRep }}</b> · code QR : <span style="font-family:monospace;word-break:break-all">{{ tePayload }}</span></div>'
  +IF('teHasMoves','<div style="border:1px solid var(--color-divider);padding:10px 12px;display:flex;flex-direction:column;gap:6px"><b>Historique récent</b><sc-for list="{{ teMoves }}" as="m"><div><div style="font-weight:600;font-size:14px">{{ m.txt }}</div><div style="font-size:12px">{{ m.sub }}</div></div></sc-for></div>')
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('teCanDel',BTNX('btn-secondary','teDel','{{ teDelLbl }}'))+BTNX('btn-secondary','tePrint','Imprimer l’étiquette')
  +IF('teCanMaint',BTNX('btn-secondary','teMaint','{{ teMaintLbl }}'))+IF('teCanForce',BTNX('btn-secondary','teForce','Forcer le retour'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','teClose','Fermer')+BTNX('btn-primary','teSave','{{ teSaveLbl }}')+'</div>')
KE=WRAP('keOpen','keCloseBg',DLGHEAD('keTitle','keClose')
  +IF('keCat',G2(FL('Icône (emoji)',INP('kIcon','onKIcon')),FL('Nom de la catégorie',INP('kLabel','onKLabel'))))
  +IF('kePre',IF('keNew',FL('Préfixe (lettres)',INP('kId','onKId','text',' autocapitalize="characters" placeholder="ex. PER"')))+IF('keOld','<div style="font:700 18px monospace">{{ keCode }}-</div>')
    +FL('Description',INP('kLabel','onKLabel'))+G2(FL('Prochain numéro',INP('kNext','onKNext','number',' min="1"')),FL('Pour',SEL('kScopes','onKScope'))))
  +IF('keEmp',IF('keNew',FL('Code de repérage',INP('kId','onKId','text',' autocapitalize="characters" placeholder="ex. EMP-C1"')))+IF('keOld','<div style="font:700 18px monospace">{{ keCode }}</div>')
    +G2(FL('Bâtiment',SEL('kBats','onKBat')),FL('Zone',INP('kZone','onKZone')))+FL('Étagère / local',INP('kNom','onKNom')))
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('keCanDel',BTNX('btn-secondary','keDel','{{ keDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','keClose','Fermer')+BTNX('btn-primary','keSave','{{ keSaveLbl }}')+'</div>')
M=M.rstrip()+'\n'+TE+KE

# ---------- PORTAIL (page d'accueil après la connexion) ----------
PTILE=('<sc-for list="{{ portTiles }}" as="t">'+CARD('<div style="padding:22px 22px 20px;display:flex;flex-direction:column;gap:12px;height:100%;box-sizing:border-box">'
  '<div style="display:flex;align-items:center;gap:12px"><span style="width:46px;height:46px;flex:none;border:1.5px solid var(--color-text);display:flex;align-items:center;justify-content:center"><sa-i n="{{ t.icon }}" s="24"></sa-i></span>'
  '<span style="font:600 24px/1.1 var(--font-heading);white-space:nowrap">{{ t.title }}</span></div>'
  '<div style="font-size:15px;line-height:1.45;flex:1">{{ t.sub }}</div><div style="font-size:13px;color:var(--color-accent-700);font-weight:600">{{ t.info }}</div>'
  '<sc-if value="{{ t.primary }}"><button class="btn btn-primary" onClick="{{ t.go }}" style="align-self:stretch;justify-content:center;min-height:44px">{{ t.btn }}</button></sc-if>'
  '<sc-if value="{{ t.sec }}"><button class="btn btn-secondary" onClick="{{ t.go }}" style="align-self:stretch;justify-content:center;min-height:44px">{{ t.btn }}</button></sc-if></div>')+'</sc-for>')
PORTAIL=('<sc-if value="{{ isPortail }}"><div role="dialog" aria-label="Portail Soucy Aquatik" style="position:fixed;inset:0;z-index:40;background:var(--color-bg);overflow-y:auto">'
  '<div style="max-width:1120px;margin:0 auto;padding:40px 24px 32px;display:flex;flex-direction:column;gap:28px;min-height:100%;box-sizing:border-box">'
  '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div style="width:56px;height:56px;flex:none;background:#004987;color:#ffffff;display:flex;align-items:flex-end;padding:6px;box-sizing:border-box;font:600 13px/0.95 var(--font-heading)">Soucy<br>Aquatik</div>'
  '<div style="display:flex;flex-direction:column;flex:1;min-width:220px"><span style="font:600 clamp(28px,5vw,40px)/1.05 var(--font-heading)">{{ portHello }}</span><span style="font-size:15px;color:var(--color-accent-700)">{{ portDate }} · Où voulez-vous aller ?</span></div>'
  '<button class="btn btn-ghost" onClick="{{ logout }}">Se déconnecter</button></div>'
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px">'+PTILE+'</div>'
  '<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px;margin-top:auto"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" checked="{{ portSkip }}" onChange="{{ onPortSkip }}">Sur ce poste, ouvrir directement sa-admin (le portail reste accessible par « Accueil »)</label>'
  '<span style="flex:1"></span><span style="font-size:13px">Astuce : admin.html#temps ouvre directement Temps · Paie</span></div>'
  '</div></div></sc-if>\n')
M=M.rstrip()+'\n'+PORTAIL

# ---------- MONITORING : période, relevés de la période, salles réelles, mur de contrôle ----------
_mon='<sc-if value="{{ isMonitoring }}">\n        <div style="display:flex;flex-direction:column;gap:26px">'
MONBAR=('<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">'+SEG('monPers')+'<span style="font-size:14px">Relevés et flux {{ monPerLbl }}</span><span style="flex:1"></span>'
  '<button class="btn btn-primary" onClick="{{ openWall }}" style="gap:8px"><sa-i n="grid" s="17"></sa-i>Mur de contrôle (grand écran)</button></div>'
  '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;margin-top:-14px"><sa-i n="users" s="15"></sa-i><span>{{ monModeTxt }}</span>'
  '<sc-if value="{{ hasMonModeBtn }}"><button onClick="{{ monModeSwap }}" style="all:unset;cursor:pointer;text-decoration:underline">{{ monModeBtn }}</button></sc-if></div>')
# Nouvel appareil : garder les réglages du compte ou en faire de propres à cet appareil (question posée une fois par appareil)
MONASK=('<sc-if value="{{ monAsk }}"><div class="dialog-backdrop" style="z-index:60"><div class="dialog" role="dialog" aria-label="Nouvel appareil" style="width:min(520px,100%);background:var(--color-bg);gap:16px;padding:22px 24px;border:1px solid var(--color-text)">'
  '<span class="dialog-title" style="font-size:24px">Nouvel appareil</span><div style="font-size:15px;line-height:1.45">{{ monAskTxt }}</div>'
  '<div style="display:flex;flex-direction:column;gap:8px"><button class="btn btn-primary" onClick="{{ monKeepAcc }}">Garder mes réglages</button><span style="font-size:13px">Les mêmes réglages sur tous vos appareils ; un changement fait ici s’applique partout.</span>'
  '<button class="btn btn-secondary" onClick="{{ monOwnDev }}">Changer pour cet appareil</button><span style="font-size:13px">Cet appareil garde ses propres réglages (au départ, ceux de votre compte) ; vos autres appareils ne changent pas.</span></div>'
  '</div></div></sc-if>\n')
M=M.rstrip()+'\n'+MONASK
# Produits à réapprovisionner chez les clients (dernier niveau « Bas »), avec la livraison cédulée s'il y en a une — produits.js
REAPPANEL=('<sc-if value="{{ reapOn }}"><section class="blueprint" data-reappro style="display:flex;flex-direction:column"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>'
  '<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:10px;flex-wrap:wrap"><sa-i n="flask" s="18"></sa-i><span style="font:600 20px var(--font-heading)">À réapprovisionner chez les clients</span><span style="flex:1;font-size:13px">{{ reapResume }}</span><button class="btn btn-ghost" onClick="{{ reapGo }}">Produits chez les clients</button></div>'
  '<div style="padding:12px 18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px"><sc-if value="{{ reapNone }}"><span style="font-size:14px">Aucun produit marqué « Bas » par les techniciens.</span></sc-if>'
  '<sc-for list="{{ reapRows }}" as="r"><div style="border:{{ r.bd }};padding:10px 12px;display:flex;flex-direction:column;gap:4px"><button onClick="{{ r.go }}" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px"><span style="display:flex;gap:8px;align-items:baseline"><b style="font-size:15px;flex:1">{{ r.nom }}</b><span style="font-size:13px">{{ r.n }}</span></span><span style="font-size:13px">{{ r.produits }}</span></button>'
  '<sc-if value="{{ r.hasCed }}"><button onClick="{{ r.voirCed }}" aria-label="{{ r.aria }}" style="all:unset;cursor:pointer;font-size:13px;text-decoration:underline">{{ r.ced }}</button></sc-if><sc-if value="{{ r.noCed }}"><span style="font-size:13px;font-weight:700">Aucune livraison cédulée</span></sc-if>'
  '</div></sc-for></div></section></sc-if>')
if M.count(_mon)==1: M=M.replace(_mon,_mon+MONBAR+LIVPANEL('Livraisons en cours')+REAPPANEL,1)
else: print('!! ancre monitoring',M.count(_mon))
RELP=CARD('<div style="padding:14px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:baseline;justify-content:space-between"><h3 style="margin:0;font-size:22px">{{ relTitle }}</h3></div>'
  '<sc-if value="{{ relNone }}"><div style="padding:12px 18px">Aucun relevé {{ monPerLbl }}.</div></sc-if><table class="table" style="font-size:14px"><tbody><sc-for list="{{ relRows }}" as="r"><tr onClick="{{ r.go }}" style="cursor:pointer">'
  '<td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font:600 15px var(--font-heading);white-space:nowrap">{{ r.d }}</td>'+TD%('font-weight:600','{{ r.site }}')+TD%('','{{ r.tech }}')+TD%('','{{ r.n }}')+TD%('font-weight:{{ r.fw }}','{{ r.hz }}')+TD%('font-size:13px','{{ r.note }}')+'</tr></sc-for></tbody></table>')
_sal='<section style="display:flex;flex-direction:column;gap:12px">\n            <div style="display:flex;align-items:baseline;justify-content:space-between"><h3 style="margin:0;font-size:22px">Salles mécaniques</h3>'
if M.count(_sal)==1: M=M.replace(_sal,RELP+_sal,1)
else: print('!! ancre salles',M.count(_sal))
rep('<span style="font-size:12px">{{ s.ville }} · {{ s.debit }}</span>','<span style="font-size:12px">{{ s.ville }} · {{ s.debit }}</span><span style="font-size:12px;font-weight:600">{{ s.etat }}</span>')
rep('<sc-if value="{{ s.note }}">','<sc-if value="{{ s.hasLive }}"><div style="font-size:12px;font-weight:600;margin-top:4px">{{ s.live }}</div></sc-if><sc-if value="{{ s.hasPlan }}"><div style="font-size:12px;margin-top:4px">{{ s.plan }}</div></sc-if><sc-if value="{{ s.note }}">')
# Préférences d'affichage par compte : équipe (qui, filtre, tri) et salles mécaniques (à l'horaire, alertes, mes salles, toutes)
_tm='<h3 style="margin:0;font-size:22px">Équipe en ce moment</h3><span style="font-size:13px">Cliquez une ligne pour ouvrir les relevés du site</span></div>'
if M.count(_tm)==1:
    M=M.replace(_tm,_tm+'<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('monTShows')
      +SEL('monTSorts','onMonTSort').replace('<select class="input"','<select class="input" aria-label="Tri de l’équipe" style="width:auto"')
      +'<button class="btn btn-ghost" onClick="{{ toggleMonTCfg }}" style="white-space:nowrap">{{ monTCfgLbl }}</button></div>'
      +'<sc-if value="{{ monTCfg }}"><div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:8px"><span style="font-size:13px">Cochez les employés à afficher — choix propre à votre compte.</span>'
      +CHK('monTPick','l')+'<div style="display:flex;gap:8px;flex-wrap:wrap">'+BTNX('btn-ghost','monTAll','Tout cocher')+BTNX('btn-ghost','monTNone','Tout décocher')+BTNX('btn-ghost','monTReset','Par défaut (techniciens)')+BTNX('btn-secondary','toggleMonTCfg','Terminé')+'</div></div></sc-if>'
      +'<sc-if value="{{ monTeamNone }}"><div style="padding:12px 18px">{{ monTeamEmpty }}</div></sc-if>',1)
    M=M.replace('<sc-for list="{{ techRows }}" as="t">','<sc-for list="{{ monTeamRows }}" as="t">',1)
else: print('!! ancre équipe',M.count(_tm))
_sh='<h3 style="margin:0;font-size:22px">Salles mécaniques</h3><span style="font-size:13px">{{ sallesSummary }}</span></div>'
if M.count(_sh)==1:
    M=M.replace(_sh,_sh+'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('monSModes')
      +SEL('monSSorts','onMonSSort').replace('<select class="input"','<select class="input" aria-label="Tri des salles" style="width:auto"')
      +'<button class="btn btn-ghost" onClick="{{ toggleMonSCfg }}" style="white-space:nowrap">{{ monSCfgLbl }}</button></div>'
      +'<sc-if value="{{ monSCfg }}"><div style="padding:12px 14px;border:1px solid var(--color-divider);display:flex;flex-direction:column;gap:8px"><span style="font-size:13px">Cochez les salles à suivre dans « Mes salles suivies » — choix propre à votre compte.</span>'
      +'<input class="input" type="search" placeholder="Rechercher un site…" aria-label="Rechercher un site" value="{{ monSQ }}" onInput="{{ onMonSQ }}" style="max-width:320px">'
      +CHK('monSPick','l')+BTNX('btn-secondary','toggleMonSCfg','Terminé').replace('style="white-space:nowrap"','style="white-space:nowrap;align-self:flex-start"')+'</div></sc-if>'
      +'<sc-if value="{{ salNone }}"><div style="padding:12px 14px;border:1px dashed var(--color-text)">{{ salEmpty }}</div></sc-if>',1)
else: print('!! ancre salles (prefs)',M.count(_sh))
WALL=('<sc-if value="{{ monWall }}"><div role="dialog" aria-label="Mur de contrôle" style="position:fixed;inset:0;z-index:45;background:#0a1a2b;color:#ffffff;overflow:auto;font-size:16px">'
  '<div style="padding:22px 28px;display:flex;flex-direction:column;gap:20px;min-height:100%;box-sizing:border-box">'
  '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div style="width:52px;height:52px;background:#004987;display:flex;align-items:flex-end;padding:6px;box-sizing:border-box;font:600 12px/0.95 var(--font-heading)">Soucy<br>Aquatik</div>'
  '<div style="display:flex;flex-direction:column"><span style="font:600 34px/1 var(--font-heading)">Mur de contrôle</span><span style="font-size:15px;opacity:.8">{{ wallDate }} · {{ wallSync }}</span></div><span style="flex:1"></span>'
  '<span style="font:600 64px/1 var(--font-heading);font-variant-numeric:tabular-nums">{{ wallClock }}</span><button onClick="{{ closeWall }}" style="all:unset;cursor:pointer;border:1px solid rgba(255,255,255,.5);padding:8px 14px;font-weight:600">Quitter</button></div>'
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px"><sc-for list="{{ wallKpis }}" as="k"><button onClick="{{ k.go }}" data-mur-kpi="{{ k.k }}" aria-label="{{ k.l }} : {{ k.v }} — ouvrir la liste" style="all:unset;cursor:pointer;box-sizing:border-box;background:rgba(255,255,255,.06);padding:14px 18px;display:flex;flex-direction:column;gap:4px;border:2px solid {{ k.bd }}">'
  '<span style="font-size:15px;opacity:.85">{{ k.l }}</span><span style="font:600 52px/1 var(--font-heading);color:{{ k.vFg }}">{{ k.v }}</span><span style="font-size:14px;opacity:.8">{{ k.s }}</span></button></sc-for></div>'
  '<div style="display:grid;grid-template-columns:minmax(0,3fr) minmax(300px,1fr);gap:20px;align-items:start">'
  '<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><span style="font:600 24px var(--font-heading)">Salles mécaniques</span><span style="font-size:14px;opacity:.75">Contrats d’entretien et sites où un employé est punché · alertes en premier · touchez une salle pour l’ouvrir</span></div><sc-if value="{{ wallNoSalles }}"><div style="opacity:.8">Aucun contrat d’entretien ni site en punch pour l’instant.</div></sc-if>'
  '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px"><sc-for list="{{ wallSalles }}" as="s"><a href="{{ s.href }}" onClick="{{ s.open }}" title="Ouvrir {{ s.nom }}" data-mur-salle="{{ s.id }}" style="all:unset;cursor:pointer;box-sizing:border-box;border:2px {{ s.bs }} {{ s.bd }};background:rgba(255,255,255,.05);display:flex;flex-direction:column;gap:6px;padding:12px 14px">'
  '<span style="font:600 22px/1.15 var(--font-heading)">{{ s.nom }}</span><span style="font:700 20px/1.1 var(--font-heading);letter-spacing:.3px;color:{{ s.etatFg }}">{{ s.etatMot }}</span>'
  '<sc-for list="{{ s.horsRows }}" as="r"><div style="display:flex;justify-content:space-between;align-items:center;font-size:15px"><span style="opacity:.85">{{ r.l }}</span><span style="font:600 20px var(--font-heading);color:#ff8a80">{{ r.txt }}</span></div></sc-for>'
  '<sc-if value="{{ s.hasEtatTxt }}"><div style="font-size:14px;opacity:.85">{{ s.etat }}</div></sc-if>'
  '<sc-if value="{{ s.hasLive }}"><div style="font-size:14px;font-weight:600">{{ s.live }}</div></sc-if><sc-if value="{{ s.hasReap }}"><div style="font-size:13px;padding-top:6px;border-top:1px solid rgba(255,255,255,.15)"><b>{{ s.reap }}</b><div style="color:{{ s.reapFg }}">{{ s.reapCed }}</div></div></sc-if><sc-if value="{{ s.hasTag2 }}"><div style="font-size:12px;opacity:.8">{{ s.tag2 }}</div></sc-if><div style="font-size:12px;opacity:.7">{{ s.note }}</div></a></sc-for></div></div>'
  '<div style="display:flex;flex-direction:column;gap:20px"><div style="display:flex;flex-direction:column;gap:8px"><span style="font:600 24px var(--font-heading)">Équipe</span><sc-if value="{{ wallNoTeam }}"><div style="opacity:.8">Personne n’a encore punché aujourd’hui.</div></sc-if>'
  '<sc-for list="{{ wallTeam }}" as="t"><button onClick="{{ t.go }}" aria-label="Voir le punch de {{ t.nom }}" style="all:unset;cursor:pointer;box-sizing:border-box;display:grid;grid-template-columns:14px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;background:rgba(255,255,255,.05)"><span style="width:12px;height:12px;border-radius:50%;background:{{ t.dot }}"></span>'
  '<div style="display:flex;flex-direction:column;min-width:0"><b style="font-size:16px">{{ t.nom }}</b><span style="font-size:14px;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ t.lieu }} · {{ t.depuis }}</span></div><span style="font:600 18px var(--font-heading)">{{ t.h }}</span></button></sc-for></div>'
  '<sc-if value="{{ reapOn }}"><div style="display:flex;flex-direction:column;gap:6px" data-mur-reappro><span style="font:600 24px var(--font-heading)">À réapprovisionner</span><sc-if value="{{ wallReapNone }}"><div style="opacity:.8">Rien à livrer chez les clients.</div></sc-if>'
  '<sc-for list="{{ wallReap }}" as="r"><button onClick="{{ r.ouvrir }}" aria-label="Ouvrir le site {{ r.nom }}" style="all:unset;cursor:pointer;box-sizing:border-box;padding:7px 10px;background:rgba(255,255,255,.05);border-left:4px solid {{ r.bd2 }}"><b>{{ r.nom }}</b><div style="font-size:14px">{{ r.produits }}</div><div style="font-size:13px;color:{{ r.cedFg }}">{{ r.ced }}</div></button></sc-for></div></sc-if>'
  '<div style="display:flex;flex-direction:column;gap:6px"><span style="font:600 24px var(--font-heading)">Flux terrain</span><sc-for list="{{ wallFlux }}" as="f"><div style="padding:7px 10px;border-left:4px solid {{ f.bd }};border-bottom:1px solid rgba(255,255,255,.1)">'
  '<div style="display:flex;gap:8px"><b style="font-variant-numeric:tabular-nums">{{ f.h }}</b><span>{{ f.txt }}</span></div><div style="font-size:13px;opacity:.8">{{ f.who }} · {{ f.site }}</div><sc-if value="{{ f.canOuvrir }}"><button onClick="{{ f.ouvrir }}" style="all:unset;cursor:pointer;font-size:13px;text-decoration:underline;margin-top:2px">Voir la salle</button></sc-if><sc-if value="{{ f.canTraiter }}"><button onClick="{{ f.traiter }}" style="all:unset;cursor:pointer;font-size:13px;text-decoration:underline;margin-top:2px">{{ f.traiterLbl }}</button></sc-if><sc-if value="{{ f.canRefuser }}"><button onClick="{{ f.refuser }}" style="all:unset;cursor:pointer;font-size:13px;text-decoration:underline;margin-top:2px;margin-left:12px">Refuser</button></sc-if></div></sc-for></div></div></div>'
  '</div>'
  # Fiche ouverte par-dessus le mur (compteur, salle, punch)
  '<sc-if value="{{ wallFicheOn }}"><div style="position:fixed;inset:0;z-index:46;background:rgba(5,12,22,.8);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box">'
  '<div role="dialog" aria-label="{{ wf.titre }}" data-mur-fiche style="width:min(1200px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:#0f2033;border:2px solid rgba(255,255,255,.2);padding:26px 30px;display:flex;flex-direction:column;gap:16px">'
  '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><button onClick="{{ wallFicheClose }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:56px;padding:0 22px;background:rgba(255,255,255,.12);font:600 22px var(--font-heading)">‹ Retour au mur</button>'
  '<div style="flex:1;min-width:220px;display:flex;flex-direction:column"><span style="font-size:15px;opacity:.75">{{ wf.type }}</span><span style="font:700 36px/1.05 var(--font-heading)">{{ wf.titre }}</span></div>'
  '<span style="font:700 26px var(--font-heading);color:{{ wf.badgeFg }}">{{ wf.badge }}</span></div>'
  '<sc-if value="{{ wf.hasChamps }}"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px"><sc-for list="{{ wf.champs }}" as="c"><div style="background:rgba(255,255,255,.06);padding:10px 14px"><div style="font-size:14px;opacity:.75">{{ c.k }}</div><div style="font-size:19px;font-weight:600">{{ c.v }}</div></div></sc-for></div></sc-if>'
  '<span style="font:600 22px var(--font-heading)">{{ wf.listeTitre }}</span><sc-if value="{{ wf.aucune }}"><div style="opacity:.8">{{ wf.vide }}</div></sc-if>'
  '<div style="display:flex;flex-direction:column;gap:6px"><sc-for list="{{ wf.lignes }}" as="l">'
  '<sc-if value="{{ l.hasGo }}"><button onClick="{{ l.go }}" style="all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:16px;min-height:52px;padding:8px 16px;background:rgba(255,255,255,.06)"><span style="font:600 20px var(--font-heading);min-width:56px;opacity:.8">{{ l.h }}</span><span style="flex:1;font-size:18px;font-weight:600">{{ l.txt }}</span><span style="font-size:16px;color:{{ l.detFg }}">{{ l.det }}</span><span aria-hidden="true" style="font-size:22px;opacity:.7">›</span></button></sc-if>'
  '<sc-if value="{{ l.simple }}"><div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;min-height:48px;padding:8px 16px;background:rgba(255,255,255,.06)"><span style="font:600 20px var(--font-heading);min-width:56px;opacity:.8">{{ l.h }}</span><span style="flex:1;font-size:18px">{{ l.txt }}</span><span style="font-size:16px;font-weight:600;color:{{ l.detFg }}">{{ l.det }}</span>'
  '<sc-for list="{{ l.acts }}" as="a"><button onClick="{{ a.go }}" style="all:unset;cursor:pointer;padding:8px 14px;min-height:28px;background:rgba(255,255,255,.12);font-weight:600">{{ a.l }}</button></sc-for></div></sc-if>'
  '</sc-for></div>'
  '<div style="display:flex;gap:12px;flex-wrap:wrap"><sc-for list="{{ wf.actions }}" as="a"><button onClick="{{ a.go }}" style="all:unset;cursor:pointer;min-height:56px;padding:0 24px;display:flex;align-items:center;background:{{ a.bg }};font:600 22px var(--font-heading)">{{ a.l }}</button></sc-for></div>'
  '</div></div></sc-if>'
  '</div></sc-if>\n')
M=M.rstrip()+'\n'+WALL

# ---------- SITES : répertoire utile + fiche complète ----------
rep('<th style="text-transform:none;letter-spacing:0;font-size:12px">Client</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Contrat</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Fréquence</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Technicien</th><th style="text-transform:none;letter-spacing:0;font-size:12px">GPS</th>',
    '<th style="text-transform:none;letter-spacing:0;font-size:12px">Bassins</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Contrat</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Dernier relevé</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Bons de travail</th><th style="text-transform:none;letter-spacing:0;font-size:12px">Position</th>')
rep('<select class="input" value="{{ siteType }}" onChange="{{ onSiteType }}" style="width:260px">','<span style="flex:1"></span><input class="input" type="search" placeholder="Rechercher un site…" value="{{ siteQ }}" onInput="{{ onSiteQ }}" style="max-width:240px"><button class="btn btn-primary" onClick="{{ siteNew }}" style="white-space:nowrap">Nouveau site</button><select class="input" value="{{ siteType }}" onChange="{{ onSiteType }}" style="width:260px">')
SFIN=lambda o,t='text',x='':'<input class="input" type="%s" value="{{ %s.v }}" onInput="{{ %s.on }}"%s>'%(t,o,o,x)
SF=('<template data-sc="if" value="{{ sfOpen }}"><div class="dialog-backdrop" onClick="{{ sfCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(900px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('sfTitle','sfClose')+IF('sfLoading','<div>Chargement de la fiche…</div>')
  +IF('sfReady',IF('sfIsOld','<div data-sf-nouveau-bon style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 12px;background:var(--color-accent-100)"><span style="flex:1;font-size:14px">Créer un bon de travail pour ce site : le site et son adresse sont déjà remplis.</span><button class="btn btn-primary" onClick="{{ sfNewWo }}"><sa-i n="plus" s="16"></sa-i>Nouveau bon de travail</button></div>')+G2(FL('Nom du site',SFIN('sfNom')),FL('Type',SEL('sfTypes','onSfType')))+IF('sfHasClient',FL('Client',SEL('sfClients','onSfClient')))+IF('sfHasEnt',CBX('sfEnt','onSfEnt','Contrat d’entretien (site sous gestion) — toujours affiché au mur de contrôle'))
    +FL('Adresse','<div style="display:flex;gap:8px">'+SFIN('sfAddr').replace('>',' style="flex:1">',1)+'<sc-if value="{{ sfHasAddr }}"><a class="btn btn-ghost" href="{{ sfGeoMaps }}" target="_blank" rel="noopener">Voir sur la carte</a></sc-if></div>')
    +G2(G2(FL('Téléphone',SFIN('sfTel','tel')),FL('Courriel(s)',SFIN('sfEmail','text',' placeholder="a@client.ca, b@client.ca"'))),G2(FL('Site web',SFIN('sfWeb','url')),FL('Année',SFIN('sfAnnee'))))
    +IF('sfCanAcces','<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px"><span style="flex:1">Courriels du site : copies des rapports (plusieurs : séparer par des virgules). Accès au portail client : contacts autorisés, un par personne.</span><button class="btn btn-secondary" onClick="{{ sfAcces }}">Contacts autorisés (portail client)</button></div>')
    +G2(G2(FL('Relevé par défaut',SEL('sfRelTypes','onSfRelType')),FL('N° de contrat',INP('sfCode','onSfCode'))),G2(FL('Latitude',INP('sfLat','onSfLat','text',' placeholder="46.81"')),FL('Longitude',INP('sfLng','onSfLng','text',' placeholder="-71.21"'))))
    +'<div style="display:flex;flex-direction:column;gap:6px"><b>Bassins</b><sc-if value="{{ sfNoBassin }}"><div style="font-size:13px">Aucun bassin déclaré — le site compte pour un seul bassin, avec le relevé par défaut.</div></sc-if>'
    '<sc-for list="{{ sfBassins }}" as="b"><div style="display:grid;grid-template-columns:2fr 1.2fr 1.6fr 0.9fr 2fr auto auto;gap:6px;align-items:center">'
    '<input class="input" value="{{ b.nom }}" onInput="{{ b.onNom }}" placeholder="Nom (ex. Bassin principal)" aria-label="Nom du bassin">'
    +SEL('b.types','b.onType').replace('<select class="input"','<select class="input" aria-label="Type de bassin"')+SEL('b.rel','b.onRel').replace('<select class="input"','<select class="input" aria-label="Paramètres de relevé"')
    +'<input class="input" value="{{ b.vol }}" onInput="{{ b.onVol }}" placeholder="Volume" aria-label="Volume"><input class="input" value="{{ b.notes }}" onInput="{{ b.onNotes }}" placeholder="Notes" aria-label="Notes du bassin">'
    '<button class="btn btn-ghost" onClick="{{ b.cfg }}" style="white-space:nowrap;font-size:13px">{{ b.cfgLbl }}</button>'
    '<button class="btn btn-ghost btn-icon" onClick="{{ b.del }}" aria-label="Retirer le bassin"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
    '<button class="btn btn-ghost" onClick="{{ sfAddBassin }}" style="align-self:flex-start">+ Ajouter un bassin</button></div>'
    +FL('Équipements','<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><sc-for list="{{ sfEquips }}" as="e"><span style="display:flex;align-items:center;gap:4px;border:1px solid var(--color-divider);padding:2px 4px 2px 8px;font-size:13px">{{ e.l }}<button class="btn btn-ghost btn-icon" onClick="{{ e.del }}" aria-label="Retirer"><sa-i n="x" s="14"></sa-i></button></span></sc-for>'
      '<input class="input" value="{{ sfEquipIn }}" onInput="{{ onSfEquipIn }}" placeholder="ex. Pompe 2 HP" aria-label="Nouvel équipement" style="max-width:220px"><button class="btn btn-ghost" onClick="{{ sfEquipAdd }}">Ajouter</button></div>')
    +FL('Pièces jointes','<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><sc-for list="{{ sfFiles }}" as="p"><span style="display:flex;align-items:center;gap:4px;border:1px solid var(--color-divider);padding:2px 4px 2px 8px;font-size:13px"><sc-if value="{{ p.has }}"><button onClick="{{ p.open }}" style="all:unset;cursor:pointer;text-decoration:underline">{{ p.name }}</button></sc-if><sc-if value="{{ p.noData }}"><span title="Fichier resté sur l’appareil qui l’a ajouté dans SA Platform">{{ p.name }} (contenu absent)</span></sc-if><button class="btn btn-ghost btn-icon" onClick="{{ p.del }}" aria-label="Retirer"><sa-i n="x" s="14"></sa-i></button></span></sc-for>'
      '<button class="btn btn-ghost" onClick="{{ sfAddFile }}" style="gap:6px"><sa-i n="plus" s="15"></sa-i>Ajouter (photo ou PDF)</button></div>')
    +FL('Notes',TXT('sfNotes.v','sfNotes.on',''))
    +IF('sfIsOld','<div style="border-top:1px solid var(--color-divider);padding-top:10px;display:flex;flex-direction:column;gap:8px">'
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>{{ sfRelTxt }}</b><button class="btn btn-ghost" onClick="{{ sfInsp }}">Voir les relevés</button><span style="flex:1"></span><b>{{ sfWoN }}</b></div>'
      '<sc-if value="{{ sfHasWo }}"><div style="display:flex;flex-direction:column;gap:2px"><sc-for list="{{ sfWo }}" as="w"><button onClick="{{ w.open }}" style="all:unset;cursor:pointer;font-size:13px;padding:3px 8px;border-left:3px solid var(--color-divider)">{{ w.txt }}</button></sc-for></div></sc-if>'
      '<b>Journal de chantier</b><sc-if value="{{ sfNoJournal }}"><div style="font-size:13px">Aucune entrée (photos et notes laissées au punch dans SA Platform).</div></sc-if>'
      '<sc-for list="{{ sfJournal }}" as="j"><div style="border:1px solid var(--color-divider);padding:8px 10px;display:flex;flex-direction:column;gap:4px"><b style="font-size:13px">{{ j.h }}</b><sc-if value="{{ j.mes }}"><div style="font-size:13px">{{ j.mes }}</div></sc-if><sc-if value="{{ j.notes }}"><div style="font-size:14px">{{ j.notes }}</div></sc-if>'
      '<sc-if value="{{ j.hasPh }}"><div style="display:flex;gap:6px;flex-wrap:wrap"><sc-for list="{{ j.photos }}" as="p"><button onClick="{{ p.open }}" style="all:unset;cursor:pointer"><img src="{{ p.src }}" alt="Photo" style="width:72px;height:72px;object-fit:cover;border:1px solid var(--color-divider)"></button></sc-for></div></sc-if></div></sc-for></div>')
    +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('sfCanDel',BTNX('btn-secondary','sfDel','{{ sfDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','sfClose','Fermer')+BTNX('btn-primary','sfSave','{{ sfSaveLbl }}')+'</div>')
  +'</div></div></template>\n')
M=M.rstrip()+'\n'+SF

# ---------- Fiche du site › bassin › Inspection et hivernage (ouvrages.js) ----------
OCROW=lambda lst:('<sc-for list="{{ %s }}" as="it"><label style="display:flex;gap:10px;align-items:flex-start;padding:5px 4px;border-bottom:1px solid var(--color-divider);cursor:pointer;font-size:14px;line-height:1.35">'
  '<input type="checkbox" checked="{{ it.on }}" onChange="{{ it.go }}" style="width:18px;height:18px;flex:none;margin:1px 0 0"><span style="flex:1;font-weight:{{ it.fw }}">{{ it.l }}</span><span style="font-size:12px">{{ it.sys }}</span></label></sc-for>')%lst
OCDLG=('<template data-sc="if" value="{{ ocOpen }}"><div class="dialog-backdrop" onClick="{{ ocCloseBg }}" style="z-index:70"><div class="dialog" onClick="{{ stop }}" style="width:min(820px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('ocTitle','ocClose')
  +HVH('Inspection')+'<div style="font-size:14px">{{ ocInspTxt }}</div><sc-if value="{{ ocNoPts }}"><div style="font-size:13px">Aucun point pour ce type.</div></sc-if>'+OCROW('ocPts')
  +'<b style="font-size:14px">Points propres à cet ouvrage</b><sc-if value="{{ ocNoPropre }}"><div style="font-size:13px">Aucun.</div></sc-if>'
  '<sc-for list="{{ ocPropres }}" as="p"><div style="display:flex;gap:8px;align-items:center;font-size:14px;border-bottom:1px solid var(--color-divider);padding:3px 4px"><span style="flex:1">{{ p.l }}</span><span style="font-size:12px">{{ p.sys }}</span>'+DELB('p.del')+'</div></sc-for>'
  '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="input" value="{{ ocPt.v }}" onInput="{{ ocPt.on }}" placeholder="ex. Buses de la fontaine dégagées" aria-label="Nouveau point d’inspection" style="flex:1;min-width:220px">'
  +SEL('ocSys','onOcSys').replace('<select class="input"','<select class="input" aria-label="Système" style="max-width:240px"')+'<button class="btn btn-ghost" onClick="{{ ocAddPt }}">Ajouter le point</button></div>'
  +HVH('Hivernage')+FL('Gabarit d’hivernage',SEL('ocGabs','onOcGab'))+'<div style="font-size:14px">{{ ocGabTxt }}</div>'
  +'<sc-for list="{{ ocSecs }}" as="s"><div style="display:flex;flex-direction:column"><b style="font-size:13px;padding:8px 4px 2px">{{ s.titre }}</b>'+OCROW('s.items')+'</div></sc-for>'
  +IF('ocHasGab','<b style="font-size:14px">Étapes ajoutées pour cet ouvrage</b><sc-if value="{{ ocNoAjout }}"><div style="font-size:13px">Aucune.</div></sc-if>'
    '<sc-for list="{{ ocAjouts }}" as="a"><div style="display:flex;gap:8px;align-items:center;font-size:14px;border-bottom:1px solid var(--color-divider);padding:3px 4px"><span style="flex:1">{{ a.l }}</span><span style="font-size:12px">{{ a.sec }}</span>'+DELB('a.del')+'</div></sc-for>'
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="input" value="{{ ocEt.v }}" onInput="{{ ocEt.on }}" placeholder="ex. Vider la cuve de rétention des buses" aria-label="Nouvelle étape d’hivernage" style="flex:1;min-width:220px">'
    +SEL('ocEtSecs','onOcEtSec').replace('<select class="input"','<select class="input" aria-label="Section" style="max-width:260px"')
    +'<label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" checked="{{ ocCrit }}" onChange="{{ onOcCrit }}">Critique</label><button class="btn btn-ghost" onClick="{{ ocAddEt }}">Ajouter l’étape</button></div>')
  +'<div style="font-size:13px">{{ ocNote }}</div><div class="dialog-actions" style="margin-top:0"><span style="flex:1"></span>'+BTNX('btn-primary','ocClose','Terminé')+'</div>'
  +'</div></div></template>\n')
# ---------- Hivernage › Gabarits d'hivernage (ouvrages.js) ----------
GBDLG=('<template data-sc="if" value="{{ gbOpen }}"><div class="dialog-backdrop" onClick="{{ gbCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(900px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('gbTitle','gbClose')
  +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+SEL('gbList','onGbSel').replace('<select class="input"','<select class="input" aria-label="Gabarit" style="max-width:280px"')+'<button class="btn btn-ghost" onClick="{{ gbNew }}">{{ gbNewLbl }}</button><span style="flex:1"></span><span style="font-size:13px">{{ gbSrc }}</span></div>'
  +G2(FL('Nom',INP('gbNom.v','gbNom.on')),IF('gbHiv',FL('Ouvrages qui le prennent par défaut (types, séparés par des virgules)',INP('gbTypes.v','gbTypes.on','text',' placeholder="jeuxdeau, JE"'))))
  +'<div style="display:flex;flex-direction:column;gap:16px"><div style="font-size:13px;line-height:1.4">Une carte par section, une ligne par étape. « Case à cocher » ou « Choix multiple » (réponses séparées par des virgules, ex. Oui, Non, N/A). '
    'Une section « commune » est fusionnée quand le site a plusieurs ouvrages. Les flèches changent l’ordre ; rien n’est enregistré avant « Enregistrer ».</div>'
    '<sc-for list="{{ gbSecs }}" as="s"><div style="border:1px solid var(--color-text);display:flex;flex-direction:column">'
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;background:var(--color-surface,transparent);border-bottom:1px solid var(--color-divider)">'
    '<b style="font-size:16px">{{ s.no }}.</b><input class="input" value="{{ s.titre.v }}" onInput="{{ s.titre.on }}" aria-label="Titre de la section {{ s.no }}" style="flex:1;min-width:200px;font-weight:600">'
    '<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" checked="{{ s.commun }}" onChange="{{ s.onCommun }}">Commune</label>'
    '<sc-if value="{{ s.canUp }}"><button onClick="{{ s.up }}" aria-label="Monter la section {{ s.no }}" style="all:unset;cursor:pointer;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-size:15px">↑</button></sc-if>'
    '<sc-if value="{{ s.canDown }}"><button onClick="{{ s.down }}" aria-label="Descendre la section {{ s.no }}" style="all:unset;cursor:pointer;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-size:15px">↓</button></sc-if>'
    '<button class="btn btn-ghost" onClick="{{ s.del }}" style="font-size:13px;padding:4px 8px">{{ s.delLbl }}</button></div>'
    '<sc-if value="{{ gbHiv }}"><div role="group" aria-label="Types d’hivernement — section {{ s.no }}" style="display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap;padding:6px 12px;border-bottom:1px solid var(--color-divider);font-size:13px">'
    '<span>Faite pour :</span><sc-for list="{{ s.types }}" as="ty"><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" checked="{{ ty.on }}" onChange="{{ ty.go }}">{{ ty.l }}</label></sc-for>'
    '<span style="opacity:.75">{{ s.typesTxt }}</span></div></sc-if>'
    '<sc-for list="{{ s.items }}" as="it"><div role="group" aria-label="{{ it.lbl }}" style="display:flex;flex-direction:column;gap:6px;padding:8px 12px;border-bottom:1px solid var(--color-divider)">'
    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'
    '<input class="input" value="{{ it.n.v }}" onInput="{{ it.n.on }}" aria-label="N°" placeholder="N°" style="width:52px;padding:6px">'
    '<input class="input" value="{{ it.t.v }}" onInput="{{ it.t.on }}" aria-label="Texte de l’étape" placeholder="Texte de l’étape" style="flex:1;min-width:220px;padding:6px 8px">'
    '<sc-if value="{{ it.canUp }}"><button onClick="{{ it.up }}" aria-label="Monter l’étape" style="all:unset;cursor:pointer;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-size:15px">↑</button></sc-if>'
    '<sc-if value="{{ it.canDown }}"><button onClick="{{ it.down }}" aria-label="Descendre l’étape" style="all:unset;cursor:pointer;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-size:15px">↓</button></sc-if>'
    '<button onClick="{{ it.del }}" aria-label="Supprimer l’étape" style="all:unset;cursor:pointer;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--color-divider);font-size:15px"><sa-i n="x" s="15"></sa-i></button></div>'
    '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-left:58px">'
    '<select class="input" onChange="{{ it.onType }}" aria-label="Type de réponse" style="max-width:170px;padding:5px 8px"><template data-sc="for" list="{{ it.types }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></template></select>'
    '<sc-if value="{{ it.isChoix }}"><input class="input" value="{{ it.choix.v }}" onInput="{{ it.choix.on }}" aria-label="Réponses possibles" placeholder="Oui, Non, N/A" style="flex:1;min-width:180px;padding:5px 8px"></sc-if>'
    '<input class="input" value="{{ it.b.v }}" onInput="{{ it.b.on }}" aria-label="Précision en gras" placeholder="Précision en gras (facultatif)" style="flex:1;min-width:160px;padding:5px 8px">'
    '<input class="input" value="{{ it.court.v }}" onInput="{{ it.court.on }}" aria-label="Texte court (sa-terrain)" placeholder="{{ it.courtPh }}" style="flex:1;min-width:160px;padding:5px 8px">'
    '<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" checked="{{ it.crit }}" onChange="{{ it.onCrit }}">Critique</label>'
    '<sc-if value="{{ s.hasPiece }}"><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" checked="{{ it.piece }}" onChange="{{ it.onPiece }}">Pièce de rechange</label></sc-if></div>'
    '</div></sc-for>'
    '<button class="btn btn-ghost" onClick="{{ s.addItem }}" aria-label="Ajouter une étape à la section {{ s.no }}" style="align-self:flex-start;margin:6px 8px">+ Ajouter une étape</button></div></sc-for>'
    '<button class="btn btn-secondary" onClick="{{ gbAddSec }}" style="align-self:flex-start">+ Ajouter une section</button>'
    '<div style="font-size:13px;font-weight:600">{{ gbApercu }}</div></div>'
  +FL('Bon à savoir (un conseil par ligne)',TXT('gbConseils.v','gbConseils.on',''))+FL('Avertissement',INP('gbAlerte.v','gbAlerte.on'))
  +'<div style="font-size:13px">Les listes déjà commencées ou envoyées gardent les étapes qu’elles avaient.</div>'
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('gbCanDel',BTNX('btn-secondary','gbDel','{{ gbDelLbl }}'))+'<span style="flex:1"></span>'+BTNX('btn-secondary','gbClose','Fermer')+BTNX('btn-primary','gbSave','{{ gbSaveLbl }}')+'</div>'
  +'</div></div></template>\n')
M=M.rstrip()+'\n'+OCDLG+GBDLG

# ---------- INSPECTIONS : bassins, rapport, Excel, paramètres de relevé ----------
rep('<div style="display:flex;gap:8px"><button class="btn btn-secondary" onClick="{{ exportMsg }}" style="white-space:nowrap"><sa-i n="download" s="16"></sa-i><span>Exporter le rapport</span></button></div>',
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" onClick="{{ inspPrint }}" style="white-space:nowrap;gap:6px"><sa-i n="file" s="16"></sa-i>Rapport imprimable / PDF</button><button class="btn btn-secondary" onClick="{{ inspXlsx }}" style="white-space:nowrap;gap:6px"><sa-i n="download" s="16"></sa-i>Excel</button><button class="btn btn-secondary" onClick="{{ inspParamsEdit }}" style="white-space:nowrap">Paramètres de relevé</button></div>')
_ip='<div style="display:flex;flex-wrap:wrap;border:1px solid var(--color-divider);align-self:flex-start">\n              <sc-for list="{{ inspParams }}" as="p">'
if M.count(_ip)==1: M=M.replace(_ip,'<sc-if value="{{ inspHasB }}"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b>Bassin</b>'+SEG('inspBassins')+'</div></sc-if>'+_ip,1)
else: print('!! ancre paramètres inspection',M.count(_ip))
TYC='<input class="input" value="{{ c.v }}" onInput="{{ c.on }}" placeholder="{{ c.ph }}" aria-label="{{ c.ph }}" style="flex:{{ c.w }};min-width:50px;padding:6px 8px">'
TYROWS=lambda lst,add,lbl:('<sc-for list="{{ %s }}" as="r"><div style="display:flex;gap:6px;align-items:center"><sc-for list="{{ r.cells }}" as="c">'%lst+TYC+'</sc-for><button class="btn btn-ghost btn-icon" onClick="{{ r.del }}" aria-label="Retirer"><sa-i n="x" s="16"></sa-i></button></div></sc-for>'
  '<button class="btn btn-ghost" onClick="{{ %s }}" style="align-self:flex-start">+ %s</button>'%(add,lbl))
TY=('<template data-sc="if" value="{{ tyOpen }}"><div class="dialog-backdrop" onClick="{{ tyCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(940px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('tyTitle','tyClose')
  +G2(FL('Type de bassin',SEL('tyTypes','onTyType')),IF('tyNew',FL('Code (ex. PI, SPA2)',INP('tyCode','onTyCode','text',' autocapitalize="characters"'))))
  +'<sc-if value="{{ tyUse }}"><div style="font-size:13px">{{ tyUse }}</div></sc-if>'
  +G2(G2(FL('Nom',INP('tyLabel','onTyLabel')),FL('Nom court',INP('tyCourt','onTyCourt'))),G2(FL('Norme',INP('tyNorme','onTyNorme')),FL('Photo demandée',INP('tyPhoto','onTyPhoto'))))
  +'<div style="display:flex;flex-direction:column;gap:6px"><b>Paramètres mesurés</b><div style="font-size:13px">Min / max : bornes de la règle dans sa-terrain · zone basse / haute : plage visée (hors de cette plage, la valeur est signalée « hors zone »). Paramètre à choix : les choix vont dans la 3e colonne, séparés par « / » ; zone basse = zone haute = rang du choix conforme (ex. 2 pour Adéquat).</div>'+'<div style="display:flex;gap:6px;font-size:12px;font-weight:600;padding-right:40px">'+''.join('<span style="flex:%s;min-width:50px">%s</span>'%(w,l) for l,w in (('Nom',2.2),('Clé',1),('Unité',0.9),('Min',0.8),('Zone basse',0.9),('Zone haute',0.9),('Max',0.8),('Pas',0.7)))+'</div>'+TYROWS('tyFields','tyAddField','Ajouter un paramètre')+'<button class="btn btn-ghost" onClick="{{ tyAddChoix }}" style="align-self:flex-start">+ Paramètre à choix (ex. écumoire)</button></div>'
  +FL('Points de contrôle (un par ligne)',TXT('tyChecks','onTyChecks','ex. Skimmers nettoyés'))
  +'<div style="display:flex;flex-direction:column;gap:6px"><b>Produits ajoutés</b>'+TYROWS('tyProds','tyAddProd','Ajouter un produit')+'</div>'
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap"><span style="flex:1"></span>'+BTNX('btn-secondary','tyClose','Fermer')+BTNX('btn-primary','tySave','{{ tySaveLbl }}')+'</div>'
  +'</div></div></template>\n')
M=M.rstrip()+'\n'+TY
SRD=WRAP('srOpen','srCloseBg',DLGHEAD('srTitle','srClose')+FL('À partir du',INP('srFrom','onSrFrom','date'))
  +FL('Titre / client',INP('srT','onSrT'))+IF('srIsPt',FL('Heure',INP('srH','onSrH','time')))+FL('Employés',CHK('srEmps','l'))
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+BTNX('btn-secondary','srStop','{{ srStopLbl }}')+'<span style="flex:1"></span>'+BTNX('btn-secondary','srClose','Fermer')+BTNX('btn-primary','srSave','{{ srSaveLbl }}')+'</div>')
M=M.rstrip()+'\n'+SRD

# ---------- PLANNING : vues 4 semaines et diagramme des travaux ----------
def wrap_div(M,start,cond):
    i=M.find(start)
    if i<0: print('!! wrap_div introuvable',start[:50]); return M
    j=i;depth=0
    while True:
        o=M.find('<div',j);c=M.find('</div>',j)
        if c<0: print('!! wrap_div fin'); return M
        if 0<=o<c: depth+=1;j=o+4
        else:
            depth-=1;j=c+6
            if depth==0: break
    return M[:i]+'<sc-if value="{{ %s }}">'%cond+M[i:j]+'</sc-if>'+M[j:]
_pl='<sc-if value="{{ isPlanning }}">\n        <div style="display:flex;flex-direction:column;gap:18px">'
if M.count(_pl)==1:
    M=M.replace(_pl,_pl+'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('pViews')+'</div>',1)
    k=M.find(_pl)
    sub=M[k:]
    sub=wrap_div(sub,'<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">','pIsWeek')
    sub=wrap_div(sub,'<div style="overflow-x:auto"><div style="display:grid;grid-template-columns:180px repeat(5','pIsWeek')
    _g='<div style="overflow-x:auto"><div style="display:grid;grid-template-columns:180px repeat(5,minmax(150px,1fr));min-width:960px;'
    if sub.count(_g)==1: sub=sub.replace(_g,'<div style="overflow-x:auto"><div data-plan-grille style="display:grid;grid-template-columns:{{ pGrid }};min-width:{{ pMinW }};',1)
    else: print('!! grille planning',sub.count(_g))
    M=M[:k]+sub
else: print('!! ancre planning',M.count(_pl))
P2NAV=('<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><button class="btn btn-secondary btn-icon" aria-label="Période précédente" onClick="{{ p2Prev }}"><sa-i n="left" s="18"></sa-i></button>'
  '<span style="font:600 20px var(--font-heading);padding:0 8px">{{ p2Label }}</span><button class="btn btn-secondary btn-icon" aria-label="Période suivante" onClick="{{ p2Next }}"><sa-i n="right" s="18"></sa-i></button><button class="btn btn-ghost" onClick="{{ p2Today }}">Aujourd’hui</button>%s</div>'
  '<sc-if value="{{ p2Loading }}"><div>Chargement…</div></sc-if>')
MONTH=('<sc-if value="{{ pIsMonth }}"><div style="display:flex;flex-direction:column;gap:12px">'+P2NAV%'<span style="flex:1"></span><button class="btn btn-primary" onClick="{{ openDlg }}" style="gap:6px"><sa-i n="plus" s="16"></sa-i>Nouveau bon, créneau ou tâche</button>'
  +'<div style="overflow-x:auto"><div style="min-width:900px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--color-text);border-left:1px solid var(--color-divider)">'
  '<sc-for list="{{ p2Dows }}" as="d"><div style="padding:6px 8px;font-size:12px;font-weight:600;border-right:1px solid var(--color-divider);border-bottom:1px solid var(--color-divider)">{{ d }}</div></sc-for>'
  '<sc-for list="{{ p2Weeks }}" as="w"><sc-for list="{{ w.days }}" as="d"><div style="min-height:120px;padding:4px 6px;border-right:1px solid var(--color-divider);border-bottom:1px solid var(--color-divider);background:{{ d.bg }};display:flex;flex-direction:column;gap:3px">'
  '<span style="font:{{ d.fw }} 13px var(--font-heading)">{{ d.n }}</span><sc-for list="{{ d.items }}" as="i"><button onClick="{{ i.open }}" title="{{ i.tip }}" style="all:unset;cursor:pointer;display:block;font-size:12px;line-height:1.25;padding:2px 4px;border-left:3px solid {{ i.bd }};opacity:{{ i.op }};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ i.txt }} <b>{{ i.who }}</b></button></sc-for>'
  '<sc-if value="{{ d.more }}"><span style="font-size:11px">{{ d.more }}</span></sc-if></div></sc-for></sc-for></div></div></div></sc-if>')
GANTT=('<sc-if value="{{ pIsGantt }}"><div style="display:flex;flex-direction:column;gap:12px">'+P2NAV%'<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-left:8px"><input type="checkbox" checked="{{ gHide }}" onChange="{{ onGHide }}">Masquer les terminés</label><span style="flex:1"></span><button class="btn btn-primary" onClick="{{ gPrint }}">Imprimer (A3 paysage)</button>'
  +'<sc-if value="{{ gNone }}"><div style="padding:14px;border:1px dashed var(--color-text)">Aucun travail sur ces 8 semaines.</div></sc-if>'
  '<div style="overflow-x:auto"><div style="min-width:1100px;display:grid;grid-template-columns:240px minmax(0,1fr);border-top:2px solid var(--color-text)">'
  '<div style="padding:6px 10px;font-size:12px;font-weight:600;border-bottom:1px solid var(--color-divider)">Chantier</div><div style="display:grid;grid-template-columns:repeat(8,1fr);border-bottom:1px solid var(--color-divider)"><sc-for list="{{ gWeeks }}" as="w"><div style="text-align:center;padding:4px 0;border-left:1px solid var(--color-divider);background:{{ w.bg }};font-size:12px"><b>{{ w.l }}</b><br>{{ w.r }}</div></sc-for></div>'
  '<sc-for list="{{ gRows }}" as="r"><div style="padding:6px 10px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:3px"><b style="font-size:13px">{{ r.label }}</b><span style="align-self:flex-start;font-size:11px;font-weight:700;color:#fff;background:{{ r.etatBg }};padding:1px 6px">{{ r.etat }}</span></div>'
  '<div style="position:relative;height:{{ r.h }}px;border-bottom:1px solid var(--color-divider);background:repeating-linear-gradient(90deg,transparent 0 calc(12.5% - 1px),var(--color-divider) calc(12.5% - 1px) 12.5%)"><sc-for list="{{ r.bars }}" as="b"><button onClick="{{ b.open }}" title="{{ b.tip }}" style="all:unset;cursor:pointer;position:relative;display:block;margin:4px 0 0 {{ b.left }}%;width:{{ b.width }}%;height:22px;line-height:22px;padding:0 4px;box-sizing:border-box;background:{{ b.bg }};color:#fff;font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">{{ b.lbl }} {{ b.who }}</button></sc-for></div></sc-for>'
  '</div></div></div></sc-if>')
k2=M.find(_pl)
if k2>=0:
    k3=M.find('<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">',k2)
    k3=M.find('</div>',M.find('</div>',k3)+6)+6  # après la barre de vues (SEG imbriqué)
    SERIES=('<sc-if value="{{ pIsSeries }}"><div style="display:flex;flex-direction:column;gap:12px"><div style="font-size:14px">Toutes les séries partagées par l’équipe : tâches planning répétées et dossiers de bons de travail sur plusieurs jours. Modifier ou arrêter n’agit que sur les éléments à venir non terminés.</div>'
      '<sc-if value="{{ srLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ srNone }}"><div style="padding:14px;border:1px dashed var(--color-text)">Aucune série récurrente.</div></sc-if>'
      +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Série')+TH%('','Type')+TH%('','Règle')+TH%('','Heure')+TH%('','Qui')+TH%('','État')+TH%('','')+'</tr></thead><tbody><sc-for list="{{ srRows }}" as="r"><tr style="opacity:{{ r.op }}">'
      '<td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:600">{{ r.titre }}</td>'+TD%('','{{ r.type }}')+TD%('','{{ r.regle }}')+TD%('','{{ r.h }}')+TD%('','{{ r.qui }}')+TD%('','{{ r.etat }}')
      +'<td style="padding:4px 18px 4px 8px;text-align:right"><sc-if value="{{ r.canEdit }}"><button class="btn btn-secondary" onClick="{{ r.edit }}">Gérer</button></sc-if></td></tr></sc-for></tbody></table>','overflow-x:auto')+'</div></sc-if>')
    JOURS='<sc-if value="{{ pIsWeek }}"><div data-plan-jours style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:14px">Jours affichés</span>'+SEG('pJoursSeg')+'</div></sc-if>'
    M=M[:k3]+JOURS+MONTH+GANTT+SERIES+M[k3:]

# ---------- VUE GLOBALE ----------
_h=lambda t,extra='':'<div style="padding:10px 18px;border-bottom:1px solid var(--color-divider);display:flex;align-items:center;gap:10px"><span style="font:600 20px var(--font-heading);flex:1">%s</span>%s</div>'%(t,extra)
GLOB=('<sc-if value="{{ isGlobale }}"><div style="display:flex;flex-direction:column;gap:18px">'
  '<sc-if value="{{ gLoading }}"><div>Chargement…</div></sc-if>'
  '<sc-if value="{{ gReady }}"><div style="display:flex;flex-direction:column;gap:18px">'+LIVPANEL('Livraisons en cours')+''
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px"><sc-for list="{{ gKpis }}" as="k">'
  +CARD('<div style="padding:14px 16px"><div style="font:600 34px var(--font-heading)">{{ k.v }}</div><div style="font-size:14px">{{ k.l }}</div></div>')+'</sc-for></div>'
  +CARD(_h('Charge par technicien','<span style="font-size:13px">jours occupés / jours disponibles (lun.–ven.)</span>')
    +'<div style="overflow-x:auto"><table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Technicien')+'<sc-for list="{{ gWeeks }}" as="w"><th style="text-transform:none;letter-spacing:0;font-size:12px;min-width:140px">{{ w.lbl }}</th></sc-for></tr></thead><tbody>'
    '<sc-for list="{{ gCharge }}" as="c"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px;font-weight:600;white-space:nowrap">{{ c.nom }}</td><sc-for list="{{ c.cells }}" as="x"><td style="padding:var(--sa-row,10px) 8px">'
    '<div style="font-size:13px;margin-bottom:4px">{{ x.txt }}</div><div style="height:6px;background:var(--color-divider)"><div style="height:6px;width:{{ x.w }};background:{{ x.bg }}"></div></div></td></sc-for></tr></sc-for></tbody></table></div>'
    '<sc-if value="{{ gNoTech }}"><div style="padding:14px 18px">Aucun technicien actif.</div></sc-if>')
  +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px;align-items:start">'
  +CARD(_h('Alertes')+'<div style="display:flex;flex-direction:column"><sc-for list="{{ gAlerts }}" as="a"><div style="display:flex;gap:12px;align-items:center;padding:10px 18px;border-bottom:1px solid var(--color-divider)">'
    '<span style="font:600 12px var(--font-heading);text-transform:uppercase;border:1px solid var(--color-text);padding:2px 6px;white-space:nowrap">{{ a.lvl }}</span><div style="flex:1;min-width:0"><div style="font-weight:600">{{ a.t }}</div><div style="font-size:13px">{{ a.s }}</div></div>'
    +IF('a.hasGo','<button class="btn btn-ghost" onClick="{{ a.go }}">Voir</button>')+'</div></sc-for></div>')
  +CARD(_h('Les 7 prochains jours')+'<sc-if value="{{ gNoNext }}"><div style="padding:14px 18px">Rien de prévu.</div></sc-if><div style="display:flex;flex-direction:column"><sc-for list="{{ gNext }}" as="n"><div style="display:flex;gap:12px;padding:10px 18px;border-bottom:1px solid var(--color-divider)">'
    '<span style="font-weight:600;white-space:nowrap;min-width:92px">{{ n.d }}</span><div style="flex:1;min-width:0"><div style="font-weight:600">{{ n.nom }}</div><div style="font-size:13px">{{ n.quoi }} · {{ n.qui }}</div><div style="font-size:13px">{{ n.sub }}</div></div></div></sc-for></div>')
  +'</div>'
  +CARD(_h('Terminé par l’équipe — à valider',BTNX('btn-ghost','gReload','Actualiser'))+'<sc-if value="{{ gNoQueue }}"><div style="padding:14px 18px">Rien à valider.</div></sc-if>'
    '<table class="table" style="font-size:14px"><tbody><sc-for list="{{ gQueue }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px"><div style="font-weight:600">{{ r.nom }}</div><div style="font-size:13px">{{ r.sub }}</div></td>'
    +TD%('white-space:nowrap','{{ r.d }}')+TD%('font-size:13px','{{ r.qui }}')+'<td style="padding:4px 18px 4px 8px;text-align:right"><button class="btn btn-primary" onClick="{{ r.ok }}">Valider</button></td></tr></sc-for></tbody></table>')
  +'</div></sc-if></div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+GLOB,1)
else: print('!! ancre isStats (Vue globale)')

# ---------- COMMUNICATION ----------
COMSCR=('<sc-if value="{{ isCommunication }}"><div style="display:flex;flex-direction:column;gap:14px">'
  +CARD('<div style="padding:14px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><sa-i n="megaphone" s="22"></sa-i><span style="font-weight:600;flex:1;min-width:220px">{{ comHebdo }}</span>'+BTNX('btn-primary','comHebdoGo','{{ comHebdoBtn }}')+'</div>')
  +'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+SEG('comTabs')+'<span style="flex:1"></span>'+SEG('comStats')+'</div>'
  +'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><input class="input" type="search" placeholder="Rechercher (titre, référence, destinataire)…" value="{{ comQ }}" onInput="{{ onComQ }}" style="max-width:320px"><span style="flex:1"></span>'
  +BTNX('btn-primary','comNewAnnonce','+ Annonce aux techniciens')+BTNX('btn-secondary','comNewNews','+ Infolettre')+BTNX('btn-secondary','comNewInfo','+ Information')+BTNX('btn-secondary','comNewLettre','+ Lettre')+BTNX('btn-secondary','comNewProc','+ Procédure')+'</div>'
  +'<sc-if value="{{ comLoading }}"><div>Chargement…</div></sc-if><sc-if value="{{ comNone }}"><div style="font-size:15px;border:1px dashed var(--color-text);padding:14px">Aucune communication pour ce filtre.</div></sc-if>'
  +CARD('<table class="table" style="font-size:14px"><thead><tr>'+TH%('padding-left:18px','Communication')+TH%('','Type')+TH%('','Pour')+TH%('','Date')+TH%('','État')+TH%('','Lecture')+TH%('','')+'</tr></thead><tbody>'
  '<sc-for list="{{ comRows }}" as="r"><tr><td style="padding:var(--sa-row,10px) 8px var(--sa-row,10px) 18px"><div style="font-weight:600">{{ r.titre }}</div><div style="font-size:13px">{{ r.sub }}</div></td>'
  +TD%('','{{ r.type }}')+TD%('','{{ r.portee }}')+TD%('white-space:nowrap','{{ r.date }}')+TD%('font-weight:600','{{ r.statut }}')+TD%('white-space:nowrap','{{ r.lu }}')+OPENTD+'</tr></sc-for></tbody></table>','overflow-x:auto')
  +'</div></sc-if>\n')
bs=block(M,'isStats')
if bs: M=M.replace(bs,bs+COMSCR,1)
else: print('!! ancre isStats (Communication)')
CMSEC=('<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;gap:10px"><b style="flex:1">Sections de l’infolettre</b>'+BTNX('btn-secondary','cmFill','Remplir avec les chiffres de la semaine')+'</div>'
  '<sc-for list="{{ cmSecs }}" as="s"><div style="border:1px solid var(--color-divider);padding:10px;display:flex;flex-direction:column;gap:6px"><div style="display:flex;gap:6px;align-items:center">'
  '<input class="input" value="{{ s.titre }}" onInput="{{ s.onT }}" aria-label="Titre de la section" style="font-weight:600">'+IF('s.notFirst','<button class="btn btn-ghost" onClick="{{ s.up }}" aria-label="Monter">↑</button>')+'<button class="btn btn-ghost" onClick="{{ s.del }}" aria-label="Retirer la section">✕</button></div>'
  '<textarea class="input" value="{{ s.texte }}" onInput="{{ s.onX }}" aria-label="Texte de la section" placeholder="À rédiger…" style="min-height:90px"></textarea></div></sc-for>'
  +BTNX('btn-ghost','cmAddSec','+ Ajouter une section')+'</div>')
CK=lambda lst:('<div style="display:flex;flex-wrap:wrap;gap:6px 16px;max-height:220px;overflow-y:auto;border:1px solid var(--color-divider);padding:8px 10px">'
  '<template data-sc="for" list="{{ %s }}" as="g"><label style="display:flex;gap:6px;align-items:center;font-size:14px;min-width:200px"><input type="checkbox" checked="{{ g.on }}" onChange="{{ g.tog }}">{{ g.lbl }}</label></template></div>')%lst
CMDLG=('<template data-sc="if" value="{{ cmOpen }}"><div class="dialog-backdrop" onClick="{{ cmCloseBg }}" style="z-index:60"><div class="dialog" onClick="{{ stop }}" style="width:min(820px,100%);background:var(--color-bg);max-height:calc(100vh - 40px);overflow-y:auto;gap:14px;padding:22px 24px;border:1px solid var(--color-text)">'
  +DLGHEAD('cmTitle','cmClose')
  +G2(FL('Type',SEL('cmTypes','onCmType')),FL('Date',INP('cmF.date','onCmDate','date')))
  +SEG('cmPortees')
  +FL('Titre',INP('cmF.titre','onCmTitre'))
  +IF('cmHasRef',G2(FL('Référence',INP('cmF.ref','onCmRef','text',' placeholder="ex. PR-012 ou L-2026-014"')),IF('cmIsProc','<div class="field"><label>Version</label><div style="padding:10px 0;font-weight:600">{{ cmF.version }}</div></div>')))
  +IF('cmInterne','<div class="field"><label>Pour qui (dans l’app des techniciens)</label>'+SEG('cmCibModes')
    +IF('cmCibGroupes',CK('cmCibGrp'))
    +IF('cmCibPersonnes','<input class="input" type="search" value="{{ cmCibQ }}" onInput="{{ onCmCibQ }}" placeholder="Chercher une personne…" aria-label="Chercher une personne" style="max-width:320px;margin-top:6px">'+CK('cmCibPers'))
    +'<div style="font-size:13px;margin-top:4px">{{ cmCibTxt }}</div></div>')
  +IF('cmExterne',G2(FL('Destinataires','<textarea class="input" value="{{ cmF.dest }}" onInput="{{ onCmDest }}" placeholder="Le nom et l’adresse du destinataire" style="min-height:44px"></textarea>'),FL('Courriels (séparés par des virgules)',INP('cmF.mails','onCmMails','text',''))))
  +IF('cmInterne',FL('Courriels (séparés par des virgules)',INP('cmF.mails','onCmMails','text',' placeholder="vide = les destinataires choisis ci-dessus"')))
  +FL('Résumé (affiché dans la liste et dans sa-terrain)',TXT('cmF.resume','onCmResume','Une ou deux phrases'))
  +IF('cmIsNews',CMSEC)
  +IF('cmNotNews','<div class="field"><label>Contenu</label><textarea class="input" value="{{ cmF.contenu }}" onInput="{{ onCmContenu }}" placeholder="{{ cmContenuPh }}" style="min-height:260px"></textarea></div>')
  +'<div style="display:flex;gap:18px;flex-wrap:wrap">'+IF('cmInterne',CBX('cmConf','onCmConf','Chaque employé doit confirmer sa lecture dans sa-terrain'))+CBX('cmEpingle','onCmEpingle','Épingler en haut de la liste')+'</div>'
  +IF('cmHasLus','<div style="border:1px solid var(--color-text);padding:10px 12px;display:flex;flex-direction:column;gap:4px"><b>{{ cmLusTxt }}</b><div style="font-size:13px">{{ cmLus }}</div><div style="font-size:13px;font-weight:600">{{ cmManque }}</div></div>')
  +'<div class="dialog-actions" style="margin-top:0;flex-wrap:wrap">'+IF('cmCanDel',BTNX('btn-secondary','cmDel','{{ cmDelLbl }}'))+IF('cmCanArch',BTNX('btn-ghost','cmArch','{{ cmArchLbl }}'))+IF('cmCanDup',BTNX('btn-ghost','cmDup','Dupliquer'))
  +BTNX('btn-secondary','cmPrint','Imprimer / PDF')+BTNX('btn-secondary','cmMail','Courriel')+'<span style="flex:1"></span>'
  +BTNX('btn-secondary','cmSave','{{ cmSaveLbl }}')+IF('cmCanBump',BTNX('btn-primary','cmBump','Publier une nouvelle version'))+IF('cmCanPub',BTNX('btn-primary','cmPub','{{ cmPubLbl }}'))+'</div></div></div></template>\n')
M=M.rstrip()+'\n'+CMDLG

# ---------- CARTE : contrôles réels (la légende de la maquette ne correspondait à rien) ----------
_lg=re.search(r'<div style="display:flex;gap:18px;font-size:13px;flex-wrap:wrap">.*?Alerte salle mécanique</span>\s*</div>',M,flags=re.S)
CCHK='<div style="display:flex;flex-wrap:wrap;gap:6px"><sc-for list="{{ cShows }}" as="c"><button onClick="{{ c.go }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--color-divider);font-size:14px"><span style="width:16px;height:16px;border:1.5px solid var(--color-text);background:{{ c.box }};color:var(--color-bg);display:flex;align-items:center;justify-content:center"><sc-if value="{{ c.on }}"><sa-i n="check" s="12" w="3"></sa-i></sc-if></span>{{ c.l }}</button></sc-for></div>'
CCTL=('<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+CCHK
  +'<select class="input" onChange="{{ onCAcc }}" aria-label="Précision des punchs" style="width:auto"><sc-for list="{{ cAccs }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>'
  +'<select class="input" onChange="{{ onCType }}" aria-label="Type de site" style="width:auto"><sc-for list="{{ cTypes }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>'
  +'<input class="input" type="search" placeholder="Site ou client…" value="{{ cQ }}" onInput="{{ onCQ }}" style="max-width:200px"></div>')
if _lg: M=M.replace(_lg.group(0),CCTL,1)
else: print('!! légende de la carte introuvable')
_sl='<sc-for list="{{ lines }}" as="l">'
if M.count(_sl)==1: M=M.replace(_sl,'<sc-if value="{{ linesNone }}"><div style="padding:16px 18px">Aucun travail ni punch aujourd’hui.</div></sc-if>'+_sl,1)
else: print('!! schéma',M.count(_sl))
_tp='<div style="padding:12px 16px;border-bottom:1px solid var(--color-divider);font:600 18px var(--font-heading)">En tournée</div>'
CSIDE=('<div style="padding:12px 16px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:8px"><b style="font:600 18px var(--font-heading)">Tournée prévue</b>'
  '<label style="display:flex;align-items:center;gap:8px;font-size:14px"><input type="checkbox" checked="{{ cPlanOn }}" onChange="{{ onCPlan }}">Afficher les tournées prévues de l’équipe</label>'
  '<sc-if value="{{ cPlanOn }}"><input class="input" type="date" value="{{ cPlanDate }}" onChange="{{ onCPlanDate }}" aria-label="Jour de la tournée prévue"><sc-if value="{{ cPlanNone }}"><div style="font-size:13px">Aucun travail assigné ce jour-là.</div></sc-if>'
  '<sc-for list="{{ cPlanRows }}" as="r"><div style="border-left:5px solid {{ r.col }};padding:2px 8px;font-size:13px"><b>{{ r.nom }}</b><div>{{ r.txt }}</div><sc-if value="{{ r.miss }}"><div style="font-size:12px;font-weight:600">{{ r.miss }}</div></sc-if></div></sc-for></sc-if></div>'
  '<div style="padding:12px 16px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:8px"><b style="font:600 18px var(--font-heading)">Tournée réelle d’un technicien</b>'
  '<select class="input" onChange="{{ onCEmp }}" aria-label="Technicien"><sc-for list="{{ cEmps }}" as="o"><option value="{{ o.v }}" selected="{{ o.sel }}">{{ o.l }}</option></sc-for></select>'
  '<input class="input" type="date" value="{{ cDate }}" onChange="{{ onCDate }}" aria-label="Date de la tournée">'
  '<sc-if value="{{ cTourNone }}"><div style="font-size:13px">Aucun punch géolocalisé ce jour-là.</div></sc-if>'
  '<sc-for list="{{ cTour }}" as="p"><div style="display:flex;gap:8px;font-size:13px;align-items:baseline"><b style="min-width:18px">{{ p.n }}</b><span style="flex:1">{{ p.txt }}</span><span style="font-size:12px">{{ p.acc }}</span></div></sc-for>'
  '<sc-if value="{{ cTourKm }}"><div style="font-size:13px;font-weight:600">{{ cTourKm }}</div></sc-if></div>'
  '<sc-if value="{{ cSans }}"><div style="padding:10px 16px;border-bottom:1px solid var(--color-divider);display:flex;flex-direction:column;gap:6px;font-size:13px"><span>{{ cSans }}</span><sc-if value="{{ cCanGeo }}"><button class="btn btn-secondary" onClick="{{ cGeo }}">Placer ces sites d’après leur adresse</button></sc-if></div></sc-if>')
if M.count(_tp)==1: M=M.replace(_tp,CSIDE+_tp,1)
else: print('!! panneau En tournée',M.count(_tp))
_cv='<div style="display:flex;flex-direction:column;gap:16px;height:100%">'
FIXB='<sc-if value="{{ cFixing }}"><div role="status" style="padding:10px 14px;border:2px solid var(--color-accent-900);display:flex;gap:10px;align-items:center"><b style="flex:1">{{ cFixTxt }}</b><button class="btn btn-secondary" onClick="{{ cFixCancel }}">Annuler</button></div></sc-if>'
i=M.find('<sc-if value="{{ isCarte }}">')
j=M.find(_cv,i)
if i>=0 and j>=0: M=M[:j+len(_cv)]+FIXB+M[j+len(_cv):]
else: print('!! ancre carte')
_boite='<div style="width:44px;height:44px;flex:none;background:#004987;color:#ffffff;display:flex;align-items:flex-end;padding:5px;box-sizing:border-box;font:600 11px/0.95 var(--font-heading)">Soucy<br>Aquatik</div>'
if M.count(_boite)==1: M=M.replace(_boite,'<img src="/src/design/logo-soucy-aquatik.png" alt="Soucy Aquatik" style="width:44px;height:44px;flex:none;object-fit:contain">',1)
else: print('!! boite logo sa-admin introuvable',M.count(_boite))
_logo='<div style="display:flex;flex-direction:column;line-height:1.15"><span style="font:600 20px var(--font-heading)">sa-admin</span><span style="font-size:12px;color:var(--color-accent-700)">Centre des opérations</span></div>\n    </div>'
if M.count(_logo)==1: M=M.replace(_logo,_logo+'<button onClick="{{ openPortail }}" title="Accueil · toutes les applications" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;height:38px;padding:0 14px 0 16px;border-bottom:1px solid var(--color-divider);font-weight:600" data-hv="1"><sa-i n="home" s="18"></sa-i><span class="sa-nl">Accueil · toutes les applications</span></button>',1)
else: print('!! logo sa-admin introuvable',M.count(_logo))
# Menu de gauche rétractable (portable 15 po, iPad, télé de salle de conférence) : icônes seules, libellés en infobulle.
# Replié par défaut sous 1280 px de large ; le choix de l'utilisateur est gardé (localStorage sa_admin_nav).
def _r(a,b,n=1):
    global M
    if M.count(a)<1: print('!! menu rétractable : ancre introuvable',a[:60]); return
    M=M.replace(a,b,n)
_r('<div ref="{{ rootRef }}" style="height:100vh;display:grid;grid-template-columns:236px','<div ref="{{ rootRef }}" class="sa-shell" style="height:100vh;display:grid;grid-template-columns:236px')
_r('<nav style="border-right:1px solid var(--color-divider);display:flex;flex-direction:column;min-height:0;overflow-y:auto">',
   '<nav class="sa-nav" style="border-right:1px solid var(--color-divider);display:flex;flex-direction:column;min-height:0;overflow-y:auto">'
   '<button data-navtog="1" class="sa-navtog" aria-label="Replier ou déplier le menu" title="Replier / déplier le menu" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 16px;border-bottom:1px solid var(--color-divider);font-size:13px" data-hv="1"><span class="sa-navtog-i" aria-hidden="true">«</span><span class="sa-nl">Replier le menu</span></button>')
_r('<div style="display:flex;flex-direction:column;line-height:1.15"><span style="font:600 20px var(--font-heading)">sa-admin</span>','<div class="sa-nl" style="display:flex;flex-direction:column;line-height:1.15"><span style="font:600 20px var(--font-heading)">sa-admin</span>')
_r('<div style="padding:0 16px 6px;font-size:12px;color:var(--color-neutral-700)">{{ g.label }}</div>','<div class="sa-nl" style="padding:0 16px 6px;font-size:12px;color:var(--color-neutral-700)">{{ g.label }}</div>')
_r('<button onClick="{{ n.go }}" style="all:unset;','<button onClick="{{ n.go }}" title="{{ n.label }}" style="all:unset;')
_r('<sa-i n="{{ n.icon }}" s="18"></sa-i><span style="flex:1">{{ n.label }}</span>','<sa-i n="{{ n.icon }}" s="18"></sa-i><span class="sa-nl" style="flex:1">{{ n.label }}</span>')
_r('<div style="display:flex;flex-direction:column;line-height:1.2"><span style="font-weight:500">{{ meNom }}</span>','<div class="sa-nl" style="display:flex;flex-direction:column;line-height:1.2"><span style="font-weight:500">{{ meNom }}</span>')
css.append('html.nav-repli .sa-shell{grid-template-columns:72px minmax(0,1fr)!important}'
  'html.nav-repli .sa-nav .sa-nl{display:none!important}'
  'html.nav-repli .sa-nav button{justify-content:center!important;padding:0!important;gap:0!important}'
  'html.nav-repli .sa-nav>div{justify-content:center;padding-left:0!important;padding-right:0!important}'
  'html.nav-repli .sa-navtog-i{transform:scaleX(-1)}'
  'html.nav-repli .sa-nav button>span:not(.sa-nl):not(.sa-navtog-i){position:absolute;margin:-22px 0 0 26px;transform:scale(.8)}'
  '.sa-nav button{position:relative}')


# Monitoring : lien vers la photo jointe à une demande du terrain (chargée seulement au clic)
rep('<span style="font-size:12px">{{ f.who }} · {{ f.site }}</span>','<span style="font-size:12px">{{ f.who }} · {{ f.site }}</span><sc-if value="{{ f.hasPhoto }}"><button onClick="{{ f.openPhoto }}" style="all:unset;cursor:pointer;font-size:12px;text-decoration:underline;width:fit-content">Voir la photo jointe</button></sc-if><sc-if value="{{ f.canTraiter }}"><button class="btn btn-secondary" onClick="{{ f.traiter }}" style="width:fit-content;min-height:30px;padding:0 10px;font-size:13px;margin-top:4px;color:inherit;border-color:currentColor">{{ f.traiterLbl }}</button></sc-if><sc-if value="{{ f.canRefuser }}"><button class="btn btn-secondary" onClick="{{ f.refuser }}" style="width:fit-content;min-height:30px;padding:0 10px;font-size:13px;margin-top:4px;color:inherit;border-color:currentColor">Refuser</button></sc-if>')
# Carte : la maquette affichait une <iframe src="SA Carte.html"> (fichier de démo jamais déployé : en production,
# l'URL inexistante renvoie une autre page, d'où une « carte » blanche ou étrangère). On remplace l'iframe par le
# conteneur de la vraie carte Leaflet (syncMap), dans le même panneau, à côté de la liste « En tournée ».
_ifr=re.findall(r'<iframe src="SA Carte\.html"[^>]*></iframe>',M)
if len(_ifr)==1: M=M.replace(_ifr[0],'<div id="mapSlot" style="position:absolute;inset:0"></div>',1)
else: print('!! iframe de carte introuvable',len(_ifr))

M=re.sub(r'<sc-(for|if)\b',r'<template data-sc="\1"',M); M=M.replace('</sc-for>','</template>').replace('</sc-if>','</template>')

# ---------- INSPECTIONS (refonte : inspections.tpl.html + inspections.js) ----------
ITPL=open(os.path.join(HERE,'inspections.tpl.html'),encoding='utf-8').read()
ITPL=ITPL[ITPL.index('-->')+3:].strip()
ITPL=re.sub(r'<sc-(for|if)\b',r'<template data-sc="\1"',ITPL); ITPL=ITPL.replace('</sc-for>','</template>').replace('</sc-if>','</template>')
_i=M.find('<template data-sc="if" value="{{ isInspections }}">')
if _i<0: _i=M.find('<sc-if value="{{ isInspections }}">')
assert _i>0, 'ancre isInspections'
# L'ancien écran « Tendances de l'eau » (liste de sites à gauche + graphique) est remplacé par la section « Tendance de l'eau »
# de l'onglet « Visites et tendances » (inspections.tpl.html) : on vide son bloc (l'ancre reste pour la barre d'onglets).
_o0=M.index('>',_i)+1; _d=1; _k=_o0
for _m in re.finditer(r'<template\b|</template>',M[_o0:]):
    _d+=1 if _m.group(0)!='</template>' else -1
    if _d==0: _k=_o0+_m.start(); break
assert _d==0, 'fin du bloc isInspections'
M=M[:_o0]+M[_k:]
ITABS=('<div role="tablist" style="display:flex;gap:2px;margin:0 0 12px;border-bottom:1px solid var(--color-divider);overflow-x:auto"><template data-sc="for" list="{{ iqTabs }}" as="t"><button role="tab" aria-selected="{{ t.on }}" onClick="{{ t.go }}" style="all:unset;cursor:pointer;white-space:nowrap;padding:10px 12px;font:600 16px var(--font-heading);border-bottom:3px solid {{ t.bd }}">{{ t.label }}</button></template></div>')
_o=M[_i:M.index('>',_i)+1]
M=M[:_i]+ITPL+_o+ITABS+M[_i+len(_o):]
# ---------- SITES & CLIENTS (onglets Clients / Lieux à classer / Répertoire : clients.tpl.html + clients.js) ----------
CTPL=open(os.path.join(HERE,'clients.tpl.html'),encoding='utf-8').read()
CTPL=CTPL[CTPL.index('-->')+3:].strip()
CTPL=re.sub(r'<sc-(for|if)\b',r'<template data-sc="\1"',CTPL); CTPL=CTPL.replace('</sc-for>','</template>').replace('</sc-if>','</template>')
_m=re.search(r'(<template data-sc="if" value="\{\{ isSites \}\}"[^>]*>)(\s*<template data-sc="if" value="\{\{ noNouveaux \}\}">.*?</template>)?\s*<div style="display:flex;flex-direction:column;gap:26px">',M,re.S)
assert _m, 'ancre isSites'
M=M[:_m.start()]+_m.group(1)+CTPL+'<div style="display:{{ sitesRepDisp }};flex-direction:column;gap:26px">'+(_m.group(2) or '')+M[_m.end():]
# ---------- SITES ET INSPECTIONS : une seule catégorie, barre d'onglets commune aux deux écrans ----------
CATBAR=('<template data-sc="if" value="{{ isSiteCat }}"><div role="tablist" aria-label="Sites et inspections" style="display:flex;gap:2px;margin:0 0 16px;border-bottom:2px solid var(--color-divider);overflow-x:auto">'
  '<template data-sc="for" list="{{ catTabs }}" as="t"><button role="tab" aria-selected="{{ t.on }}" onClick="{{ t.go }}" style="all:unset;cursor:pointer;white-space:nowrap;padding:10px 14px;font:600 17px var(--font-heading);border-bottom:3px solid {{ t.bd }};margin-bottom:-2px">{{ t.label }}</button></template></div></template>')
_ps=[M.find(x) for x in ('<template data-sc="if" value="{{ isInspNew }}">','<template data-sc="if" value="{{ isInspections }}">','<template data-sc="if" value="{{ isSites }}">')]
assert all(p>0 for p in _ps), ('ancres sites/inspections',_ps)
_p=min(_ps); M=M[:_p]+CATBAR+M[_p:]
# Hivernage : même catégorie, même barre d'onglets
_h=re.search(r'<(template data-sc="if"|sc-if) value="\{\{ isHivB \}\}"',M)
assert _h, 'ancre isHivB (barre Sites et inspections)'
M=M[:_h.start()]+CATBAR.replace('{{ isSiteCat }}','{{ isHivCat }}',1)+M[_h.start():]
# ---------- AFFICHAGE DES APPS (affichage.tpl.html + affichage.js ; catalogue : src/affichage/affichage.js) ----------
ATPL=open(os.path.join(HERE,'affichage.tpl.html'),encoding='utf-8').read()
ATPL=ATPL[ATPL.index('-->')+3:].strip()
ATPL=re.sub(r'<sc-(for|if)\b',r'<template data-sc="\1"',ATPL); ATPL=ATPL.replace('</sc-for>','</template>').replace('</sc-if>','</template>')
_g=M.find('<template data-sc="if" value="{{ isGlobale }}">'); assert _g>0, 'ancre isGlobale (affichage)'
M=M[:_g]+ATPL+M[_g:]
# Aperçu « voir sa-admin comme ce profil » : bandeau fixe en bas, toujours un bouton pour revenir
M=M.rstrip()+'\n<template data-sc="if" value="{{ affApercuOn }}"><div role="status" style="position:fixed;left:50%;transform:translateX(-50%);bottom:16px;top:auto;height:auto!important;width:max-content;z-index:80;display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:10px 12px 10px 18px;background:var(--color-text);color:var(--color-bg);box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:calc(100vw - 32px)"><sa-i n="eye" s="18"></sa-i><span style="font:600 16px var(--font-heading)">{{ affApercuTxt }}</span><button class="btn" onClick="{{ affApercuFin }}" style="background:var(--color-bg);color:var(--color-text);min-height:36px">Quitter l’aperçu</button></div></template>\n'
# Sections masquables : data-aff="<clé>" sur le bloc ; la règle CSS est produite par SAAff.appliquer
def AFF(anchor,key,tag='section',after=None):
    global M
    a=M.find(after) if after else 0
    assert a>=0, ('ancre de départ',after)
    i=M.find(anchor,a); assert i>=0, ('section masquable introuvable',anchor)
    j=M.rfind('<'+tag,0,i); assert j>=0
    k=j+1+len(tag); M=M[:k]+' data-aff="%s"'%key+M[k:]
_mon='{{ isMonitoring }}'
AFF('Mur de contrôle (grand écran)','mon.mur','button',_mon)
AFF('<span style="font:600 20px var(--font-heading)">Livraisons en cours</span>','mon.livraisons','section',_mon)
AFF('Équipe en ce moment</h3>','mon.equipe','section',_mon)
AFF('Flux terrain</h3>','mon.flux','section',_mon)
AFF('Salles mécaniques</h3>','mon.salles','section',_mon)
AFF('Relevés hors zone — dernière','mon.horszone','section',_mon)
_gl='<template data-sc="if" value="{{ isGlobale }}">'
AFF('Livraisons en cours','glob.livraisons','section',_gl)
AFF('<template data-sc="for" list="{{ gKpis }}"','glob.kpis','div',_gl)
AFF('Charge par technicien','glob.charge','section',_gl)
AFF('>Alertes<','glob.alertes','section',_gl)
AFF('Les 7 prochains jours','glob.prochains','section',_gl)
AFF('Terminé par l’équipe — à valider','glob.valider','section',_gl)
open(os.path.join(OUT,'admin.markup.html'),'w',encoding='utf-8').write(M)
M=re.sub(r'(<template data-sc="if" value="\{\{ isCarte \}\}"[^>]*>\s*<div style="display:flex;flex-direction:column;gap:16px;height:100%">)',r'\1<div style="font-size:13px">{{ carteInfo }}</div>',M,count=1)
ds=re.sub(r"@import url\([^)]*\);\s*",'',open(os.path.join(SRC,'design')+'/ds/styles.css',encoding='utf-8').read())
icons=open(os.path.join(SRC,'design')+'/sa-icons.js',encoding='utf-8').read()
# Leaflet intégré au fichier (plus de dépendance à unpkg.com, bloqué par certains filtres/bloqueurs).
LF=os.path.join(SRC,'vendor','leaflet-1.9.4')
lcss=open(os.path.join(LF,'leaflet.css'),encoding='utf-8').read(); ljs=open(os.path.join(LF,'leaflet.js'),encoding='utf-8').read()
assert '</script' not in ljs.lower() and '</style' not in lcss.lower()
# Générateur QR (qrcodejs, MIT — la même bibliothèque que SA Platform) pour les étiquettes d'outils et d'emplacements
qjs=open(os.path.join(SRC,'vendor','qrcodejs','qrcode.min.js'),encoding='utf-8').read(); assert '</script' not in qjs.lower()
insp=open(os.path.join(SRC,'inspection','model.js'),encoding='utf-8').read(); assert '</script' not in insp.lower()
hiv=open(os.path.join(SRC,'hivernage','checklist.js'),encoding='utf-8').read(); assert '</script' not in hiv.lower()
sortie=open(os.path.join(SRC,'impression','sortie-inventaire.js'),encoding='utf-8').read(); assert '</script' not in sortie.lower()
bonliv=open(os.path.join(SRC,'impression','bon-livraison.js'),encoding='utf-8').read(); assert '</script' not in bonliv.lower()
aff=open(os.path.join(SRC,'affichage','affichage.js'),encoding='utf-8').read(); assert '</script' not in aff.lower()
garde=open(os.path.join(SRC,'garde','garde.js'),encoding='utf-8').read(); assert '</script' not in garde.lower()
rt=open(os.path.join(HERE,'runtime.js'),encoding='utf-8').read(); app=open(os.path.join(HERE,'app.js'),encoding='utf-8').read()
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'inspections.js'),encoding='utf-8').read()+'\n'+app[_k:]
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'clients.js'),encoding='utf-8').read()+'\n'+app[_k:]
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'sondages.js'),encoding='utf-8').read()+'\n'+app[_k:]
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'ouvrages.js'),encoding='utf-8').read()+'\n'+app[_k:]
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'produits.js'),encoding='utf-8').read()+'\n'+app[_k:]
_k=app.rindex('})();'); app=app[:_k]+open(os.path.join(HERE,'affichage.js'),encoding='utf-8').read()+'\n'+app[_k:]
import base64
LOGO='data:image/png;base64,'+base64.b64encode(open(os.path.join(SRC,'design','logo-soucy-aquatik.png'),'rb').read()).decode()
html='''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SA Admin — Centre des opérations</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;700&family=Barlow+Condensed:wght@400;600&display=swap" rel="stylesheet">
<style>
'''+ds+'''
html,body{margin:0;height:100%;background:var(--color-bg);overscroll-behavior:none}/* pas de « page précédente » au glisser sur le pavé tactile */
#app{position:fixed;inset:0}#app>div{height:100%}
button{font-family:inherit}a{color:var(--color-accent-700)}
#login{position:fixed;inset:0;background:var(--color-bg);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px;z-index:50}
#login form{width:100%;max-width:380px;display:flex;flex-direction:column;gap:16px}#login h1{margin:0;font-size:44px;line-height:1}
'''+'\n'.join(css)+'''
/* Affichage des apps */
.cfg-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.cfg-tuile{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px;padding:18px;border:1px solid var(--color-divider);background:var(--color-bg)}
.cfg-tuile:hover{background:var(--color-accent-100)}.cfg-tuile:focus-visible{outline:2px solid var(--color-accent-700);outline-offset:2px}
.cfg-tuile-nom{font:600 19px/1.15 var(--font-heading)}.cfg-tuile-aide{font-size:13px;line-height:1.35}
.aff-apps{display:flex;gap:0;border:1px solid var(--color-divider);align-self:flex-start;flex-wrap:wrap;max-width:100%}
.aff-app{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:10px 18px;border-right:1px solid var(--color-divider);position:relative;min-width:150px}
.aff-app:last-child{border-right:0}.aff-app[aria-selected="true"]{background:var(--color-text);color:var(--color-bg)}
.aff-app:focus-visible,.aff-profil:focus-visible,.aff-btn:focus-visible{outline:2px solid var(--color-accent-700);outline-offset:2px}
.aff-app-nom{font:600 19px/1.1 var(--font-heading)}.aff-app-sous{font-size:12px;opacity:.85}
.aff-app .aff-pastille{position:absolute;top:8px;right:8px}
.aff-pastille{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;font:600 12px var(--font-heading);border:1px solid currentColor;white-space:nowrap}
.aff-cols{display:grid;grid-template-columns:260px minmax(0,1fr);gap:22px;align-items:start}
@media (max-width:900px){.aff-cols{grid-template-columns:minmax(0,1fr)}}
.aff-profils{display:flex;flex-direction:column;gap:16px;position:sticky;top:0;max-height:calc(100vh - 160px);overflow-y:auto;padding-right:4px}
.aff-titre{font:600 13px var(--font-heading);text-transform:uppercase;letter-spacing:.6px}
.aff-bloc{display:flex;flex-direction:column;gap:2px}.aff-bloc-nom{font-size:13px;color:var(--color-neutral-600);margin:0 0 4px}
.aff-profil{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 10px;min-height:24px;border-left:3px solid transparent}
.aff-profil:hover{background:var(--color-accent-100)}
.aff-profil[aria-pressed="true"]{background:var(--color-accent-100);border-left-color:var(--color-text);font-weight:600}
.aff-profil-nom{flex:1;min-width:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.aff-profil-sub{font-size:12px;color:var(--color-neutral-600)}
.aff-corps{display:flex;flex-direction:column;gap:18px;min-width:0}
.aff-tete{padding:16px 18px;gap:12px}
.aff-legende{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:var(--color-neutral-700);border-top:1px solid var(--color-divider);padding-top:10px}
.aff-groupe-tete{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 18px;border-bottom:1px solid var(--color-divider)}
.aff-compte{font-size:13px;font-weight:600;white-space:nowrap}
.aff-ligne{display:flex;align-items:center;gap:12px;padding:8px 18px;border-bottom:1px solid var(--color-divider);flex-wrap:wrap}
.aff-ligne:last-child{border-bottom:0}
.aff-oeil{flex:none;width:30px;height:30px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-text)}
.aff-choix{display:flex;border:1px solid var(--color-text);flex:none}
.aff-btn{all:unset;cursor:pointer;padding:6px 12px;font:600 14px var(--font-heading);border-right:1px solid var(--color-text);min-width:58px;text-align:center}
.aff-btn:last-child{border-right:0}
.aff-verrou{font-size:13px;padding:4px 10px;border:1px dashed var(--color-divider);white-space:nowrap}

</style></head><body>
<div id="app"></div>
<div id="login"><form id="loginForm" autocomplete="on">
<div style="font:400 14px var(--font-body);color:var(--color-accent-700)">Soucy Aquatik · sa-admin</div><h1>Centre des opérations</h1>
<div class="field"><label>Identifiant</label><input id="lu" class="input" autocomplete="username" autocapitalize="off"></div>
<div class="field"><label>Mot de passe</label><input id="lp" class="input" type="password" autocomplete="current-password"></div>
<div id="le" style="min-height:22px;font-size:15px"></div>
<button class="btn btn-primary" type="submit" style="min-height:48px">Se connecter</button></form><form id="mdpForm" style="display:none" autocomplete="off">
<h1 style="font-size:28px">Choisissez votre nouveau mot de passe</h1>
<div style="font-size:15px;line-height:1.4">Votre mot de passe actuel est temporaire. Choisissez-en un nouveau pour continuer.</div>
<div class="field"><label for="ln">Nouveau mot de passe (8 caractères minimum)</label><input id="ln" class="input" type="password" autocomplete="new-password"></div>
<div class="field"><label for="lc">Confirmer le nouveau mot de passe</label><input id="lc" class="input" type="password" autocomplete="new-password"></div>
<div id="lme" aria-live="polite" style="min-height:22px;font-size:15px"></div>
<button class="btn btn-primary" type="submit" style="min-height:48px">Enregistrer et continuer</button>
<button class="btn btn-secondary" type="button" id="mdpRetour" style="min-height:48px">Retour</button>
</form><div class="sa-sig" title="Créé par Charles-William Weil (Central+)" style="font-size:11px;line-height:1.4;color:var(--color-neutral-500);text-align:center;letter-spacing:.3px;cursor:default;user-select:none;position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom))">By Central+ · CW</div></div>
<template id="tpl">'''+M+'''</template>
<style>'''+lcss+'''</style>
<script>'''+ljs+'''</script>
<script>'''+qjs+'''</script>
<script>'''+icons+'''</script><script>window.SA_LOGO='''+repr(LOGO)+''';</script><script>'''+insp+'''</script><script>'''+hiv+'''</script><script>'''+sortie+'''</script><script>'''+bonliv+'''</script><script>'''+aff+'''</script><script>'''+garde+'''</script><script>'''+rt+'''</script><script>'''+app+'''</script>
</body></html>'''
open(os.path.join(OUT,'admin.html'),'w',encoding='utf-8').write(html)
print('taille',len(html),'| règles',len(css))
