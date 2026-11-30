/* ---------- sa-admin › Sondages clients : liste (actifs et fermés), création, réutilisation, modification et résultats ----------
   Inséré dans app.js par assemble.py (même portée : rpc, Comp, fdate, fr, netMsg…).
   Base : fonctions sondages_liste / sondage_enregistrer / sondage_stats protégées par la clé (docs/sql/MIGRATION_2026-10-14_sondages_admin.sql).
   Le lien envoyé au client est la page sondage (gabarit de 11 questions) avec ?slug=… */
var SOND_URL='https://sa-platform.pages.dev/sondage-hivernement-levis.html';
/* Accès : un admin, superadmin ou superviseur connecté n'a pas de clé à saisir (la base le reconnaît à son jeton,
   docs/sql/MIGRATION_2026-11-30_sondages_acces_avis_google.sql). Si la base refuse (migration absente), on retombe sur la clé. */
function sondConnecte(u){var r=u&&u.role;return estAdmin(r)||r==='superviseur';}
Comp.prototype.sondCle=function(){return this.state.sondKey||null;};
Comp.prototype.sondSansCle=function(){return !this.state.sondKey&&sondConnecte(this.user)&&!this._soConnKo;};
/* Refus de la base : sans clé → demander la clé ; avec une clé → elle est mauvaise */
Comp.prototype.sondRefus=function(){
  if(!this.state.sondKey){this._soConnKo=1;this.soListe=null;this._soL=0;this.update();return;}
  try{localStorage.removeItem('sa_admin_sondkey');}catch(x){}this.soListe=null;this._soL=0;this.setState({sondKey:''});this.flash('Clé d’accès incorrecte');};
/* Questions du gabarit (page sondage-hivernement-levis.html, attributs data-q) : texte par défaut et options modifiables */
var SOND_BASE=[['q1','Vos coordonnées'],['q2','Qualité générale de la formation'],['q3','Clarté des explications'],
  ['q4','Réponses à vos questions',['Oui, toutes','La plupart','Partiellement','Peu ou pas']],['q5','Durée de la formation',['Trop courte','Adéquate','Trop longue']],
  ['q6','Sujets bien couverts',['Hivernage du miroir d’eau','Hivernage des équipements mécaniques','Vidange et purge des lignes','Procédures de sécurité','Entretien hivernal général']],
  ['q7','Ce qui a été le plus utile'],['q8','Points à améliorer'],
  ['q9','Besoins pour une prochaine formation',['Dépannage hivernal (urgences)','Formation sur de nouveaux équipements','Rafraîchissement annuel','Formation avancée / technique']],
  ['q10','Recommandation'],['q11','Commentaires libres']];
var SOND_TYPES=[['note','Note de 1 à 5'],['ouinon','Oui / Non'],['texte','Texte libre']];
/* config enregistrée → formulaire (copie modifiable) et inversement (seulement ce qui diffère du gabarit) */
function sondCfgForm(c){c=c||{};var Q=c.questions||{};
  return{intro:c.intro||'',questions:SOND_BASE.map(function(b){var q=Q[b[0]]||{};return{id:b[0],def:b[1],texte:q.texte||'',aide:q.aide||'',masque:!!q.masque,a_opts:!!b[2],options:(q.options&&q.options.length?q.options:(b[2]||[])).join('\n')};}),
    ajouts:(c.ajouts||[]).map(function(a){return{id:a.id,texte:a.texte||'',type:a.type||'texte',requis:!!a.requis};}),
    projet_client:!!c.projet_client,formateurs:(c.formateurs||[]).join('\n'),
    promo:{texte:(c.promo&&c.promo.texte)||'',aide:(c.promo&&c.promo.aide)||'',url:(c.promo&&c.promo.url)||'',bouton:(c.promo&&c.promo.bouton)||''}};}
function sondCfgSave(f){var Q={};
  f.questions.forEach(function(q){var b=SOND_BASE.filter(function(x){return x[0]===q.id;})[0],o={},opts=String(q.options||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);
    if(q.masque)o.masque=true;if(String(q.texte).trim())o.texte=String(q.texte).trim();if(String(q.aide).trim())o.aide=String(q.aide).trim();
    if(b[2]&&opts.length&&opts.join('\n')!==b[2].join('\n'))o.options=opts;if(Object.keys(o).length)Q[q.id]=o;});
  var c={};if(String(f.intro).trim())c.intro=String(f.intro).trim();if(Object.keys(Q).length)c.questions=Q;
  var aj=f.ajouts.filter(function(a){return String(a.texte).trim();}).map(function(a){return{id:a.id,texte:String(a.texte).trim(),type:a.type,requis:!!a.requis};});
  if(aj.length)c.ajouts=aj;
  if(f.projet_client)c.projet_client=true;
  var fm=String(f.formateurs||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);if(fm.length)c.formateurs=fm;
  var P=f.promo||{};if(String(P.texte||'').trim()){c.promo={texte:String(P.texte).trim()};['aide','url','bouton'].forEach(function(k){if(String(P[k]||'').trim())c.promo[k]=String(P[k]).trim();});}
  return c;}
/* lien du bouton « Saviez-vous… » : web, courriel ou téléphone */
function sondLienOk(u){return !u||/^(https:\/\/|mailto:|tel:)/i.test(String(u).trim());}
function sondLabel(cfg,id){var q=cfg&&cfg.questions&&cfg.questions[id];if(q&&q.texte)return q.texte;var b=SOND_BASE.filter(function(x){return x[0]===id;})[0];return b?b[1]:id;}
/* Fiche Google de Soucy Aquatik (donnée par Charles le 30/11/2026) : lien proposé par défaut, modifiable par sondage */
var SOND_AVIS='https://www.google.com/maps/search/?api=1&query=Soucy+Aquatik+3605+Bd+Wilfrid-Hamel+Quebec';
function sondUrl(slug){return SOND_URL+'?slug='+encodeURIComponent(slug);}
function sondSlug(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');}
/* « Client — Site » est enregistré dans une seule colonne : on le sépare pour le formulaire */
function sondSplit(c){var s=String(c||''),i=s.indexOf(' — ');return i<0?{client:s,site:''}:{client:s.slice(0,i),site:s.slice(i+3)};}

Comp.prototype.sondLoadListe=function(force){var self=this,k=this.sondCle();if((!k&&!this.sondSansCle())||(this._soL&&!force))return;this._soL=1;
  rpc('sondages_liste',{p_cle:k}).then(function(rows){if(!Array.isArray(rows))throw new Error('cle');
     self._soAvis=!rows.length||rows.some(function(r){return 'avis_google' in r;});self.soListe=rows;self.update();})
   .catch(function(e){self._soL=0;
     if(/accès refusé|cle/.test(String(e&&e.message))){self.sondRefus();}
     else{self.soListe=(self.D.sond||[]).map(function(s){return Object.assign({reponses:null},s);});self.flash('Liste complète indisponible : '+netMsg(e));}});};

Comp.prototype.sondSave=function(){var self=this,st=this.state,f=st.soF||{},titre=String(f.titre||'').trim(),client=String(f.client||'').trim(),site=String(f.site||'').trim();
  if(!titre||!client){this.flash('Le titre et le client sont requis');return;}
  var full=site?client+' — '+site:client,slug=f.slug,liste=this.soListe||[];
  if(!slug){slug=sondSlug(titre+'-'+client+'-'+new Date().getFullYear());var b=slug,n=2;while(liste.some(function(s){return s.slug===slug;}))slug=b+'-'+(n++);}
  var avis=String(f.avis||'').trim();
  if(avis&&!/^https:\/\//i.test(avis)){this.flash('Le lien d’avis Google doit commencer par https://');return;}
  if(f.cfg&&f.cfg.promo&&!sondLienOk(f.cfg.promo.url)){this.flash('Le lien du département service doit commencer par https://, mailto: ou tel:');return;}
  var corps={p_cle:this.sondCle(),p_slug:slug,p_titre:titre,p_client:full,p_actif:f.slug?f.actif!==false:true};
  if(this._soAvis){corps.p_avis_google=avis||null;if(f.cfg)corps.p_config=sondCfgSave(f.cfg);}
  rpc('sondage_enregistrer',corps)
   .then(function(){self.flash(f.slug?'Sondage modifié':'Sondage créé — copiez le lien pour l’envoyer au client');self._soL=0;self.setState({soF:null,survey:slug});self.sondLoadListe(true);})
   .catch(function(e){self.flash('Échec — rien n’a été enregistré : '+netMsg(e));});};

Comp.prototype.sondBasculer=function(s){var self=this;
  var corps={p_cle:this.sondCle(),p_slug:s.slug,p_titre:s.titre,p_client:s.client,p_actif:!s.actif};
  if(this._soAvis)corps.p_avis_google=s.avis_google||null;
  rpc('sondage_enregistrer',corps)
   .then(function(){self.flash(s.actif?'Sondage fermé : le lien n’accepte plus de réponses':'Sondage rouvert');self._soL=0;self.sondLoadListe(true);})
   .catch(function(e){self.flash('Échec : '+netMsg(e));});};

Comp.prototype.sondagesVals=function(){var self=this,st=this.state,D=this.D,k=st.sondKey||this.sondSansCle();
  var RAMP=['var(--color-accent-100)','var(--color-accent-300)','var(--color-accent-500)','var(--color-accent-700)','var(--color-accent-900)'];
  var so={needKey:!k,ready:false,ramp:RAMP,keyVal:st.keyIn,onKey:function(e){self.state.keyIn=e.target.value;},
    saveKey:function(){var v=String(self.state.keyIn||'').trim();if(!v)return;try{localStorage.setItem('sa_admin_sondkey',v);}catch(e){}self.sd={};self._sd={};self._soL=0;self.soListe=null;self.setState({sondKey:v,keyIn:''});}};
  var avisDefaut=function(){var x=(self.soListe||[]).filter(function(s){return s.avis_google;})[0];return x?x.avis_google:SOND_AVIS;};
  if(!D||st.mod!=='sondages'||!k)return{so:so};
  this.sondLoadListe();
  var L=this.soListe;
  if(!L){so.needKey=false;so.ready=false;return{so:so};}
  so.ready=true;so.vide=!L.length;
  var slugS=st.survey&&L.some(function(x){return x.slug===st.survey;})?st.survey:(L[0]&&L[0].slug),S=L.filter(function(x){return x.slug===slugS;})[0];
  var form=st.soF;
  so.liste=L.map(function(x){var on=!form&&x.slug===slugS,rs=self.sd[x.slug];return{slug:x.slug,titre:x.titre,client:x.client||'—',statut:x.actif?'Ouvert':'Fermé',
    reponses:rs?rs.length:(x.reponses==null?'—':x.reponses),date:fdate(x.created_at),bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',
    go:function(){self.setState({survey:x.slug,soF:null});}};});
  var setF=function(key){return function(e){self.state.soF[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;};};
  so.nouveau=function(){self.setState({soF:{titre:'Formation hivernement',client:'',site:'',avis:avisDefaut(),cfg:sondCfgForm(null)}});};
  so.fermer=function(){self.setState({soF:null});};
  so.form=!!form;
  if(form){var ed=!!form.slug;so.f={h:ed?'Modifier le sondage':'Nouveau sondage',btn:ed?'Enregistrer':'Créer le lien',edit:ed,
    aide:ed?'Le lien déjà envoyé reste le même ; les réponses reçues sont conservées.':'Le sondage utilise le questionnaire de satisfaction (11 questions). Le lien sera prêt à copier après la création.',
    titre:form.titre,client:form.client,site:form.site,actif:form.actif!==false,avis:form.avis||'',avisOk:!!this._soAvis,onAvis:setF('avis'),
    perso:!!this._soAvis&&!!form.cfg,
    onTitre:setF('titre'),onClient:setF('client'),onSite:setF('site'),onActif:function(e){self.state.soF.actif=e.target.checked;},save:function(){self.sondSave();}};}
  if(form&&form.cfg){var C=form.cfg,maj=function(){self.update();};
    so.f.intro=C.intro;so.f.onIntro=function(e){C.intro=e.target.value;};
    so.f.questions=C.questions.map(function(q,i){return{id:q.id,n:i+1,def:q.def,texte:q.texte,aide:q.aide,masque:q.masque,visible:!q.masque,a_opts:q.a_opts,options:q.options,
      onTexte:function(e){q.texte=e.target.value;},onAide:function(e){q.aide=e.target.value;},onOptions:function(e){q.options=e.target.value;},
      onMasque:function(e){q.masque=e.target.checked;maj();}};});
    so.f.ajouts=C.ajouts.map(function(a,i){return{n:i+1,texte:a.texte,requis:a.requis,types:SOND_TYPES.map(function(t){return{v:t[0],l:t[1],sel:a.type===t[0]};}),
      onTexte:function(e){a.texte=e.target.value;},onType:function(e){a.type=e.target.value;},onRequis:function(e){a.requis=e.target.checked;},
      retirer:function(){C.ajouts.splice(i,1);maj();}};});
    so.f.projetClient=C.projet_client;so.f.onProjetClient=function(e){C.projet_client=e.target.checked;};
    so.f.formateurs=C.formateurs;so.f.onFormateurs=function(e){C.formateurs=e.target.value;};
    so.f.promo=C.promo;so.f.onPromo=function(k){return function(e){C.promo[k]=e.target.value;};};
    so.f.onPromoTexte=so.f.onPromo('texte');so.f.onPromoAide=so.f.onPromo('aide');so.f.onPromoUrl=so.f.onPromo('url');so.f.onPromoBouton=so.f.onPromo('bouton');
    so.f.ajouter=function(){var n=1,ids=C.ajouts.map(function(a){return a.id;});while(ids.indexOf('a'+n)>=0)n++;C.ajouts.push({id:'a'+n,texte:'',type:'note',requis:false});maj();};}
  so.sel=!form&&!!S;
  if(S&&!form){
    var rows=this.sd[S.slug];
    if(rows===undefined&&!this._sd[S.slug]){this._sd[S.slug]=1;this.loadSond(S.slug);}
    var rs=rows||[];
    var avg=function(c){var v=rs.map(function(r){return Number(r[c]);}).filter(function(x){return x>0;});return v.length?v.reduce(function(a,b){return a+b;},0)/v.length:0;};
    var dist=function(c){var d=[0,0,0,0,0];rs.forEach(function(r){var v=Number(r[c]);if(v>=1&&v<=5)d[v-1]++;});return d;};
    var nps=(function(){var v=rs.map(function(r){return r.q10_nps;}).filter(function(x){return x!=null;});if(!v.length)return null;return Math.round((v.filter(function(x){return x>=9;}).length-v.filter(function(x){return x<=6;}).length)/v.length*100);})();
    var compte=function(c){var o={};rs.forEach(function(r){(r[c]||[]).forEach(function(x){o[x]=(o[x]||0)+1;});});var n=rs.length||1;
      return Object.keys(o).sort(function(a,b){return o[b]-o[a];}).map(function(x){return{l:x,n:o[x],w:Math.round(o[x]/n*100)};});};
    var cfgS=S.config||{};
    var qs=[['q2_qualite',sondLabel(cfgS,'q2')],['q3_clarte',sondLabel(cfgS,'q3')]].filter(function(q){var id=q[0].split('_')[0];return!(cfgS.questions&&cfgS.questions[id]&&cfgS.questions[id].masque);}).map(function(q){var d=dist(q[0]),tot=d.reduce(function(a,b){return a+b;},0)||1,a=avg(q[0]);
      return{q:q[1],avg:a?fr(a,'0.1'):'—',segs:d.map(function(n,i){return{w:n/tot*100,bg:RAMP[i],fg:i>=2?'#ffffff':'var(--color-accent-900)',label:n/tot>0.08?n:'',tip:(i+1)+' : '+n+' réponse(s)'};})};});
    var verb=[];rs.forEach(function(r){[['q7_utile','Le plus utile'],['q8_ameliorer','À améliorer'],['q11_commentaire','Commentaire']].forEach(function(c){if(r[c[0]]&&String(r[c[0]]).trim().length>2)verb.push(c[1]+' — '+r[c[0]]+'  ('+(r.nom||'anonyme')+(r.fonction?', '+r.fonction:'')+(r.extra&&r.extra.projet?', '+r.extra.projet:'')+(r.extra&&r.extra.formateur?' · formateur : '+r.extra.formateur:'')+')');});});
    (cfgS.ajouts||[]).forEach(function(a){var v=rs.map(function(r){return r.extra&&r.extra[a.id];}).filter(function(x){return x!=null&&x!=='';});
      if(a.type==='note'){var d=[0,0,0,0,0];v.forEach(function(x){x=Number(x);if(x>=1&&x<=5)d[x-1]++;});var tot=d.reduce(function(p,c){return p+c;},0)||1,m=v.length?v.reduce(function(p,c){return p+Number(c);},0)/v.length:0;
        qs.push({q:a.texte,avg:m?fr(m,'0.1'):'—',segs:d.map(function(n,i){return{w:n/tot*100,bg:RAMP[i],fg:i>=2?'#ffffff':'var(--color-accent-900)',label:n/tot>0.08?n:'',tip:(i+1)+' : '+n+' réponse(s)'};})});}
      else if(a.type==='texte'){rs.forEach(function(r){var t=r.extra&&r.extra[a.id];if(t&&String(t).trim().length>2)verb.push(a.texte+' — '+t+'  ('+(r.nom||'anonyme')+')');});}});
    var parExtra=function(cle,h){var o={};rs.forEach(function(r){var x=r.extra&&r.extra[cle];if(x)o[x]=(o[x]||0)+1;});var n=rs.length||1;
      return{h:h,rows:Object.keys(o).sort().map(function(x){return{l:x,n:o[x],w:Math.round(o[x]/n*100)};})};};
    var extras=[];if(cfgS.formateurs&&cfgS.formateurs.length)extras.push(parExtra('formateur','Réponses par formateur'));
    if(cfgS.promo&&cfgS.promo.texte)extras.push(parExtra('promo',cfgS.promo.texte));
    var ouinon=(cfgS.ajouts||[]).filter(function(a){return a.type==='ouinon';}).map(function(a){var o={};rs.forEach(function(r){var x=r.extra&&r.extra[a.id];if(x)o[x]=(o[x]||0)+1;});var n=rs.length||1;
      return{h:a.texte,rows:Object.keys(o).sort().map(function(x){return{l:x,n:o[x],w:Math.round(o[x]/n*100)};})};});
    var choix=[['q6_sujets',sondLabel(cfgS,'q6')],['q9_besoins',sondLabel(cfgS,'q9')]].map(function(c){return{h:c[1],rows:compte(c[0])};}).concat(extras).concat(ouinon).filter(function(c){return c.rows.length;});
    var url=sondUrl(S.slug),sp=sondSplit(S.client);
    so.v={titre:S.titre,client:S.client||'—',statut:S.actif?'ouvert aux réponses':'fermé',url:url,avis:S.avis_google||'',avisAbsent:!!this._soAvis&&!S.avis_google,
      copier:function(){(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(function(){self.flash('Lien copié');},function(){self.flash('Copie impossible : sélectionnez le lien et copiez-le');});},
      /* « Modifier » relit le sondage dans la base avant d'ouvrir le formulaire : une liste chargée plus tôt dans l'onglet
         ne doit pas écraser une personnalisation faite entre-temps (ailleurs ou par Claude) en enregistrant. */
      modifier:function(){var ouvrir=function(X){var p=sondSplit(X.client);self.setState({soF:{slug:X.slug,titre:X.titre,client:p.client,site:p.site,actif:X.actif,avis:X.avis_google||avisDefaut(),cfg:sondCfgForm(X.config)}});};
        rpc('sondages_liste',{p_cle:self.sondCle()}).then(function(rows){if(!Array.isArray(rows))throw new Error('liste');self.soListe=rows;
          var X=rows.filter(function(r){return r.slug===S.slug;})[0];ouvrir(X||S);})
         .catch(function(e){self.flash('Sondage non relu ('+netMsg(e)+') : réessayez avant de modifier');});},
      reutiliser:function(){self.setState({soF:{titre:S.titre,client:'',site:'',avis:S.avis_google||avisDefaut(),cfg:sondCfgForm(S.config)}});},
      basculer:function(){self.sondBasculer(S);},basculerLbl:S.actif?'Fermer le sondage':'Rouvrir le sondage',
      charge:rows===undefined,aucune:rows!==undefined&&!rs.length,hasQ:rs.length>0,questions:qs,choix:choix,verbatims:verb,
      kpis:[{l:'Réponses',v:rows===undefined?'…':rs.length},{l:'Qualité moy.',v:avg('q2_qualite')?fr(avg('q2_qualite'),'0.1')+' / 5':'—'},{l:'Clarté moy.',v:avg('q3_clarte')?fr(avg('q3_clarte'),'0.1')+' / 5':'—'},{l:'NPS',v:nps==null?'—':(nps>0?'+':'')+nps}]};
  }
  return{so:so};};
