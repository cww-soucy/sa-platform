(function(){
'use strict';
/* Menu de gauche rétractable : replié par défaut sous 1280 px (portable 15 po, iPad), choix gardé sur l'appareil */
(function(){var H=document.documentElement,K='sa_admin_nav';function pref(){try{return localStorage.getItem(K);}catch(e){return null;}}
  function set(r){H.classList.toggle('nav-repli',!!r);}function auto(){var p=pref();set(p?p==='repli':window.innerWidth<1280);}auto();
  window.addEventListener('resize',function(){if(!pref())auto();});
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-navtog]');if(!b)return;var r=!H.classList.contains('nav-repli');set(r);try{localStorage.setItem(K,r?'repli':'ouvert');}catch(x){}});})();
var SB='https://ldqvdiaewvhnukuaxdmc.supabase.co',KEY='sb_publishable_qVd_6eoAvwrDGs9u81woAg_RrMpTJxn';
var H={apikey:KEY,Authorization:'Bearer '+KEY};
/* ---------- Jeton de session (Supabase Auth — docs/sql/SECURISATION_ETAPE3*.sql) ----------
   Après la connexion, chaque requête à la base porte le jeton signé par le serveur (identifiant + rôle) au lieu de la seule
   clé publique. Il dure 1 h et se renouvelle avec le jeton de renouvellement, même après des heures hors réseau. Si le serveur
   refuse de le renouveler (compte désactivé, session révoquée), l'écran de connexion revient — rien d'autre n'est effacé.
   Sans jeton (session ouverte avant cette version), la clé publique sert encore tant que la base l'accepte. */
var SES_KEY='sa_admin_user';
function sesAuth(){var u=jget(SES_KEY,null);return u&&u.auth||null;}
function jetonCourriel(id){return String(id||'').toLowerCase()+'@comptes.soucyaquatik.local';}
function jetonDemande(grant,body){return window.fetch(SB+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json().catch(function(){return{};}).then(function(j){return{ok:r.ok&&!!j.access_token,status:r.status,j:j};});});}
function jetonGarde(j){return{access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600)};}
/* Identifiant + mot de passe → jeton ; false si le serveur n'en donne pas (compte de connexion pas encore créé) */
function jetonConnexion(id,mdp){return jetonDemande('password',{email:jetonCourriel(id),password:mdp}).then(function(x){return x.ok?jetonGarde(x.j):false;},function(){return false;});}
var _renouv=null;
function jetonRenouvele(){if(_renouv)return _renouv;var u=jget(SES_KEY,null),a=u&&u.auth;if(!a||!a.refresh_token)return Promise.resolve(false);
  _renouv=jetonDemande('refresh_token',{refresh_token:a.refresh_token}).then(function(x){_renouv=null;
    if(x.ok){var u2=jget(SES_KEY,null)||u;u2.auth=jetonGarde(x.j);try{localStorage.setItem(SES_KEY,JSON.stringify(u2));}catch(e){}return true;}
    var b=sesAuth();if(b&&b.refresh_token!==a.refresh_token)return true; /* déjà renouvelé par un autre onglet (un jeton de renouvellement ne sert qu'une fois) */
    if(x.status>=400&&x.status<500)sessionExpiree();return false;},function(){_renouv=null;return false;});
  return _renouv;}
function jetonFrais(){var a=sesAuth();if(!a||!a.refresh_token||a.expires_at-Date.now()/1000>60)return Promise.resolve();return jetonRenouvele();}
function avecJeton(o){var a=sesAuth();o=Object.assign({},o);o.headers=Object.assign({},o.headers||{});if(a&&a.access_token)o.headers.Authorization='Bearer '+a.access_token;return o;}
function jetonFin(){var a=sesAuth();if(a&&a.access_token)try{window.fetch(SB+'/auth/v1/logout?scope=local',{method:'POST',keepalive:true,headers:{apikey:KEY,Authorization:'Bearer '+a.access_token}}).catch(function(){});}catch(e){}}
/* Toutes les requêtes à la base de ce fichier passent ici : jeton à jour ; un 401 → renouvellement puis un seul nouvel essai ;
   un 401 sans jeton (la base n'accepte plus la clé publique seule) → reconnexion demandée */
var fetch=function(url,opts){if(String(url).indexOf(SB+'/rest/v1/')!==0)return window.fetch(url,opts);
  return jetonFrais().catch(function(){}).then(function(){return window.fetch(url,avecJeton(opts));}).then(function(r){if(r.status!==401)return r;
    if(!sesAuth()){if(!/\/rpc\/(verifier_connexion|changer_mdp)$/.test(String(url).split('?')[0]))sessionExpiree();return r;}
    return jetonRenouvele().then(function(ok){return ok?window.fetch(url,avecJeton(opts)):r;});});};
function get(p){return fetch(SB+'/rest/v1/'+p,{headers:H}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status+' '+p.split('?')[0]);return r.json();});}
/* Lecture « non bloquante » : l'écran reste utilisable, mais l'échec est consigné et affiché (bandeau), jamais avalé. */
var SOFT_ERR=[];
function netMsg(e){var m=String(e&&e.message||e);return /Failed to fetch|NetworkError|Load failed/i.test(m)?'réseau injoignable':m;}
function soft(p,d){return get(p).catch(function(e){var t=p.split('?')[0];if(SOFT_ERR.indexOf(t)<0)SOFT_ERR.push(t+' ('+netMsg(e).replace(/ [a-z_]+$/,'')+')');return d;});}
function jget(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],JS=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
function pad(n){return n<10?'0'+n:''+n;}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function addDays(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x;}
function mondayOf(d){var x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}
function fr(v,step){var d=(String(step).split('.')[1]||'').length;return Number(v).toFixed(d).replace('.',',');}
function fdate(s){if(!s)return'—';var p=String(s).slice(0,10).split('-');return p[2]+' '+MOIS[+p[1]-1].slice(0,4)+'.';}
function villeOf(a){var p=String(a||'').split(',').map(function(x){return x.trim();}).filter(function(x){return x&&!/^(qc|québec|quebec|canada)$/i.test(x)&&!/[a-z]\d[a-z]\s?\d[a-z]\d/i.test(x);});return p.length>1?p[p.length-1].replace(/^Ville de\s+/i,''):'';}
function fmtH(h){if(!h||h<=0)return '0 h 00';var m=Math.round(h*60);return Math.floor(m/60)+' h '+pad(m%60);}
function minsFrom(s,e){if(!s||!e)return 0;var sp=String(s).split(':'),ep=String(e).split(':'),sm=parseInt(sp[0],10)*60+parseInt(sp[1],10),em=parseInt(ep[0],10)*60+parseInt(ep[1],10);if(isNaN(sm)||isNaN(em))return 0;if(em<sm)em+=1440;return Math.max(0,em-sm);}
function isoWeek(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);var y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/86400000+1)/7);}
function wkLabel(m){return 'Semaine '+isoWeek(m)+' · '+m.getDate()+' '+MOIS[m.getMonth()].slice(0,4)+'.';}
var DJ=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
var SUN={},segS=function(on){return{bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)'};};

function Comp(user){
  this.user=user;this.rootRef={current:null};this.D=null;this.ftw={};this._ftwL={};this.envois={};this.pmm={};this.docs={};this.stk=null;this.flt=null;this.tools=null;this.tmoves=null;this.lcfg=null;this.loadedAt=null;this.err='';
  this.state={portail:!hashMod()&&portailPref(),mod:'monitoring',q:'',toast:null,inspSite:null,inspKey:null,inspFilter:'all',opsFilter:'Tous',opsOpen:{},siteType:'all',carteView:'geo',sr:null,pView:'semaine',gHideDone:false,carteAcc:100,carteFix:null,carteTour:null,carteQ:'',carteType:'all',sf:null,ty:null,inspBassin:null,monPer:'jour',monWall:false,factFilter:'Tous',tempsTab:'semaine',eUid:null,eDay:null,tOff:0,sOff:0,fe:null,pmmDate:null,pb:null,ce:null,de:null,docQ:'',docF:'tous',logTab:'bl',se:null,stkQ:'',stkCat:'tous',te:null,ke:null,outTab:'outils',outF:'tous',outQ:'',qrIn:null,hj:null,hp:null,paieSel:{},paieOpen:{},paieMode:'synthese',pOff:0,ed:null,sed:null,survey:null,sondKey:(function(){try{return localStorage.getItem('sa_admin_sondkey')||'';}catch(e){return '';}})(),keyIn:'',dlg:false,busy:false,f:{type:'Bon de travail',site:'',tech:'',debut:'',heure:'07:00',rec:'aucune',jours:{},fin:''}};this.pl={};this._pl={};this.sd={};this._sd={};
}
Comp.prototype.setState=function(p){this.state=Object.assign({},this.state,typeof p==='function'?p(this.state):p);this.update();};
Comp.prototype.flash=function(t){var s=this;/* enregistrement réussi : les champs hors fenêtre ne comptent plus comme saisie en cours */if(window.SAGarde&&/enregistr|créé|cré[ée]e|ajouté|envoy|mis à jour|mise à jour|sauvegard|supprim|publi/i.test(String(t||'')))SAGarde.propre();clearTimeout(this._tt);this.state.toast=t;this.update();this._tt=setTimeout(function(){s.state.toast=null;s.update();},2800);};
Comp.prototype.go=function(m,x){if(this.modBloque&&this.modBloque(m)){this.flash('Module désactivé par l’administration');return;}this.setState(Object.assign({mod:m,q:''},x||{}));var el=this.rootRef.current&&this.rootRef.current.querySelector('main');if(el)el.scrollTop=0;};

/* Lenteur (2026-12-07) : le rafraîchissement automatique (chaque minute, 15-30 s au mur) ne relit plus tout.
   - les tables de configuration (types, points, gabarits, modules, affichage, clients…) sont gardées 10 min ;
   - les points de contrôle des relevés (qui contiennent les photos en base64, ~1 Mo) ne sont relus que pour les
     visites nouvelles ou modifiées (updated_at), cache vidé toutes les 30 min ;
   - deux rafraîchissements automatiques ne se chevauchent plus.
   Un chargement après une action (load() sans option) relit toujours tout. */
var LOAD_STATIQUE=['types','contrats','cat','gab','adj','aff','mods','proj','flotte','ali','cli','scl','ent','sond'],LOAD_STAT_MS=600000,REL_PTS_MS=1800000;
Comp.prototype.loadAuto=function(){var self=this;if(this._loadAuto)return this._loadAuto;
  this._loadAuto=this.load({auto:true}).then(function(){self._loadAuto=null;self.update();},function(){self._loadAuto=null;});return this._loadAuto;};
/* Ajoute « points » aux relevés : depuis le cache si la visite n'a pas changé, sinon relu par lots (id=in.(…)). */
Comp.prototype.relPoints=function(rows){var self=this,now=Date.now();
  if(!this._relPts||now-this._relPtsAt>REL_PTS_MS){this._relPts={};this._relPtsAt=now;}var C=this._relPts,manq=[];
  rows.forEach(function(r){var c=C[r.id];if(c&&c.u===(r.updated_at||''))r.points=c.p;else manq.push(r.id);});
  if(!manq.length)return Promise.resolve(rows);var lots=[];for(var i=0;i<manq.length;i+=40)lots.push(manq.slice(i,i+40));
  return Promise.all(lots.map(function(l){return get('releves?select=id,points,updated_at&id=in.('+l.map(function(id){return'"'+encodeURIComponent(id)+'"';}).join(',')+')');}))
    .then(function(res){var P={};res.forEach(function(L){L.forEach(function(x){P[x.id]=x;});});
      rows.forEach(function(r){var x=P[r.id];if(!x)return;r.points=x.points==null?null:x.points;C[r.id]={u:r.updated_at||'',p:r.points};});return rows;});};
Comp.prototype.load=function(opt){
  var self=this,auto=!!(opt&&opt.auto),statOk=auto&&this._stat&&Date.now()-this._statAt<LOAD_STAT_MS,now=new Date(),wk=iso(mondayOf(now)),wk0=iso(addDays(mondayOf(now),-7)),today=iso(now),since=iso(addDays(now,-120));
  SOFT_ERR=[];
  /* Requêtes nommées : chaque résultat est lu par son nom (plus par sa position), pour qu'ajouter ou retirer une
     requête ne décale plus jamais les autres en silence. */
  /* Lenteur (diagnostic 24/11/2026) : la photo d'un relevé (base64, ~10 Mo pour 120 jours) n'est PLUS chargée ici —
     ce chargement est relancé chaque minute. Elle est lue à la demande, à l'ouverture de la visite (photoReleve, inspections.js). */
  var S=function(k,f){return statOk&&(k in self._stat)?Promise.resolve(self._stat[k]):f();};
  var Q={sites:get('sites?select=id,nom,addr,type,notes,tel,email,bassins,gps'),contrats:S('contrats',function(){return get('contrats?select=site_id,type_code,code');}),types:S('types',function(){return get('types_bassin?select=*');}),
    comptes:soft('comptes_publics?select=id,prenom,nom,role,dept,tel',[]),
    ft:soft('feuilles_temps?select=uid,emp,week,days,total_h&week=gte.'+iso(addDays(now,-56)),[]),
    wo:soft('workorders?select=id,client,site,type,priorite,status,date,heure_debut,heure_fin,ordre,assigne,descr,groupe_id,odt&order=date.asc',[]),
    rel:get('releves?select=id,site_id,site_nom,tech,tech_nom,date,heure,type_code,vals,touched,checks,prods,note,hors_zone,bassin,actions,statut,source,saisi_par,source_detail,resume,publiee_le,envoyee_le,updated_at&date=gte.'+since+'&order=date.asc,heure.asc').then(function(rows){return self.relPoints(rows);})
      .catch(function(){return soft('releves?select=id,site_id,site_nom,tech,tech_nom,date,heure,type_code,vals,touched,checks,prods,note,hors_zone,bassin&date=gte.'+since+'&order=date.asc,heure.asc',[]);}),
    cat:S('cat',function(){return get('inspection_points?select=*').catch(function(){return[];});}),gab:S('gab',function(){return get('gabarits_hivernage?select=*').catch(function(){return[];});}),adj:S('adj',function(){return get('ouvrage_ajustements?select=*&actif=eq.true').catch(function(){return[];});}),
    gps:soft('punch_gps_log?select=emp,heure,lieu,date&date=eq.'+today+'&order=heure.desc&limit=30',[]),
    plan:soft('plan?select=id,client,addr,emp&date=eq.'+today,[]),suites:soft('planning_tasks?select=wo_id,date_fin,statut&wo_id=not.is.null&date_fin=gte.'+iso(addDays(now,-120)),[]),pt:soft('planning_tasks?select=id,titre,site_nom,emp&date_debut=lte.'+today+'&date_fin=gte.'+today,[]),
    dem:soft('demandes?select=id,tech,tech_nom,site_nom,type,motif,texte,statut,created_at,has_photo&order=created_at.desc&limit=40',[]),
    ftAll:soft('feuilles_temps?select=uid,week,total_h',[]),fact:soft('facturation?select=id,id_projet,client,ville,date,odt,po,statut_op,statut_facturation,priorite,technicien',[]),proj:S('proj',function(){return soft('projets_excel?select=*',[]);}),
    statut:soft('comptes?select=id,statut,email',[]),sond:S('sond',function(){return soft('sondages?select=id,slug,titre,client,actif,created_at&order=created_at.desc',[]);}),
    geo:soft('punch_gps_log?select=site_id,emp,lat,lng,acc,date,heure,lieu&lat=not.is.null&order=date.desc,heure.desc&limit=800',[]),
    inv:soft('inventaire?select=id,nom,qte,seuil',[]),flotte:S('flotte',function(){return soft('flotte?select=id,nom,plaque',[]);}),
    /* clients et lieux classés : absents tant que la migration 2026-10-05 n'est pas appliquée (null = pas encore disponible) */
    prefs:get('preferences_comptes?select=*&id=eq.'+encodeURIComponent(((self.user&&self.user.id)||'')+':monitoring')).catch(function(){return null;}),
    cli:S('cli',function(){return get('clients?select=id,nom,interne,notes&order=nom.asc').catch(function(){return null;});}),aff:S('aff',function(){return get('affichage_regles?select=*').catch(function(){return null;});}),mods:S('mods',function(){return get('modules_etat?select=*').catch(function(){return null;});}),scl:S('scl',function(){return get('sites?select=id,client_id').catch(function(){return[];});}),ent:S('ent',function(){return get('sites?select=id,entretien').catch(function(){return null;});}),ali:S('ali',function(){return get('lieux_alias?select=lieu,site_id').catch(function(){return[];});})};
  var K=Object.keys(Q);
  return Promise.all(K.map(function(k){return Q[k];})).then(function(arr){
    var r={};K.forEach(function(k,i){r[k]=arr[i];});
    if(!statOk&&!SOFT_ERR.length){var st={};LOAD_STATIQUE.forEach(function(k){st[k]=r[k];});self._stat=st;self._statAt=Date.now();}
    var T={};r.types.forEach(function(t){T[t.code]=t;});var ct={};r.contrats.forEach(function(c){ct[c.site_id]=c;});
    var sites=r.sites.map(function(s){var c=ct[s.id],code=(c&&c.type_code&&T[c.type_code])?c.type_code:'GEN';return{id:String(s.id),interne:isInterne(s.type,s.nom),nom:s.nom||'(sans nom)',addr:s.addr||'',ville:villeOf(s.addr),type:code,contrat:(c&&c.code)||'',notes:s.notes||'',tel:s.tel||'',email:s.email||'',bassins:Array.isArray(s.bassins)?s.bassins:[],gps:s.gps&&s.gps.lat!=null?s.gps:null};})
      .sort(function(a,b){return a.nom.localeCompare(b.nom,'fr');});
    var hasEnt=!!(r.ent&&r.ent.some(function(x){return'entretien' in x;})),entS={};if(hasEnt)r.ent.forEach(function(x){if(x.entretien)entS[String(x.id)]=1;});else ENTRETIEN_DEF.forEach(function(id){entS[id]=1;});
    var cli=r.cli||[],cint={},scl={},alias={};cli.forEach(function(c){if(c.interne)cint[c.id]=1;});(r.scl||[]).forEach(function(x){scl[x.id]=x.client_id||null;});(r.ali||[]).forEach(function(a){alias[a.lieu]=String(a.site_id);});
    var byId={};sites.forEach(function(s){byId[s.id]=s;s.merged=/^Fusionné →/.test(s.notes);s.client_id=scl[s.id]||null;if(cint[s.client_id])s.interne=true;s.entretien=!!entS[s.id];});var sitesAll=sites;sites=sites.filter(function(s){return!s.merged;});
    var statut={},email={};(r.statut||[]).forEach(function(c){statut[c.id]=c.statut;if(c.email)email[c.id]=c.email;});
    (r.comptes||[]).forEach(function(c){if(c.email==null&&email[c.id])c.email=email[c.id];});
    var suiteFin={};(r.suites||[]).forEach(function(t){if(t.statut!=='annule'&&t.wo_id&&t.date_fin&&!(suiteFin[t.wo_id]>=t.date_fin))suiteFin[t.wo_id]=t.date_fin;});
    self.D={suiteFin:suiteFin,sites:sites,sitesAll:sitesAll,byId:byId,types:T,comptes:r.comptes,ft:r.ft,wo:r.wo,rel:r.rel.map(function(x){x.site_id=String(x.site_id);return x;}).filter(function(x){var s=byId[x.site_id];return!(s?s.interne:isInterne('',x.site_nom));}),gps:r.gps,nPlan:r.plan.length,nPt:r.pt.length,planT:r.plan||[],ptT:r.pt||[],dem:r.dem||[],ftAll:r.ftAll||[],fact:r.fact||[],proj:r.proj||[],sond:r.sond||[],geo:r.geo||[],inv:r.inv||[],flotte:r.flotte||[],cat:r.cat||[],gab:r.gab||[],adj:r.adj||[],statut:statut,today:today,clients:cli,hasClients:!!r.cli,hasEnt:hasEnt,alias:alias};
    /* actifsPunch : comptes (tout rôle) ayant réellement des punchs — un bureau/admin/superadmin n'apparaît
       dans les rapports de paie/punch QUE s'il figure ici (sinon les rapports restent au terrain). */
    var ap={};(r.ft||[]).forEach(function(f){if((f.days||[]).some(function(d){return d&&d.tasks&&d.tasks.length;}))ap[f.uid]=1;});self.D.actifsPunch=ap;
    self.loadedAt=new Date();self.err='';self.softErr=SOFT_ERR.slice();self.monSync(r.prefs);
    /* affichage configurable : null = table absente (migration pas appliquée) → règles en cache ou tout visible */
    self.affPret=Array.isArray(r.aff);if(self.affPret)self.affSet(r.aff);
    /* modules activés / désactivés : null = table absente (migration 2026-11-19 pas appliquée) → état en cache ou tout activé */
    self.modPret=Array.isArray(r.mods);if(self.modPret)self.modSet(r.mods);
    if(!self.state.inspSite){var w=self.D.rel.length?String(self.D.rel[self.D.rel.length-1].site_id):(sites[0]&&sites[0].id);self.state.inspSite=w||null;}
  }).catch(function(e){self.err='Chargement impossible : '+netMsg(e);});
};
Comp.prototype.loadPlan=function(mon){var self=this,a=iso(mon),b=iso(addDays(mon,6));
  return Promise.all([soft('workorders?select=id,client,site,date,heure_debut,heure_fin,ordre,assigne,status,descr,groupe_id&date=gte.'+a+'&date=lte.'+b,[]),soft('plan?select=id,client,addr,date,heure,heure_fin,ordre,emp,descr,type,status&date=gte.'+a+'&date=lte.'+b,[]),
    soft('planning_tasks?select=id,titre,emp,site_nom,date_debut,date_fin,heure_debut,heure_fin,ordre,statut,recurrence,wo_id,plan_id&date_debut=lte.'+b+'&date_fin=gte.'+a,[])]).then(function(r){self.pl[a]={wo:r[0],plan:r[1],pt:r[2]};});};
function rest(method,path,body,pref){return fetch(SB+'/rest/v1/'+path,{method:method,headers:Object.assign({'Content-Type':'application/json',Prefer:pref||'return=representation'},H),body:body?JSON.stringify(body):undefined}).then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error('HTTP '+r.status+' '+t.slice(0,140));});return r.text().then(function(t){return t?JSON.parse(t):[];});});}
function postRows(table,rows){return fetch(SB+'/rest/v1/'+table,{method:'POST',headers:Object.assign({'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=representation'},H),body:JSON.stringify(rows)}).then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error('HTTP '+r.status+' '+t.slice(0,120));});return r.json();});}
/* Fréquences des séries. Mois : même date (mois court → dernier jour) ; « même jour » = ex. 1er lundi (5e → dernier) */
var REC_FREQS=[['hebdo','Chaque semaine'],['bihebdo','Aux 2 semaines'],['mensuel','Chaque mois (même date)'],['mensuel_jour','Chaque mois (même jour, ex. 1er lundi)'],['trimestriel','Aux 3 mois'],['annuel','Chaque année']];
var REC_MOIS={mensuel:1,mensuel_jour:1,trimestriel:3,annuel:12};
function recLibelle(rec,d){if(rec!=='mensuel_jour'||!d)return'';var x=new Date(d+'T12:00:00'),n=Math.ceil(x.getDate()/7),der=new Date(x.getFullYear(),x.getMonth()+1,0,12).getDate();
  return(x.getDate()+7>der?'le dernier ':['le 1er ','le 2e ','le 3e ','le 4e '][n-1])+['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][x.getDay()]+' du mois';}
function recFreqs(ref){return REC_FREQS.map(function(x){return x[0]==='mensuel_jour'&&ref?[x[0],'Chaque mois ('+recLibelle(x[0],ref)+')']:x;});}
function occurrences(f){if(!f.debut)return[];var d0=new Date(f.debut+'T12:00:00');if(f.rec==='aucune')return[d0];var fin=f.fin?new Date(f.fin+'T12:00:00'):null;if(!fin||fin<d0)return[d0];
  var mois=REC_MOIS[f.rec];if(mois){var jm=d0.getDate(),nth=Math.ceil(jm/7),dow=d0.getDay(),om=[];
    for(var m=0;om.length<104;m+=mois){var dm=new Date(d0.getFullYear(),d0.getMonth()+m,1,12),der=new Date(dm.getFullYear(),dm.getMonth()+1,0,12).getDate();
      if(f.rec==='mensuel_jour'){var j1=1+((dow-dm.getDay()+7)%7),jj=j1+7*(nth-1);if(nth>=5||jj>der)jj=j1+7*Math.floor((der-j1)/7);dm.setDate(jj);}else dm.setDate(Math.min(jm,der));
      if(dm>fin)break;if(dm>=d0)om.push(dm);}return om;}
  var step=f.rec==='bihebdo'?2:1,days=Object.keys(f.jours).filter(function(k){return f.jours[k];}).map(Number);if(!days.length)days=[d0.getDay()];var out=[],m0=mondayOf(d0);
  for(var d=new Date(d0);d<=fin&&out.length<104;d.setDate(d.getDate()+1)){var w=Math.round((mondayOf(d)-m0)/604800000);if(w%step)continue;if(days.indexOf(d.getDay())>=0)out.push(new Date(d));}return out;}
Comp.prototype.openDlg=function(p){var f=Object.assign({type:'Bon de travail',site:'',tech:'',debut:iso(new Date()),heure:'07:00',rec:'aucune',jours:{},fin:''},p||{});this.setState({dlg:true,f:f,busy:false});};
Comp.prototype.createSeries=function(){var self=this,D=this.D,f=this.state.f;if(this.state.busy)return;var occ=occurrences(f);
  if(!f.site||!D.byId[f.site]){this.flash('Choisissez un site');return;}if(!occ.length){this.flash('Choisissez une première date');return;}
  var site=D.byId[f.site],tech=f.tech||'',names={};D.comptes.forEach(function(c){names[c.id]=(c.prenom+' '+c.nom).trim();});
  var dates=occ.map(iso),first=dates[0],last=dates[dates.length-1],now=new Date().toISOString(),gid=occ.length>1?('s'+Date.now().toString(36)):null,tb,sel,dateKey,mkRow;
  var slug=function(d){return[f.type[0],site.id,tech||'x',d.replace(/-/g,''),(f.heure||'').replace(':','')].join('-');};
  if(f.type==='Bon de travail'){tb='workorders';sel='select=date,assigne&client=eq.'+encodeURIComponent(site.nom)+'&date=gte.'+first+'&date=lte.'+last;dateKey='date';
    mkRow=function(d){return{id:'adm-'+slug(d),client:site.nom,site:site.addr||'',type:'entretien',priorite:'normal',status:'ouvert',date:d,assigne:tech,descr:'',notes:'',tasks:[],files:[],created_at:now,updated_at:now,created_by:self.user.id,req_bassin:false,req_photo:false,req_notes:false,groupe_id:gid};};}
  else if(f.type==='Créneau'){tb='plan';sel='select=date,emp&site_id=eq.'+encodeURIComponent(site.id)+'&date=gte.'+first+'&date=lte.'+last;dateKey='date';
    mkRow=function(d){return{id:'adm-'+slug(d),date:d,heure:f.heure||'',emp:tech,client:site.nom,addr:site.addr||'',site_id:site.id,type:'',descr:'',notes:'',status:'assigned',updated_at:now};};}
  else{tb='planning_tasks';sel='select=date_debut,emp&site_id=eq.'+encodeURIComponent(site.id)+'&date_debut=gte.'+first+'&date_debut=lte.'+last;dateKey='date_debut';
    mkRow=function(d){return{id:'adm-'+slug(d),titre:site.nom,descr:'',emp:tech,emp_nom:tech?(names[tech]||''):'',site_id:site.id,site_nom:site.nom,date_debut:d,date_fin:d,heure_debut:f.heure||'',heure_fin:'',statut:'assigne',recurrence:gid?{serie:gid,freq:f.rec,fin:f.fin||null}:null,created_by:self.user.id,created_at:now,updated_at:now};};}
  this.setState({busy:true});
  get(tb+'?'+sel).then(function(ex){var have={};ex.forEach(function(x){var e=String(x.assigne!=null?x.assigne:x.emp||'');have[x[dateKey]+'|'+e]=1;});
    var todo=dates.filter(function(d){return!have[d+'|'+tech];}),skipped=dates.length-todo.length;
    if(!todo.length){self.setState({busy:false});self.flash('Rien à créer — ces dates existent déjà ('+skipped+')');return;}
    return postRows(tb,todo.map(mkRow)).then(function(ins){var msg=ins.length+' créé'+(ins.length>1?'s':'')+(skipped?' · '+skipped+' déjà existant'+(skipped>1?'s':'')+' ignoré'+(skipped>1?'s':''):'');
      self.pl={};self._pl={};self.setState({dlg:false,busy:false});self.flash(msg);return self.load().then(function(){self.update();});});
  }).catch(function(e){self.setState({busy:false});self.flash('Échec — rien n’a été modifié : '+e.message);});};
Comp.prototype.reloadAll=function(){var self=this;this.glob=undefined;this.pl={};this._pl={};this.ftw={};this.rng={};return this.load().then(function(){self.update();});};
Comp.prototype.openEdit=function(m){var self=this,TB={wo:'workorders',plan:'plan',pt:'planning_tasks'}[m.kind];this.setState({ed:{loading:true,kind:m.kind,id:m.id,confirm:0}});
  get(TB+'?id=eq.'+encodeURIComponent(m.id)+'&select=*').then(function(r){var x=r[0];if(!x){self.setState({ed:null});self.flash('Élément introuvable');return;}
    var e={kind:m.kind,id:m.id,tb:TB,loading:false,confirm:0,busy:false,serieN:0},em=function(v){var s=String(v||'');return{t:s.split(/,\s*/)[0]||'',m:s.indexOf(',')>=0};},t;
    if(m.kind==='wo'){t=em(x.assigne);e.date=x.date;e.tech=t.t;e.multi=t.m;e.statut=x.status==='termine'?'termine':x.status==='en_cours'?'en_cours':'ouvert';e.heure='';e.titre=x.client;e.serie=x.groupe_id||'';e.label='Bon de travail';}
    else if(m.kind==='plan'){t=em(x.emp);e.date=x.date;e.tech=t.t;e.multi=t.m;e.statut=x.status==='termine'?'termine':'ouvert';e.heure=x.heure||'';e.titre=x.client;e.serie='';e.label='Créneau';}
    else{t=em(x.emp);e.date=x.date_debut;e.tech=t.t;e.multi=t.m;e.statut=x.statut==='termine'?'termine':'ouvert';e.heure=x.heure_debut||'';e.titre=x.site_nom||x.titre;e.serie=(x.recurrence&&x.recurrence.serie)||'';e.multiJour=!!(x.date_fin&&x.date_fin!==x.date_debut);e.label='Tâche';}
    self.setState({ed:e});}).catch(function(err){self.setState({ed:null});self.flash('Erreur : '+err.message);});};
Comp.prototype.saveEdit=function(){var self=this,e=this.state.ed,D=this.D;if(!e||e.busy)return;var now=new Date().toISOString(),b,nm={};D.comptes.forEach(function(c){nm[c.id]=(c.prenom+' '+c.nom).trim();});
  if(!e.date){this.flash('Choisissez une date');return;}
  if(e.kind==='wo'){b={date:e.date,status:e.statut,updated_at:now};if(!e.multi)b.assigne=e.tech;}
  else if(e.kind==='plan'){b={date:e.date,heure:e.heure,status:e.statut==='termine'?'termine':'assigned',updated_at:now};if(!e.multi)b.emp=e.tech;}
  else{b={heure_debut:e.heure,statut:e.statut==='termine'?'termine':'assigne',updated_at:now};if(!e.multiJour){b.date_debut=e.date;b.date_fin=e.date;}if(!e.multi){b.emp=e.tech;b.emp_nom=e.tech?(nm[e.tech]||''):'';}}
  this.setState({ed:Object.assign({},e,{busy:true})});
  rest('PATCH',e.tb+'?id=eq.'+encodeURIComponent(e.id),b).then(function(rows){if(!rows.length)throw new Error('élément introuvable');self.setState({ed:null});self.flash('Modification enregistrée');return self.reloadAll();})
   .catch(function(err){self.setState({ed:Object.assign({},e,{busy:false})});self.flash('Échec — rien n’a été modifié : '+err.message);});};
Comp.prototype.serieFilter=function(e){var td=iso(new Date());return e.kind==='wo'?('workorders?groupe_id=eq.'+encodeURIComponent(e.serie)+'&status=eq.ouvert&date=gte.'+td):('planning_tasks?recurrence->>serie=eq.'+encodeURIComponent(e.serie)+'&statut=eq.assigne&date_debut=gte.'+td);};
Comp.prototype.askDel=function(level){var self=this,e=this.state.ed;if(level===2){get(this.serieFilter(e)+'&select=id').then(function(r){self.setState({ed:Object.assign({},self.state.ed,{confirm:2,serieN:r.length})});}).catch(function(err){self.flash('Erreur : '+err.message);});}else this.setState({ed:Object.assign({},e,{confirm:level})});};
Comp.prototype.doDel=function(level){var self=this,e=this.state.ed;if(!e||e.busy)return;this.setState({ed:Object.assign({},e,{busy:true})});
  var path=level===2?this.serieFilter(e):(e.tb+'?id=eq.'+encodeURIComponent(e.id));
  rest('DELETE',path).then(function(rows){self.setState({ed:null});self.flash(rows.length+' supprimé'+(rows.length>1?'s':'')+' — une copie est conservée');return self.reloadAll();})
   .catch(function(err){self.setState({ed:Object.assign({},e,{busy:false})});self.flash('Échec — rien n’a été supprimé : '+err.message);});};
Comp.prototype.openSiteEdit=function(id){this.openSiteFiche(id);};
Comp.prototype.saveSite=function(){var self=this,e=this.state.sed;if(!e||e.busy)return;if(!String(e.nom||'').trim()){this.flash('Le nom ne peut pas être vide');return;}var now=new Date().toISOString();this.setState({sed:Object.assign({},e,{busy:true})});
  rest('PATCH','sites?id=eq.'+encodeURIComponent(e.id),{nom:String(e.nom).trim(),addr:String(e.addr||'').trim(),updated_at:now}).then(function(){return rest('POST','contrats',{site_id:e.id,type_code:e.type,code:e.code||null,actif:true,updated_at:now},'resolution=merge-duplicates,return=minimal');})
   .then(function(){self.setState({sed:null});self.flash('Site enregistré');return self.reloadAll();}).catch(function(err){self.setState({sed:Object.assign({},e,{busy:false})});self.flash('Échec — rien n’a été modifié : '+err.message);});};
Comp.prototype.siteAction=function(id,mode,canonId){var self=this,D=this.D,s=D.byId[id],c=canonId&&D.byId[canonId],now=new Date().toISOString(),d=iso(new Date()),orig=String(s.notes||'').replace(/Ajouté automatiquement depuis un punch\.?\s*/i,'').trim(),notes,p;
  if(mode==='merge'&&c&&D.hasClients){p=rpc('site_fusionner',{p_src:id,p_dst:c.id,p_par:this.user.id,p_installation:null});}
  else if(mode==='merge'&&c){notes=('Fusionné → '+c.nom+' ['+c.id+'] le '+d+'. '+orig).trim();
    p=rest('PATCH','sites?id=eq.'+encodeURIComponent(id),{notes:notes,updated_at:now})
     .then(function(){return rest('PATCH','planning_tasks?site_id=eq.'+encodeURIComponent(id),{site_id:c.id,site_nom:c.nom,updated_at:now});})
     .then(function(){return rest('PATCH','plan?site_id=eq.'+encodeURIComponent(id),{site_id:c.id,updated_at:now});})
     .then(function(){return rest('POST','contrats',{site_id:id,type_code:c.type,code:c.contrat||null,actif:true,updated_at:now},'resolution=merge-duplicates,return=minimal');});}
  else{notes=('Site validé le '+d+'. '+orig).trim();p=rest('PATCH','sites?id=eq.'+encodeURIComponent(id),{notes:notes,updated_at:now});}
  p.then(function(){self.flash(mode==='merge'?'Fusionné dans « '+c.nom+' » — l’historique des punchs est conservé':'Site validé');return self.reloadAll();}).catch(function(err){self.flash('Échec — rien n’a été modifié : '+err.message);});};
Comp.prototype.loadSond=function(slug){var self=this;
  fetch(SB+'/rest/v1/rpc/sondage_stats',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({p_slug:slug,p_cle:this.state.sondKey||null})})
   .then(function(r){if(!r.ok)throw new Error('cle');return r.json();}).then(function(rows){if(!Array.isArray(rows))throw new Error('cle');self.sd[slug]=rows;self.update();})
   .catch(function(){delete self._sd[slug];self.sondRefus();});};
Comp.prototype.geoData=function(){var D=this.D,g={},techs={},today=D.today;
  D.geo.forEach(function(x){if(x.lat==null||x.lng==null||(x.acc!=null&&Number(x.acc)>500))return;
    if(x.site_id){(g[x.site_id]=g[x.site_id]||[]).push(x);}
    if(x.date===today&&!techs[x.emp])techs[x.emp]=x;});
  var sites=[];Object.keys(g).forEach(function(id){var s=D.byId[id];if(!s||s.merged)return;var rows=g[id].slice(0,15),la=0,ln=0;rows.forEach(function(r){la+=Number(r.lat);ln+=Number(r.lng);});
    sites.push({id:id,nom:s.nom,type:s.type,lat:la/rows.length,lng:ln/rows.length,n:g[id].length,last:g[id][0].date});});
  return{sites:sites,techs:techs};};
Comp.prototype.syncMap=function(){var self=this;
  try{
  if(this.state.mod!=='carte'||this.state.carteView!=='geo'||!this.D)return;
  var slot=document.getElementById('mapSlot');
  if(!slot){console.error('[carte] #mapSlot introuvable dans le DOM — le gabarit n’a pas rendu ce bloc.');return;}
  if(!window.L){
    var reason='Bibliothèque de carte (Leaflet, intégrée au fichier) non initialisée — voir la console.';
    slot.innerHTML='<div style="padding:16px;font-size:13px;color:var(--color-text)">'+reason+'</div>';console.error('[carte] window.L absent —',reason);return;
  }
  if(!this._mapHost){this._mapHost=document.createElement('div');this._mapHost.setAttribute('data-keep','1');this._mapHost.style.cssText='height:100%;width:100%';}
  if(this._mapHost.parentNode!==slot){slot.appendChild(this._mapHost);}
  if(!this._map){this._map=L.map(this._mapHost,{zoomControl:true,attributionControl:true}).setView([46.82,-71.25],10);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(this._map);this._layer=L.layerGroup().addTo(this._map);this._fitted=false;}
  var st=this.state,G=this.carteGeo(),names={};this.D.comptes.forEach(function(c){names[c.id]=(c.prenom+' '+c.nom).trim();});
  var tour=Array.isArray(this._tour)?this._tour:[];
  /* ne redessine que si quelque chose a changé (sinon une bulle ouverte se refermait à chaque relecture) */
  var routes=st.cartePlan?this.plannedRoutes(st.cartePlanDate||this.D.today):null;
  var key=JSON.stringify([st.cartePlan,st.cartePlanDate,routes&&routes.map(function(r){return r.stops.length;}).join(),st.carteSites,st.carteTechs,st.cartePrec,st.carteAcc,st.carteType,st.carteQ,st.carteTour,G.sites.map(function(x){return x.id+x.lat+x.lng;}).join(),Object.keys(G.techs).join(),tour.length,this.loadedAt&&+this.loadedAt]);
  if(!this._map._saClick){this._map._saClick=true;this._map.on('click',function(e){var fx=self.state.carteFix;if(fx)self.setSiteGps(fx,e.latlng.lat,e.latlng.lng,'corrigée sur la carte');});}
  this._mapHost.style.cursor=st.carteFix?'crosshair':'';
  if(key===this._mapKey&&!this._mapDirty){setTimeout(function(){self._map.invalidateSize();},60);return;}this._mapKey=key;this._mapDirty=false;
  this._layer.clearLayers();var pts=[],E=function(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
  if(st.carteSites!==false)G.sites.forEach(function(s){var fiche=s.src==='fiche';
    var pop='<b>'+E(s.nom)+'</b><br>'+E(self.T(s.type).court)+(s.addr?'<br>'+E(s.addr):'')+'<br>'+(fiche?'Position de la fiche du site':'Estimée d’après '+Math.min(20,s.n)+' punch(s) précis (± '+s.prec+' m)')
      +'<div style="display:flex;flex-direction:column;gap:4px;margin-top:6px"><a href="#" onclick="window.__admin.openSiteFiche(\''+s.id+'\');return false">Ouvrir la fiche du site</a>'
      +(fiche?'':'<a href="#" onclick="window.__admin.setSiteGps(\''+s.id+'\','+s.lat+','+s.lng+',\'estimation des punchs\');return false">Garder cette position dans la fiche</a>')
      +'<a href="#" onclick="window.__admin.setState({carteFix:\''+s.id+'\'});window.__admin._map.closePopup();return false">Corriger : cliquer l’endroit exact sur la carte</a></div>';
    if(!fiche&&st.cartePrec!==false&&s.prec)L.circle([s.lat,s.lng],{radius:Math.min(s.prec,400),color:'#5b86b0',weight:1,fillOpacity:.08,interactive:false}).addTo(self._layer);
    var m=fiche?L.marker([s.lat,s.lng],{icon:L.divIcon({className:'',html:'<div style="width:14px;height:14px;background:#004987;border:2px solid #fff;box-shadow:0 0 0 1px #004987"></div>',iconSize:[14,14],iconAnchor:[7,7]})})
      :L.circleMarker([s.lat,s.lng],{radius:7,color:'#1d2d3d',weight:2,fillColor:'#94bce3',fillOpacity:.95});
    m.bindPopup(pop).addTo(self._layer);pts.push([s.lat,s.lng]);});
  if(st.carteTechs!==false)Object.keys(G.techs).forEach(function(e){var t=G.techs[e];var m=L.circleMarker([Number(t.lat),Number(t.lng)],{radius:11,color:'#000',weight:3,fillColor:'#1d2d3d',fillOpacity:1}).bindPopup('<b>'+E(names[e]||e)+'</b><br>Punch à '+E(t.heure)+'<br>'+E(t.lieu||'')+(t.acc!=null?'<br>Précision ± '+Math.round(t.acc)+' m':''));m.addTo(self._layer);pts.push([Number(t.lat),Number(t.lng)]);});
  if(routes){var allR=[];routes.forEach(function(r){var lls=r.stops.filter(function(s){return s.lat!=null;}).map(function(s){return[s.lat,s.lng];});if(lls.length>1)L.polyline(lls,{color:r.col,weight:4,opacity:.75}).addTo(self._layer);
      var k=0;r.stops.forEach(function(s){if(s.lat==null)return;k++;L.marker([s.lat,s.lng],{icon:L.divIcon({className:'',html:'<div style="width:24px;height:24px;border-radius:50%;background:'+r.col+';color:#fff;font:700 12px/24px Arial;text-align:center;border:2px solid #fff">'+k+'</div>',iconSize:[24,24],iconAnchor:[12,12]})})
        .bindPopup('<b>'+k+'. '+E(s.nom)+'</b><br>'+E(r.nom)+' · '+(s.h||'sans heure')).addTo(self._layer);allR.push([s.lat,s.lng]);});});if(allR.length&&!this._fittedPlan){pts=allR;this._fitted=false;this._fittedPlan=true;}}
  if(tour.length){var lls=tour.map(function(p){return[Number(p.lat),Number(p.lng)];});L.polyline(lls,{color:'#c0392b',weight:3,dashArray:'6 6'}).addTo(this._layer);
    tour.forEach(function(p,i){var bad=p.acc!=null&&Number(p.acc)>Number(st.carteAcc||100);L.marker([Number(p.lat),Number(p.lng)],{icon:L.divIcon({className:'',html:'<div style="width:22px;height:22px;border-radius:50%;background:'+(bad?'#999':'#c0392b')+';color:#fff;font:700 12px/22px Arial;text-align:center;border:2px solid #fff">'+(i+1)+'</div>',iconSize:[22,22],iconAnchor:[11,11]})})
      .bindPopup('<b>'+(i+1)+'. '+E(p.heure)+'</b><br>'+E(p.lieu||'')+(p.acc!=null?'<br>Précision ± '+Math.round(p.acc)+' m'+(bad?' (imprécis)':''):'')).addTo(self._layer);});pts=lls.concat(tour.length?[]:pts);if(!this._fitted){this._fitted=false;}}
  setTimeout(function(){self._map.invalidateSize();if(!self._fitted&&pts.length){self._map.fitBounds(pts,{padding:[40,40],maxZoom:15});self._fitted=true;}},60);
  }catch(e){console.error('[carte] erreur de rendu :',e);var s2=document.getElementById('mapSlot');if(s2)s2.innerHTML='<div style="padding:16px;font-size:13px">Erreur d’affichage de la carte : '+e.message+'</div>';}};
Comp.prototype.writeFT=function(uid,week,fn,tries){var self=this,id=uid+'_'+week;tries=tries||0;
  return get('feuilles_temps?id=eq.'+encodeURIComponent(id)+'&select=*').then(function(r){var row=r[0];if(!row)throw new Error('feuille introuvable');var nd=fn(JSON.parse(JSON.stringify(row.days)));
    var tot=0;nd.forEach(function(d){(d.tasks||[]).forEach(function(t){tot+=Number(t.hrs)||0;});});var now=new Date().toISOString();
    return fetch(SB+'/rest/v1/feuilles_temps?id=eq.'+encodeURIComponent(id)+'&updated_at='+(row.updated_at==null?'is.null':'eq.'+encodeURIComponent(row.updated_at)),{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=representation'},H),body:JSON.stringify({days:nd,total_h:tot,updated_at:now})})
     .then(function(res){if(!res.ok)throw new Error('HTTP '+res.status);return res.json();})
     .then(function(rows){if(rows.length)return rows[0];if(tries>=5)throw new Error('conflit, réessayez');return self.writeFT(uid,week,fn,tries+1);});});};
/* Même protocole que SA Platform (v64) : un punch touché à la main reçoit une identité stable (k, k0 = signature
   d'origine) et l'heure de la modification (mod). Sans mod, la fusion d'index.html garde la version « la plus complète »
   — le téléphone de l'employé pouvait donc annuler une correction ou une validation faite ici. */
function marquerModif(t){if(!t.k){t.k0=(t.start||'')+'|'+(t.lieu||'');t.k=Date.now().toString(36)+Math.random().toString(36).slice(2,6);}t.mod=Date.now();return t;}
Comp.prototype.openDemPhoto=function(id){var w=window.open('','_blank');if(w)w.document.write('<p style="font:16px sans-serif">Chargement de la photo…</p>');
  get('demandes?id=eq.'+encodeURIComponent(id)+'&select=photo').then(function(r){var ph=r[0]&&r[0].photo;if(!ph)throw new Error('photo introuvable');if(w){w.document.open();w.document.write('<title>Photo de la demande</title><body style="margin:0;background:#111"><img src="'+ph+'" style="max-width:100%;display:block;margin:auto"></body>');w.document.close();}})
   .catch(function(e){if(w)w.close();this.flash('Photo : '+netMsg(e));}.bind(this));};
Comp.prototype.findTask=function(days,dayIdx,start,lieu){return((days[dayIdx]||{}).tasks||[]).filter(function(t){return t.start===start&&t.lieu===lieu;})[0];};
Comp.prototype.validerPunch=function(p){var self=this;this.flash('Validation…');
  this.writeFT(p.uid,p.week,function(days){var t=self.findTask(days,p.dayIdx,p._start,p._lieu);if(!t)throw new Error('punch introuvable — la feuille a changé');marquerModif(t);{if(t.pendingReason==='correction_employe')histBureau(t,self.user.id,'validation',null,'');t.pendingValidation=false;t.autoClosed=false;t.validatedBy=self.user.id;t.validatedAt=new Date().toISOString();}return days;})
   .then(function(){self.flash('Punch validé');return self.reloadAll();}).catch(function(e){self.flash('Échec — rien n’a été modifié : '+e.message);});};
Comp.prototype.openFix=function(p){this.setState({fx:Object.assign({},p,{lieu2:p._lieu,entree2:p._start,sortie2:p.sortie==='—'?'':p.sortie})});};
var HM=/^([01]\d|2[0-3]):[0-5]\d$/;
Comp.prototype.saveFix=function(){var self=this,f=this.state.fx;if(!f)return;
  var lieu2=String(f.lieu2||'').trim(),e2=String(f.entree2||'').trim(),s2=String(f.sortie2||'').trim();
  if(!lieu2){this.flash('Le lieu ne peut pas être vide');return;}if(!HM.test(e2)){this.flash('Heure d’entrée invalide (HH:MM)');return;}if(s2&&!HM.test(s2)){this.flash('Heure de sortie invalide (HH:MM)');return;}
  this.writeFT(f.uid,f.week,function(days){var t=self.findTask(days,f.dayIdx,f._start,f._lieu);if(!t)throw new Error('punch introuvable — la feuille a changé');marquerModif(t);var av=avantDe(t);
    t.lieu=lieu2;t.start=e2;if(s2){t.end=s2;t.active=false;}if(t.end&&!t.active)t.hrs=hrsFrom(t.start,t.end);t.pendingValidation=false;t.autoClosed=false;t.correctedBy=self.user.id;t.correctedAt=new Date().toISOString();histBureau(t,self.user.id,'modif',av,'');return days;})
   .then(function(){self.setState({fx:null});self.flash('Punch corrigé');return self.reloadAll();}).catch(function(e){self.flash('Échec — rien n’a été modifié : '+e.message);});};
function hrsFrom(s,e){var sp=String(s).split(':'),ep=String(e).split(':'),sm=+sp[0]*60+ +sp[1],em=+ep[0]*60+ +ep[1];if(em<sm)em+=1440;return Math.max(0,(em-sm)/60);}
Comp.prototype.cycleStatut=function(b){var ORD=['À facturer','Facturé','Payé'],cur=b.statut,i=ORD.indexOf(cur),nx=ORD[(i+1)%ORD.length]||ORD[0];
  if(cur==='—'||!ORD.includes(cur))nx='À facturer';var self=this;
  rest('PATCH','facturation?id=eq.'+encodeURIComponent(b.id),{statut_facturation:nx,updated_at:new Date().toISOString()})
   .then(function(){self.flash('Statut → '+nx);return self.reloadAll();}).catch(function(e){self.flash('Échec — rien n’a été modifié : '+e.message);});};
/* AUCUN PRIX dans les apps (directive de la direction, 2026-11-19) : l'export garde le suivi des dossiers, sans montant. */
Comp.prototype.exportFact=function(rows){var head=['ID projet','Client','Ville','Date','ODT','PO','Statut','Technicien'];
  var data=[head.map(function(h){return{v:h,s:1};})].concat(rows.map(function(r){return[r._idp,r.client,r._ville,r.date,r.odt==='—'?'':r.odt,r.po||'',r.statut==='—'?'':r.statut,r._tech||''];}));
  data.push([{v:'Total · '+rows.length+' dossier(s)',s:2}]);
  saveBlob(xlsxBlob([{name:'Facturation',widths:[12,30,16,12,12,12,14,18],rows:data}]),'SoucyAquatik_Facturation_'+iso(new Date())+'.xlsx');this.flash('Fichier Excel téléchargé');};
/* Paramètres de bassin : texte d'une valeur (libellé pour un paramètre à choix, ex. écumoire) et unité affichée */
function vTxt(f,v){var I=window.SAInsp;return I&&I.estChoix(f)?(I.choixTxt(f,v)||'—'):fr(v,f.step);}
function uTxt(f){var I=window.SAInsp;return I&&I.estChoix(f)?'':(f.unit||'');}
function zTxt(f){var I=window.SAInsp;return I?I.zoneTxt(f):fr(f.lo,f.step)+' – '+fr(f.hi,f.step);}
Comp.prototype.T=function(code){return this.D.types[code]||this.D.types.GEN||{label:'Bassin',court:'Bassin',norme:'',fields:[]};};
Comp.prototype.outOf=function(rel){var T=this.T(rel.type_code),o=[];(T.fields||[]).forEach(function(f){var v=rel.vals&&rel.vals[f.key];if(v!=null&&rel.touched&&rel.touched[f.key]&&(v<f.lo||v>f.hi))o.push({f:f,v:v});});return o;};
Comp.prototype.latest=function(){var m={};this.D.rel.forEach(function(r){m[r.site_id]=r;});return m;};

/* ═════════════ Fichier Excel (.xlsx) sans dépendance ═════════════
   Un .xlsx est un zip de fichiers XML : on l'écrit directement (zip « stocké », sans compression).
   Aucune bibliothèque externe à charger — rien qu'un bloqueur ou un CDN en panne puisse empêcher. */
var CRC_T=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u){var c=0xFFFFFFFF;for(var i=0;i<u.length;i++)c=CRC_T[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function zipStore(files,type){var enc=new TextEncoder(),parts=[],central=[],off=0;
  files.forEach(function(f){var nm=enc.encode(f.name),d=typeof f.x==="string"?enc.encode(f.x):f.x,crc=crc32(d);
    var h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer),nm,d);
    var c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length;});
  var csz=central.reduce(function(s,a){return s+a.length;},0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csz,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(central,[new Uint8Array(e.buffer)]),{type:type});}
function xmlEsc(s){return String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[<>&"]/g,function(c){return{'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];});}
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
/* sheets : [{name, widths:[..], rows:[[cellule…]…], freeze, merge:['A1:K1'], heights:{1:43.5}, logo}] ; cellule = texte, nombre, ou {v, s, f, a}
   s : 1 en-tête, 2 gras, 3 nombre 0,00, 4 total (gras, 0,00, fond), 5 titre — ou un style nommé de XLS.ix (gabarit de la paie)
   f : formule (sans « = »), v = valeur affichée avant recalcul ; a : plage d'une formule dynamique (« M5:M9 », débordement Excel 365)
   freeze : nombre de lignes figées en haut ; logo : logo Soucy Aquatik en A1 (window.SA_LOGO) */
var XLS=(function(){var NUM='<numFmt numFmtId="164" formatCode="0.00"/><numFmt numFmtId="165" formatCode="0.0%"/><numFmt numFmtId="166" formatCode="0.00;\\-0.00;\\-"/>',
  F=function(o){return'<font>'+(o.b?'<b/>':'')+(o.i?'<i/>':'')+'<sz val="'+(o.sz||11)+'"/>'+(o.c?'<color rgb="FF'+o.c+'"/>':'')+'<name val="Calibri"/></font>';},
  fonts=[F({}),F({b:1}),F({b:1,c:'FFFFFF'}),F({b:1,sz:14,c:'0B2E52'}),
    F({i:1,c:'595959'}),F({c:'0000FF'}),F({b:1,i:1}),F({b:1,c:'0000FF'}),F({i:1,c:'000000'}),F({b:1,c:'004987'}),F({b:1,sz:18,c:'004987'})],
  P=function(c){return'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/></patternFill></fill>';},
  fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',P('1A5C9A'),P('E8F2FB'),P('004987'),P('D6E6F5'),P('F2F2F2'),P('FFFFFF'),P('EAF1F8')],
  L=function(st,c){return st?' style="'+st+'"><color '+(c?'rgb="FF'+c+'"':'indexed="64"')+'/></':'/><';},
  B=function(t,b,lr){return'<border>'+(lr?'<left style="thin"><color indexed="64"/></left><right style="thin"><color indexed="64"/></right>':'<left/><right/>')+'<top'+(t?L(t[0],t[1])+'top>':'/>')+'<bottom'+(b?L(b[0],b[1])+'bottom>':'/>')+'<diagonal/></border>';},
  G='D9D9D9',U='1A5C9A',
  borders=['<border/>',B(0,['thin',G]),B(['thin',G],['thin',G]),B(['thin',G],0),B(['medium',U],0),B(['thin','A6A6A6'],['medium',U]),B(['double',U],0),B(0,['thin',U]),B(['thin'],['thin'],1)],
  xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>','<xf numFmtId="0" fontId="2" fillId="2" borderId="0" applyFont="1" applyFill="1"/>','<xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1"/>','<xf numFmtId="164" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/>','<xf numFmtId="164" fontId="1" fillId="3" borderId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>','<xf numFmtId="0" fontId="3" fillId="0" borderId="0" applyFont="1"/>'],ix={};
  function xf(n,num,font,fill,border,al){ix[n]=xfs.length;xfs.push('<xf numFmtId="'+num+'" fontId="'+font+'" fillId="'+fill+'" borderId="'+border+'" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"'+(al?' applyAlignment="1"><alignment '+al+'/></xf>':'/>'));}
  var C='horizontal="center" vertical="center"';
  // gabarit « Feuilles de temps » (Charles, 2026-10-26) : bleu Soucy Aquatik 004987, saisies modifiables en bleu 0000FF
  xf('titre',0,10,0,0,'horizontal="left" vertical="center" indent="7"');xf('titreC',0,10,0,0,C);xf('note',0,4,0,0);xf('sect',0,9,0,0);
  xf('th',0,2,4,0);xf('thW',0,2,4,0,'wrapText="1"');xf('gras',0,1,0,0);xf('num',164,0,0,0);xf('int',1,0,0,0);xf('txt',49,0,0,0);xf('pct',165,0,0,0);xf('n0',166,0,0,0);
  xf('tot',0,1,3,0);xf('totI',1,1,3,0);xf('totN',164,1,3,0);xf('totP',165,1,3,0);xf('hpT',0,1,3,7);xf('hpTN',166,1,3,7);xf('hpTP',165,1,3,7);
  xf('jourH',49,9,5,4);xf('stA',49,6,6,5);xf('st',0,6,6,5);xf('stH',164,6,6,5);xf('stI',1,6,6,5);
  xf('kA',0,1,0,8,C);xf('kH',164,7,3,8,C);xf('kI',1,1,0,8,C);xf('k',0,0,0,8,C);xf('kHb',164,5,0,8,C);xf('kG',0,4,0,8,C);xf('kS',164,8,0,8,C);xf('kE',166,8,0,8,C);
  [7,8].forEach(function(fl,bi){[0,4,6].forEach(function(bd,ei){xf('j'+bi+ei+'t',0,0,fl,bd);xf('j'+bi+ei+'n',164,0,fl,bd);xf('j'+bi+ei+'b',0,1,fl,bd);});});
  [1,2,3].forEach(function(bd,i){xf('pA'+i,0,0,0,bd);xf('pB'+i,0,5,0,bd);});
  var cnt=function(t,a){return'<'+t+' count="'+a.length+'">'+a.join('')+'</'+t+'>';};
  return{ix:ix,xml:'<numFmts count="3">'+NUM+'</numFmts>'+cnt('fonts',fonts)+cnt('fills',fills)+cnt('borders',borders)+'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+cnt('cellXfs',xfs)};})();
/* Noms de feuilles valides pour Excel (31 caractères, sans []:*?/\, sans doublon) — à calculer AVANT d'écrire des formules qui les citent. */
function xlSheetNames(list){var seen={};return list.map(function(n,i){var nm=String(n||('Feuille '+(i+1))).replace(/[\[\]:*?\/\\]/g,' ').trim().slice(0,31)||'Feuille',b=nm,k=2;
  while(seen[nm.toLowerCase()])nm=b.slice(0,27)+' ('+(k++)+')';seen[nm.toLowerCase()]=1;return nm;});}
function xlQ(n){return"'"+String(n).replace(/'/g,"''")+"'";}
function xlsxBlob(sheets){var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/',R=NS+'officeDocument/2006/relationships';
  var nms=xlSheetNames(sheets.map(function(s){return s.name;})),sh=sheets.map(function(s,i){return{nm:nms[i],s:s};});
  var logo=null;if(sheets.some(function(s){return s.logo;})&&typeof window!=='undefined'&&/^data:image\/png;base64,/.test(window.SA_LOGO||'')){try{var b64=atob(window.SA_LOGO.split(',')[1]);logo=new Uint8Array(b64.length);for(var q=0;q<b64.length;q++)logo[q]=b64.charCodeAt(q);}catch(e){logo=null;}}
  var anyF=false,anyDyn=false,dr=[];
  var ws=sh.map(function(o,i){var s=o.s,H=s.heights||{},n=Math.max((s.rows||[]).length,Object.keys(H).reduce(function(m,k){return Math.max(m,+k);},0)),out='';
    for(var ri=0;ri<n;ri++){var r=(s.rows||[])[ri]||[],cells='';
      for(var ci=0;ci<r.length;ci++){var c=r[ci];if(c==null||c==='')continue;var v=c,st=0,fo=null,ar=null;if(typeof c==='object'){v=c.v;st=c.s||0;fo=c.f||null;ar=c.a||null;}
        var ref=colName(ci)+(ri+1);
        if(fo){anyF=true;if(ar)anyDyn=true;var isN=typeof v==='number'&&isFinite(v);
          cells+='<c r="'+ref+'" s="'+st+'"'+(isN||v==null?'':' t="str"')+(ar?' cm="1"':'')+'><f'+(ar?' t="array" ref="'+ar+'"':'')+'>'+xmlEsc(fo)+'</f>'+(v==null||v===''?'':'<v>'+(isN?v:xmlEsc(v))+'</v>')+'</c>';continue;}
        if(v==null||v===''){if(st)cells+='<c r="'+ref+'" s="'+st+'"/>';continue;}
        cells+=typeof v==='number'&&isFinite(v)?'<c r="'+ref+'" s="'+st+'"><v>'+v+'</v></c>':'<c r="'+ref+'" s="'+st+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEsc(v)+'</t></is></c>';}
      if(cells||H[ri+1])out+='<row r="'+(ri+1)+'"'+(H[ri+1]?' ht="'+H[ri+1]+'" customHeight="1"':'')+'>'+cells+'</row>';}
    var cols=(s.widths||[]).length?'<cols>'+s.widths.map(function(w,wi){return'<col min="'+(wi+1)+'" max="'+(wi+1)+'" width="'+w+'" customWidth="1"/>';}).join('')+'</cols>':'';
    var fz=s.freeze?'<sheetViews><sheetView workbookViewId="0"><pane ySplit="'+s.freeze+'" topLeftCell="A'+(s.freeze+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(s.freeze+1)+'" sqref="A'+(s.freeze+1)+'"/></sheetView></sheetViews>':'';
    var mg=(s.merge||[]).length?'<mergeCells count="'+s.merge.length+'">'+s.merge.map(function(m){return'<mergeCell ref="'+m+'"/>';}).join('')+'</mergeCells>':'';
    var hasLogo=!!(logo&&s.logo);if(hasLogo)dr.push(i+1);
    return{name:'xl/worksheets/sheet'+(i+1)+'.xml',x:X+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'">'+(s.paysage?'<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>':'')+fz+cols+'<sheetData>'+out+'</sheetData>'+mg+'<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'+(s.paysage?'<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>':'')+(hasLogo?'<drawing r:id="rId1"/>':'')+'</worksheet>'};});
  var CT='application/vnd.openxmlformats-officedocument.';
  var f=[{name:'[Content_Types].xml',x:X+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+(dr.length?'<Default Extension="png" ContentType="image/png"/>':'')+'<Override PartName="/xl/workbook.xml" ContentType="'+CT+'spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+CT+'spreadsheetml.styles+xml"/>'
      +(anyDyn?'<Override PartName="/xl/metadata.xml" ContentType="'+CT+'spreadsheetml.sheetMetadata+xml"/>':'')+sh.map(function(_,i){return'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+CT+'spreadsheetml.worksheet+xml"/>';}).join('')
      +dr.map(function(k){return'<Override PartName="/xl/drawings/drawing'+k+'.xml" ContentType="'+CT+'drawing+xml"/>';}).join('')+'</Types>'},
    {name:'_rels/.rels',x:X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:'xl/workbook.xml',x:X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheets>'+sh.map(function(o,i){return'<sheet name="'+xmlEsc(o.nm)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets>'+(anyF?'<calcPr calcId="191029" fullCalcOnLoad="1"/>':'')+'</workbook>'},
    {name:'xl/_rels/workbook.xml.rels',x:X+'<Relationships xmlns="'+NS+'package/2006/relationships">'+sh.map(function(_,i){return'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join('')+'<Relationship Id="rIdS" Type="'+R+'/styles" Target="styles.xml"/>'+(anyDyn?'<Relationship Id="rIdM" Type="'+R+'/sheetMetadata" Target="metadata.xml"/>':'')+'</Relationships>'},
    {name:'xl/styles.xml',x:X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main">'+XLS.xml+'</styleSheet>'}].concat(ws);
  // formules dynamiques (SORT, UNIQUE, FILTER, plage#) : sans ces métadonnées, Excel les afficherait comme d'anciennes formules matricielles {=…}
  if(anyDyn)f.push({name:'xl/metadata.xml',x:X+'<metadata xmlns="'+NS+'spreadsheetml/2006/main" xmlns:xda="http://schemas.microsoft.com/office/spreadsheetml/2017/dynamicarray"><metadataTypes count="1"><metadataType name="XLDAPR" minSupportedVersion="120000" copy="1" pasteAll="1" pasteValues="1" merge="1" splitFirst="1" rowColShift="1" clearFormats="1" clearComments="1" assign="1" coerce="1" cellMeta="1"/></metadataTypes><futureMetadata name="XLDAPR" count="1"><bk><extLst><ext uri="{bdbb8cdc-fa1e-496e-a857-3c3f30c029c3}"><xda:dynamicArrayProperties fDynamic="1" fCollapsed="0"/></ext></extLst></bk></futureMetadata><cellMetadata count="1"><bk><rc t="1" v="0"/></bk></cellMetadata></metadata>'});
  if(dr.length){f.push({name:'xl/media/image1.png',x:logo});dr.forEach(function(k){
    f.push({name:'xl/worksheets/_rels/sheet'+k+'.xml.rels',x:X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'/drawing" Target="../drawings/drawing'+k+'.xml"/></Relationships>'});
    f.push({name:'xl/drawings/_rels/drawing'+k+'.xml.rels',x:X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'/image" Target="../media/image1.png"/></Relationships>'});
    f.push({name:'xl/drawings/drawing'+k+'.xml',x:X+'<xdr:wsDr xmlns:xdr="'+NS+'drawingml/2006/spreadsheetDrawing" xmlns:a="'+NS+'drawingml/2006/main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="469900" cy="469900"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo Soucy Aquatik"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="'+R+'" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="38100" y="38100"/><a:ext cx="469900" cy="469900"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>'});});}
  return zipStore(f,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}
function saveBlob(blob,name){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url);},2000);}
function dec(h){return Math.round((h||0)*100)/100;}
function decTxt(h){return dec(h).toFixed(2).replace('.',',');}

/* ═════════════ TEMPS : feuilles de temps de l'équipe (lecture ET gestion, comme SA Platform) ═════════════ */
var DLF=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
function emptyDayFT(){return{status:'idle',tasks:[],saved:false,kmArr:'',stopFiles:[],del:[]};}
/* ── Semaine de paie configurable (Temps · Paie › Paie, ou Configuration › Autres réglages) ──
   Les feuilles restent rangées comme avant : feuilles_temps.week = le LUNDI, days[0..6] = lundi → dimanche (sa-terrain et
   SA Platform inchangés). sa-admin assemble une « semaine de paie » de 7 jours à partir de n'importe quelle date :
   this.ftw[clé] = lignes virtuelles (une par employé), days[i] = le jour clé+i, pris dans la bonne feuille stockée.
   Avec une semaine du lundi, la clé est un lundi et tout est identique à avant. Réglage : ligne affichage_regles
   « admin|reglage:paie », masques.debut_semaine = 0 (dimanche) ou 1 (lundi, par défaut). Aucune migration. */
var PAIE_REG_ID='admin|reglage:paie';
function paieJours(wk){var m=new Date(wk+'T12:00:00'),o=[];for(var i=0;i<7;i++){var d=addDays(m,i);o.push({date:iso(d),wk:iso(mondayOf(d)),idx:(d.getDay()+6)%7});}return o;}
/* Index (0 = lundi … 6 = dimanche) du jour clé+i, pour DJ / DLF */
function jw(wk,i){return(new Date(wk+'T12:00:00').getDay()+6+i)%7;}
function paieLignes(J,raw){var by={},ordre=[];(raw||[]).forEach(function(r){if(!by[r.uid]){by[r.uid]={};ordre.push(r.uid);}by[r.uid][r.week]=r;});
  if(J.every(function(j){return j.wk===J[0].wk;}))return(raw||[]).filter(function(r){return r.week===J[0].wk;});
  return ordre.map(function(uid){var u=by[uid],un=u[J[J.length-1].wk]||u[J[0].wk],tot=0;
    var days=J.map(function(j){var r=u[j.wk],d=r&&r.days&&r.days[j.idx];((d&&d.tasks)||[]).forEach(function(t){tot+=Number(t.hrs)||0;});return d||null;});
    return Object.assign({},un,{id:uid+'_'+J[0].date,week:J[0].date,days:days,total_h:tot,virtuelle:true});});}
function wkLabelP(m){if(m.getDay()===1)return wkLabel(m);var f=addDays(m,6);return 'Semaine '+isoWeek(addDays(m,(8-m.getDay())%7))+' · '+m.getDate()+' '+MOIS[m.getMonth()].slice(0,4)+'. au '+f.getDate()+' '+MOIS[f.getMonth()].slice(0,4)+'.';}
Comp.prototype.paieDebut=function(){var r=(this.affRows?this.affRows():[]).filter(function(x){return x.id===PAIE_REG_ID;})[0],v=r&&r.masques&&r.masques.debut_semaine;return v===0?0:1;};
/* Planning équipe : jours affichés (7 = lundi → dimanche par défaut, 5 = lundi → vendredi). Ligne affichage_regles « admin|reglage:planning ». */
var PLAN_REG_ID='admin|reglage:planning';
Comp.prototype.planJours=function(){var r=(this.affRows?this.affRows():[]).filter(function(x){return x.id===PLAN_REG_ID;})[0],v=r&&r.masques&&r.masques.jours;return v===5?5:7;};
Comp.prototype.setPlanJours=function(n){var self=this;if(n===this.planJours()||this._planBusy)return;var row={id:PLAN_REG_ID,app:'admin',cible:'reglage:planning',masques:{jours:n},updated_by:this.user.id,updated_at:new Date().toISOString()};this._planBusy=true;
  rest('POST','affichage_regles',row,'resolution=merge-duplicates,return=minimal').then(function(){self._planBusy=false;self.affSet(self.affRows().filter(function(r){return r.id!==PLAN_REG_ID;}).concat([row]));
    auditT(self,'MODIFICATION','affichage_regles',PLAN_REG_ID,{jours:n});self.flash('Planning : '+(n===7?'du lundi au dimanche':'du lundi au vendredi')+' — pour toute l’équipe');})
  .catch(function(e){self._planBusy=false;self.update();self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Bons de travail — rédaction des tâches : numérotation, correcteur orthographique (réglages de toute l'équipe).
   Ligne affichage_regles « admin|reglage:bons », masques = {numeroter, correcteur, langue:'auto'|'fr'|'en', verif}. Aucune migration.
   correcteur : soulignement du navigateur pendant la frappe (hors ligne, gratuit).
   verif : bouton « Vérifier l'orthographe » qui passe la description et les tâches au service public gratuit LanguageTool
   (orthographe + grammaire, français et anglais) ; le texte vérifié est envoyé à ce service seulement sur clic. */
var BONS_REG_ID='admin|reglage:bons',LT_URL='https://api.languagetool.org/v2/check';
var BONS_LANGUES=[['auto','Français et anglais (auto)'],['fr','Français'],['en','Anglais']];
Comp.prototype.bonsReg=function(){var r=(this.affRows?this.affRows():[]).filter(function(x){return x.id===BONS_REG_ID;})[0],m=(r&&r.masques)||{};
  return{numeroter:m.numeroter!==false,correcteur:m.correcteur!==false,verif:m.verif!==false,langue:['fr','en'].indexOf(m.langue)>=0?m.langue:'auto'};};
Comp.prototype.setBonsReg=function(patch){var self=this;if(this._bonsBusy)return;var m=Object.assign({},this.bonsReg(),patch);
  var row={id:BONS_REG_ID,app:'admin',cible:'reglage:bons',masques:m,updated_by:this.user.id,updated_at:new Date().toISOString()};this._bonsBusy=true;this.update();
  rest('POST','affichage_regles',row,'resolution=merge-duplicates,return=minimal').then(function(){self._bonsBusy=false;self.affSet(self.affRows().filter(function(r){return r.id!==BONS_REG_ID;}).concat([row]));
    auditT(self,'MODIFICATION','affichage_regles',BONS_REG_ID,patch);self.flash('Réglage des bons enregistré — pour toute l’équipe');})
  .catch(function(e){self._bonsBusy=false;self.update();self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Numéro ou puce tapés au début d'une tâche : retirés, la numérotation est automatique */
function tacheTexte(s){return String(s==null?'':s).replace(/^\s*(?:\(?\d{1,3}\s*[.)\-–:]|[-–•*·▪○●□☐])\s*/,'').replace(/\s+/g,' ').trim();}
function tacheNouvelle(label){return{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),label:label,done:false};}
/* À l'enregistrement : textes nettoyés, tâches vides retirées */
function tachesPropres(a){return(Array.isArray(a)?a:[]).map(function(t){if(!t||typeof t!=='object')return t;return Object.assign({},t,{label:String(t.label||'').replace(/\s+/g,' ').trim()});})
  .filter(function(t){return t&&(typeof t!=='object'||t.label);});}
function tacheDeplacer(a,de,vers){a=a.slice();if(de<0||de>=a.length||vers<0||vers>=a.length||de===vers)return a;var x=a.splice(de,1)[0];a.splice(vers,0,x);return a;}
Comp.prototype.feTaches=function(a){var fe=this.state.fe;this.setState({fe:Object.assign({},fe,{f:Object.assign({},fe.f,{tasks:a}),confirm:0,ortho:fe.ortho&&fe.ortho.issues?Object.assign({},fe.ortho,{perime:true}):fe.ortho})});};
Comp.prototype.feAjoutTaches=function(lignes){var a=(this.state.fe.f.tasks||[]).slice();lignes.map(tacheTexte).filter(Boolean).forEach(function(l){a.push(tacheNouvelle(l));});
  this.setState({fe:Object.assign({},this.state.fe,{taskIn:'',f:Object.assign({},this.state.fe.f,{tasks:a}),confirm:0})});};
/* Textes vérifiés : description puis chaque tâche (une seule requête, ~20 requêtes/min permises par le service gratuit) */
Comp.prototype.feOrthoTextes=function(){var f=this.state.fe.f,out=[];if(String(f.descr||'').trim())out.push({cle:'descr',nom:'Description',txt:String(f.descr)});
  (f.tasks||[]).forEach(function(t,i){if(t&&typeof t==='object'&&String(t.label||'').trim())out.push({cle:'t:'+(t.id||i),nom:'Tâche '+(i+1),txt:String(t.label)});});return out;};
/* Français et anglais (auto) : le texte part 2 fois (fr-CA et en-US) ; pour chaque texte (description, tâche), on garde
   la langue qui y trouve le moins de fautes (égalité → français). Plus fiable que la détection automatique sur des phrases courtes. */
Comp.prototype.feOrtho=function(){var self=this,fe=this.state.fe;if(!fe||(fe.ortho&&fe.ortho.busy))return;var segs=this.feOrthoTextes();
  if(!segs.length){this.flash('Rien à vérifier : ajoutez une description ou des tâches');return;}
  var txt='',pos=[];segs.forEach(function(s,i){if(i)txt+='\n\n';pos.push(txt.length);txt+=s.txt;});
  var lg=this.bonsReg().langue,langs=lg==='fr'?['fr-CA']:lg==='en'?['en-US']:['fr-CA','en-US'];
  var setO=function(o){self.setState({fe:Object.assign({},self.state.fe,{ortho:o})});};setO({busy:true});
  var appel=function(l){var p=new URLSearchParams();p.set('text',txt);p.set('language',l);
    return fetch(LT_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:p.toString()}).then(function(r){if(!r.ok)throw new Error('service '+r.status);return r.json();});};
  var parSeg=function(j){var o=segs.map(function(){return[];});((j&&j.matches)||[]).forEach(function(m){var k=-1;for(var i=pos.length-1;i>=0;i--)if(m.offset>=pos[i]){k=i;break;}if(k<0)return;
    var s=segs[k],off=m.offset-pos[k];if(off+m.length>s.txt.length)return;o[k].push({off:off,len:m.length,mot:s.txt.substr(off,m.length),msg:m.shortMessage||m.message||'',reps:(m.replacements||[]).slice(0,4).map(function(x){return x.value;})});});return o;};
  Promise.all(langs.map(appel)).then(function(res){var R=res.map(parSeg),issues=[],n=0;
    segs.forEach(function(s,k){var best=0;R.forEach(function(r,li){if(r[k].length<R[best][k].length)best=li;});
      R[best][k].forEach(function(x){issues.push(Object.assign({n:n++,cle:s.cle,nom:s.nom},x));});});
    setO({busy:false,fait:true,issues:issues});})
  .catch(function(e){setO({busy:false,err:'Vérification impossible pour l’instant ('+(e&&e.message||'réseau')+'). Le soulignement du navigateur reste actif.'});});};
/* « Tout corriger » : la suggestion la plus proche du mot tapé (Netoyer → Nettoyer, pas N'étayer) */
function ecart(a,b){a=a.toLowerCase();b=b.toLowerCase();var d=[],i,j;for(i=0;i<=a.length;i++){d[i]=[i];}for(j=1;j<=b.length;j++)d[0][j]=j;
  for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length];}
function plusProche(mot,reps){var b=null,bd=1e9;(reps||[]).forEach(function(r){var e=ecart(mot,r);if(e<bd){bd=e;b=r;}});return b;}
/* Appliquer une correction : remplace le mot à sa place (ou au 1er endroit trouvé si le texte a bougé) */
Comp.prototype.feOrthoAppliquer=function(n,rep){var fe=this.state.fe,o=fe.ortho;if(!o||!o.issues)return;var is=o.issues.filter(function(x){return x.n===n;})[0];if(!is)return;
  var f=fe.f,get,put;if(is.cle==='descr'){get=function(){return String(f.descr||'');};put=function(v){return{descr:v};};}
  else{var idx=-1;(f.tasks||[]).forEach(function(t,i){if(t&&typeof t==='object'&&'t:'+(t.id||i)===is.cle)idx=i;});if(idx<0)return;
    get=function(){return String(f.tasks[idx].label||'');};put=function(v){var a=f.tasks.slice();a[idx]=Object.assign({},a[idx],{label:v});return{tasks:a};};}
  var s=get(),at=s.substr(is.off,is.len)===is.mot?is.off:s.indexOf(is.mot);var reste=o.issues.filter(function(x){return x.n!==n;});
  if(at<0||rep==null){this.setState({fe:Object.assign({},fe,{ortho:Object.assign({},o,{issues:reste})})});return;}
  var d=rep.length-is.len;reste=reste.map(function(x){return x.cle===is.cle&&x.off>at?Object.assign({},x,{off:x.off+d}):x;});
  this.setState({fe:Object.assign({},fe,{f:Object.assign({},f,put(s.slice(0,at)+rep+s.slice(at+is.len))),confirm:0,ortho:Object.assign({},o,{issues:reste})})});};
Comp.prototype.feOrthoTout=function(){var self=this,o=this.state.fe.ortho;if(!o||!o.issues)return;o.issues.slice().sort(function(a,b){return b.off-a.off;}).forEach(function(x){if(x.reps.length)self.feOrthoAppliquer(x.n,plusProche(x.mot,x.reps));});};
Comp.prototype.paieWeekOf=function(d){var x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()-this.paieDebut()+7)%7));return x;};
/* Clé de la semaine de paie affichée (décalage tOff par défaut) */
Comp.prototype.tWk=function(off){return iso(addDays(this.paieWeekOf(new Date()),7*(off==null?this.state.tOff:off)));};
/* Index du jour d'aujourd'hui dans la semaine de paie */
Comp.prototype.paieIdx=function(d){return((d||new Date()).getDay()-this.paieDebut()+7)%7;};
Comp.prototype.setPaieDebut=function(v){var self=this;if(v===this.paieDebut()||this._paieBusy)return;var now=new Date().toISOString();
  var row={id:PAIE_REG_ID,app:'admin',cible:'reglage:paie',masques:{debut_semaine:v},updated_by:this.user.id,updated_at:now};this._paieBusy=true;this.update();
  rest('POST','affichage_regles',row,'resolution=merge-duplicates,return=minimal').then(function(){self._paieBusy=false;
    self.affSet(self.affRows().filter(function(r){return r.id!==PAIE_REG_ID;}).concat([row]));self.ftw={};self._ftwL={};self.envois={};
    auditT(self,'MODIFICATION','affichage_regles',PAIE_REG_ID,{debut_semaine:v});
    self.setState({tOff:0,sOff:0,paieSel:{},eDay:null});self.flash('Semaine de paie : '+(v===0?'du dimanche au samedi':'du lundi au dimanche')+' — pour toute l’équipe');})
  .catch(function(e){self._paieBusy=false;self.update();self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Corrections des heures par les employés (sa-terrain) : réglage commun de l'équipe, ligne affichage_regles « admin|reglage:corrections ».
   actif (oui), delai en jours (7 ; 0 = aujourd'hui seulement), approbation du superviseur (oui), motif obligatoire (oui). Aucune migration.
   dispenses (2026-12-11) : profils qui n'ont jamais à donner de motif — superviseur, admin et direction par défaut ; la trace reste. */
var CORR_REG_ID='admin|reglage:corrections',CORR_DELAIS=[0,1,2,3,7,14,31],CORR_DISP_DEF=['superviseur','admin','superadmin'],
  CORR_DISP_ROLES=[['employe','Employés (techniciens)'],['superviseur','Superviseurs'],['admin','Administrateurs'],['superadmin','Direction']];
Comp.prototype.corrReg=function(){var r=(this.affRows?this.affRows():[]).filter(function(x){return x.id===CORR_REG_ID;})[0],m=(r&&r.masques)||{},dl=parseInt(m.delai,10);
  return{actif:m.actif!==false,delai:isNaN(dl)||dl<0?7:Math.min(dl,62),approbation:m.approbation!==false,motif:m.motif!==false,dispenses:Array.isArray(m.dispenses)?m.dispenses.slice():CORR_DISP_DEF.slice(),maj:r&&r.updated_at||null,par:r&&r.updated_by||null};};
Comp.prototype.setCorrReg=function(patch){var self=this;if(this._corrBusy)return;var c=this.corrReg(),m={actif:c.actif,delai:c.delai,approbation:c.approbation,motif:c.motif,dispenses:c.dispenses};Object.assign(m,patch);
  var row={id:CORR_REG_ID,app:'admin',cible:'reglage:corrections',masques:m,updated_by:this.user.id,updated_at:new Date().toISOString()};this._corrBusy=true;this.update();
  rest('POST','affichage_regles',row,'resolution=merge-duplicates,return=minimal').then(function(){self._corrBusy=false;self.affSet(self.affRows().filter(function(r){return r.id!==CORR_REG_ID;}).concat([row]));
    auditT(self,'MODIFICATION','affichage_regles',CORR_REG_ID,m);self.flash('Corrections des heures : réglage enregistré pour toute l’équipe');})
  .catch(function(e){self._corrBusy=false;self.update();self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Trace d'une correction faite au bureau (même forme que celles des employés : qui, quand, avant / après, motif) */
function histBureau(t,par,action,avant,motif){t.hist=Array.isArray(t.hist)?t.hist:[];t.hist.push({id:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:new Date().toISOString(),par:par,bureau:true,action:action,
  avant:avant||null,apres:action==='validation'?null:{lieu:t.lieu||'',start:t.start||'',end:t.end||''},motif:motif||''});}
function avantDe(t){return{lieu:t.lieu||'',start:t.start||'',end:t.end||''};}
function hTxt(x){return x?(x.start||'?')+' → '+(x.end||'en cours')+(x.lieu?' · '+x.lieu:''):'—';}
/* Toutes les traces d'une semaine (lignes ftw) : corrections, ajouts et suppressions, les plus récentes d'abord */
function corrTraces(rows,wk){var out=[];(rows||[]).forEach(function(r){(r.days||[]).forEach(function(d,i){if(!d)return;var jour=iso(addDays(new Date(wk+'T12:00:00'),i));
  (d.tasks||[]).forEach(function(t){(Array.isArray(t.hist)?t.hist:[]).forEach(function(h){out.push({uid:r.uid,emp:r.emp,jour:jour,di:i,at:h.at,par:h.par,bureau:!!h.bureau,action:h.action,avant:h.avant,apres:h.apres,motif:h.motif||'',t:t});});});
  (d.del||[]).forEach(function(x){if(!x.par&&!x.motif)return;out.push({uid:r.uid,emp:r.emp,jour:jour,di:i,at:x.quand||(x.at?new Date(x.at).toISOString():''),par:x.par,bureau:!!x.bureau,action:'suppression',avant:x.avant||null,apres:null,motif:x.motif||'',t:null});});});});
  return out.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''));});}
function sigT(t){return(t.start||'')+'|'+(t.lieu||'');}
/* Journal d'audit (Loi 25) : même table et même forme que SA Platform ; l'échec n'empêche jamais la correction. */
Comp.prototype.audit=function(action,rid,details){fetch(SB+'/rest/v1/audit_log',{method:'POST',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=minimal'},H),
  body:JSON.stringify({acteur:this.user.id,acteur_nom:(this.user.prenom+' '+this.user.nom).trim(),action:action,ressource:'feuilles_temps',ressource_id:rid,details:details||null,appareil:'sa-admin'})}).catch(function(){});};
/* Feuilles d'une semaine, chargées à la demande (toutes les semaines sont accessibles, pas seulement les 8 dernières). */
Comp.prototype.loadWeekFT=function(wk,force){var self=this;if(!force&&this.ftw[wk]&&this.ftw[wk]!=='err')return Promise.resolve();if(this._ftwL[wk])return this._ftwL[wk];
  var J=paieJours(wk),ws=[];J.forEach(function(j){if(ws.indexOf(j.wk)<0)ws.push(j.wk);});
  var p=Promise.all([get('feuilles_temps?week='+(ws.length>1?'in.('+ws.join(',')+')':'eq.'+ws[0])+'&select=*'),soft('feuilles_temps_envois?semaine=eq.'+wk+'&select=*',[])]).then(function(r){self.ftw[wk]=paieLignes(J,r[0]);self.envois[wk]=r[1];delete self._ftwL[wk];self.update();})
    .catch(function(e){self.ftw[wk]='err';self.ftwErr=netMsg(e);delete self._ftwL[wk];self.update();});
  this._ftwL[wk]=p;return p;};
Comp.prototype.names=function(){var n={};(this.D?this.D.comptes:[]).forEach(function(c){n[c.id]=(c.prenom+' '+c.nom).trim();});return n;};
/* Écrit une feuille (création si l'employé n'en a pas encore cette semaine), puis rafraîchit la semaine et le tableau de bord. */
/* Écrit la semaine de paie « wk » d'un employé : fn reçoit les 7 jours de la semaine de paie. Chaque feuille stockée (semaine du lundi)
   touchée est écrite à part (création si absente) ; di = un seul jour → une seule feuille. */
Comp.prototype.editFT=function(uid,wk,fn,okMsg,audit,di){var self=this,J=paieJours(wk),ws=[];J.forEach(function(j,i){if((di==null||i===di)&&ws.indexOf(j.wk)<0)ws.push(j.wk);});
  var nm=this.names()[uid]||uid,cp=(this.D.comptes||[]).filter(function(c){return c.id===uid;})[0]||{};
  var cur=(Array.isArray(this.ftw[wk])?this.ftw[wk]:[]).filter(function(r){return r.uid===uid;})[0];
  var creer=function(w){return get('feuilles_temps?id=eq.'+encodeURIComponent(uid+'_'+w)+'&select=id').then(function(r){if(r.length)return;var d=[];for(var i=0;i<7;i++)d.push(emptyDayFT());var now=new Date().toISOString();
      return rest('POST','feuilles_temps',{id:uid+'_'+w,uid:uid,emp:nm,email:cp.email||'',week:w,days:d,total_h:0,saved_at:now,updated_at:now},'resolution=ignore-duplicates,return=minimal');});};
  var ecrire=function(w){return self.writeFT(uid,w,function(days){while(days.length<7)days.push(emptyDayFT());
      var v=J.map(function(j,i){return j.wk===w?days[j.idx]:JSON.parse(JSON.stringify((cur&&cur.days&&cur.days[i])||emptyDayFT()));});
      v=fn(v)||v;J.forEach(function(j,i){if(j.wk===w)days[j.idx]=v[i];});return days;});};
  return ws.reduce(function(p,w){return p.then(function(){return creer(w);}).then(function(){return ecrire(w);});},Promise.resolve())
    .then(function(){if(audit)self.audit(audit[0],uid+'_'+wk,audit[1]);self.flash(okMsg);return Promise.all([self.loadWeekFT(wk,true),self.load()]);}).then(function(){self.update();})
    .catch(function(e){self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
function dayStatus(d){d.status=(d.tasks||[]).some(function(t){return t.active;})?'running':((d.tasks||[]).length?'done':'idle');}
Comp.prototype.openDay=function(uid,wk,di){this.setState({hj:{uid:uid,wk:wk,di:di},hp:null});this.loadWeekFT(wk);};
Comp.prototype.dayTasks=function(){var h=this.state.hj;if(!h)return[];var rows=this.ftw[h.wk];if(!Array.isArray(rows))return[];var row=rows.filter(function(r){return r.uid===h.uid;})[0];
  var d=row&&row.days&&row.days[h.di];return(d&&d.tasks)||[];};
Comp.prototype.editPunch=function(i){var t=this.dayTasks()[i];if(!t)return;this.setState({hp:{i:i,k:t.k||'',sig:sigT(t),lieu:t.lieu||'',start:t.start||'',end:t.end||'',detail:t.detail||'',odt:t.odt||'',active:!!t.active,confirm:false}});};
Comp.prototype.newPunch=function(){this.setState({hp:{i:-1,lieu:'',start:'',end:'',detail:'',odt:'',active:false,confirm:false}});};
function findT(d,p){return(d.tasks||[]).filter(function(t){return(p.k&&t.k===p.k)||sigT(t)===p.sig||(t.k0&&t.k0===p.sig);})[0]||null;}
Comp.prototype.savePunch=function(){var self=this,h=this.state.hj,p=this.state.hp;if(!h||!p)return;var lieu=String(p.lieu||'').trim(),st=String(p.start||'').trim(),en=String(p.end||'').trim();
  if(!lieu){this.flash('Le lieu ne peut pas être vide');return;}if(!HM.test(st)){this.flash('Heure de début invalide (HH:MM)');return;}if(en&&!HM.test(en)){this.flash('Heure de fin invalide (HH:MM)');return;}
  if(p.i<0&&!en){this.flash('Indiquez l’heure de fin');return;}
  this.setState({hp:null});var who=this.user.id,now=new Date().toISOString();
  this.editFT(h.uid,h.wk,function(days){var d=days[h.di]||(days[h.di]=emptyDayFT());d.tasks=d.tasks||[];var t;
    if(p.i<0){var mx=0;days.forEach(function(dd){(dd.tasks||[]).forEach(function(x){if(typeof x.id==='number'&&x.id>mx)mx=x.id;});});
      t={id:mx+1,lieu:lieu,start:st,end:en,hrs:hrsFrom(st,en),active:false,detail:String(p.detail||'').trim(),odt:String(p.odt||'').trim(),addr:'',files:[],gps:null,ajoutePar:who,ajouteLe:now};
      t.k=Date.now().toString(36)+Math.random().toString(36).slice(2,6);t.k0=sigT(t);t.mod=Date.now();histBureau(t,who,'ajout',null,'');d.tasks.push(t);d.tasks.sort(function(a,b){return(a.start||'').localeCompare(b.start||'');});}
    else{t=findT(d,p);if(!t)throw new Error('punch introuvable — la feuille a changé');marquerModif(t);var av=avantDe(t);t.lieu=lieu;t.start=st;t.detail=String(p.detail||'').trim();t.odt=String(p.odt||'').trim();
      if(en){t.end=en;t.active=false;}if(t.end&&!t.active)t.hrs=hrsFrom(t.start,t.end);t.pendingValidation=false;t.autoClosed=false;t.correctedBy=who;t.correctedAt=now;histBureau(t,who,'modif',av,'');}
    dayStatus(d);return days;},p.i<0?'Punch ajouté':'Punch corrigé',['MODIFICATION',{action:p.i<0?'ajout_punch':'correction_punch',jour:h.di,lieu:lieu,debut:st,fin:en}],h.di);};
Comp.prototype.delPunch=function(){var h=this.state.hj,p=this.state.hp;if(!h||!p||p.i<0)return;if(!p.confirm){this.setState({hp:Object.assign({},p,{confirm:true})});return;}
  this.setState({hp:null});var who=this.user.id;
  this.editFT(h.uid,h.wk,function(days){var d=days[h.di];var t=d&&findT(d,p);if(!t)throw new Error('punch introuvable — la feuille a changé');
    d.del=d.del||[];d.del.push({k:t.k||'',sig:sigT(t),at:Date.now(),par:who,bureau:true,avant:avantDe(t),quand:new Date().toISOString(),motif:''});d.tasks=d.tasks.filter(function(x){return x!==t;});dayStatus(d);return days;},'Punch supprimé',['SUPPRESSION',{action:'suppression_punch',jour:h.di,lieu:p.lieu,debut:p.start}],h.di);};
Comp.prototype.approve=function(uid,wk,di){var who=this.user.id,now=new Date().toISOString(),n=0;
  this.editFT(uid,wk,function(days){days.forEach(function(d,i){if(di!=null&&i!==di)return;(d.tasks||[]).forEach(function(t){if(t.active)return;marquerModif(t);t.approuve=true;t.approuvePar=who;t.approuveLe=now;n++;});});return days;},
    di==null?'Semaine approuvée':'Journée approuvée',['MODIFICATION',{action:di==null?'approbation_semaine':'approbation',jour:di}],di);};

/* Agrégation d'une semaine — mêmes règles que SA Platform : heures des punchs terminés ; 40 h régulières, le reste en supplémentaire ;
   feuille « synthèse » = punchs d'un même jour sur un même job (lieu + ODT) regroupés en une ligne. */
Comp.prototype.weekData=function(wk){var D=this.D,rows=Array.isArray(this.ftw[wk])?this.ftw[wk]:[],by={};rows.forEach(function(r){by[r.uid]=r;});
  var st=D.statut,emps=D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&(st[c.id]!=='inactif'||by[c.id]);}),env={};(this.envois[wk]||[]).forEach(function(e){env[e.uid]=e;});
  return emps.map(function(c){var row=by[c.id],jours=[],tot=0,nbP=0,nbAV=0,enCours=false,ap=true,any=false,punchs=[];
    for(var i=0;i<7;i++){var d=row&&row.days&&row.days[i],ts=(d&&d.tasks)||[],h=0,live=false,dap=true,nFin=0;
      ts.forEach(function(t,ti){var act=!!(t.active||!t.end);if(act){live=true;enCours=true;}else{h+=Number(t.hrs)||0;nFin++;}nbP++;any=true;if(t.pendingValidation)nbAV++;if(!t.approuve&&!act){dap=false;ap=false;}
        punchs.push({di:i,lieu:t.lieu||'—',site:t.siteId||null,odt:t.odt||'',detail:t.detail||'',start:t.start||'',end:t.end||'',hrs:act?0:(Number(t.hrs)||0),act:act,av:!!t.pendingValidation,ap:!!t.approuve});});
      tot+=h;/* ✓ « journée approuvée » : au moins un punch terminé, et tous les punchs terminés approuvés (un punch en cours seul ne compte pas) */
      jours.push({h:h,nb:ts.length,live:live,ap:nFin>0&&dap});}
    return{id:c.id,nom:(c.prenom+' '+c.nom).trim()+(st[c.id]==='inactif'?' (inactif)':''),email:c.email||'',jours:jours,total:tot,reg:Math.min(tot,40),supp:Math.max(0,tot-40),nbPunchs:nbP,nbAV:nbAV,enCours:enCours,approuvee:any&&ap,any:any,punchs:punchs,envoi:env[c.id]||null};});};
function grouperJour(ps){var m={},o=[];ps.forEach(function(p){var k=norm(p.lieu)+'|'+p.odt;if(!m[k]){m[k]={lieu:p.lieu,site:p.site||null,odt:p.odt,detail:p.detail,debut:p.start,fin:p.end,h:0,nb:0,act:false,av:false};o.push(k);}
  var l=m[k];l.nb++;if(p.act)l.act=true;else l.h+=p.hrs;if(p.start&&(!l.debut||p.start<l.debut))l.debut=p.start;if(p.end&&(!l.fin||p.end>l.fin))l.fin=p.end;if(!l.detail&&p.detail)l.detail=p.detail;if(p.av)l.av=true;});
  return o.map(function(k){return m[k];}).sort(function(a,b){return(a.debut||'').localeCompare(b.debut||'');});}
Comp.prototype.paieSel=function(wk,data){var s=this.state.paieSel[wk];if(!s){s={};data.forEach(function(e){s[e.id]=e.any&&!e.enCours;});}return s;};
/* Fichier Excel de la paie — structure du gabarit de Charles (SoucyAquatik_Feuilles_de_temps_2026-10-26.xlsx) :
   Sommaire · Heures par projet · une feuille par employé · Journal des punchs · Projets.
   La feuille Projets fait la correspondance lieu saisi → projet (le site reconnu dans sa-admin, sinon le lieu tel quel) ;
   la modifier dans Excel regroupe autrement toutes les autres feuilles (formules). Les valeurs déjà calculées sont écrites
   avec les formules, pour un aperçu juste même sans recalcul. */
Comp.prototype.exportPaie=function(only){var self=this,wk=this.tWk(),data=this.weekData(wk),sel=this.paieSel(wk,data),emps=data.filter(function(e){return(only?e.id===only:sel[e.id])&&e.any;});
  if(!emps.length){this.flash('Sélectionnez au moins un employé qui a des heures');return;}
  var S=XLS.ix,c=function(v,s){return{v:v,s:S[s]};},mon=new Date(wk+'T12:00:00'),fin=addDays(mon,6),titre='Feuilles de temps — semaine du '+fdate(wk)+' au '+fdate(iso(fin)),sem='semaine du '+fdate(wk)+' au '+fdate(iso(fin));
  var nE=emps.length,nm=xlSheetNames(['Sommaire','Heures par projet'].concat(emps.map(function(e){return e.nom;}),['Journal des punchs','Projets'])),eN=nm.slice(2,2+nE);
  // lieu (tel qu'exporté) → projet ; Excel compare sans tenir compte des majuscules, on fait pareil
  var lk=function(s){return String(s||'').trim().toLowerCase();},lieux={},lOrd=[];
  var projet=function(lieu,site){var k=lk(lieu);if(!lieux[k]){var s=self.siteOfTask?self.siteOfTask({siteId:site,lieu:lieu}):null;lieux[k]={lieu:lieu,projet:s?s.nom:lieu};lOrd.push(k);}return lieux[k].projet;};
  var byFr=function(a,b){return String(a).localeCompare(String(b),'fr',{sensitivity:'base'});};
  var uniq=function(arr){var m={},o=[];arr.forEach(function(x){var k=lk(x);if(!m[k]){m[k]=1;o.push(x);}});return o.sort(byFr);};
  var put=function(rows,ri,ci,cell){(rows[ri]=rows[ri]||[])[ci]=cell;};
  // ---- une feuille par employé
  var perE=emps.map(function(e,ei){var r=[[c(e.nom+' — '+titre,'titreC')],[],['Jour','Date','Lieu / site','ODT','Détail','Début','Fin','Heures','Punchs','Note','Projet'].map(function(h){return c(h,'th');})],lines=[];
    for(var i=0;i<7;i++){var ls=grouperJour(e.punchs.filter(function(p){return p.di===i;}));if(!ls.length)continue;var d=iso(addDays(mon,i)),hr=[c(DLF[jw(wk,i)]+' — '+d,'jourH')];for(var k=1;k<11;k++)hr.push(c('','jourH'));r.push(hr);var first=r.length+1;
      ls.forEach(function(l){var rn=r.length+1,pj=projet(l.lieu,l.site),h=dec(l.h);lines.push({lieu:l.lieu,projet:pj,h:h});
        r.push([c(DLF[jw(wk,i)],'txt'),c(d,'txt'),c(l.lieu,'txt'),c(l.odt,'txt'),c(l.detail,'txt'),c(l.debut,'txt'),c(l.act?'en cours':l.fin,'txt'),c(h,'num'),c(l.nb,'int'),c([l.av?'à valider':'',l.act?'punch en cours':''].filter(Boolean).join(', '),'txt'),
          {f:'IFERROR(INDEX(Projets!$B:$B,MATCH(C'+rn+',Projets!$A:$A,0)),C'+rn+')',v:pj}]);});
      var last=r.length,sh=dec(ls.reduce(function(t,l){return t+dec(l.h);},0)),sn=ls.reduce(function(t,l){return t+l.nb;},0);
      r.push([c('Sous-total '+DLF[jw(wk,i)],'stA'),c('','st'),c('','st'),c('','st'),c('','st'),c('','st'),c('','st'),{f:'SUM(H'+first+':H'+last+')',v:sh,s:S.stH},{f:'SUM(I'+first+':I'+last+')',v:sn,s:S.stI},c('','st'),c('','st')]);r.push([]);}
    var T=r.length+1,E=T-1,somL=dec(lines.reduce(function(t,l){return t+l.h;},0)),k5=function(a,h,sa,sh,sr){var x=[c(a,sa)];for(var q=1;q<11;q++)x.push(c('',q>=8?(sr||sa):sa));x[7]=h;return x;};
    r.push(k5('Total (officiel, export)',c(dec(e.total),'kH'),'kA'));r[T-1][8]={f:'SUMIFS($I$4:$I$'+E+',$A$4:$A$'+E+',"Sous-total*")',v:e.nbPunchs,s:S.kI};
    r.push(k5('Régulières',c(dec(e.reg),'kHb'),'k'));r.push(k5('Supplémentaires',c(dec(e.supp),'kHb'),'k'));
    r.push(k5('Somme des lignes (arrondies)',{f:'SUMIFS($H$4:$H$'+E+',$A$4:$A$'+E+',"Sous-total*")',v:somL,s:S.kS},'kG','','k'));
    r.push(k5("Écart d'arrondi",{f:'H'+(T+3)+'-H'+T,v:dec(somL-dec(e.total)),s:S.kE},'kG','','k'));
    // à droite : heures par projet de l'employé (formules dynamiques sur la colonne Projet)
    var pj=uniq(lines.map(function(l){return l.projet;})),hp=pj.map(function(p){return dec(lines.filter(function(l){return lk(l.projet)===lk(p);}).reduce(function(t,l){return t+l.h;},0));}),np=pj.length;
    put(r,2,12,c('Heures par projet','th'));put(r,2,13,c('Heures','th'));put(r,2,14,c('% du total','th'));
    put(r,3,12,c('Total (lignes)','tot'));put(r,3,13,{f:'SUM(_xlfn.ANCHORARRAY(N5))',v:somL,s:S.totN});put(r,3,14,{f:'SUM(_xlfn.ANCHORARRAY(O5))',v:somL?1:0,s:S.totP});
    pj.forEach(function(p,q){var ri=4+q,pc=somL?hp[q]/somL:0;
      if(!q){put(r,ri,12,{f:'_xlfn._xlws.SORT(_xlfn.UNIQUE(_xlfn._xlws.FILTER($K$4:$K$'+E+',$K$4:$K$'+E+'<>"")))',a:'M5:M'+(4+np),v:p});
        put(r,ri,13,{f:'SUMIFS($H$4:$H$'+E+',$K$4:$K$'+E+',_xlfn.ANCHORARRAY(M5))',a:'N5:N'+(4+np),v:hp[q],s:S.num});put(r,ri,14,{f:'IFERROR(_xlfn.ANCHORARRAY(N5)/$N$4,0)',a:'O5:O'+(4+np),v:pc,s:S.pct});}
      else{put(r,ri,12,p);put(r,ri,13,c(hp[q],'num'));put(r,ri,14,c(pc,'pct'));}});
    return{name:eN[ei],widths:[28.18,11,32,10,30,8,10,9,8,16,30.91,2.73,34.54,11.82,11.82],rows:r,freeze:3,merge:['A1:K1'],heights:{1:43.5},logo:true,lines:lines};});
  // ---- Journal des punchs (bandes par journée, filet double entre employés)
  var j=[[c('Journal des punchs — '+sem,'titre')],['Employé','Jour','Date','Début','Fin','Heures','Lieu','ODT','Détail','Approuvé','Projet'].map(function(h){return c(h,'th');})];
  emps.forEach(function(e,ei){var band=-1,prevD=-1;e.punchs.forEach(function(p,pi){var newD=p.di!==prevD;if(newD){band=(band+1)%2;prevD=p.di;}
    var edge=!ei&&!pi?0:(!pi?2:(newD?1:0)),st=function(k){return S['j'+band+edge+k];},rn=j.length+1,pj=projet(p.lieu,p.site);
    j.push([{v:e.nom,s:st('t')},{v:DLF[jw(wk,p.di)],s:st(newD?'b':'t')},{v:iso(addDays(mon,p.di)),s:st(newD?'b':'t')},{v:p.start,s:st('t')},{v:p.act?'en cours':p.end,s:st('t')},{v:dec(p.hrs),s:st('n')},{v:p.lieu,s:st('t')},{v:p.odt,s:st('t')},{v:p.detail,s:st('t')},{v:p.ap?'oui':'',s:st('t')},
      {f:'IFERROR(INDEX(Projets!$B:$B,MATCH(G'+rn+',Projets!$A:$A,0)),G'+rn+')',v:pj,s:st('t')}]);});});
  // ---- Projets : correspondance modifiable (colonne B en bleu = à ajuster au besoin)
  var lv=lOrd.map(function(k){return lieux[k];}).sort(function(a,b){return byFr(a.projet,b.projet)||byFr(a.lieu,b.lieu);}),nL=lv.length;
  var pr=[[c('Correspondance Lieu / site → Projet','titre')],[c('Modifiez la colonne Projet pour regrouper des sites différemment — toutes les feuilles se mettent à jour.','note')],[],[c("Lieu / site (tel qu'exporté)",'th'),c('Projet','th')]];
  lv.forEach(function(x,q){var b=nL===1?1:(!q?0:(q===nL-1?2:1));pr.push([c(x.lieu,'pA'+b),c(x.projet,'pB'+b)]);});
  // ---- Heures par projet / site (toute l'équipe)
  var EP=Math.max(200,4+nL),col=function(i){return colName(i);},cT=1+nE,cP=2+nE,cH=4+nE,cT2=5+2*nE,cM=6+2*nE,all=[];perE.forEach(function(p){all=all.concat(p.lines);});
  var PJ=uniq(lv.map(function(x){return x.projet;})),LI=uniq(lv.map(function(x){return x.lieu;})),tot=dec(all.reduce(function(t,l){return t+l.h;},0));
  var sumE=function(ei,key,val){return dec(perE[ei].lines.filter(function(l){return lk(l[key])===lk(val);}).reduce(function(t,l){return t+l.h;},0));};
  var hp=[[c('Heures par projet / site — '+sem,'titre')],[c('Regroupement selon la feuille Projets. Heures = somme des lignes des feuilles employés.','note')],[],[],[],[],[]];
  put(hp,3,0,c('PAR PROJET','sect'));put(hp,3,cH,c("PAR SITE (tel qu'exporté)",'sect'));
  put(hp,4,0,c('Projet','thW'));put(hp,4,cT,c('Total','thW'));put(hp,4,cP,c('% du total','thW'));put(hp,4,cH,c('Lieu / site','thW'));put(hp,4,cT2,c('Total','thW'));put(hp,4,cM,c('Projet','thW'));
  put(hp,5,0,c('Total','hpT'));put(hp,5,cH,c('Total','hpT'));put(hp,5,cM,c('','hpT'));
  var tP=PJ.map(function(p){return dec(emps.reduce(function(t,_,ei){return t+sumE(ei,'projet',p);},0));}),tL=LI.map(function(x){return dec(emps.reduce(function(t,_,ei){return t+sumE(ei,'lieu',x);},0));});
  var dyn=function(ci,n,f,vals,s){var a=col(ci)+'7:'+col(ci)+(6+n);vals.forEach(function(v,q){put(hp,6+q,ci,q?(s?c(v,s):v):{f:f,a:a,v:v,s:s?S[s]:0});});put(hp,5,ci,s?{f:'SUM(_xlfn.ANCHORARRAY('+col(ci)+'7))',v:s==='pct'?(tot?1:0):dec(vals.reduce(function(t,v){return t+v;},0)),s:S[s==='pct'?'hpTP':'hpTN']}:hp[5][ci]);};
  dyn(0,PJ.length,'_xlfn._xlws.SORT(_xlfn.UNIQUE(_xlfn._xlws.FILTER(Projets!$B$5:$B$'+EP+',Projets!$B$5:$B$'+EP+'<>"")))',PJ);
  dyn(cH,LI.length,'_xlfn._xlws.SORT(_xlfn.UNIQUE(_xlfn._xlws.FILTER(Projets!$A$5:$A$'+EP+',Projets!$A$5:$A$'+EP+'<>"")))',LI);
  emps.forEach(function(e,ei){var q=xlQ(eN[ei]);put(hp,4,1+ei,c(eN[ei],'thW'));put(hp,4,cH+1+ei,c(eN[ei],'thW'));
    dyn(1+ei,PJ.length,'SUMIFS('+q+'!$H:$H,'+q+'!$K:$K,_xlfn.ANCHORARRAY($A$7))',PJ.map(function(p){return sumE(ei,'projet',p);}),'n0');
    dyn(cH+1+ei,LI.length,'SUMIFS('+q+'!$H:$H,'+q+'!$C:$C,_xlfn.ANCHORARRAY($H$7))'.replace('$H$7','$'+col(cH)+'$7'),LI.map(function(x){return sumE(ei,'lieu',x);}),'n0');});
  var plus=function(c0){return emps.map(function(_,ei){return'_xlfn.ANCHORARRAY('+col(c0+ei)+'7)';}).join('+');};
  dyn(cT,PJ.length,plus(1),tP,'n0');dyn(cP,PJ.length,'IFERROR(_xlfn.ANCHORARRAY('+col(cT)+'7)/$'+col(cT)+'$6,0)',tP.map(function(v){return tot?v/tot:0;}),'pct');
  dyn(cT2,LI.length,plus(cH+1),tL,'n0');
  dyn(cM,LI.length,'IFERROR(INDEX(Projets!$B:$B,MATCH(_xlfn.ANCHORARRAY('+col(cH)+'7),Projets!$A:$A,0)),_xlfn.ANCHORARRAY('+col(cH)+'7))',LI.map(function(x){return lieux[lk(x)].projet;}));put(hp,5,cM,c('','hpT'));
  var hw=[34.54];for(var q=0;q<nE+2;q++)hw.push(13.63);hw.push(3.63,41.82);for(q=0;q<nE+1;q++)hw.push(13.63);hw.push(30.91);
  // ---- Sommaire
  var som=[[c('Soucy Aquatik — '+titre,'titre')],[],['Employé','Heures','Régulières','Supplémentaires','Punchs','À valider','Statut'].map(function(h){return c(h,'th');})];
  var tt=0,tr=0,ts=0;emps.forEach(function(e){tt+=e.total;tr+=e.reg;ts+=e.supp;som.push([e.nom,c(dec(e.total),'num'),c(dec(e.reg),'num'),c(dec(e.supp),'num'),e.nbPunchs,e.nbAV||'',e.enCours?'Punch en cours':e.approuvee?'Approuvée':'']);});
  som.push([c('Total équipe','gras'),c(dec(tt),'totN'),c(dec(tr),'totN'),c(dec(ts),'totN')]);
  var sheets=[{name:nm[0],widths:[30,12,12,16,9,11,16],rows:som,heights:{1:43.5},logo:true},{name:nm[1],widths:hw,rows:hp,freeze:5,heights:{1:43.5,5:30},logo:true}]
    .concat(perE,[{name:nm[2+nE],widths:[24,10,11,7,9,8,32,10,30,9,30.91],rows:j,freeze:2,heights:{1:43.5},logo:true},{name:nm[3+nE],widths:[47.27,36.36],rows:pr,freeze:4,heights:{1:43.5},logo:true}]);
  saveBlob(xlsxBlob(sheets),'SoucyAquatik_Feuilles_de_temps_'+wk+'.xlsx');this.audit('EXPORT',wk,{action:'sortie_feuilles_temps',format:'xlsx',employes:emps.map(function(e){return e.id;})});
  this.flash('Fichier Excel téléchargé — '+emps.length+' employé(s)');};
Comp.prototype.markSent=function(methode,only){var self=this,wk=this.tWk(),data=this.weekData(wk),sel=this.paieSel(wk,data),emps=data.filter(function(e){return(only?e.id===only:sel[e.id])&&e.any;}),now=new Date().toISOString();
  if(!emps.length){this.flash('Sélectionnez au moins un employé');return;}
  rest('POST','feuilles_temps_envois',emps.map(function(e){return{id:e.id+'_'+wk,uid:e.id,emp:e.nom,semaine:wk,email:e.email,methode:methode||'sa-admin',punchs:e.nbPunchs,heures:dec(e.total),par:self.user.id,le:now,updated_at:now};}),'resolution=merge-duplicates,return=minimal')
    .then(function(){self.flash(emps.length+' feuille(s) marquée(s) envoyée(s) à la paie');return self.loadWeekFT(wk,true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
/* Courriel — comme SA Platform : l'app n'a pas accès à un serveur de courriel, elle ouvre le logiciel de courriel installé
   (Outlook, Mail…) avec un message prêt ; le fichier Excel vient d'être téléchargé, il reste à le joindre. */
function mailto(to,sujet,corps){var u='mailto:'+encodeURIComponent(to||'').replace(/%40/g,'@')+'?subject='+encodeURIComponent(sujet)+'&body='+encodeURIComponent(corps);if(window.__openMail)return window.__openMail(u);/* point d'observation pour les tests */if(window.SAGarde)SAGarde.ignorer();try{window.location.href=u;}catch(e){window.open(u,'_blank');}}
function emailPaie(){try{return localStorage.getItem('sa_admin_email_paie')||'';}catch(e){return '';}}
Comp.prototype.mailPaie=function(only){var wk=this.tWk(),data=this.weekData(wk),sel=this.paieSel(wk,data),emps=data.filter(function(e){return(only?e.id===only:sel[e.id])&&e.any;});
  if(!emps.length){this.flash('Sélectionnez au moins un employé');return;}var fin=iso(addDays(new Date(wk+'T12:00:00'),6)),tt=0;
  var b='Bonjour,\n\nVoici les feuilles de temps de la semaine du '+wk+' au '+fin+'.\n\n';
  emps.forEach(function(e){tt+=e.total;b+='• '+e.nom+' : '+decTxt(e.total)+' h (régulières '+decTxt(e.reg)+(e.supp>0?', supplémentaires '+decTxt(e.supp):'')+')'+(e.enCours?' — punch encore en cours':'')+(e.nbAV?' — '+e.nbAV+' punch(s) à valider':'')+'\n';});
  b+='\nTotal de l’équipe : '+decTxt(tt)+' h\n\nLe détail complet est dans le fichier Excel joint.\n\nMerci.';
  this.exportPaie(only);mailto(this.state.emailPaie!=null?this.state.emailPaie:emailPaie(),(only?'Feuille de temps — '+emps[0].nom+' — ':'Feuilles de temps — ')+'semaine du '+wk,b);this.markSent('courriel',only);};
Comp.prototype.mailEmp=function(id){var wk=this.tWk(),e=this.weekData(wk).filter(function(x){return x.id===id;})[0];if(!e)return;
  if(!e.email)this.flash('Aucun courriel dans le compte de '+e.nom+' — ajoutez-le dans Comptes (le message s’ouvre quand même)');var mon=new Date(wk+'T12:00:00');
  var b='Bonjour '+e.nom.split(' ')[0]+',\n\nVoici ta feuille de temps pour la semaine du '+wk+' au '+iso(addDays(mon,6))+'.\n\nTotal : '+decTxt(e.total)+' h (régulières '+decTxt(e.reg)+(e.supp>0?', supplémentaires '+decTxt(e.supp):'')+')\n';
  for(var i=0;i<7;i++){var ps=e.punchs.filter(function(p){return p.di===i;});if(!ps.length)continue;b+='\n'+DLF[jw(wk,i)]+' '+iso(addDays(mon,i))+'\n';
    grouperJour(ps).forEach(function(l){b+='   • '+l.lieu+(l.odt?' ['+l.odt+']':'')+' : '+l.debut+' → '+(l.act?'en cours':l.fin)+' = '+decTxt(l.h)+' h\n';});}
  b+='\nSi quelque chose ne correspond pas, dis-le-moi avant l’envoi à la paie.\n\nMerci.';
  mailto(e.email,'Ta feuille de temps — semaine du '+wk,b);auditT(this,'EXPORT','feuilles_temps',e.id+'_'+wk,{action:'courriel_employe'});};
Comp.prototype.printPaie=function(only){var wk=this.tWk(),data=this.weekData(wk),sel=this.paieSel(wk,data),emps=data.filter(function(e){return(only?e.id===only:sel[e.id])&&e.any;}),mon=new Date(wk+'T12:00:00');
  if(!emps.length){this.flash('Sélectionnez au moins un employé');return;}
  var E=function(s){return String(s==null?'':s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});};
  var h='<!doctype html><meta charset="utf-8"><title>Feuilles de temps '+wk+'</title><style>body{font:12px Arial,sans-serif;margin:18px}h2{margin:0 0 4px;font-size:17px}table{border-collapse:collapse;width:100%;margin:6px 0 4px}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left}th{background:#e8f2fb}.n{text-align:right}section{page-break-after:always}.s{margin-top:26px;display:flex;gap:40px}.s div{border-top:1px solid #555;flex:1;padding-top:3px;font-size:10px}</style>';
  emps.forEach(function(e){h+='<section><h2>'+E(e.nom)+'</h2><div>Semaine du '+fdate(wk)+' au '+fdate(iso(addDays(mon,6)))+' · Total '+decTxt(e.total)+' h (régulières '+decTxt(e.reg)+' · supplémentaires '+decTxt(e.supp)+')</div><table><tr><th>Jour</th><th>Lieu</th><th>ODT</th><th>Début</th><th>Fin</th><th class="n">Heures</th></tr>';
    for(var i=0;i<7;i++)grouperJour(e.punchs.filter(function(p){return p.di===i;})).forEach(function(l){h+='<tr><td>'+DLF[jw(wk,i)]+' '+addDays(mon,i).getDate()+'</td><td>'+E(l.lieu)+'</td><td>'+E(l.odt)+'</td><td>'+E(l.debut)+'</td><td>'+(l.act?'en cours':E(l.fin))+'</td><td class="n">'+decTxt(l.h)+'</td></tr>';});
    h+='</table><div class="s"><div>Signature de l’employé</div><div>Signature du superviseur</div></div></section>';});
  var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();};
/* Rapport d'équipe — même format que SA Platform (« Copier pour Claude ») : une ligne par punch, données brutes, totaux,
   comparaison avec la semaine précédente ; plus le contexte bons de travail / stock. Avec prompt=true, une demande d'analyse en tête. */
var CLAUDE_PROMPT='Tu es l’assistant de gestion de Soucy Aquatik (entretien de piscines et de salles mécaniques). Analyse les données brutes ci-dessous et réponds en français, de façon concise :\n'
  +'1. Heures : total, heures supplémentaires par employé, écarts marqués avec la semaine précédente et causes probables.\n'
  +'2. Anomalies : punchs très longs ou très courts, punchs en cours ou fermés automatiquement, lieux inhabituels, ODT manquants, trous dans les journées.\n'
  +'3. Charge : sites qui prennent le plus de temps, répartition entre employés, déplacements (km).\n'
  +'4. Bons de travail et stock : urgences ouvertes, retards, produits sous le seuil.\n'
  +'5. Trois actions concrètes recommandées pour la semaine prochaine.\n'
  +'N’invente aucune donnée : si une information manque, dis-le.\n\n';
Comp.prototype.teamReport=function(wk,prompt){var self=this,D=this.D,data=this.weekData(wk).filter(function(e){return e.any;});if(!data.length)return null;
  var prev=iso(addDays(new Date(wk+'T12:00:00'),-7)),prevRows=Array.isArray(this.ftw[prev])?this.ftw[prev]:null,raw=Array.isArray(this.ftw[wk])?this.ftw[wk]:[],by={};raw.forEach(function(r){by[r.uid]=r;});
  var prevTot=function(uid){var r=prevRows&&prevRows.filter(function(x){return x.uid===uid;})[0],h=0;if(r)(r.days||[]).forEach(function(d){((d&&d.tasks)||[]).forEach(function(t){h+=Number(t.hrs)||0;});});return h;};
  var L=[];if(prompt)L.push(CLAUDE_PROMPT);
  L.push('DONNÉES BRUTES — FEUILLES DE TEMPS SOUCY AQUATIK','Semaine du '+fdate(wk)+' au '+fdate(iso(addDays(new Date(wk+'T12:00:00'),6)))+' | '+data.length+' employé(s) actif(s) | Généré le '+new Date().toLocaleString('fr-CA'),
    'Note: aucune interprétation faite ici — lieu/adresse/durée/km bruts, tels que saisis par les employés. Notes et photos de chantier exclues.','','── PUNCHS (une ligne par tâche) ──','Employé | Jour | Début | Fin | Durée | Lieu | Adresse | ODT | Détail | Km');
  data.forEach(function(e){var row=by[e.id];for(var i=0;i<7;i++){((row&&row.days&&row.days[i]&&row.days[i].tasks)||[]).forEach(function(t){var act=!!(t.active||!t.end);
    var km=(t.kmDep&&t.kmArr)?Math.round(Math.abs(parseFloat(t.kmArr)-parseFloat(t.kmDep))):'';
    L.push([e.nom,DLF[jw(wk,i)],t.start||'',act?'(en cours)':(t.end||''),fmtH(act?0:(Number(t.hrs)||0)),t.lieu||'—',t.addr||'',t.odt||'',t.detail||'',km].join(' | '));});}});
  L.push('','── TOTAUX PAR EMPLOYÉ ──');var tt=0,tr=0,ts=0,tp=0;
  data.forEach(function(e){var ph=prevTot(e.id);tt+=e.total;tr+=e.reg;ts+=e.supp;tp+=ph;L.push(e.nom+' | Total: '+fmtH(e.total)+' | Régulier: '+fmtH(e.reg)+' | Supp: '+fmtH(e.supp)+' | Punchs: '+e.nbPunchs+(e.nbAV?' | À valider: '+e.nbAV:'')+' | Sem. préc. ('+fdate(prev)+'): '+(prevRows?fmtH(ph):'non chargée'));});
  L.push('','── TOTAL ÉQUIPE ──','Total: '+fmtH(tt)+' | Régulier: '+fmtH(tr)+' | Supplémentaire: '+fmtH(ts)+' (ratio '+(tt>0?(ts/tt*100).toFixed(1):'0')+'%)');
  if(prevRows)L.push('Semaine précédente ('+fdate(prev)+', mêmes employés): '+fmtH(tp)+' | Δ: '+(tt>=tp?'+':'-')+fmtH(Math.abs(tt-tp)));
  var open=D.wo.filter(function(w){return!woDone(w.status);}),nm=this.names();
  L.push('','── BONS DE TRAVAIL OUVERTS ('+open.length+') ──','Date | Client | Type | Priorité | Statut | Assigné');
  open.slice(0,60).forEach(function(w){L.push([w.date||'',w.client||'',w.type||'',w.priorite||'',w.status||'',String(w.assigne||'').split(',').map(function(x){x=x.trim();return nm[x]||x;}).join(', ')].join(' | '));});
  var low=(D.inv||[]).filter(function(i){return Number(i.seuil)>0&&Number(i.qte)<=Number(i.seuil);});
  L.push('','── STOCK SOUS LE SEUIL ('+low.length+') ──');low.forEach(function(i){L.push(i.nom+' | Qté: '+i.qte+' | Seuil: '+i.seuil);});
  L.push('','---','Soucy Aquatik · sa-admin');return L.join('\n');};

/* ═════════════ Éditeur complet : bon de travail · créneau · tâche planning (mêmes champs que SA Platform) ═════════════ */
var WO_TYPES=[['installation','Installation'],['entretien','Entretien'],['reparation','Réparation'],['inspection','Inspection'],['miseeneau','Mise en eau'],['hivernement','Hivernement'],['autre','Autre']];
var WO_PRIO=[['normal','Normal'],['urgent','Urgent'],['planifie','Planifié']];
var WO_STAT=[['ouvert','Ouvert'],['en_cours','En cours'],['complete','Complété'],['facture','Facturé']];
var PM_TYPES=[['entretien','Entretien'],['installation','Installation'],['reparation','Réparation'],['inspection','Inspection'],['hivernement','Hivernement'],['livraison','Livraison'],['autre','Autre']];
/* Intitulé d'un travail au planning : son type (Entretien, Réparation…) puis la 1re ligne de sa description */
function typeLab(L,v){var x=L.filter(function(r){return r[0]===v;})[0];v=String(v||'');return x?x[1]:v.charAt(0).toUpperCase()+v.slice(1);}
function titreTravail(L,o,n,def){var ty=typeLab(L,o&&o.type),d=String((o&&o.descr)||'').split('\n')[0].trim();if(d&&ty&&d.toLowerCase().indexOf(ty.toLowerCase())===0)ty='';return((ty&&d)?ty+' · '+d:(ty||d||def||'')).slice(0,n||80);}
var PT_STAT=[['assigne','Assigné'],['approuve','Approuvé'],['en_attente','En attente'],['termine','Terminé'],['refuse','Refusé'],['annule','Annulé']];
var FE_KIND={wo:['workorders','Bon de travail','bons de travail'],plan:['plan','Créneau','créneaux'],pt:['planning_tasks','Tâche planning','tâches planning']};
/* ═════ Bon de travail « Hivernement » : ODT saisi à la main + cédule d'hivernement du site ═════
   La cédule est une liste « Hivernement » du site (rapports_hivernage, status « planifie »), datée du bon de travail, liée par wo_id / odt.
   Elle apparaît dans Sites et inspections › Hivernement et dans sa-terrain (« Prévu le … ») ; le technicien la remplit, elle devient alors un brouillon.
   Tant que MIGRATION_2026-11-02_hivernement_wo.sql n'est pas appliquée (colonnes odt / wo_id absentes), on écrit sans ces colonnes :
   l'ODT passe en tête de la description du bon, et reste dans la liste (info.odt). */
function sansCols(rows,cols){return[].concat(rows).map(function(r){var o=Object.assign({},r);cols.forEach(function(c){delete o[c];});return o;});}
function colManquante(e,cols){var m=String(e&&e.message||e);return /PGRST204|column|colonne/i.test(m)&&cols.some(function(c){return m.indexOf(c)>=0;});}
function woEcrire(fn,rows){return fn(rows).catch(function(e){if(!colManquante(e,['odt']))throw e;
  var r2=[].concat(rows).map(function(r){var o=sansCols(r,['odt'])[0],odt=String(r.odt||'').trim();if(odt&&String(o.descr||'').indexOf('ODT : '+odt)<0)o.descr='ODT : '+odt+(o.descr?'\n'+o.descr:'');return o;});
  return fn(Array.isArray(rows)?r2:r2[0]);});}
Comp.prototype.siteDuWo=function(f){var c=norm(f&&f.client);return c?this.D.sites.filter(function(s){return norm(s.nom)===c;})[0]||null:null;};
Comp.prototype.ceduleHiv=function(wo,site,nouveau){var self=this,H=window.SAHiv,names=this.names(),now=nowIso(),odt=String(wo.odt||'').trim()||((/^ODT : (.+)$/m.exec(wo.descr||'')||[])[1]||'').trim();
  var techs=idList(wo.assignes,wo.assigne).map(function(i){return names[i]||i;}).join(', ');
  var creer=function(){var cl=self.clientById&&self.clientById(site.client_id);
    var d=H.blank({date:wo.date||iso(new Date()),site:site.nom,chef:techs,courriel:site.email||'',plan:H.planPourSite(site,self.D.gab||[],self.adjDe?self.adjDe(site.id):[])});
    d.info.odt=odt;d.info.wo_id=wo.id;
    var row=Object.assign(H.toReport(d,{site_id:String(site.id),site_nom:site.nom,client:cl?cl.nom:'',prepare_par:'Soucy Aquatik'}),
      {id:pmmId(),status:'planifie',wo_id:wo.id,odt:odt,created_by:self.user.id,created_at:now,updated_at:now});
    return postRows('rapports_hivernage',[row]).catch(function(e){if(!colManquante(e,['wo_id','odt']))throw e;return postRows('rapports_hivernage',sansCols(row,['wo_id','odt']));})
      .then(function(ins){auditT(self,'CREATION','rapports_hivernage',row.id,{cedule:true,wo_id:wo.id,odt:odt});self.docs.hv=undefined;return' · cédule d’hivernement créée dans le site';});};
  /* Déjà une cédule pour ce bon ? encore planifiée → date, techniciens et ODT suivent le bon ; commencée → on n'y touche pas */
  if(nouveau)return creer().catch(function(e){return' — cédule d’hivernement NON créée : '+netMsg(e);});
  return rest('GET','rapports_hivernage?wo_id=eq.'+encodeURIComponent(wo.id)+'&select=id,status').then(function(L){
      if(!L.length)return creer();var p=L.filter(function(r){return r.status==='planifie';});if(!p.length)return'';
      return Promise.all(p.map(function(r){return rest('PATCH','rapports_hivernage?id=eq.'+encodeURIComponent(r.id),{date_inspection:wo.date,date_rapport:wo.date,technicien:techs,signataire_sa:techs,odt:odt,updated_at:now},'return=minimal');}))
        .then(function(){self.docs.hv=undefined;return' · cédule d’hivernement mise à jour';});},
    function(e){return colManquante(e,['wo_id'])?'':Promise.reject(e);})
    .catch(function(e){return' — cédule d’hivernement NON créée : '+netMsg(e);});};
function woDone(s){return s==='complete'||s==='facture'||s==='termine';}
/* ═════ Bon de travail prolongé sur d'autres journées (« Prolonger ») ═════
   Le travail n'est pas fini : chaque journée de plus est une tâche planning liée au bon (wo_id, description SUITE_DESCR),
   jamais une copie du bon. Partout (planning, Plan de Match, tournée sa-terrain), une tâche liée à un bon s'affiche comme
   ce bon, ces jours-là ; le jour même du bon n'est jamais compté deux fois. */
var SUITE_DESCR='Suite du bon de travail';
function joursPT(t,sauf){var out=[],d=new Date(t.date_debut+'T12:00:00'),fin=t.date_fin||t.date_debut;for(var x=iso(d);x<=fin&&out.length<62;d.setDate(d.getDate()+1),x=iso(d))if(x!==sauf)out.push(x);return out;}
function jourOuvrableApres(s){var d=new Date(s+'T12:00:00');do{d.setDate(d.getDate()+1);}while(d.getDay()===0||d.getDay()===6);return iso(d);}
function jourTxt(s){var d=new Date(s+'T12:00:00');return DLF[(d.getDay()+6)%7]+' '+fdateLong(s);}
/* Bon de travail auquel une tâche planning est liée (parmi tous les bons chargés), sinon null */
Comp.prototype.woDe=function(t){var D=this.D;if(!t||!t.wo_id||!D||!D.wo)return null;if(this._woIxSrc!==D.wo){var ix={};D.wo.forEach(function(w){ix[w.id]=w;});this._woIx=ix;this._woIxSrc=D.wo;}var w=this._woIx[t.wo_id];return w&&w.date&&t.statut!=='annule'?w:null;};
/* Dernier jour prévu d'un bon (sa date ou sa dernière journée de plus) : un bon prolongé n'est « en retard » qu'après */
Comp.prototype.woFin=function(w){var f=this.D&&this.D.suiteFin&&this.D.suiteFin[w.id];return f&&f>w.date?f:w.date;};
function splitIds(s){return String(s||'').split(/,\s*/).filter(Boolean);}
/* Ordre d'exécution (1, 2, 3…) saisi par le superviseur : les travaux numérotés d'abord, puis l'heure de début */
function ordreNum(v){var n=parseInt(v,10);return n>0?n:null;}
function parOrdre(a,b){var oa=ordreNum(a.o)||999,ob=ordreNum(b.o)||999;return oa-ob||(a.h||'99').localeCompare(b.h||'99');}
/* Libellé court : « 1. 08:00–10:30 », « 08:00 », « 2. » */
function creneauTxt(o,h,fin){o=ordreNum(o);var t=h?(fin&&fin>h?h+'–'+fin:h):'';return((o?o+'. ':'')+t).trim();}
/* Personnes d'un élément : assignes / emps sont des colonnes TEXTE en base ('["kael","cndiaye"]') ; repli sur assigne / emp (« a, b ») */
function idList(v,str){if(Array.isArray(v)&&v.length)return v.map(String);
  if(typeof v==='string'&&/^\s*\[/.test(v)){try{var a=JSON.parse(v);if(Array.isArray(a)&&a.length)return a.map(String);}catch(e){}}return splitIds(str);}
function auditT(self,action,table,id,details){fetch(SB+'/rest/v1/audit_log',{method:'POST',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=minimal'},H),
  body:JSON.stringify({acteur:self.user.id,acteur_nom:(self.user.prenom+' '+self.user.nom).trim(),action:action,ressource:table,ressource_id:id,details:details||null,appareil:'sa-admin'})}).catch(function(){});}
/* Demande du terrain → « Traitée » : sort du compte « Demandes ouvertes » et de l'alerte URGENCE */
/* Demande « Déblocage » (sa-terrain, 30/11/2026) : le technicien n'a pas fait un paramètre obligatoire du site (tâche du bon,
   relevés, photo, note) et demande l'OK pour dépuncher. « Accorder » → statut Approuvée : son téléphone le débloque ;
   « Refuser » → Refusée. Le punch fermé ainsi reste « à valider », avec ce qui manquait. */
function demOuverte(d){return['Traitée','Approuvée','Refusée'].indexOf(d.statut)<0;}
Comp.prototype.traiterDemande=function(d,statut){var self=this;if(this._dt)return;this._dt=true;statut=statut||(d.type==='Déblocage'?'Approuvée':'Traitée');
  rest('PATCH','demandes?id=eq.'+encodeURIComponent(d.id),{statut:statut,updated_at:new Date().toISOString()},'return=minimal')
    .then(function(){self._dt=false;auditT(self,'MODIFICATION','demandes',d.id,{action:statut==='Approuvée'?'deblocage_accorde':statut==='Refusée'?'deblocage_refuse':'demande_traitee',type:d.type,tech:d.tech||null,site:d.site_nom||null});
      self.flash(statut==='Approuvée'?'Déblocage accordé à '+(d.tech_nom||d.tech)+' : il peut dépuncher':statut==='Refusée'?'Déblocage refusé':'Demande marquée traitée');return self.load().then(function(){self.update();});})
    .catch(function(e){self._dt=false;self.flash('Demande non modifiée : '+e.message);});};
/* Bandeau « Demandes du terrain » (07/12/2026) : Charles ne trouvait pas où arrivent les demandes d'OK du superviseur
   (elles n'étaient que dans le flux du Monitoring, mêlées aux punchs). Le bandeau s'affiche en haut de TOUS les écrans
   de sa-admin tant qu'une demande est ouverte : Déblocage d'abord, puis Urgence, puis le reste ; Accorder / Refuser sur place.
   L'onglet du navigateur affiche aussi le nombre, pour le voir quand sa-admin est en arrière-plan. */
var DEM_ORDRE={'Déblocage':0,'Urgence':1};
Comp.prototype.demBanVals=function(){var self=this,D=this.D,MAX=4;
  var open=((D&&D.dem)||[]).filter(demOuverte).slice().sort(function(a,b){var oa=a.type in DEM_ORDRE?DEM_ORDRE[a.type]:2,ob=b.type in DEM_ORDRE?DEM_ORDRE[b.type]:2;
    return oa-ob||String(b.created_at||'').localeCompare(String(a.created_at||''));});
  var nDeb=open.filter(function(d){return d.type==='Déblocage';}).length,n=open.length;
  try{if(this._titre==null)this._titre=document.title.replace(/^\(\d+\)\s*/,'');document.title=(n?'('+n+') ':'')+this._titre;}catch(e){}
  var items=open.slice(0,MAX).map(function(d){var t=new Date(d.created_at),deb=d.type==='Déblocage',tod=iso(t)===iso(new Date());
    return{type:deb?'OK demandé':d.type,who:d.tech_nom||d.tech||'—',site:d.site_nom||'hors site',
      h:(tod?'':t.getDate()+' '+MOIS[t.getMonth()].slice(0,3)+'. ')+pad(t.getHours())+':'+pad(t.getMinutes()),
      txt:d.texte||d.motif||'',hasTxt:!!(d.texte||d.motif),okLbl:deb?'Accorder':'Marquer traitée',ok:function(){self.traiterDemande(d);},
      canRef:deb,ref:function(){self.traiterDemande(d,'Refusée');},hasPhoto:!!d.has_photo,openPhoto:function(){self.openDemPhoto(d.id);}};});
  return{hasDemBan:n>0,demBanTitre:nDeb?(nDeb>1?nDeb+' employés attendent ton OK':'Un employé attend ton OK')+(n>nDeb?' · '+(n-nDeb)+' autre(s) demande(s)':''):(n>1?n+' demandes du terrain à traiter':'1 demande du terrain à traiter'),
    demBan:items,demBanPlus:n>MAX?'+ '+(n-MAX)+' autre(s) dans Monitoring':'',hasDemBanPlus:n>MAX,demBanVoir:function(){self.go('monitoring');}};};
Comp.prototype.openFE=function(kind,id,preset){var self=this,p=preset||{},today=iso(new Date());
  if(kind==='pt'&&id&&/^bl-/.test(String(id))){this.openBlDe(id);return;}
  var blank={wo:{client:'',site:'',odt:'',type:'entretien',priorite:'normal',status:'ouvert',assignes:[],descr:'',notes:'',tasks:[],files:[],req_bassin:false,req_photo:false,req_notes:false,date:today,groupe_id:null,heure_debut:'',heure_fin:'',ordre:''},
    plan:{client:'',addr:'',site_id:null,heure:'07:00',heure_fin:'',ordre:'',emps:[],type:'entretien',descr:'',notes:'',wo_id:'',status:'assigned',date:today},
    pt:{titre:'',descr:'',emps:[],site_id:'',site_nom:'',date_debut:today,date_fin:today,heure_debut:'',heure_fin:'',ordre:'',statut:'assigne',recurrence:null}}[kind];
  if(!id){var f=Object.assign({},blank);
    if(p.site){var s=this.D.byId[p.site];if(s){if(kind==='wo'){f.client=s.nom;f.site=s.addr;}else if(kind==='plan'){f.client=s.nom;f.addr=s.addr;f.site_id=s.id;}else{f.site_id=s.id;f.site_nom=s.nom;f.titre=s.nom;}}}
    if(p.client&&kind==='wo'){f.client=p.client;f.site=p.siteAddr||f.site;}
    if(kind==='wo'){if(p.type)f.type=p.type;if(p.descr)f.descr=p.descr;}
    if(p.tech){if(kind==='wo')f.assignes=[p.tech];else f.emps=[p.tech];}
    var d0=p.debut||today;if(kind==='pt'){f.date_debut=d0;f.date_fin=d0;}else f.date=d0;
    this.setState({fe:{kind:kind,id:null,f:f,when:{mode:'jour',debut:d0,fin:'',rec:'hebdo',jours:{}},indep:false,busy:false,confirm:0,taskIn:''}});return;}
  this.setState({fe:{kind:kind,id:id,loading:true}});
  get(FE_KIND[kind][0]+'?id=eq.'+encodeURIComponent(id)+'&select=*').then(function(r){var x=r[0];if(!x){self.setState({fe:null});self.flash('Élément introuvable');return;}
    var f=Object.assign({},blank,x);['heure','heure_debut','heure_fin','ordre'].forEach(function(c){if(f[c]==null)f[c]='';});f.ordre=String(f.ordre);if(kind==='wo'){f.assignes=self.globIds(x.assignes,x.assigne);f.tasks=(x.tasks||[]).slice();f.files=(x.files||[]).slice();if(x.status==='termine')f.status='complete';}
    else f.emps=self.globIds(x.emps,x.emp);
    self.setState({fe:{kind:kind,id:id,f:f,orig:x,busy:false,confirm:0,taskIn:'',suite:kind==='wo'?null:[]}});if(kind==='wo'){self.feSuiteLoad(id);if(x.groupe_id)self.feSerieLoad(x.groupe_id);}}).catch(function(e){self.setState({fe:null});self.flash('Erreur : '+netMsg(e));});};
/* Journées de plus du bon ouvert dans l'éditeur (tâches planning liées par wo_id) */
Comp.prototype.feSuiteLoad=function(id){var self=this;get('planning_tasks?wo_id=eq.'+encodeURIComponent(id)+'&select=id,wo_id,descr,emp,date_debut,date_fin,heure_debut,heure_fin,statut').then(function(r){var fe=self.state.fe;
    if(fe&&fe.id===id)self.setState({fe:Object.assign({},fe,{suite:r.filter(function(t){return String(t.wo_id==null?id:t.wo_id)===String(id)&&t.statut!=='annule';})})});})
  .catch(function(){var fe=self.state.fe;if(fe&&fe.id===id)self.setState({fe:Object.assign({},fe,{suite:[]})});});};
Comp.prototype.feSuiteJours=function(){var fe=this.state.fe,out=[];(fe&&fe.suite||[]).forEach(function(t){joursPT(t,fe.f.date).forEach(function(d){if(out.indexOf(d)<0)out.push(d);});});return out.sort();};
Comp.prototype.feSuiteProchain=function(){var fe=this.state.fe,j=this.feSuiteJours(),last=[fe.f.date].concat(j).sort().pop()||iso(new Date());return jourOuvrableApres(last<iso(new Date())?iso(addDays(new Date(),-1)):last);};
/* « Prolonger » : le même bon de travail, aussi prévu ce jour-là (planning, Plan de Match, tournée sa-terrain) — rien n'est dupliqué */
/* Journées à ajouter par « Prolonger » : une seule, ou répétée selon une fréquence jusqu'à une date (jours déjà prévus exclus) */
Comp.prototype.feProlongerDates=function(){var fe=this.state.fe,f=fe.f,d=fe.suiteDate||this.feSuiteProchain(),deja=this.feSuiteJours().concat([f.date]);if(!d)return[];
  var L=fe.suiteRec&&fe.suiteRec!=='aucune'?(fe.suiteFin&&fe.suiteFin>=d?occurrences({debut:d,fin:fe.suiteFin,rec:fe.suiteRec,jours:(function(){var j={};j[new Date(d+'T12:00:00').getDay()]=true;return j;})()}).map(iso):[]):[d];
  return L.filter(function(x){return deja.indexOf(x)<0;});};
Comp.prototype.feProlonger=function(){var self=this,fe=this.state.fe;if(!fe||fe.kind!=='wo'||!fe.id||fe.busy||!fe.suite)return;var f=fe.f,d=fe.suiteDate||this.feSuiteProchain(),rep=fe.suiteRec&&fe.suiteRec!=='aucune';
  if(!d){this.flash('Choisissez la journée à ajouter');return;}
  if(rep&&(!fe.suiteFin||fe.suiteFin<d)){this.flash('Choisissez jusqu’à quelle date répéter la journée');return;}
  var dates=this.feProlongerDates();
  if(!dates.length){this.flash(rep?'Aucune nouvelle journée dans cette période':'Ce bon de travail est déjà prévu le '+jourTxt(d));return;}
  var names=this.names(),now=nowIso(),site=this.siteDuWo(f),ids=f.assignes||[],client=String(f.client||'').trim(),uid=this.user.id;
  var rows=dates.map(function(x){return{id:'adm-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),titre:client||'Bon de travail',descr:SUITE_DESCR,emp:ids.join(', '),emp_nom:ids.map(function(i){return names[i]||i;}).join(', '),
    site_id:site?String(site.id):'',site_nom:site?site.nom:client,wo_id:fe.id,date_debut:x,date_fin:x,heure_debut:fe.suiteHD||'',heure_fin:fe.suiteHF||'',statut:'assigne',recurrence:null,created_by:uid,created_at:now,updated_at:now};});
  if(rows[0].heure_debut&&rows[0].heure_fin&&rows[0].heure_fin<=rows[0].heure_debut){this.flash('L’heure de fin doit suivre l’heure de début');return;}
  this.setState({fe:Object.assign({},fe,{busy:true})});var last=dates[dates.length-1];
  postRows('planning_tasks',rows).then(function(ins){rows.forEach(function(r){auditT(self,'CREATION','planning_tasks',r.id,{action:'bon_prolonge',wo_id:fe.id,date:r.date_debut,freq:rep?fe.suiteRec:null});});
    var cur=self.state.fe;if(cur&&cur.id===fe.id)self.setState({fe:Object.assign({},cur,{busy:false,suiteDate:'',suiteHD:'',suiteHF:'',suiteRec:'aucune',suiteFin:'',suite:(cur.suite||[]).concat(ins.length?ins:rows)})});
    if(self.D.suiteFin&&!(self.D.suiteFin[fe.id]>=last))self.D.suiteFin[fe.id]=last;
    self.pl={};self._pl={};self.rng={};self.flash(dates.length>1?'Bon de travail prolongé : '+dates.length+' journées ajoutées jusqu’au '+fdate(last):'Bon de travail prolongé : aussi prévu '+jourTxt(d).toLowerCase());})
   .catch(function(e){var cur=self.state.fe;if(cur)self.setState({fe:Object.assign({},cur,{busy:false})});self.flash('Échec — rien n’a été ajouté : '+netMsg(e));});};
/* Une journée de plus a SES techniciens et SES heures : les changer ne touche ni le bon ni ses autres journées */
Comp.prototype.feSuiteMaj=function(t,patch,msg){var self=this,fe=this.state.fe;if(!fe||fe.busy)return;var names=this.names(),b=Object.assign({},patch,{updated_at:nowIso()});
  if(b.emps){b.emp=b.emps.join(', ');b.emp_nom=b.emps.map(function(i){return names[i]||i;}).join(', ');delete b.emps;}
  var hd='heure_debut'in b?b.heure_debut:t.heure_debut,hf='heure_fin'in b?b.heure_fin:t.heure_fin;if(hd&&hf&&hf<=hd){this.flash('L’heure de fin doit suivre l’heure de début');this.update();return;}
  var loc=function(o){var cur=self.state.fe;if(cur&&cur.id===fe.id)self.setState({fe:Object.assign({},cur,{busy:false,suite:(cur.suite||[]).map(function(x){return x.id===t.id?Object.assign({},x,o):x;})})});};
  loc(b);rest('PATCH','planning_tasks?id=eq.'+encodeURIComponent(t.id),b).then(function(r){if(!r.length)throw new Error('journée introuvable');auditT(self,'MODIFICATION','planning_tasks',t.id,{action:'journee_modifiee',wo_id:fe.id,date:t.date_debut,champs:Object.keys(patch)});
      self.pl={};self._pl={};self.rng={};self.flash(msg);})
    .catch(function(e){loc({emp:t.emp,emp_nom:t.emp_nom,heure_debut:t.heure_debut,heure_fin:t.heure_fin});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Jour 1 (le bon lui-même) : date et heures modifiables en tout temps, enregistrées tout de suite comme les autres journées */
Comp.prototype.feJour1=function(patch){var self=this,fe=this.state.fe;if(!fe||fe.kind!=='wo'||!fe.id||fe.busy)return;var f=fe.f,nf=Object.assign({},f,patch);
  if(!nf.date){this.flash('Choisissez la date du bon');this.update();return;}
  if(nf.heure_debut&&nf.heure_fin&&nf.heure_fin<=nf.heure_debut){this.flash('L’heure de fin doit suivre l’heure de début');this.update();return;}
  if(patch.date&&this.feSuiteJours().indexOf(patch.date)>=0){this.flash('Le bon est déjà prolongé au '+jourTxt(patch.date)+' : retirez d’abord cette journée');this.update();return;}
  var b=Object.assign({},patch,{updated_at:nowIso()}),av={date:f.date,heure_debut:f.heure_debut,heure_fin:f.heure_fin};
  var set=function(o){var cur=self.state.fe;if(cur&&cur.id===fe.id)self.setState({fe:Object.assign({},cur,{f:Object.assign({},cur.f,o)})});};
  set(patch);rest('PATCH','workorders?id=eq.'+encodeURIComponent(fe.id),b).then(function(r){if(!r.length)throw new Error('bon introuvable');auditT(self,'MODIFICATION','workorders',fe.id,{action:'jour1_modifie',champs:Object.keys(patch)});
      var w=self.D.wo.filter(function(x){return x.id===fe.id;})[0];if(w)Object.assign(w,patch);self.pl={};self._pl={};self.rng={};
      var hiv=patch.date&&nf.type==='hivernement'&&self.siteDuWo(nf);return(hiv?self.ceduleHiv(r[0],hiv):Promise.resolve('')).then(function(m){self.flash((patch.date?'Date du bon : '+jourTxt(patch.date).toLowerCase():'Heure du bon enregistrée')+m);self.update();});})
    .catch(function(e){set(av);self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.feSuiteRetirer=function(t){var self=this,fe=this.state.fe;if(!fe||fe.busy)return;this.setState({fe:Object.assign({},fe,{busy:true})});
  rest('DELETE','planning_tasks?id=eq.'+encodeURIComponent(t.id)).then(function(){auditT(self,'SUPPRESSION','planning_tasks',t.id,{action:'journee_retiree',wo_id:fe.id,date:t.date_debut});
    var cur=self.state.fe;if(cur&&cur.id===fe.id)self.setState({fe:Object.assign({},cur,{busy:false,suite:(cur.suite||[]).filter(function(x){return x.id!==t.id;})})});
    if(self.D.suiteFin)delete self.D.suiteFin[fe.id];self.pl={};self._pl={};self.rng={};self.flash('Journée retirée : '+jourTxt(t.date_debut).toLowerCase());})
   .catch(function(e){var cur=self.state.fe;if(cur)self.setState({fe:Object.assign({},cur,{busy:false})});self.flash('Échec — rien n’a été retiré : '+netMsg(e));});};
Comp.prototype.feSet=function(k,v){var fe=this.state.fe,o={};o[k]=v;this.setState({fe:Object.assign({},fe,{f:Object.assign({},fe.f,o),confirm:0})});};
Comp.prototype.feDates=function(){var fe=this.state.fe,w=fe.when;if(fe.id)return[fe.kind==='pt'?fe.f.date_debut:fe.f.date];if(!w.debut)return[];
  if(w.mode==='jour')return[w.debut];
  if(w.mode==='plage'){if(!w.fin||w.fin<w.debut)return[];var out=[],d=new Date(w.debut+'T12:00:00'),e=new Date(w.fin+'T12:00:00');for(;d<=e&&out.length<120;d.setDate(d.getDate()+1))out.push(iso(d));return out;}
  return occurrences({debut:w.debut,fin:w.fin,rec:w.rec,jours:w.jours}).map(iso);};
function woBody(f,now){return{client:String(f.client).trim(),site:String(f.site||'').trim(),odt:String(f.odt||'').trim(),type:f.type,priorite:f.priorite,status:f.status,assignes:f.assignes,assigne:f.assignes.join(', '),descr:String(f.descr||'').trim(),notes:String(f.notes||'').trim(),
    tasks:f.tasks,files:f.files,req_bassin:!!f.req_bassin,req_photo:!!f.req_photo,req_notes:!!f.req_notes,heure_debut:f.heure_debut||'',heure_fin:f.heure_fin||'',ordre:ordreNum(f.ordre),updated_at:now};}
/* Tâches d'un bon = critères obligatoires de CHAQUE visite : une visite à venir reçoit la liste du bon, toutes à refaire
   (seules les tâches déjà cochées sur cette visite-là gardent leur coche). */
function tachesVisite(liste,deja){var fait={};(Array.isArray(deja)?deja:[]).forEach(function(t){if(t&&typeof t==='object'&&t.done)fait[t.id?'i:'+t.id:'l:'+t.label]=1;});
  return(liste||[]).map(function(t){return{id:t.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6),label:t.label,done:!!(fait['i:'+t.id]||fait['l:'+t.label])};});}
function memesTaches(a,b){var k=function(L){return JSON.stringify((L||[]).map(function(t){return[t.id||'',t.label];}));};return k(a)===k(b);}
/* ═════ Bon récurrent modifiable après sa création (30/11/2026) : une visite = un bon (groupe_id commun) ═════ */
var SERIE_CHAMPS=['client','site','odt','type','priorite','descr','notes','req_bassin','req_photo','req_notes','heure_debut','heure_fin','ordre','assigne','tasks'];
function valCmp(k,v){if(k==='tasks')return JSON.stringify((Array.isArray(v)?v:[]).map(function(t){return[t&&t.id||'',t&&t.label||''];}));if(k==='ordre')return String(ordreNum(v)||'');if(typeof v==='boolean')return v?'1':'';return v==null?'':String(v).trim();}
/* Champs changés par rapport au bon tel qu'il a été ouvert */
function champsChanges(body,orig){var o=Object.assign({},orig,{assigne:idList(orig.assignes,orig.assigne).join(', ')});return SERIE_CHAMPS.filter(function(k){return valCmp(k,body[k])!==valCmp(k,o[k]);});}
/* Visites à venir encore modifiables : après cette date, ouvertes ou en cours */
Comp.prototype.serieApres=function(gid,date){return get('workorders?groupe_id=eq.'+encodeURIComponent(gid)+'&status=in.(ouvert,en_cours)&date=gt.'+date+'&select=*').then(function(r){return r.filter(function(w){return w.date>date;});});};
Comp.prototype.serieSuivantes=function(f,orig,body,now){var ch=champsChanges(body,orig);if(!ch.length)return Promise.resolve(0);
  return this.serieApres(f.groupe_id,f.date).then(function(r){return Promise.all(r.map(function(w){var b={updated_at:now};
      ch.forEach(function(k){if(k==='tasks'){var ts=w.tasks;if(typeof ts==='string'){try{ts=JSON.parse(ts);}catch(e){ts=[];}}b.tasks=tachesVisite(f.tasks,ts);}else if(k==='assigne'){b.assigne=body.assigne;b.assignes=body.assignes;}else b[k]=body[k];});
      return woEcrire(function(x){return rest('PATCH','workorders?id=eq.'+encodeURIComponent(w.id),x,'return=minimal');},b);})).then(function(){return r.length;});});};
Comp.prototype.feSerieLoad=function(gid){var self=this;get('workorders?groupe_id=eq.'+encodeURIComponent(gid)+'&select=id,date,status,assigne,assignes,heure_debut,heure_fin,tasks&order=date.asc').then(function(r){var fe=self.state.fe;
    if(fe&&fe.f&&fe.f.groupe_id===gid)self.setState({fe:Object.assign({},fe,{serie:r.filter(function(w){return w.groupe_id==null||w.groupe_id===gid;}).sort(function(a,b){return String(a.date).localeCompare(String(b.date));})})});})
  .catch(function(){var fe=self.state.fe;if(fe&&fe.f&&fe.f.groupe_id===gid)self.setState({fe:Object.assign({},fe,{serie:[]})});});};
/* Récurrence actuelle déduite des visites (aucune règle n'est gardée en base) : jours, fréquence, dernière date */
Comp.prototype.feSerieRegle=function(){var fe=this.state.fe,f=fe.f,L=(fe.serie||[]).filter(function(w){return w.date>=f.date;}),j={},d=L.map(function(w){return w.date;}).sort();
  L.forEach(function(w){j[new Date(w.date+'T12:00:00').getDay()]=true;});if(!Object.keys(j).length)j[new Date(f.date+'T12:00:00').getDay()]=true;
  var ecarts=[];for(var i=1;i<d.length;i++)ecarts.push(Math.round((new Date(d[i]+'T12:00:00')-new Date(d[i-1]+'T12:00:00'))/864e5));
  var bi=ecarts.length&&ecarts.every(function(e){return e>=14&&e%14===0;}),tous=function(a,b){return ecarts.length&&ecarts.every(function(e){return e>=a&&e<=b;});};
  var jmax=Math.max.apply(null,d.map(function(x){return+x.slice(8);}).concat([0])),memeDate=d.every(function(x){var t=new Date(x+'T12:00:00');return t.getDate()===Math.min(jmax,new Date(t.getFullYear(),t.getMonth()+1,0,12).getDate());}),memeJour=d.every(function(x){return new Date(x+'T12:00:00').getDay()===new Date(d[0]+'T12:00:00').getDay();});
  var rec=tous(365,366)?'annuel':tous(89,92)?'trimestriel':tous(28,31)&&memeDate?'mensuel':tous(28,35)&&memeJour&&!tous(28,28)?'mensuel_jour':bi?'bihebdo':'hebdo';
  return{fin:d[d.length-1]||f.date,rec:rec,jours:j,hd:f.heure_debut||'',hf:f.heure_fin||'',techs:(f.assignes||[]).slice()};};
Comp.prototype.feSerieEdit=function(){var fe=this.state.fe;if(!fe||!fe.serie)return;this.setState({fe:Object.assign({},fe,{rec:fe.rec?null:this.feSerieRegle()})});};
/* Nouvelles dates de la série à partir de cette visite (exclue), selon la règle choisie */
Comp.prototype.feSerieDates=function(){var fe=this.state.fe,r=fe&&fe.rec,f=fe&&fe.f;if(!r||!r.fin||r.fin<f.date)return[];
  return occurrences({debut:f.date,fin:r.fin,rec:r.rec,jours:r.jours||{}}).map(iso).filter(function(d){return d>f.date;});};
/* Une visite déjà commencée (statut autre qu'ouvert, ou une tâche cochée) n'est jamais supprimée par un changement de récurrence */
function visiteEntamee(w){var ts=w.tasks;if(typeof ts==='string'){try{ts=JSON.parse(ts);}catch(e){ts=[];}}return w.status!=='ouvert'||(Array.isArray(ts)&&ts.some(function(t){return t&&t.done;}));}
/* Supprime des visites et ce qui y est attaché (journées de plus, cédule d'hivernement encore planifiée) */
Comp.prototype.visitesSupprimer=function(L){var self=this;if(!L.length)return Promise.resolve([]);
  return rest('DELETE','workorders?id=in.('+L.map(function(w){return encodeURIComponent(w.id);}).join(',')+')').then(function(rows){rows.forEach(function(r){auditT(self,'SUPPRESSION','workorders',r.id,{action:'visite_retiree_serie',groupe_id:r.groupe_id});});
    if(rows.length)rest('DELETE','planning_tasks?wo_id=in.('+rows.map(function(r){return encodeURIComponent(r.id);}).join(',')+')&descr=eq.'+encodeURIComponent(SUITE_DESCR),null,'return=minimal').catch(function(){});
    rows.filter(function(r){return r.type==='hivernement';}).forEach(function(r){rest('DELETE','rapports_hivernage?wo_id=eq.'+encodeURIComponent(r.id)+'&status=eq.planifie').catch(function(){});});return rows;});};
/* Crée des visites (copies de cette visite : détails, tâches décochées, sans pièces jointes) aux dates données */
Comp.prototype.visitesCreer=function(f,dates,o){var self=this,now=nowIso(),body=Object.assign(woBody(f,now),{groupe_id:f.groupe_id});
  var rid=function(){return'adm-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);};
  var rows=dates.map(function(d){return Object.assign({},body,{id:rid(),date:d,status:'ouvert',assignes:o.techs.slice(),assigne:o.techs.join(', '),heure_debut:o.hd||'',heure_fin:o.hf||'',tasks:tachesVisite(f.tasks,[]),files:[],created_at:now,created_by:self.user.id});});
  if(!rows.length)return Promise.resolve([]);
  return woEcrire(function(b){return postRows('workorders',b);},rows).then(function(ins){ins.forEach(function(w){auditT(self,'CREATION','workorders',w.id,{action:'visite_recurrente',groupe_id:f.groupe_id});});
    var hivSite=f.type==='hivernement'?self.siteDuWo(f):null;if(!hivSite)return ins;
    return ins.reduce(function(p,w){return p.then(function(){return self.ceduleHiv(w,hivSite,true);});},Promise.resolve('')).then(function(){return ins;});});};
Comp.prototype.feSerieFin=function(msg){var self=this;this.pl={};this._pl={};this.rng={};this.series=null;var fe=this.state.fe;
  if(fe)this.setState({fe:Object.assign({},fe,{busy:false,rec:null,confirm:0})});if(fe&&fe.f.groupe_id)this.feSerieLoad(fe.f.groupe_id);this.flash(msg);return this.load().then(function(){self.update();});};
Comp.prototype.feSerieEchec=function(e){var cur=this.state.fe;if(cur)this.setState({fe:Object.assign({},cur,{busy:false})});this.flash('Échec — '+netMsg(e));};
/* Changer la récurrence à partir de cette visite : les visites à venir non commencées sont refaites selon la nouvelle règle
   (jours, fréquence, fin, heures, techniciens) ; une visite déjà commencée est gardée telle quelle. */
Comp.prototype.feSerieAppliquer=function(){var self=this,fe=this.state.fe;if(!fe||fe.busy||!fe.rec||!fe.f.groupe_id)return;var f=fe.f,r=fe.rec;
  if(!r.fin||r.fin<f.date){this.flash('La fin de la série doit suivre cette visite');return;}
  if(r.hd&&r.hf&&r.hf<=r.hd){this.flash('L’heure de fin doit suivre l’heure de début');return;}
  if(!(r.techs||[]).length){this.flash('Choisissez au moins un technicien pour les visites');return;}
  this.setState({fe:Object.assign({},fe,{busy:true})});var dates=this.feSerieDates();
  this.serieApres(f.groupe_id,f.date).then(function(apres){var garder=apres.filter(visiteEntamee),pris={};garder.forEach(function(w){pris[w.date]=1;});
      return self.visitesSupprimer(apres.filter(function(w){return!visiteEntamee(w);})).then(function(sup){
        return self.visitesCreer(f,dates.filter(function(d){return!pris[d];}),r).then(function(ins){auditT(self,'MODIFICATION','workorders',fe.id,{action:'recurrence_modifiee',groupe_id:f.groupe_id,fin:r.fin,freq:r.rec,retirees:sup.length,ajoutees:ins.length});
          return self.feSerieFin('Récurrence modifiée : '+ins.length+' visite'+(ins.length>1?'s':'')+' à venir jusqu’au '+fdate(r.fin)+(garder.length?' ('+garder.length+' déjà commencée'+(garder.length>1?'s':'')+' gardée'+(garder.length>1?'s':'')+')':''));});});})
    .catch(function(e){self.feSerieEchec(e);});};
/* Arrêter la série après cette visite : les visites à venir non commencées sont retirées, cette visite et le passé restent */
Comp.prototype.feSerieArreter=function(){var self=this,fe=this.state.fe;if(!fe||fe.busy||!fe.f.groupe_id)return;if(fe.confirm!==3){this.setState({fe:Object.assign({},fe,{confirm:3})});return;}var f=fe.f;
  this.setState({fe:Object.assign({},fe,{busy:true})});
  this.serieApres(f.groupe_id,f.date).then(function(apres){var garder=apres.filter(visiteEntamee);return self.visitesSupprimer(apres.filter(function(w){return!visiteEntamee(w);})).then(function(sup){
      auditT(self,'MODIFICATION','workorders',fe.id,{action:'serie_arretee',groupe_id:f.groupe_id,retirees:sup.length});
      return self.feSerieFin('Série arrêtée après le '+fdate(f.date)+' : '+sup.length+' visite'+(sup.length>1?'s':'')+' retirée'+(sup.length>1?'s':'')+(garder.length?' ('+garder.length+' déjà commencée'+(garder.length>1?'s':'')+' gardée'+(garder.length>1?'s':'')+')':''));});})
    .catch(function(e){self.feSerieEchec(e);});};
/* Ajouter une visite à la série, à une date au choix (copie de cette visite) */
Comp.prototype.feSerieAjouter=function(){var self=this,fe=this.state.fe;if(!fe||fe.busy||!fe.f.groupe_id)return;var f=fe.f,d=fe.serieDate;
  if(!d){this.flash('Choisissez la date de la visite à ajouter');return;}
  if((fe.serie||[]).some(function(w){return w.date===d;})){this.flash('La série a déjà une visite le '+jourTxt(d));return;}
  this.setState({fe:Object.assign({},fe,{busy:true})});
  this.visitesCreer(f,[d],{techs:f.assignes||[],hd:f.heure_debut,hf:f.heure_fin}).then(function(){var cur=self.state.fe;if(cur)cur.serieDate='';return self.feSerieFin('Visite ajoutée à la série : '+jourTxt(d).toLowerCase());}).catch(function(e){self.feSerieEchec(e);});};
/* Sortir cette visite de la série : elle reste un bon à part entière, les changements de série ne la toucheront plus */
Comp.prototype.feSerieDetacher=function(){var self=this,fe=this.state.fe;if(!fe||fe.busy||!fe.f.groupe_id)return;var gid=fe.f.groupe_id;this.setState({fe:Object.assign({},fe,{busy:true})});
  rest('PATCH','workorders?id=eq.'+encodeURIComponent(fe.id),{groupe_id:null,updated_at:nowIso()}).then(function(r){if(!r.length)throw new Error('bon introuvable');auditT(self,'MODIFICATION','workorders',fe.id,{action:'visite_detachee',groupe_id:gid});
    var cur=self.state.fe;if(cur&&cur.id===fe.id)self.setState({fe:Object.assign({},cur,{busy:false,serie:null,rec:null,f:Object.assign({},cur.f,{groupe_id:null}),orig:Object.assign({},cur.orig,{groupe_id:null})})});
    self.pl={};self._pl={};self.series=null;self.flash('Visite sortie de la série : c’est maintenant un bon à part');return self.load().then(function(){self.update();});}).catch(function(e){self.feSerieEchec(e);});};
/* Bon de travail temporaire (un seul jour) → bon récurrent : le bon devient la 1re visite d'une série (groupe_id) et chaque
   visite suivante est un bon à part entière (dates, heures et techniciens choisis ici, liste de tâches à refaire à chaque visite). */
Comp.prototype.feRecOuvrir=function(){var fe=this.state.fe;if(!fe||fe.kind!=='wo'||!fe.id||fe.f.groupe_id)return;var f=fe.f,d=f.date||iso(new Date()),j={};j[new Date(d+'T12:00:00').getDay()]=true;
  this.setState({fe:Object.assign({},fe,{rec:fe.rec?null:{debut:iso(addDays(new Date(d+'T12:00:00'),7)),fin:'',rec:'hebdo',jours:j,hd:f.heure_debut||'',hf:f.heure_fin||'',techs:(f.assignes||[]).slice()}})});};
Comp.prototype.feRecSet=function(o){var fe=this.state.fe;if(fe&&fe.rec)this.setState({fe:Object.assign({},fe,{rec:Object.assign({},fe.rec,o)})});};
Comp.prototype.feRecDates=function(){var fe=this.state.fe,r=fe&&fe.rec;if(!r||!r.debut||!r.fin||r.fin<r.debut)return[];var d0=fe.f.date;
  return occurrences({debut:r.debut,fin:r.fin,rec:r.rec,jours:r.jours||{}}).map(iso).filter(function(d){return d!==d0;});};
Comp.prototype.feRecurrence=function(){var self=this,fe=this.state.fe;if(!fe||fe.kind!=='wo'||!fe.id||fe.busy||!fe.rec||fe.f.groupe_id)return;var f=fe.f,r=fe.rec;
  if(!String(f.client).trim()){this.flash('Le client est requis');return;}
  if(!r.debut||!r.fin){this.flash('Choisissez la prochaine visite et la date de fin de la récurrence');return;}
  if(r.fin<r.debut){this.flash('La date de fin doit suivre la prochaine visite');return;}
  if(r.hd&&r.hf&&r.hf<=r.hd){this.flash('L’heure de fin doit suivre l’heure de début');return;}
  if(!(r.techs||[]).length){this.flash('Choisissez au moins un technicien pour les visites');return;}
  var dates=this.feRecDates();if(!dates.length){this.flash('Aucune visite dans cette période : vérifiez les jours et les dates');return;}
  var hivWo=f.type==='hivernement',hivSite=hivWo?this.siteDuWo(f):null;
  if(hivWo&&(!String(f.odt||'').trim()||!hivSite)){this.flash('Hivernement : ODT et site connu requis');return;}
  var now=nowIso(),gid='g'+Date.now().toString(36),names=this.names(),body=Object.assign(woBody(f,now),{groupe_id:gid});
  var rid=function(){return'adm-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);};
  var rows=dates.map(function(d){return Object.assign({},body,{id:rid(),date:d,status:'ouvert',assignes:r.techs.slice(),assigne:r.techs.join(', '),heure_debut:r.hd||'',heure_fin:r.hf||'',
    tasks:tachesVisite(f.tasks,[]),files:[],created_at:now,created_by:self.user.id});});
  this.setState({fe:Object.assign({},fe,{busy:true})});
  woEcrire(function(b){return rest('PATCH','workorders?id=eq.'+encodeURIComponent(fe.id),b);},body).then(function(x){if(!x.length)throw new Error('bon introuvable');
      return woEcrire(function(b){return postRows('workorders',b);},rows);})
    .then(function(ins){auditT(self,'MODIFICATION','workorders',fe.id,{action:'passe_en_recurrence',groupe_id:gid,visites:ins.length,freq:r.rec,fin:r.fin,techs:r.techs.map(function(i){return names[i]||i;}).join(', ')});
      ins.forEach(function(w){auditT(self,'CREATION','workorders',w.id,{action:'visite_recurrente',groupe_id:gid});});
      var msg='Bon passé en récurrence : '+ins.length+' visite'+(ins.length>1?'s':'')+' ajoutée'+(ins.length>1?'s':'')+' jusqu’au '+fdate(r.fin);
      return(hivWo?ins.reduce(function(p,w){return p.then(function(acc){return self.ceduleHiv(w,hivSite,true).then(function(m){return acc||m;});});},Promise.resolve('')):Promise.resolve('')).then(function(m){
        self.pl={};self._pl={};self.rng={};self.series=null;self.setState({fe:null});self.flash(msg+m);return self.load().then(function(){self.update();});});})
    .catch(function(e){var cur=self.state.fe;if(cur)self.setState({fe:Object.assign({},cur,{busy:false})});self.flash('Échec de la récurrence : '+netMsg(e));});};
/* Journées d'un bon « Du … au … » à la création : chacune peut être retirée, avoir ses heures et ses techniciens (sinon ceux du bon) */
Comp.prototype.fePlageJours=function(){var fe=this.state.fe,w=fe&&fe.when,f=fe&&fe.f;if(!w||w.mode!=='plage'||!w.debut||!w.fin||w.fin<w.debut)return[];var cfg=fe.jours||{},out=[];
  for(var d=new Date(w.debut+'T12:00:00'),e=new Date(w.fin+'T12:00:00');d<=e&&out.length<60;d.setDate(d.getDate()+1)){var ds=iso(d),c=cfg[ds]||{},we=d.getDay()===0||d.getDay()===6;
    out.push({d:ds,on:'on'in c?!!c.on:!we,hd:'hd'in c?c.hd:(f.heure_debut||''),hf:'hf'in c?c.hf:(f.heure_fin||''),techs:c.techs?c.techs.slice():(f.assignes||[]).slice(),perso:!!c.techs});}
  return out;};
Comp.prototype.fePlageSet=function(d,o){var fe=this.state.fe,cfg=Object.assign({},fe.jours||{});cfg[d]=Object.assign({},cfg[d]||{},o);this.setState({fe:Object.assign({},fe,{jours:cfg})});};
Comp.prototype.feSave=function(){var self=this,fe=this.state.fe;if(!fe||fe.busy||fe.loading)return;var f=fe.f,k=fe.kind,tb=FE_KIND[k][0],now=new Date().toISOString(),D=this.D,names=this.names();
  var nm=function(ids){return ids.map(function(i){return names[i]||i;}).join(', ');};
  if(k==='wo'&&!String(f.client).trim()){this.flash('Le client est requis');return;}
  if(k==='wo'&&Array.isArray(f.tasks)){f=Object.assign({},f,{tasks:tachesPropres(f.tasks)});fe=Object.assign({},fe,{f:f});this.state.fe=fe;}
  var hivWo=k==='wo'&&f.type==='hivernement',hivSite=hivWo?this.siteDuWo(f):null;
  if(hivWo&&!String(f.odt||'').trim()){this.flash('Le numéro d’ODT est requis pour un hivernement');return;}
  if(hivWo&&!hivSite){this.flash('Hivernement : choisissez le client dans la liste des sites, pour créer la cédule du site');return;}
  if(k==='plan'&&!String(f.client).trim()&&!f.wo_id){this.flash('Indiquez le client / site, ou liez un bon de travail');return;}
  if(k==='pt'&&!String(f.titre).trim()){this.flash('Le titre est requis');return;}
  if(k==='pt'&&(!f.date_debut||!f.date_fin||f.date_fin<f.date_debut)){this.flash('Dates invalides (la fin doit suivre le début)');return;}
  var hd=k==='plan'?f.heure:f.heure_debut;if(hd&&f.heure_fin&&f.heure_fin<=hd&&!(k==='pt'&&f.date_fin>f.date_debut)){this.flash('L’heure de fin doit suivre l’heure de début');return;}
  if(String(f.ordre||'').trim()&&!ordreNum(f.ordre)){this.flash('L’ordre doit être un nombre : 1, 2, 3…');return;}
  var site=D.sites.filter(function(s){return norm(s.nom)===norm(k==='pt'?f.site_nom:f.client);})[0]||(f.site_id&&D.byId[f.site_id])||null;
  var body;
  if(k==='wo')body=woBody(f,now);
  else if(k==='plan')body={client:String(f.client||'').trim(),addr:String(f.addr||'').trim()||(site?site.addr:''),site_id:site?site.id:(f.site_id||null),heure:f.heure||'',heure_fin:f.heure_fin||'',ordre:ordreNum(f.ordre),emps:f.emps,emp:f.emps.join(', '),type:f.type,descr:String(f.descr||'').trim(),notes:String(f.notes||''),wo_id:f.wo_id||null,status:f.status||'assigned',updated_at:now};
  else body={titre:String(f.titre).trim(),descr:String(f.descr||'').trim(),emp:f.emps.join(', '),emp_nom:nm(f.emps),site_id:site?site.id:'',site_nom:site?site.nom:String(f.site_nom||'').trim(),heure_debut:f.heure_debut||'',heure_fin:f.heure_fin||'',ordre:ordreNum(f.ordre),statut:f.statut,updated_at:now};
  var done=function(msg){self.pl={};self._pl={};self.setState({fe:null});self.flash(msg);return self.load().then(function(){self.update();});};
  var fail=function(e){self.setState({fe:Object.assign({},self.state.fe,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));};
  this.setState({fe:Object.assign({},fe,{busy:true})});
  if(fe.id){if(k==='pt'){body.date_debut=f.date_debut;body.date_fin=f.date_fin;}else body.date=f.date;
    (k==='wo'?woEcrire(function(b){return rest('PATCH',tb+'?id=eq.'+encodeURIComponent(fe.id),b);},body):rest('PATCH',tb+'?id=eq.'+encodeURIComponent(fe.id),body))
      .then(function(rows){if(!rows.length)throw new Error('élément introuvable');auditT(self,'MODIFICATION',tb,fe.id);
        /* Bon prolongé : ses journées de plus suivent le client du bon ; leurs techniciens et heures restent ceux de chaque journée */
        if(k==='wo'&&(fe.suite||[]).some(function(t){return t.descr===SUITE_DESCR;}))rest('PATCH','planning_tasks?wo_id=eq.'+encodeURIComponent(fe.id)+'&descr=eq.'+encodeURIComponent(SUITE_DESCR),{titre:body.client,site_nom:(hivSite||self.siteDuWo(f)||{}).nom||body.client,updated_at:now},'return=minimal').catch(function(){});
        /* Visite d'une série : « cette visite et les suivantes » recopie les champs CHANGÉS aux visites à venir encore ouvertes */
        var serie=(k==='wo'&&f.groupe_id&&fe.portee!=='visite')?self.serieSuivantes(f,fe.orig||{},body,now).catch(function(){return -1;}):Promise.resolve(0);
        return serie.then(function(n){var ms=n>1?' — appliqué aussi aux '+n+' visites suivantes':n===1?' — appliqué aussi à la visite suivante':n<0?' — ⚠️ visites suivantes non modifiées':'';
          return(hivWo?self.ceduleHiv(rows[0],hivSite):Promise.resolve('')).then(function(m){return done(FE_KIND[k][1]+' enregistré'+(k==='pt'?'e':'')+ms+m);});});}).catch(fail);return;}
  /* Bon de travail « Du … au … » : UN seul bon (jour 1) + une journée de plus par autre jour (tâches planning liées par wo_id,
     comme « Prolonger »), chacune avec ses heures et ses techniciens réglés dès la création. Jamais des bons séparés. */
  if(k==='wo'&&fe.when&&fe.when.mode==='plage'){var J=this.fePlageJours().filter(function(j){return j.on;});
    if(!J.length){this.setState({fe:Object.assign({},fe,{busy:false})});this.flash(fe.when.debut&&fe.when.fin?'Gardez au moins une journée':'Choisissez la première et la dernière journée');return;}
    if(J.some(function(j){return j.hd&&j.hf&&j.hf<=j.hd;})){this.setState({fe:Object.assign({},fe,{busy:false})});this.flash('L’heure de fin doit suivre l’heure de début (journée du '+fdate(J.filter(function(j){return j.hd&&j.hf&&j.hf<=j.hd;})[0].d)+')');return;}
    var j0=J[0],wid='adm-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),client=body.client;
    var wrow=Object.assign({},body,{id:wid,date:j0.d,groupe_id:null,heure_debut:j0.hd,heure_fin:j0.hf,assignes:j0.techs,assigne:j0.techs.join(', '),created_at:now,created_by:self.user.id});
    var wsite=hivSite||self.siteDuWo(f);
    var suites=J.slice(1).map(function(j,i){return{id:'adm-'+Date.now().toString(36)+i+Math.random().toString(36).slice(2,6),titre:client||'Bon de travail',descr:SUITE_DESCR,emp:j.techs.join(', '),emp_nom:nm(j.techs),
      site_id:wsite?String(wsite.id):'',site_nom:wsite?wsite.nom:client,wo_id:wid,date_debut:j.d,date_fin:j.d,heure_debut:j.hd,heure_fin:j.hf,statut:'assigne',recurrence:null,created_by:self.user.id,created_at:now,updated_at:now};});
    woEcrire(function(b){return postRows(tb,b);},[wrow]).then(function(ins){var w=ins[0]||wrow;auditT(self,'CREATION',tb,w.id,{action:'bon_multi_jours',journees:J.length});
        return(suites.length?postRows('planning_tasks',suites).then(function(r){r.forEach(function(t){auditT(self,'CREATION','planning_tasks',t.id,{action:'bon_prolonge',wo_id:w.id,date:t.date_debut});});}):Promise.resolve())
          .then(function(){return hivWo?self.ceduleHiv(w,hivSite,true):'';})
          .then(function(m){if(self.D.suiteFin&&suites.length)self.D.suiteFin[w.id]=J[J.length-1].d;self.rng={};return done('Bon de travail créé sur '+J.length+' journée'+(J.length>1?'s':'')+' : du '+fdate(J[0].d)+' au '+fdate(J[J.length-1].d)+(m||''));});}).catch(fail);return;}
  var dates=this.feDates();if(!dates.length){this.setState({fe:Object.assign({},fe,{busy:false})});this.flash('Choisissez la ou les dates');return;}
  var rid=function(){return'adm-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);},rows=[],gid=dates.length>1?('g'+Date.now().toString(36)):null;
  if(k==='pt'&&fe.when.mode==='plage'){dates=[fe.when.debut];}
  dates.forEach(function(d){
    if(k==='wo')rows.push(Object.assign({id:rid(),date:d,groupe_id:gid,created_at:now,created_by:self.user.id},body));
    else if(k==='plan')rows.push(Object.assign({id:rid(),date:d},body));
    else{var fin=fe.when.mode==='plage'?fe.when.fin:d,serie=gid?{serie:gid,freq:fe.when.rec,fin:fe.when.fin||null}:null;
      var groups=(fe.indep&&f.emps.length>1)?f.emps.map(function(e){return[e];}):[f.emps];
      groups.forEach(function(g){rows.push(Object.assign({},body,{id:rid(),emp:g.join(', '),emp_nom:nm(g),date_debut:d,date_fin:fin,recurrence:serie,created_by:self.user.id,created_at:now}));});}});
  (k==='wo'?woEcrire(function(b){return postRows(tb,b);},rows):postRows(tb,rows)).then(function(ins){ins.forEach(function(r){auditT(self,'CREATION',tb,r.id);});
    var msg=ins.length>1?ins.length+' '+FE_KIND[k][2]+' créé'+(k==='pt'?'e':'')+'s':FE_KIND[k][1]+' créé'+(k==='pt'?'e':'');
    /* Hivernement : chaque bon de travail créé reçoit sa cédule d'hivernement dans le site (une à la fois, dans l'ordre des dates) */
    if(!hivWo)return done(msg);
    return ins.reduce(function(p,r){return p.then(function(acc){return self.ceduleHiv(r,hivSite,true).then(function(m){return acc||m;});});},Promise.resolve('')).then(function(m){return done(msg+m);});}).catch(fail);};
Comp.prototype.feDelete=function(level){var self=this,fe=this.state.fe;if(!fe||!fe.id||fe.busy)return;if(fe.confirm!==level){this.setState({fe:Object.assign({},fe,{confirm:level})});return;}
  var tb=FE_KIND[fe.kind][0],td=iso(new Date()),path=tb+'?id=eq.'+encodeURIComponent(fe.id);
  if(level===2){if(fe.kind==='wo')path='workorders?groupe_id=eq.'+encodeURIComponent(fe.f.groupe_id)+'&status=eq.ouvert&date=gte.'+td;else path='planning_tasks?recurrence->>serie=eq.'+encodeURIComponent(fe.f.recurrence.serie)+'&statut=eq.assigne&date_debut=gte.'+td;}
  this.setState({fe:Object.assign({},fe,{busy:true})});
  rest('DELETE',path).then(function(rows){rows.forEach(function(r){auditT(self,'SUPPRESSION',tb,r.id);});
    /* Bon de travail d'hivernement supprimé : sa cédule encore « planifiée » (rien de rempli) part avec lui ; une liste commencée reste */
    if(fe.kind==='wo'&&rows.length)rest('DELETE','planning_tasks?wo_id=in.('+rows.map(function(r){return encodeURIComponent(r.id);}).join(',')+')&descr=eq.'+encodeURIComponent(SUITE_DESCR),null,'return=minimal').catch(function(){});
    if(fe.kind==='wo')rows.filter(function(r){return r.type==='hivernement';}).forEach(function(r){rest('DELETE','rapports_hivernage?wo_id=eq.'+encodeURIComponent(r.id)+'&status=eq.planifie').catch(function(){});});
    self.pl={};self._pl={};self.setState({fe:null});self.flash(rows.length+' supprimé'+(rows.length>1?'s':'')+' — une copie de sécurité est conservée');return self.load().then(function(){self.update();});})
    .catch(function(e){self.setState({fe:Object.assign({},self.state.fe,{busy:false})});self.flash('Échec — rien n’a été supprimé : '+netMsg(e));});};
/* Pièce jointe : image recompressée (comme au terrain), PDF gardé tel quel s'il reste raisonnable */
Comp.prototype.feAddFile=function(){var self=this,inp=document.createElement('input');inp.type='file';inp.accept='image/*,application/pdf';inp.onchange=function(){var file=inp.files&&inp.files[0];if(!file)return;
  var add=function(data){var fe=self.state.fe;self.feSet('files',(fe.f.files||[]).concat([{data:data,name:file.name,addedBy:self.user.id,addedAt:new Date().toISOString()}]));};
  if(/^image\//.test(file.type)){var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var k=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);add(c.toDataURL('image/jpeg',0.7));};img.src=u;}
  else{if(file.size>2e6){self.flash('PDF trop volumineux (max 2 Mo)');return;}var rd=new FileReader();rd.onload=function(){add(rd.result);};rd.readAsDataURL(file);}};inp.click();};
Comp.prototype.printWO=function(){var fe=this.state.fe;if(!fe||fe.kind!=='wo')return;var f=fe.f,names=this.names(),E=function(s){return String(s==null?'':s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});};
  var lab=function(L,v){return(L.filter(function(x){return x[0]===v;})[0]||['',v])[1];},done=f.tasks.filter(function(t){return t.done;}).length;
  var h='<!doctype html><meta charset="utf-8"><title>Bon de travail — '+E(f.client)+'</title><style>body{font:13px Arial,sans-serif;margin:24px}h1{font-size:20px;margin:0 0 4px}.m{display:flex;gap:22px;flex-wrap:wrap;margin:8px 0 14px}h2{font-size:14px;background:#e8f2fb;padding:5px 8px;margin:16px 0 0}.b{border:1px solid #c5d8ec;border-top:0;padding:8px;white-space:pre-wrap}table{border-collapse:collapse;width:100%}td{border:1px solid #c5d8ec;padding:4px 8px}.s{margin-top:34px;display:flex;gap:50px}.s div{border-top:1px solid #333;width:240px;font-size:11px;padding-top:3px}</style>'
    +'<h1>Bon de travail — '+E(f.client)+'</h1><div>'+E(lab(WO_TYPES,f.type))+' · Priorité '+E(lab(WO_PRIO,f.priorite))+' · '+E(lab(WO_STAT,f.status))+'</div>'
    +'<div class="m"><span><b>Site :</b> '+E(f.site||'—')+'</span><span><b>Date :</b> '+E(fdate(f.date))+'</span><span><b>Assigné(s) :</b> '+E(f.assignes.map(function(i){return names[i]||i;}).join(', ')||'—')+'</span></div>'
    +(f.descr?'<h2>Travaux à effectuer</h2><div class="b">'+E(f.descr)+'</div>':'')
    +(f.tasks.length?'<h2>Tâches ('+done+'/'+f.tasks.length+')</h2><table>'+f.tasks.map(function(t){return'<tr><td style="width:24px;text-align:center">'+(t.done?'☑':'☐')+'</td><td>'+E(t.label)+'</td></tr>';}).join('')+'</table>':'')
    +(f.notes?'<h2>Notes techniques</h2><div class="b">'+E(f.notes)+'</div>':'')+'<div class="s"><div>Signature (nom et prénom)</div><div>Date</div></div>';
  var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();};
Comp.prototype.feVals=function(){var self=this,fe=this.state.fe,D=this.D;if(!fe)return{feOpen:false};
  if(fe.loading)return{feOpen:true,feLoading:true,feReady:false,feTitle:'Chargement…',feClose:function(){self.setState({fe:null});},feCloseBg:function(e){if(e.target===e.currentTarget)self.setState({fe:null});}};
  var f=fe.f,k=fe.kind,isNew=!fe.id,set=function(key){return function(e){self.feSet(key,e.target.type==='checkbox'?e.target.checked:e.target.value);};};
  var opts=function(L,v){return L.map(function(x){return{v:x[0],l:x[1],sel:x[0]===v};});};
  var ids=k==='wo'?f.assignes:f.emps,techs=D.comptes.filter(function(c){return estAssignable(c)&&(D.statut[c.id]!=='inactif'||ids.indexOf(c.id)>=0);}).sort(triPersonne);
  var dates=this.feDates(),w=fe.when||{};
  var setW=function(key,v){self.setState({fe:Object.assign({},self.state.fe,{when:Object.assign({},self.state.fe.when,(function(){var o={};o[key]=v;return o;})())})});};
  var DLd=[['L',1],['M',2],['M',3],['J',4],['V',5],['S',6],['D',0]];
  var linked=k==='plan'?D.wo.filter(function(x){return!woDone(x.status);}).slice(0,200).map(function(x){return{v:x.id,l:x.client+' · '+fdate(x.date),sel:x.id===f.wo_id};}):[];
  return{feOpen:true,feLoading:false,feReady:true,feNew:isNew,feTitle:(isNew?'Nouveau · ':'')+FE_KIND[k][1]+(isNew?'':' — '+(f.client||f.titre||'')),isWO:k==='wo',isPlanF:k==='plan',isPT:k==='pt',
    woEntOn:k==='wo'&&!!D.hasEnt&&!!self.siteDuWo(f),woEnt:k==='wo'&&!!(self.siteDuWo(f)||{}).entretien,woEntSite:k==='wo'?((self.siteDuWo(f)||{}).nom||''):'',
    onWoEnt:function(e){var s=self.siteDuWo(self.state.fe.f);if(s)self.setEntretien(s.id,!!e.target.checked);},
    feKinds:isNew?[['wo','Bon de travail'],['plan','Créneau'],['pt','Tâche planning']].map(function(x){return Object.assign({label:x[1],go:function(){self.openFE(x[0],null,{debut:w.debut,tech:(ids||[])[0],site:self.state.fe.f.site_id||null});}},segS(k===x[0]));}):[],
    sitesList:D.sites.map(function(s){return{v:s.nom};}),
    fClient:f.client||'',onClient:function(e){var v=e.target.value,s=D.sites.filter(function(x){return norm(x.nom)===norm(v);})[0],o={client:v};if(s){if(k==='wo'&&!self.state.fe.f.site)o.site=s.addr;if(k==='plan'){o.addr=s.addr;o.site_id=s.id;}}
      self.setState({fe:Object.assign({},self.state.fe,{f:Object.assign({},self.state.fe.f,o),confirm:0})});},
    fSite:f.site||'',onSite:set('site'),fAddr:f.addr||'',onAddr:set('addr'),fTitre:f.titre||'',onTitre:set('titre'),fSiteNom:f.site_nom||'',onSiteNom:set('site_nom'),
    fTypes:opts(k==='plan'?PM_TYPES:WO_TYPES,f.type),onType:set('type'),fOdt:f.odt||'',onOdt:set('odt'),isHivWO:k==='wo'&&f.type==='hivernement',
    odtLbl:k==='wo'&&f.type==='hivernement'?'N° d’ODT (obligatoire)':'N° d’ODT (optionnel)',
    /* ODT déjà sur un autre bon de travail : signalé (un même ODT peut couvrir plusieurs bons, mais c'est souvent une erreur de saisie) */
    woOdtAvert:self._woOdtAv=(function(){var c=k==='wo'?odtCle(f.odt):'';if(!c)return'';var o=D.wo.filter(function(x){return x.id!==fe.id&&odtCle(x.odt)===c;});
      return o.length?'Cet ODT est déjà sur '+(o.length>1?o.length+' autres bons de travail':'un autre bon de travail')+' : '+o.slice(0,3).map(function(x){return[x.client,x.date?fdate(x.date):''].filter(Boolean).join(' · ');}).join(' ; '):'';})(),
    hasWoOdtAvert:!!self._woOdtAv,hasWoBl:k==='wo'&&!!fe.id&&!!String(f.odt||'').trim(),woBl:function(){self.blPourWo(self.state.fe.f,fe.id);},
    woBlLbl:(function(){if(k==='wo'&&fe.id&&self.docs.bl===undefined)self.loadDocs('bl');var c=odtCle(f.odt),L=Array.isArray(self.docs.bl)?self.docs.bl:[];return L.some(function(b){return odtCle(blOdt(b))===c&&b.status!=='livre';})?'Ouvrir le bon de livraison de cet ODT':'Créer le bon de livraison de cet ODT';})(),
    hivWoNote:k==='wo'&&f.type==='hivernement'?(this.siteDuWo(f)?'La cédule d’hivernement de « '+this.siteDuWo(f).nom+' » sera créée'+(isNew?' pour chaque date choisie':' (si elle n’existe pas déjà)')+' : liste « Hivernement » du site, avec cet ODT et les techniciens choisis.':'Choisissez le client dans la liste des sites : la cédule d’hivernement est créée dans la fiche du site.'):'',fPrios:opts(WO_PRIO,f.priorite),onPrio:set('priorite'),
    fStats:k==='wo'?opts(WO_STAT,f.status):k==='pt'?opts(PT_STAT,f.statut):opts([['assigned','Planifié'],['termine','Terminé']],f.status),onStat:set(k==='pt'?'statut':'status'),
    fDescr:f.descr||'',onDescr:set('descr'),fNotes:f.notes||'',onNotes:set('notes'),fHeure:f.heure||'',onHeure:set('heure'),fHD:f.heure_debut||'',onHD:set('heure_debut'),fHF:f.heure_fin||'',onHF:set('heure_fin'),fOrdre:f.ordre||'',onOrdre:set('ordre'),
    fDate:f.date||'',onDate:set('date'),fDD:f.date_debut||'',onDD:set('date_debut'),fDF:f.date_fin||'',onDF:set('date_fin'),fWo:linked,onWo:set('wo_id'),hasWoLinks:linked.length>0,
    fReqB:!!f.req_bassin,fReqP:!!f.req_photo,fReqN:!!f.req_notes,onReqB:set('req_bassin'),onReqP:set('req_photo'),onReqN:set('req_notes'),
    fTechs:techs.map(function(c){var on=ids.indexOf(c.id)>=0;return{l:(c.prenom+' '+c.nom).trim(),box:on?'var(--color-text)':'transparent',on:on,go:function(){var cur=(k==='wo'?self.state.fe.f.assignes:self.state.fe.f.emps).slice(),i=cur.indexOf(c.id);if(i>=0)cur.splice(i,1);else cur.push(c.id);self.feSet(k==='wo'?'assignes':'emps',cur);}};}),
    showIndep:k==='pt'&&isNew&&ids.length>1,indepLbl:fe.indep?'Une copie indépendante par technicien':'Tâche partagée par les techniciens',toggleIndep:function(){self.setState({fe:Object.assign({},self.state.fe,{indep:!self.state.fe.indep})});},
    fTasks:(function(){var L=f.tasks||[],n=L.length,bR=self.bonsReg();return L.map(function(t,i){return{label:t.label,num:bR.numeroter?(i+1)+'.':'',box:t.done?'var(--color-text)':'transparent',on:!!t.done,toggle:function(){var a=self.state.fe.f.tasks.slice();a[i]=Object.assign({},a[i],{done:!a[i].done});self.feSet('tasks',a);},
      del:function(){var a=self.state.fe.f.tasks.slice();a.splice(i,1);self.feTaches(a);},
      onLabel:function(e){var a=self.state.fe.f.tasks.slice();a[i]=Object.assign({},a[i],{label:e.target.value});self.feTaches(a);},
      aria:'Tâche '+(i+1),upDis:i===0,downDis:i===n-1,up:function(){self.feTaches(tacheDeplacer(self.state.fe.f.tasks,i,i-1));},down:function(){self.feTaches(tacheDeplacer(self.state.fe.f.tasks,i,i+1));},
      bg:self._tDrag===i?'var(--color-accent-100)':'transparent',
      dragStart:function(e){self._tDrag=i;try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));}catch(x){}},
      dragOver:function(e){if(self._tDrag==null)return;e.preventDefault();try{e.dataTransfer.dropEffect='move';}catch(x){}},
      drop:function(e){e.preventDefault();var de=self._tDrag;self._tDrag=null;if(de==null||de===i){self.update();return;}self.feTaches(tacheDeplacer(self.state.fe.f.tasks,de,i));},
      dragEnd:function(){if(self._tDrag!=null){self._tDrag=null;self.update();}}};});})(),
    taskIn:fe.taskIn||'',onTaskIn:function(e){self.setState({fe:Object.assign({},self.state.fe,{taskIn:e.target.value})});},
    addTask:function(){var v=tacheTexte(self.state.fe.taskIn);if(!v)return;self.feAjoutTaches([v]);},
    onTaskKey:function(e){if(e.key==='Enter'){e.preventDefault();var v=tacheTexte(self.state.fe.taskIn);if(v)self.feAjoutTaches([v]);}},
    onTaskPaste:function(e){var t='';try{t=(e.clipboardData||window.clipboardData).getData('text');}catch(x){}var l=String(t||'').split(/\r?\n/).filter(function(x){return x.trim();});if(l.length<2)return;e.preventDefault();self.feAjoutTaches(l);self.flash(l.length+' tâches ajoutées');},
    fSpell:self.bonsReg().correcteur?'true':'false',fLang:{fr:'fr-CA',en:'en-CA',auto:null}[self.bonsReg().langue],
    orthoOn:self.bonsReg().verif,orthoGo:function(){self.feOrtho();},orthoBusy:!!(fe.ortho&&fe.ortho.busy),orthoLbl:fe.ortho&&fe.ortho.busy?'Vérification…':'Vérifier l’orthographe',
    orthoErr:(fe.ortho&&fe.ortho.err)||'',orthoOk:!!(fe.ortho&&fe.ortho.fait&&!(fe.ortho.issues||[]).length),orthoOkTxt:fe.ortho&&fe.ortho.perime?'Plus de faute dans la dernière vérification (le texte a changé depuis : revérifiez au besoin).':'Aucune faute trouvée.',
    orthoHas:!!(fe.ortho&&(fe.ortho.issues||[]).length),orthoNb:(function(){var m=fe.ortho&&(fe.ortho.issues||[]).length;return m?m+' correction'+(m>1?'s':'')+' proposée'+(m>1?'s':''):'';})(),
    orthoTout:function(){self.feOrthoTout();},orthoFermer:function(){self.setState({fe:Object.assign({},self.state.fe,{ortho:null})});},
    orthoIssues:((fe.ortho&&fe.ortho.issues)||[]).map(function(x){return{nom:x.nom,mot:x.mot,msg:x.msg,sans:!x.reps.length,
      reps:x.reps.map(function(r){return{v:r,go:function(){self.feOrthoAppliquer(x.n,r);}};}),ign:function(){self.feOrthoAppliquer(x.n,null);}};}),
    bonsReg:(function(){var r=self.bonsReg();return[
      {l:'Numéroter les tâches',on:r.numeroter,go:function(){self.setBonsReg({numeroter:!r.numeroter});}},
      {l:'Souligner les fautes pendant la frappe',on:r.correcteur,go:function(){self.setBonsReg({correcteur:!r.correcteur});}},
      {l:'Bouton « Vérifier l’orthographe »',on:r.verif,go:function(){self.setBonsReg({verif:!r.verif});}}].map(function(x){return Object.assign(x,{box:x.on?'var(--color-text)':'transparent'});});})(),
    bonsLangues:BONS_LANGUES.map(function(x){var on=self.bonsReg().langue===x[0];return Object.assign({label:x[1],go:function(){if(!on)self.setBonsReg({langue:x[0]});}},segS(on));}),
    bonsRegOuvert:!!fe.regOuvert,bonsRegToggle:function(){self.setState({fe:Object.assign({},self.state.fe,{regOuvert:!self.state.fe.regOuvert})});},
    fFiles:(f.files||[]).map(function(x,i){var src=x.data||x.url||'';return{name:x.name||('Fichier '+(i+1)),has:!!src,open:function(){var ww=window.open('','_blank');if(ww){ww.document.write(/^data:application\/pdf/.test(src)?'<iframe src="'+src+'" style="border:0;width:100%;height:100vh"></iframe>':'<img src="'+src+'" style="max-width:100%">');ww.document.close();}},
      del:function(){var a=self.state.fe.f.files.slice();a.splice(i,1);self.feSet('files',a);}};}),addFile:function(){self.feAddFile();},
    whenJour:isNew&&w.mode==='jour',whenPlage:isNew&&w.mode==='plage',whenRec:isNew&&w.mode==='rec',
    whenModes:isNew?[['jour','Un jour'],['plage','Du … au …'],['rec','Récurrence']].map(function(x){return Object.assign({label:x[1],go:function(){setW('mode',x[0]);}},segS(w.mode===x[0]));}):[],
    wDebut:w.debut||'',onWDebut:function(e){setW('debut',e.target.value);},wFin:w.fin||'',onWFin:function(e){setW('fin',e.target.value);},
    recOpts:recFreqs(w.debut).map(function(x){return Object.assign({label:x[1],go:function(){setW('rec',x[0]);}},segS(w.rec===x[0]));}),
    dayToggles:REC_MOIS[w.rec]?[]:DLd.map(function(x){return Object.assign({l:x[0],go:function(){var j=Object.assign({},self.state.fe.when.jours);j[x[1]]=!j[x[1]];setW('jours',j);}},segS(!!(w.jours||{})[x[1]]));}),
    woPlage:isNew&&k==='wo'&&w.mode==='plage',
    woPlageJours:isNew&&k==='wo'&&w.mode==='plage'?this.fePlageJours().map(function(j){return{l:jourTxt(j.d),on:j.on,box:j.on?'var(--color-text)':'transparent',op:j.on?1:0.5,
      toggle:function(){self.fePlageSet(j.d,{on:!j.on});},hd:j.hd,hf:j.hf,onHD:function(e){self.fePlageSet(j.d,{hd:e.target.value||''});},onHF:function(e){self.fePlageSet(j.d,{hf:e.target.value||''});},
      techs:techs.map(function(c){var on=j.techs.indexOf(c.id)>=0;return{l:(c.prenom+' '+c.nom).trim(),on:on,box:on?'var(--color-text)':'transparent',go:function(){var cur=j.techs.slice(),i=cur.indexOf(c.id);if(i>=0)cur.splice(i,1);else cur.push(c.id);self.fePlageSet(j.d,{techs:cur});}};})};}):[],
    whenCount:isNew&&k==='wo'&&w.mode==='plage'?(function(){var J=self.fePlageJours().filter(function(j){return j.on;});return J.length?'1 bon de travail sur '+J.length+' journée'+(J.length>1?'s':'')+' : le même bon (tâches, notes, photos) est prévu chaque journée, sans copie. Fins de semaine décochées d’avance.':'Choisissez la première et la dernière journée';})():
    isNew?(k==='pt'&&w.mode==='plage'?(dates.length?'1 tâche du '+fdate(w.debut)+' au '+fdate(w.fin):'Choisissez les deux dates'):(dates.length?dates.length+' '+(dates.length>1?'éléments seront créés':'élément sera créé')+(dates.length>1?' ('+dates.slice(0,6).map(fdate).join(', ')+(dates.length>6?'…':'')+')':''):'Choisissez les dates')):'',
    feEditDate:!isNew,isNotPT:k!=='pt',feBusy:!!fe.busy,feSaveLbl:fe.busy?'Enregistrement…':(isNew?'Créer':'Enregistrer'),feSave:function(){self.feSave();},
    feCanDel:!isNew,feDel1Lbl:fe.confirm===1?'Confirmer la suppression':'Supprimer',feDel1:function(){self.feDelete(1);},
    feHasSerie:!isNew&&((k==='wo'&&!!f.groupe_id)||(k==='pt'&&!!(f.recurrence&&f.recurrence.serie))),feDel2Lbl:fe.confirm===2?'Confirmer : supprimer les à venir':'Supprimer les à venir de la série',feDel2:function(){self.feDelete(2);},
    fePrint:function(){self.printWO();},canPrint:k==='wo'&&!isNew,
    woRecShow:k==='wo'&&!isNew&&!f.groupe_id&&!woDone(f.status),woRecOpen:!!fe.rec,woRecToggle:function(){self.feRecOuvrir();},woRecToggleLbl:fe.rec?'Annuler la récurrence':'Passer ce bon en récurrence',
    woSerieNote:k==='wo'&&!isNew&&!!f.groupe_id?(fe.portee==='visite'?'Visite d’une série : vos changements (tâches comprises) ne toucheront que cette visite.':'Visite d’une série : les tâches ajoutées ou retirées ici s’appliquent aussi aux visites suivantes (voir « Enregistrer pour » plus haut). Elles sont obligatoires à chaque visite.'):'',
    woSerieShow:k==='wo'&&!isNew&&!!f.groupe_id,serieLoading:k==='wo'&&!!f.groupe_id&&!fe.serie,serieReady:k==='wo'&&!!f.groupe_id&&!!fe.serie,
    serieTitre:fe.serie?(function(){var L=fe.serie,i=L.map(function(w){return w.id;}).indexOf(fe.id);return'Visite '+(i+1)+' sur '+L.length+(L.length?' · du '+fdate(L[0].date)+' au '+fdate(L[L.length-1].date):'');})():'',
    serieVisites:(fe.serie||[]).map(function(w){var cur=w.id===fe.id,ts=w.tasks;if(typeof ts==='string'){try{ts=JSON.parse(ts);}catch(e){ts=[];}}ts=Array.isArray(ts)?ts:[];
      return{l:jourTxt(w.date)+(w.heure_debut?' · '+creneauTxt(null,w.heure_debut,w.heure_fin):''),sous:[idList(w.assignes,w.assigne).map(function(i){return(D.comptes.filter(function(c){return c.id===i;})[0]||{prenom:i,nom:''}).prenom;}).join(', ')||'—',(function(st){return(WO_STAT.filter(function(x){return x[0]===st;})[0]||['',st])[1];})(w.status==='termine'?'complete':w.status),ts.length?ts.filter(function(t){return t&&t.done;}).length+'/'+ts.length+' tâches':''].filter(Boolean).join(' · '),
        fw:cur?700:400,bd:cur?'var(--color-text)':'var(--color-divider)',cur:cur,pasCur:!cur,open:function(){if(!cur)self.openFE('wo',w.id);}};}),
    porteeOpts:[['suivantes','Cette visite et les suivantes'],['visite','Cette visite seulement']].map(function(x){return Object.assign({label:x[1],go:function(){self.setState({fe:Object.assign({},self.state.fe,{portee:x[0]})});}},segS((fe.portee||'suivantes')===x[0]));}),
    serieEditOpen:!!(f.groupe_id&&fe.rec),serieEdit:function(){self.feSerieEdit();},serieEditLbl:fe.rec&&f.groupe_id?'Fermer':'Modifier la récurrence',
    serieAppliquer:function(){self.feSerieAppliquer();},serieAppliquerLbl:fe.busy?'Enregistrement…':'Appliquer aux visites à venir',
    serieArreter:function(){self.feSerieArreter();},serieArreterLbl:fe.confirm===3?'Confirmer : arrêter après cette visite':'Arrêter la série après cette visite',
    serieDate:fe.serieDate||'',onSerieDate:function(e){self.setState({fe:Object.assign({},self.state.fe,{serieDate:e.target.value})});},serieAjouter:function(){self.feSerieAjouter();},
    serieDetacher:function(){self.feSerieDetacher();},
    rDebut:(fe.rec||{}).debut||'',onRDebut:function(e){self.feRecSet({debut:e.target.value});},rFin:(fe.rec||{}).fin||'',onRFin:function(e){self.feRecSet({fin:e.target.value});},
    rHD:(fe.rec||{}).hd||'',onRHD:function(e){self.feRecSet({hd:e.target.value});},rHF:(fe.rec||{}).hf||'',onRHF:function(e){self.feRecSet({hf:e.target.value});},
    rFreq:recFreqs(fe.rec&&(fe.f.groupe_id?fe.f.date:fe.rec.debut)).map(function(x){return Object.assign({label:x[1],go:function(){var o={rec:x[0]},cur=self.state.fe;if(REC_MOIS[x[0]]&&cur&&cur.f&&cur.f.date&&!cur.f.groupe_id){var n=occurrences({debut:cur.f.date,fin:iso(addDays(new Date(cur.f.date+'T12:00:00'),400)),rec:x[0],jours:{}})[1];if(n)o.debut=iso(n);}self.feRecSet(o);}},segS((fe.rec||{}).rec===x[0]));}),
    rJours:REC_MOIS[(fe.rec||{}).rec]?[]:DLd.map(function(x){return Object.assign({l:x[0],go:function(){var j=Object.assign({},self.state.fe.rec.jours);j[x[1]]=!j[x[1]];self.feRecSet({jours:j});}},segS(!!((fe.rec||{}).jours||{})[x[1]]));}),
    rTechs:fe.rec?techs.map(function(c){var on=fe.rec.techs.indexOf(c.id)>=0;return{l:(c.prenom+' '+c.nom).trim(),box:on?'var(--color-text)':'transparent',on:on,go:function(){var cur=self.state.fe.rec.techs.slice(),i=cur.indexOf(c.id);if(i>=0)cur.splice(i,1);else cur.push(c.id);self.feRecSet({techs:cur});}};}):[],
    rCount:fe.rec?(function(){var L=f.groupe_id?self.feSerieDates():self.feRecDates();if(f.groupe_id)return L.length?'Après cette visite : '+L.length+' visite'+(L.length>1?'s':'')+' ('+L.slice(0,6).map(fdate).join(', ')+(L.length>6?'…':'')+'). Les visites à venir non commencées sont refaites ; celles déjà commencées sont gardées.':'Aucune visite après celle-ci : la série s’arrêtera ici.';return L.length?L.length+' visite'+(L.length>1?'s':'')+' ser'+(L.length>1?'ont':'a')+' ajoutée'+(L.length>1?'s':'')+' : '+L.slice(0,6).map(fdate).join(', ')+(L.length>6?'…':''):'Choisissez la prochaine visite, la date de fin et les jours.';})():'',
    rNbTaches:(f.tasks||[]).length?(f.tasks.length+' tâche'+(f.tasks.length>1?'s':'')+' obligatoire'+(f.tasks.length>1?'s':'')+' à chaque visite (à cocher avant de dépuncher).'):'Aucune tâche sur ce bon : ajoutez-en plus bas pour les rendre obligatoires à chaque visite.',
    rCreer:function(){self.feRecurrence();},rCreerLbl:fe.busy?'Création…':'Créer la série',
    woSuiteShow:k==='wo'&&!isNew,woSuiteLoading:k==='wo'&&!isNew&&!fe.suite,woSuiteReady:k==='wo'&&!isNew&&!!fe.suite,
    woSuite:k==='wo'&&!isNew&&fe.suite?(function(){var L=[{l:'Jour 1 · '+jourTxt(f.date)+' — date du bon',sous:'Techniciens du jour 1 : ceux du bon, plus bas. Date et heures enregistrées dès qu’on les change.',hasSous:true,edit0:true,d:f.date||'',hd:f.heure_debut||'',hf:f.heure_fin||'',onD:function(e){self.feJour1({date:e.target.value});},onHD:function(e){self.feJour1({heure_debut:e.target.value||''});},onHF:function(e){self.feJour1({heure_fin:e.target.value||''});},canDel:false,edit:false,techs:[],del:function(){}}],n=1,
      cpt=D.comptes.filter(function(c){return estAssignable(c)&&D.statut[c.id]!=='inactif';});
      fe.suite.map(function(t){return{t:t,j:joursPT(t,f.date)};}).filter(function(x){return x.j.length;}).sort(function(x,y){return x.j[0].localeCompare(y.j[0]);}).forEach(function(x){var t=x.t;
        L.push({l:x.j.length>1?'Jours '+(n+1)+' à '+(n+x.j.length)+' · du '+jourTxt(x.j[0])+' au '+jourTxt(x.j[x.j.length-1]):'Jour '+(n+1)+' · '+jourTxt(x.j[0]),canDel:t.descr===SUITE_DESCR,del:function(){self.feSuiteRetirer(t);},
          edit:t.descr===SUITE_DESCR,hasSous:false,sous:'',hd:t.heure_debut||'',hf:t.heure_fin||'',
          onHD:function(e){self.feSuiteMaj(t,{heure_debut:e.target.value||''},'Heure enregistrée pour '+jourTxt(t.date_debut).toLowerCase());},
          onHF:function(e){self.feSuiteMaj(t,{heure_fin:e.target.value||''},'Heure enregistrée pour '+jourTxt(t.date_debut).toLowerCase());},
          techs:(function(){var ids=splitIds(t.emp);return cpt.concat(ids.filter(function(i){return!cpt.some(function(c){return c.id===i;});}).map(function(i){return{id:i,prenom:i,nom:''};})).map(function(c){var on=ids.indexOf(c.id)>=0;
            return{l:(c.prenom+' '+c.nom).trim(),on:on,box:on?'var(--color-text)':'transparent',go:function(){var cur=splitIds(t.emp),i=cur.indexOf(c.id);if(i>=0)cur.splice(i,1);else cur.push(c.id);
              self.feSuiteMaj(t,{emps:cur},(on?'Retiré':'Ajouté')+' le '+jourTxt(t.date_debut).toLowerCase()+' seulement : '+(c.prenom+' '+c.nom).trim());}};});})()});n+=x.j.length;});return L;})():[],
    woSuiteHD:fe.suiteHD||'',onWoSuiteHD:function(e){self.setState({fe:Object.assign({},self.state.fe,{suiteHD:e.target.value})});},woSuiteHF:fe.suiteHF||'',onWoSuiteHF:function(e){self.setState({fe:Object.assign({},self.state.fe,{suiteHF:e.target.value})});},
    woSuiteAide:woDone(f.status)?'Ce bon de travail est complété.':'Le travail n’est pas fini ? Ajoutez une journée : le même bon de travail (tâches, notes, photos) est aussi prévu ce jour-là, dans le planning et dans la tournée du technicien. Rien n’est dupliqué. Chaque journée a ses techniciens et ses heures.',
    woSuiteDate:fe.suite?(fe.suiteDate||this.feSuiteProchain()):'',onWoSuiteDate:function(e){self.setState({fe:Object.assign({},self.state.fe,{suiteDate:e.target.value})});},
    woSuiteRecs:[['aucune','Une seule fois']].concat(recFreqs(fe.suite?(fe.suiteDate||this.feSuiteProchain()):'')).map(function(x){return{v:x[0],l:x[1],sel:(fe.suiteRec||'aucune')===x[0]};}),
    onWoSuiteRec:function(e){self.setState({fe:Object.assign({},self.state.fe,{suiteRec:e.target.value})});},woSuiteRepete:!!fe.suite&&!!fe.suiteRec&&fe.suiteRec!=='aucune',
    woSuiteFin:fe.suiteFin||'',onWoSuiteFin:function(e){self.setState({fe:Object.assign({},self.state.fe,{suiteFin:e.target.value})});},
    woSuiteRecTxt:fe.suite&&fe.suiteRec&&fe.suiteRec!=='aucune'?(function(){var L=self.feProlongerDates();return L.length?L.length+' journée'+(L.length>1?'s':'')+' ajoutée'+(L.length>1?'s':'')+' : '+L.slice(0,6).map(fdate).join(', ')+(L.length>6?'…':''):'Choisissez la date de fin.';})():'',
    woProlonger:function(){self.feProlonger();},woProlongerLbl:fe.busy?'Ajout…':(fe.suiteRec&&fe.suiteRec!=='aucune'?'Prolonger à ces dates':'Prolonger à cette date'),
    feClose:function(){self.setState({fe:null});},feCloseBg:function(e){if(e.target===e.currentTarget)self.setState({fe:null});}};};
/* Les anciens dialogues simplifiés ouvrent désormais l'éditeur complet */
Comp.prototype.openEdit=function(m){this.openFE(m.kind,m.id);};
/* Impressions du planning à l'image de Soucy Aquatik : logo, bandeau bleu, polices Barlow Condensed / Inter, couleurs des employés */
function daPrint(titre,sous,page){var H=window.SAHiv||{},bleu='#1B4F8C';
  return'<!doctype html><html lang="fr"><meta charset="utf-8"><title>'+escH(titre+' — '+sous)+'</title><style>'+(H.fontesCss?H.fontesCss():'')
    +'@page{size:'+page+';margin:10mm}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:10.5px/1.35 Inter,"Segoe UI",Arial,sans-serif;color:#1d2330;margin:0}'
    +'.da-tete{display:flex;align-items:center;gap:14px;background:'+bleu+';color:#fff;padding:10px 16px;border-radius:2px;margin-bottom:10px}.da-tete img{width:44px;height:44px;background:#fff;border-radius:2px;padding:3px}'
    +'.da-tete h1{font:700 26px/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;margin:0;letter-spacing:.01em}.da-tete .k{font-size:10px;color:#dbe5f2;margin-top:3px}.da-tete .d{margin-left:auto;text-align:right;font:600 15px "Barlow Condensed","Arial Narrow",Arial,sans-serif}.da-tete .d span{display:block;font:400 9.5px Inter,Arial,sans-serif;color:#dbe5f2}'
    +'.da-pied{margin-top:8px;display:flex;justify-content:space-between;color:#6b7380;font-size:9px;border-top:1px solid #dfe4eb;padding-top:4px}</style>'
    +'<div class="da-tete">'+(H.LOGO?'<img src="'+H.LOGO+'" alt="Soucy Aquatik">':'')+'<div><h1>'+escH(titre)+'</h1><div class="k">Soucy Aquatik · Centre des opérations</div></div><div class="d">'+escH(sous)+'<span>Imprimé le '+escH(fdate(iso(new Date())))+'</span></div></div>';}
function daPied(){return'<div class="da-pied"><span>Soucy Aquatik</span><span>Planning équipe · sa-admin</span></div>';}
Comp.prototype.ouvrirImpression=function(h){var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return null;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();return w;};
Comp.prototype.printPlanning=function(rows,days,label){var E=escH,vr=function(c,def){return/^var\(/.test(String(c||''))?def:(c||def);};
  var h=daPrint('Planning équipe',label,'letter landscape')+'<style>table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{border:1px solid #c9d1dc;padding:4px;vertical-align:top;text-align:left}'
    +'th{background:#e8eef6;color:#1B4F8C;font:700 13px "Barlow Condensed","Arial Narrow",Arial,sans-serif}.n b{font-weight:600;font-size:11px}.n .q{font-weight:600;margin-top:2px}.n .bar{height:3px;background:#e4e8ee;margin-top:3px}.n .bar i{display:block;height:100%}'
    +'.s{margin:0 0 4px;padding:3px 5px;border:1px solid #d5dbe3;border-left-width:4px;break-inside:avoid}.s.d{background:#eef1f4!important;color:#5b6573}.s .t{color:#3c4656}</style>'
    +'<table><tr><th style="width:16%">Technicien</th>'+days.map(function(d){return'<th>'+E(d.label)+'</th>';}).join('')+'</tr>'
    +rows.map(function(r){var c=vr(r.col,'#9aa5b1');return'<tr><td class="n" style="border-left:6px solid '+c+';background:'+vr(r.tete,'#fff')+'"><b>'+E(r.nom)+'</b><br>'+E(r.hours)+(r.reste?'<div class="q" style="color:'+r.resteFg+'">'+E(r.reste)+'</div><div class="bar"><i style="width:'+r.pct+'%;background:'+c+'"></i></div>':'')+'</td>'
      +r.cells.map(function(cl){return'<td>'+cl.slots.map(function(s){return'<div class="s'+(s.done?' d':'')+'" style="border-left-color:'+vr(s.col,'#9aa5b1')+';background:'+vr(s.bg,'#fff')+'"><b>'+E(s.h)+'</b> '+E(s.nom)+(s.tache?'<br><span class="t">'+E(s.tache)+'</span>':'')+(s.rec?' ↻':'')+(s.done?' ✓':'')+'</div>';}).join('')+'</td>';}).join('')+'</tr>';}).join('')+'</table>'+daPied();
  this.ouvrirImpression(h);};
Comp.prototype.openDlg=function(p){p=p||{};this.openFE(p.type==='Créneau'?'plan':p.type==='Tâche'?'pt':'wo',null,p);};

/* ═════════════ PLAN DE MATCH (table plan_match, même format que SA Platform) ═════════════
   Un plan = un ou plusieurs employés (emp « id1, id2 ») × un jour : véhicule, superviseur, résumé,
   sections {id,title,color,note,tasks:[{id,label,est,done,status,notes,photos,valide…}]}, obstacles, bons coups. */
var PMM_COLORS=[['bleu','Bleu','#1a5c9a'],['vert','Vert','#1d7a4a'],['orange','Orange','#c2410c'],['purple','Violet','#6d28d9']];
function pmmId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
Comp.prototype.loadPMM=function(day,force){var self=this;if(!force&&this.pmm[day]!==undefined)return Promise.resolve();this.pmm[day]=this.pmm[day]||null;
  return get('plan_match?date=eq.'+day+'&select=*').then(function(r){self.pmm[day]=r;self.update();}).catch(function(e){self.pmm[day]='err';self.pmmErr=netMsg(e);self.update();});};
/* Écriture sûre : relit le plan, applique fn sur la version du serveur, n'écrit que si personne ne l'a changé entre-temps. */
Comp.prototype.editPMM=function(id,fn,msg,tries){var self=this;tries=tries||0;
  return get('plan_match?id=eq.'+encodeURIComponent(id)+'&select=*').then(function(r){var row=r[0];if(!row)throw new Error('plan introuvable');var nr=fn(JSON.parse(JSON.stringify(row)));nr.updated_at=new Date().toISOString();delete nr.id;
    return fetch(SB+'/rest/v1/plan_match?id=eq.'+encodeURIComponent(id)+'&updated_at='+(row.updated_at==null?'is.null':'eq.'+encodeURIComponent(row.updated_at)),{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=representation'},H),body:JSON.stringify(nr)})
      .then(function(res){if(!res.ok)throw new Error('HTTP '+res.status);return res.json();}).then(function(rows){if(!rows.length){if(tries>=4)throw new Error('conflit, réessayez');return self.editPMM(id,fn,msg,tries+1);}
        auditT(self,'MODIFICATION','plan_match',id);if(msg)self.flash(msg);return self.loadPMM(rows[0].date,true);});})
    .catch(function(e){self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.openPMM=function(id,preset){var day=this.pmmDay();
  if(id){var p=(Array.isArray(this.pmm[day])?this.pmm[day]:[]).filter(function(x){return x.id===id;})[0];if(!p)return;
    this.setState({pb:{id:id,emps:splitIds(p.emp),date:p.date,vehicule:p.vehicule||'',superviseur:p.superviseur||'',resume:p.resume||'',sections:JSON.parse(JSON.stringify(p.sections||[])),confirm:false,busy:false}});return;}
  var pr=preset||{};this.setState({pb:{id:null,emps:pr.emp?[pr.emp]:[],date:day,vehicule:'',superviseur:(this.user.prenom+' '+this.user.nom).trim(),resume:'',sections:[{id:pmmId(),title:'',color:'bleu',note:'',tasks:[{id:pmmId(),label:'',est:'',notes:'',status:'À faire',done:false,photos:[]}]}],confirm:false,busy:false}});};
Comp.prototype.pbSet=function(fn){var pb=JSON.parse(JSON.stringify(this.state.pb));fn(pb);pb.confirm=false;this.setState({pb:pb});};
Comp.prototype.savePMM=function(){var self=this,pb=this.state.pb;if(!pb||pb.busy)return;if(!pb.emps.length){this.flash('Choisissez au moins un employé');return;}if(!pb.date){this.flash('Date requise');return;}
  var secs=pb.sections.map(function(s){return Object.assign({},s,{tasks:(s.tasks||[]).filter(function(t){return String(t.label||'').trim();})});}).filter(function(s){return String(s.title||'').trim()||s.tasks.length;});
  var now=new Date().toISOString(),body={emp:pb.emps.join(', '),date:pb.date,vehicule:pb.vehicule,superviseur:pb.superviseur,resume:pb.resume};
  var fin=function(){self.setState({pb:null});self.pmm={};return self.loadPMM(pb.date,true);};
  this.setState({pb:Object.assign({},pb,{busy:true})});
  if(!pb.id){postRows('plan_match',[Object.assign({id:pmmId(),sections:secs,obstacles:'',bonscoups:'',created_by:this.user.id,created_at:now,updated_at:now},body)])
      .then(function(r){auditT(self,'CREATION','plan_match',r[0]&&r[0].id);self.flash('Plan de Match créé');self.state.pmmDate=pb.date;return fin();}).catch(function(e){self.setState({pb:Object.assign({},self.state.pb,{busy:false})});self.flash('Échec : '+netMsg(e));});return;}
  // Garde ce que le technicien a coché/noté entre-temps (même tâche = même id)
  this.editPMM(pb.id,function(row){var cur={};(row.sections||[]).forEach(function(s){(s.tasks||[]).forEach(function(t){cur[t.id]=t;});});
    secs.forEach(function(s){s.tasks=s.tasks.map(function(t){var c=cur[t.id];return c?Object.assign({},t,{done:c.done,status:c.status,notes:c.notes,photos:c.photos&&c.photos.length?c.photos:t.photos,valide:c.valide,valideBy:c.valideBy,valideAt:c.valideAt}):t;});});
    return Object.assign(row,body,{sections:secs});},'Plan de Match enregistré').then(function(){self.state.pmmDate=pb.date;return fin();});};
Comp.prototype.deletePMM=function(){var self=this,pb=this.state.pb;if(!pb||!pb.id)return;if(!pb.confirm){this.setState({pb:Object.assign({},pb,{confirm:true})});return;}
  rest('DELETE','plan_match?id=eq.'+encodeURIComponent(pb.id)).then(function(){auditT(self,'SUPPRESSION','plan_match',pb.id);self.setState({pb:null});self.flash('Plan de Match supprimé');return self.loadPMM(pb.date,true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.validerTache=function(planId,taskId){var who=this.user.id;this.editPMM(planId,function(row){(row.sections||[]).forEach(function(s){(s.tasks||[]).forEach(function(t){if(t.id===taskId&&t.done){t.valide=true;t.valideBy=who;t.valideAt=new Date().toISOString();}});});return row;},'Tâche validée');};
Comp.prototype.pmmDay=function(){return this.state.pmmDate||iso(new Date());};
Comp.prototype.dayJobs=function(uid,day){var D=this.D,mon=iso(mondayOf(new Date(day+'T12:00:00'))),PL=this.pl[mon];if(!PL){if(!this._pl[mon]){var self=this;this._pl[mon]=1;this.loadPlan(mondayOf(new Date(day+'T12:00:00'))).then(function(){self.update();});}return[];}
  var me=this,has=function(s){return splitIds(s).indexOf(uid)>=0;},out=[];
  PL.wo.forEach(function(w){if(w.date===day&&has(w.assigne))out.push({kind:'wo',id:w.id,k:'Bon de travail',t:w.client+' — '+titreTravail(WO_TYPES,w,60,'Bon de travail'),h:w.heure_debut||'',o:w.ordre,fin:w.heure_fin||'',done:woDone(w.status),cur:w.status==='en_cours',st:w.status});});
  PL.plan.forEach(function(p){if(p.date===day&&has(p.emp))out.push({kind:'plan',id:p.id,k:'Créneau',t:(p.client||'')+' — '+titreTravail(PM_TYPES,p,60,'Intervention'),h:p.heure||'',o:p.ordre,fin:p.heure_fin||'',done:p.status==='termine'||p.status==='done',cur:p.status==='en_cours',st:p.status});});
  PL.pt.forEach(function(t){var w=me.woDe(t);if(w){if(t.date_debut<=day&&t.date_fin>=day&&day!==w.date&&has(t.emp))out.push({kind:'wo',id:w.id,k:'Bon de travail (suite)',t:w.client+' — '+titreTravail(WO_TYPES,w,60,'Bon de travail'),h:t.heure_debut||'',o:t.ordre,fin:t.heure_fin||'',done:woDone(w.status),cur:w.status==='en_cours',st:w.status});return;}
    if(t.date_debut<=day&&t.date_fin>=day&&has(t.emp))out.push({kind:'pt',id:t.id,k:'Tâche',t:(t.titre||'')+(t.site_nom&&t.site_nom!==t.titre?' — '+t.site_nom:''),h:t.heure_debut||'',o:t.ordre,fin:t.heure_fin||'',done:t.statut==='termine',cur:false,st:t.statut});});
  out.sort(parOrdre);out.forEach(function(j){j.hr=j.h;j.h=creneauTxt(j.o,j.h,j.fin);});return out;};
Comp.prototype.printPMMDay=function(){var self=this,day=this.pmmDay(),plans=Array.isArray(this.pmm[day])?this.pmm[day]:[],names=this.names(),D=this.D,E=function(s){return String(s==null?'':s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});};
  var emps=D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';}).sort(triPersonne),col={};PMM_COLORS.forEach(function(c){col[c[0]]=c[2];});
  var h='<!doctype html><meta charset="utf-8"><title>Plan de Match '+day+'</title><style>body{font:12px Arial,sans-serif;margin:16px}section{page-break-after:always}h1{font-size:18px;margin:0 0 2px}.m{margin:0 0 10px;color:#333}h3{color:#fff;padding:4px 8px;margin:10px 0 0;font-size:13px}.n{border:1px solid #c00;color:#900;padding:4px 8px;margin-top:6px}table{border-collapse:collapse;width:100%}td{border:1px solid #bbb;padding:4px 6px}.b{width:18px;text-align:center}.l{margin-top:14px}.ff{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.ff div{border:1px solid #bbb;min-height:60px;padding:4px}</style>';
  var n=0;emps.forEach(function(c){var p=plans.filter(function(x){return splitIds(x.emp).indexOf(c.id)>=0;})[0],jobs=self.dayJobs(c.id,day);if(!p&&!jobs.length)return;n++;
    h+='<section><h1>Plan de Match — '+E((c.prenom+' '+c.nom).trim())+'</h1><div class="m">'+E(fdate(day))+(p&&p.vehicule?' · Véhicule : '+E(p.vehicule):'')+(p&&p.superviseur?' · Superviseur : '+E(p.superviseur):'')+(p&&p.resume?'<br>'+E(p.resume):'')+'</div>';
    if(p)(p.sections||[]).forEach(function(s,i){h+='<h3 style="background:'+(col[s.color]||col.bleu)+'">'+E(s.title||('Section '+(i+1)))+'</h3>'+(s.note?'<div class="n">'+E(s.note)+'</div>':'')+'<table>'+(s.tasks||[]).map(function(t){return'<tr><td class="b">'+(t.done?'☑':'☐')+'</td><td>'+E(t.label)+(t.est?' ('+E(t.est)+' min)':'')+'</td></tr>';}).join('')+'</table>';});
    if(jobs.length)h+='<div class="l"><b>Travaux du jour</b><table>'+jobs.map(function(j){return'<tr><td class="b">'+(j.done?'☑':'☐')+'</td><td style="width:60px">'+E(j.h)+'</td><td style="width:110px">'+E(j.k)+'</td><td>'+E(j.t)+'</td></tr>';}).join('')+'</table></div>';
    h+='<div class="ff"><div><b>Obstacles</b><br>'+E(p&&p.obstacles||'')+'</div><div><b>Bons coups</b><br>'+E(p&&p.bonscoups||'')+'</div></div></section>';});
  if(!n){this.flash('Rien à imprimer pour cette journée');return;}
  var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();};
Comp.prototype.pmmVals=function(){var self=this,st=this.state,D=this.D,day=this.pmmDay();
  if(st.mod==='planmatch'&&this.pmm[day]===undefined)this.loadPMM(day);
  var plans=Array.isArray(this.pmm[day])?this.pmm[day]:[],col={};PMM_COLORS.forEach(function(c){col[c[0]]=c[2];});
  var shift=function(n){self.setState({pmmDate:iso(addDays(new Date(day+'T12:00:00'),n))});};
  var emps=st.mod==='planmatch'?D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';}).sort(triPersonne):[];
  /* Activité réelle de la journée : punchs de la feuille de temps + travaux (bons, créneaux, tâches), en cours / à faire / faits / en retard */
  var dMon=iso(mondayOf(new Date(day+'T12:00:00'))),dIdx=(new Date(day+'T12:00:00').getDay()+6)%7,isToday=day===iso(new Date());
  if(st.mod==='planmatch'&&!(D.ft||[]).some(function(f){return f.week===dMon;})&&this.ftw[dMon]===undefined)this.loadWeekFT(dMon);
  var ftRow=function(uid){return(D.ft||[]).filter(function(f){return f.uid===uid&&f.week===dMon;})[0]||(Array.isArray(self.ftw[dMon])?self.ftw[dMon].filter(function(f){return f.uid===uid;})[0]:null);};
  var jobItem=function(j,cls){return{txt:(j.h?j.h+' · ':'')+j.k+' — '+j.t,etat:cls,open:function(){self.openFE(j.kind,j.id);},bd:cls==='En cours'?'var(--color-accent-700)':cls==='En retard'?'var(--color-accent-900)':'var(--color-divider)',op:cls==='Fait'?0.6:1};};
  var tot={faits:0,total:0,cours:0,retard:0,punch:0};
  var cards=emps.map(function(c){var p=plans.filter(function(x){return splitIds(x.emp).indexOf(c.id)>=0;})[0],all=[],jobs=self.dayJobs(c.id,day);
    var fr0=ftRow(c.id),dd=fr0&&fr0.days&&fr0.days[dIdx],ts=(dd&&dd.tasks)||[],run=ts.filter(function(t){return t.active;})[0],hrs=ts.reduce(function(s,t){return s+(t.active||!t.end?0:(Number(t.hrs)||0));},0);
    jobs.forEach(function(j){if(run&&run.sourceId&&String(run.sourceId)===String(j.id))j.cur=true;});
    var late=D.wo.filter(function(w){return w.date&&self.woFin(w)<day&&!woDone(w.status)&&splitIds(w.assigne).indexOf(c.id)>=0;}).map(function(w){return{kind:'wo',id:w.id,k:'Bon de travail du '+fdate(w.date),t:w.client+(w.descr?' — '+String(w.descr).split('\n')[0].slice(0,50):''),h:''};});
    var enc=jobs.filter(function(j){return j.cur&&!j.done;}),todo=jobs.filter(function(j){return!j.cur&&!j.done;}),done=jobs.filter(function(j){return j.done;});
    tot.total+=jobs.length;tot.faits+=done.length;tot.cours+=enc.length;tot.retard+=late.length;if(run)tot.punch++;
    var live=run?'En punch : '+(run.lieu||'—')+' depuis '+run.start+(run.sourceLabel?' — '+run.sourceLabel:''):(ts.length?(isToday?'Hors punch':'Journée')+' · '+ts.length+' punch(s), '+fmtH(hrs)+(ts.length&&ts[ts.length-1].end?' · dernier : '+ts[ts.length-1].lieu+' jusqu’à '+ts[ts.length-1].end:''):(isToday?'Pas encore punché aujourd’hui':'Aucun punch ce jour'));
    if(p)(p.sections||[]).forEach(function(s){(s.tasks||[]).forEach(function(t){all.push(t);});});var dn=all.filter(function(t){return t.done;}).length;
    return{nom:(c.prenom+' '+c.nom).trim(),hasPlan:!!p,noPlan:!p,meta:p?[p.vehicule?'Véhicule : '+p.vehicule:'',p.superviseur?'Superviseur : '+p.superviseur:''].filter(Boolean).join(' · '):'',resume:p?p.resume||'':'',
      prog:all.length?dn+' / '+all.length+' tâches':'',pct:all.length?Math.round(dn/all.length*100):0,
      sections:p?(p.sections||[]).map(function(s,i){return{title:s.title||('Section '+(i+1)),bg:col[s.color]||col.bleu,note:s.note||'',hasNote:!!s.note,
        tasks:(s.tasks||[]).map(function(t){return{label:t.label+(t.est?' ('+t.est+' min)':''),etat:t.valide?'Validé':(t.done?'Fait — à valider':(t.status&&t.status!=='À faire'?t.status:'')),box:t.done?'var(--color-text)':'transparent',on:!!t.done,
          canVal:!!t.done&&!t.valide,valider:function(){self.validerTache(p.id,t.id);},notes:t.notes||''};})};}):[],
      obstacles:p?p.obstacles||'':'',bonscoups:p?p.bonscoups||'':'',hasFF:!!(p&&(p.obstacles||p.bonscoups)),
      live:live,liveBd:run?'var(--color-accent-700)':'var(--color-divider)',liveFw:run?700:400,_run:!!run,hrs:ts.length?fmtH(hrs):'',
      jobsCur:enc.map(function(j){return jobItem(j,'En cours');}),jobsTodo:todo.map(function(j){return jobItem(j,'À faire');}),jobsDone:done.map(function(j){return jobItem(j,'Fait');}),jobsLate:late.map(function(j){return jobItem(j,'En retard');}),
      hasJobs:jobs.length+late.length>0,jobsSum:jobs.length?done.length+' / '+jobs.length+' fait(s)':'',noJobs:!jobs.length&&!late.length,
      edit:function(){if(p)self.openPMM(p.id);else self.openPMM(null,{emp:c.id});},editLbl:p?'Modifier le plan':'Créer le plan'};});
  var pb=st.pb,pbV={pbOpen:!!pb};
  if(pb){pbV=Object.assign(pbV,{pbTitle:pb.id?'Modifier le Plan de Match':'Créer un Plan de Match',pbDate:pb.date,onPbDate:function(e){self.pbSet(function(x){x.date=e.target.value;});},
    pbVeh:pb.vehicule,onPbVeh:function(e){self.pbSet(function(x){x.vehicule=e.target.value;});},pbSup:pb.superviseur,onPbSup:function(e){self.pbSet(function(x){x.superviseur=e.target.value;});},
    pbRes:pb.resume,onPbRes:function(e){self.pbSet(function(x){x.resume=e.target.value;});},vehList:(D.flotte||[]).map(function(v){return{v:v.nom+(v.plaque?' · '+v.plaque:'')};}),
    pbTechs:D.comptes.filter(function(c){return estAssignable(c)&&(D.statut[c.id]!=='inactif'||pb.emps.indexOf(c.id)>=0);}).sort(triPersonne).map(function(c){var on=pb.emps.indexOf(c.id)>=0;return{l:nomFonction(c),on:on,box:on?'var(--color-text)':'transparent',go:function(){self.pbSet(function(x){var i=x.emps.indexOf(c.id);if(i>=0)x.emps.splice(i,1);else x.emps.push(c.id);});}};}),
    pbSecs:pb.sections.map(function(s,si){return{title:s.title||'',onTitle:function(e){self.pbSet(function(x){x.sections[si].title=e.target.value;});},note:s.note||'',onNote:function(e){self.pbSet(function(x){x.sections[si].note=e.target.value;if(!x.sections[si].noteColor)x.sections[si].noteColor='rouge';});},
      colors:PMM_COLORS.map(function(c){return{v:c[0],l:c[1],sel:(s.color||'bleu')===c[0]};}),onColor:function(e){self.pbSet(function(x){x.sections[si].color=e.target.value;});},bar:col[s.color]||col.bleu,
      del:function(){self.pbSet(function(x){x.sections.splice(si,1);});},addTask:function(){self.pbSet(function(x){x.sections[si].tasks.push({id:pmmId(),label:'',est:'',notes:'',status:'À faire',done:false,photos:[]});});},
      tasks:(s.tasks||[]).map(function(t,ti){return{label:t.label||'',est:t.est||'',done:t.done?'fait':'',onLabel:function(e){self.pbSet(function(x){x.sections[si].tasks[ti].label=e.target.value;});},onEst:function(e){self.pbSet(function(x){x.sections[si].tasks[ti].est=e.target.value;});},
        del:function(){self.pbSet(function(x){x.sections[si].tasks.splice(ti,1);});}};})};}),
    pbAddSec:function(){self.pbSet(function(x){x.sections.push({id:pmmId(),title:'',color:'bleu',note:'',tasks:[{id:pmmId(),label:'',est:'',notes:'',status:'À faire',done:false,photos:[]}]});});},
    pbSave:function(){self.savePMM();},pbSaveLbl:pb.busy?'Enregistrement…':'Enregistrer',pbCanDel:!!pb.id,pbDelLbl:pb.confirm?'Confirmer la suppression':'Supprimer',pbDel:function(){self.deletePMM();},
    pbClose:function(){self.setState({pb:null});},pbCloseBg:function(e){if(e.target===e.currentTarget)self.setState({pb:null});}});}
  cards.sort(function(a,b){return(b._run?1:0)-(a._run?1:0);});
  var PL=this.pl[dMon],una=[];if(PL){PL.wo.forEach(function(w){if(w.date===day&&!splitIds(w.assigne).length&&!woDone(w.status))una.push({kind:'wo',id:w.id,k:'Bon de travail',t:w.client||'',h:''});});
    PL.plan.forEach(function(p){if(p.date===day&&!splitIds(p.emp).length)una.push({kind:'plan',id:p.id,k:'Créneau',t:p.client||'',h:p.heure||''});});
    PL.pt.forEach(function(t){if(self.woDe(t))return;if(t.date_debut<=day&&t.date_fin>=day&&!splitIds(t.emp).length&&t.statut!=='termine')una.push({kind:'pt',id:t.id,k:'Tâche',t:t.titre||'',h:t.heure_debut||''});});}
  var sumK=[{l:isToday?'En punch maintenant':'Employés ayant punché',v:isToday?tot.punch+' / '+cards.length:String(cards.filter(function(c){return c.hrs;}).length)},{l:'Travaux du jour faits',v:tot.faits+' / '+tot.total},{l:'En cours',v:String(tot.cours)},
    {l:'En retard (bons de travail)',v:String(tot.retard),hot:tot.retard>0},{l:'Non assignés',v:String(una.length),hot:una.length>0}];
  return Object.assign(pbV,{pmmSum:sumK.map(function(k){return Object.assign(k,{bg:k.hot?'var(--color-accent-900)':'transparent',fg:k.hot?'#ffffff':'var(--color-text)'});}),
    pmmUna:una.map(function(j){return jobItem(j,'Non assigné');}),pmmHasUna:una.length>0,isPlanMatch:st.mod==='planmatch',pmmLabel:DLF[(new Date(day+'T12:00:00').getDay()+6)%7]+' '+fdate(day),pmmPrev:function(){shift(-1);},pmmNext:function(){shift(1);},pmmToday:function(){self.setState({pmmDate:null});},
    pmmDateVal:day,onPmmDate:function(e){if(e.target.value)self.setState({pmmDate:e.target.value});},pmmCards:cards,pmmLoading:this.pmm[day]===undefined||this.pmm[day]===null,pmmErrTxt:this.pmm[day]==='err'?'Plans illisibles : '+(this.pmmErr||''):'',
    pmmPrint:function(){self.printPMMDay();},pmmNew:function(){self.openPMM(null);},pmmCount:plans.length+' plan'+(plans.length>1?'s':'')+' ce jour'});};

/* ═════════════ COMPTES : employés, rôles, droits, statut, mot de passe (même table que SA Platform) ═════════════ */
var DROITS=[['plan','Plan journalier'],['ft','Feuilles de temps'],['suivi','Suivi opérations (live)'],['wo','Work Orders'],['sites','Sites & Clients'],['flotte','Flotte véhicules'],['inventaire','Inventaire / Stock'],['comptes','Gestion des comptes'],['stats','Statistiques'],['map','Carte GPS']];
var ROLES=[['employe','Employé'],['superviseur','Superviseur'],['admin','Administrateur']];
/* ── Superadmin (créateur) — au-dessus d'admin, plafonné à 2 comptes ──────────────
   Pouvoirs : tout ce qu'un admin peut faire, plus la gestion des comptes admin.
   Fantôme : n'apparaît dans AUCUNE liste employés / punch / paie (estTravailleur=false).
   Option de visibilité (droits.sa_visibilite) : 'superviseur' → se montre dans l'écran
   Comptes sous l'étiquette « Superviseur » ; 'fantome' → totalement masqué.
   Traçabilité conservée : audit_log garde toujours le vrai identifiant de l'acteur. */
function estAdmin(r){return r==='admin'||r==='superadmin';}          // détient les pouvoirs d'administrateur
function estSuper(r){return r==='superadmin';}
function estTravailleur(r){return r!=='admin'&&r!=='superadmin';}    // personnel de TERRAIN (rapports de paie/punch)
function saVisib(c){return(c&&c.droits&&c.droits.sa_visibilite)||'fantome';}
/* Assignation : tout compte ACTIF est choisissable sur un job (terrain, bureau, admin, superadmin) —
   les rapports de paie/punch, eux, restent terrain + ceux qui ont réellement punché (D.actifsPunch). */
function estAssignable(c){return!!(c&&c.role);}
function fonctionDe(c){return!c?'':c.role==='superadmin'?'Direction':c.role==='admin'?'Bureau':c.role==='superviseur'?'Superviseur':(String(c.dept||'').toLowerCase().indexOf('bureau')>=0?'Bureau':'Terrain');}
function nomFonction(c){return(((c.prenom||'')+' '+(c.nom||'')).trim()||c.id)+(estTravailleur(c.role)?'':' — '+fonctionDe(c));}  // étiquette : hors-terrain marqué (Bureau / Direction)
function triPersonne(a,b){var ga=estTravailleur(a.role)?0:1,gb=estTravailleur(b.role)?0:1;return ga-gb||(((a.prenom||'')+(a.nom||'')).localeCompare(((b.prenom||'')+(b.nom||'')),'fr'));}  // terrain d'abord, puis bureau/direction
Comp.prototype.loadComptes=function(force){var self=this;if(!force&&this.cptes)return;this.cptes='loading';
  get('comptes?select=id,prenom,nom,dept,email,tel,role,droits,statut,saisonnier,updated_at&order=nom.asc').then(function(r){self.cptes=r;self.update();}).catch(function(e){self.cptes='err';self.cptErr=netMsg(e);self.update();});};
Comp.prototype.openCompte=function(id){var c=id&&Array.isArray(this.cptes)?this.cptes.filter(function(x){return x.id===id;})[0]:null;
  if(c&&estSuper(c.role)&&!estSuper(this.user.role))return; /* fiche superadmin : réservée au superadmin */
  var dr={};DROITS.forEach(function(d){dr[d[0]]=c?!!(c.droits&&c.droits[d[0]]):(d[0]!=='comptes');});
  this.setState({ce:{id:c?c.id:'',isNew:!c,prenom:c?c.prenom||'':'',nom:c?c.nom||'':'',dept:c?c.dept||'':'Terrain',email:c?c.email||'':'',tel:c?c.tel||'':'',role:c?c.role||'employe':'employe',
    statut:c?(c.statut||'actif'):'actif',saisonnier:!!(c&&c.saisonnier),droits:dr,pw1:'',pw2:'',adminPw:'',confirm:false,busy:false}});};
Comp.prototype.ceSet=function(k,v){var o={};o[k]=v;this.setState({ce:Object.assign({},this.state.ce,o,{confirm:false})});};
function rpc(name,body){return fetch(SB+'/rest/v1/rpc/'+name,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify(body)})
  .then(function(r){return r.text().then(function(t){var j=t?JSON.parse(t):null;if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));return j;});});}
Comp.prototype.saveCompte=function(){var self=this,e=this.state.ce;if(!e||e.busy)return;var id=String(e.id||'').trim().toLowerCase();
  if(!estAdmin(this.user.role)){this.flash('Réservé aux administrateurs');return;}
  if(!/^[a-z0-9._-]{2,40}$/.test(id)){this.flash('Identifiant : lettres minuscules, chiffres, point ou tiret (2 caractères min.)');return;}
  if(!String(e.prenom).trim()&&!String(e.nom).trim()){this.flash('Indiquez le prénom ou le nom');return;}
  if(e.isNew&&Array.isArray(this.cptes)&&this.cptes.some(function(c){return c.id===id;})){this.flash('Identifiant déjà utilisé');return;}
  var pw=e.pw1||e.pw2;if(e.isNew&&!pw){this.flash('Choisissez un mot de passe pour le nouveau compte');return;}
  if(pw){if(e.pw1!==e.pw2){this.flash('Les deux mots de passe ne correspondent pas');return;}if(e.pw1.length<8){this.flash('Mot de passe : 8 caractères minimum');return;}if(!e.adminPw){this.flash('Confirmez avec VOTRE mot de passe administrateur');return;}}
  if(id===this.user.id&&!estAdmin(e.role)){this.flash('Vous ne pouvez pas retirer votre propre rôle d’administrateur');return;}
  if(estSuper(e.role)&&Array.isArray(this.cptes)){var nb=this.cptes.filter(function(c){return estSuper(c.role)&&c.id!==id;}).length;if(nb>=2){this.flash('Maximum de 2 superadmins déjà atteint');return;}}
  var dr=Object.assign({},e.droits);if(estAdmin(e.role))DROITS.forEach(function(d){dr[d[0]]=true;});
  var body={prenom:String(e.prenom).trim(),nom:String(e.nom).trim(),dept:String(e.dept||'').trim(),email:String(e.email||'').trim(),tel:String(e.tel||'').trim(),role:e.role,droits:dr,statut:e.statut,saisonnier:!!e.saisonnier,updated_at:new Date().toISOString()};
  this.setState({ce:Object.assign({},e,{busy:true})});
  /* Un compte supprimé est retenu au serveur (table suppressions) pour qu'une vieille copie de SA Platform ne le recrée pas :
     une création volontaire du même identifiant efface d'abord cette ligne. */
  var w=e.isNew?rest('DELETE','suppressions?table_nom=eq.comptes&id=eq.'+encodeURIComponent(id)).catch(function(){}).then(function(){return postRows('comptes',[Object.assign({id:id},body)]);})
    :rest('PATCH','comptes?id=eq.'+encodeURIComponent(id),body);
  w.then(function(){auditT(self,e.isNew?'CREATION':'MODIFICATION','comptes',id);
      if(!pw)return true;return rpc('admin_definir_mdp',{p_admin_id:self.user.id,p_admin_mdp:e.adminPw,p_cible_id:id,p_nouveau:e.pw1});})
    .then(function(ok){if(ok===false){self.setState({ce:Object.assign({},self.state.ce,{busy:false,isNew:false,adminPw:''})});self.loadComptes(true);self.flash('Compte enregistré, mais mot de passe NON défini : votre mot de passe administrateur est incorrect');return;}
      self.setState({ce:null});self.flash(e.isNew?'Compte créé — l’employé changera son mot de passe à la 1re connexion':(pw?'Compte et mot de passe enregistrés':'Compte enregistré'));self.loadComptes(true);return self.load().then(function(){self.update();});})
    .catch(function(err){self.setState({ce:Object.assign({},self.state.ce,{busy:false})});self.flash('Échec : '+netMsg(err));});};
Comp.prototype.deleteCompte=function(){var self=this,e=this.state.ce;if(!e||e.isNew)return;
  if(e.id===this.user.id||e.id==='admin'){this.flash('Ce compte ne peut pas être supprimé');return;}
  if(!e.confirm){this.setState({ce:Object.assign({},e,{confirm:true})});return;}
  rest('DELETE','comptes?id=eq.'+encodeURIComponent(e.id)).then(function(){auditT(self,'SUPPRESSION','comptes',e.id);self.setState({ce:null});self.flash('Compte supprimé');self.loadComptes(true);return self.load().then(function(){self.update();});})
    .catch(function(err){self.flash('Échec : '+netMsg(err));});};
/* Sauvegarde complète (comme SA Platform › Comptes) : toutes les tables de travail dans un fichier JSON */
Comp.prototype.exportAll=function(){var self=this,T=['sites','contrats','workorders','plan','planning_tasks','plan_match','feuilles_temps','feuilles_temps_envois','releves','demandes','facturation','projets_excel','inventaire','flotte','sorties_inventaire','bons_livraison','rapports_hivernage','punch_gps_log','types_bassin','sondages'];
  this.flash('Préparation de la sauvegarde…');
  Promise.all(T.map(function(t){return get(t+'?select=*').catch(function(e){return{_erreur:netMsg(e)};});})).then(function(r){var o={_app:'sa-admin',_date:new Date().toISOString(),_par:self.user.id,comptes:Array.isArray(self.cptes)?self.cptes:[]};
    T.forEach(function(t,i){o[t]=sansPrix(t,r[i]);});saveBlob(new Blob([JSON.stringify(o)],{type:'application/json'}),'SoucyAquatik_sauvegarde_'+iso(new Date())+'.json');auditT(self,'EXPORT','sauvegarde','complete');self.flash('Sauvegarde téléchargée ('+T.length+' tables, sans aucun mot de passe)');});};
/* Export CSV des heures (porté de SA Platform › exportHoursCSV) : une ligne par punch, toutes semaines confondues. */
Comp.prototype.exportHoursCsv=function(){var self=this;this.flash('Préparation du CSV des heures…');
  var J=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
  get('feuilles_temps?select=uid,emp,week,days').then(function(list){
    var rows=[['Employé','Semaine','Jour','Lieu','Début','Fin','Heures']];
    (list||[]).forEach(function(w){(w.days||[]).forEach(function(day,di){((day&&day.tasks)||[]).forEach(function(t){
      rows.push([w.emp||w.uid||'',w.week||'',J[di]||'',t.lieu||'',t.start||'',t.end||'',t.hrs!=null?t.hrs:'']);});});});
    var csv=rows.map(function(r){return r.map(function(c){return '"'+String(c==null?'':c).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
    saveBlob(new Blob(['﻿'+csv],{type:'text/csv'}),'SA_heures_'+iso(new Date())+'.csv');auditT(self,'EXPORT','heures','csv');self.flash('Heures exportées ('+(rows.length-1)+' ligne(s), CSV)');
  }).catch(function(e){self.flash('Échec export CSV : '+netMsg(e));});};
/* ═════════════ COFFRE DE SAUVEGARDE LOCAL (porté de SA Platform › vault) ═════════════
   Filet de sécurité : snapshots périodiques dans ce navigateur (photos retirées, 4 derniers gardés).
   La restauration est NON destructive : elle ne recrée que les lignes MANQUANTES au serveur
   (postRows ignore-duplicates), ne touche jamais une ligne existante, et ne restaure pas les photos. */
var VAULT_KEY='sa_admin_vault', VAULT_TABLES=['sites','contrats','workorders','plan','planning_tasks','plan_match','feuilles_temps','feuilles_temps_envois','releves','demandes','facturation','projets_excel','inventaire','flotte','sorties_inventaire','bons_livraison','rapports_hivernage','types_bassin','sondages'];
/* Aucun prix dans les apps (directive 2026-11-19) : les sauvegardes et le coffre retirent les colonnes de prix, même si la base en contient encore. */
var PRIX_COLS={facturation:['prix_calcule','prix_facture'],inventaire:['prix']};
function sansPrix(t,list){var c=PRIX_COLS[t];if(!c||!Array.isArray(list))return list;return list.map(function(x){if(!x||typeof x!=='object')return x;var o=Object.assign({},x);c.forEach(function(k){delete o[k];});return o;});}
function stripPhotosVault(list){if(!Array.isArray(list))return list;try{return list.map(function(rec){if(!rec||typeof rec!=='object')return rec;var copy=null;['files','photos','items_liv','items_ret','photo','signatures','sections'].forEach(function(ch){var arr=rec[ch];if(!Array.isArray(arr))return;var aPhoto=arr.some(function(f){return f&&(f.data||f._b64||(typeof f==='string'&&f.indexOf('data:')===0));});if(!aPhoto)return;if(!copy)copy=Object.assign({},rec);copy[ch]=arr.map(function(f){if(f&&f.data)return{name:f.name||'photo',_stripped:true};if(typeof f==='string'&&f.indexOf('data:')===0)return'_stripped';return f;});});return copy||rec;});}catch(e){return list;}}
/* Lenteur : le coffre retélécharge ~6 Mo (rapports d'hivernement, punchs…). Une copie par 20 h suffit, plus une par ouverture de sa-admin. */
function vaultAFaire(hist){var d=hist&&hist[0]&&Date.parse(hist[0].ts);return!(d&&Date.now()-d<20*3600000);}
Comp.prototype.vaultList=function(){try{return JSON.parse(localStorage.getItem(VAULT_KEY)||'[]');}catch(e){return[];}};
/* Le coffre retire les photos : ne pas les télécharger du tout (colonnes photo en base64, plusieurs Mo). */
var VAULT_SEL={releves:'id,site_id,site_nom,tech,tech_nom,date,heure,type_code,vals,touched,checks,prods,note,hors_zone,created_at,updated_at,bassin,points,actions,statut,source,saisi_par,source_detail,resume,publiee_le,envoyee_le',demandes:'id,site_id,site_nom,tech,tech_nom,type,motif,texte,statut,created_at,updated_at,has_photo'};
Comp.prototype.vaultSnapshot=function(){var self=this;return Promise.all(VAULT_TABLES.map(function(t){return get(t+'?select='+(VAULT_SEL[t]||'*')).catch(function(){return null;});})).then(function(r){
    var snap={ts:new Date().toISOString(),data:{}},nonEmpty=0;
    VAULT_TABLES.forEach(function(t,i){var v=r[i];if(v==null||!Array.isArray(v))return;snap.data[t]=stripPhotosVault(sansPrix(t,v));if(v.length)nonEmpty++;});
    if(!nonEmpty)return false; /* ne jamais écraser le coffre avec un état vide */
    var hist=self.vaultList();hist.unshift(snap);hist=hist.slice(0,4);
    try{localStorage.setItem(VAULT_KEY,JSON.stringify(hist));}catch(e){try{localStorage.setItem(VAULT_KEY,JSON.stringify(hist.slice(0,2)));}catch(e2){try{localStorage.setItem(VAULT_KEY,JSON.stringify(hist.slice(0,1)));}catch(e3){}}}
    return true;}).catch(function(){return false;});};
Comp.prototype.vaultRestore=function(idx){var self=this,hist=this.vaultList();if(!hist.length){this.flash('Aucune sauvegarde locale dans ce navigateur');this.setState({vaultArm:false});return;}
  var snap=hist[idx||0],T=Object.keys(snap.data||{});this.setState({vaultBusy:true,vaultArm:false});
  return Promise.all(T.map(function(t){var rows=snap.data[t]||[];if(!rows.length)return Promise.resolve(0);
    return get(t+'?select=id').then(function(cur){var have={};(cur||[]).forEach(function(x){have[String(x.id)]=1;});
      var miss=rows.filter(function(r){return r&&r.id!=null&&!have[String(r.id)];});
      if(!miss.length)return 0;return postRows(t,miss).then(function(){return miss.length;}).catch(function(){return 0;});}).catch(function(){return 0;});}))
  .then(function(counts){var n=counts.reduce(function(a,b){return a+b;},0);self.setState({vaultBusy:false});
    auditT(self,'RESTAURATION','coffre',snap.ts+' ('+n+' lignes)');
    self.flash(n?('Coffre restauré : '+n+' ligne(s) récupérée(s) — sans les photos'):'Rien à restaurer : tout est déjà présent au serveur');
    if(n)self.load().then(function(){self.update();});})
  .catch(function(e){self.setState({vaultBusy:false});self.flash('Échec restauration : '+netMsg(e));});};
Comp.prototype.comptesVals=function(){var self=this,st=this.state,isAdm=estAdmin(this.user.role);if(st.mod==='comptes'&&!this.cptes)this.loadComptes();
  var moiSuper=estSuper(self.user.role);
  var L=(Array.isArray(this.cptes)?this.cptes:[]).filter(function(c){
    if(!estSuper(c.role))return true;              /* comptes normaux : toujours visibles */
    return moiSuper||saVisib(c)==='superviseur'; /* superadmin : visible au superadmin, ou masqué en « superviseur » */
  }),rl={};ROLES.forEach(function(r){rl[r[0]]=r[1];});
  var rows=L.map(function(c){var inact=(c.statut||'actif')==='inactif';return{nom:((c.prenom||'')+' '+(c.nom||'')).trim()||c.id,id:c.id,role:estSuper(c.role)?(moiSuper?'Superadmin':'Superviseur'):(rl[c.role]||c.role||'—'),dept:c.dept||'—',etat:(inact?'Inactif':'Actif')+(c.saisonnier?' · saisonnier':''),op:inact?0.55:1,
    open:(estSuper(c.role)&&!moiSuper)?function(){}:function(){self.openCompte(c.id);}};});
  var e=st.ce,ceV={ceOpen:!!e};
  if(e){var set=function(k){return function(ev){self.ceSet(k,ev.target.type==='checkbox'?ev.target.checked:ev.target.value);};};
    ceV=Object.assign(ceV,{ceNotNewId:!e.isNew,ceTitle:e.isNew?'Nouveau compte':'Compte — '+((e.prenom+' '+e.nom).trim()||e.id),ceNew:e.isNew,ceId:e.id,onCeId:function(ev){self.ceSet('id',ev.target.value.toLowerCase().replace(/\s+/g,''));},
      cePrenom:e.prenom,onCePrenom:set('prenom'),ceNom:e.nom,onCeNom:set('nom'),ceDept:e.dept,onCeDept:set('dept'),ceEmail:e.email,onCeEmail:set('email'),ceTel:e.tel,onCeTel:set('tel'),
      ceRoles:(estSuper(e.role)?ROLES.concat([['superadmin','Superadmin (créateur)']]):ROLES).map(function(r){return{v:r[0],l:r[1],sel:e.role===r[0]};}),onCeRole:set('role'),ceStatuts:[['actif','Actif'],['inactif','Inactif (ne peut plus se connecter)']].map(function(r){return{v:r[0],l:r[1],sel:e.statut===r[0]};}),onCeStatut:set('statut'),
      ceSais:!!e.saisonnier,onCeSais:set('saisonnier'),ceIsAdmin:estAdmin(e.role),ceNotAdmin:!estAdmin(e.role),
      ceDroits:DROITS.map(function(d){var on=!!e.droits[d[0]];return{l:d[1],on:on,box:on?'var(--color-text)':'transparent',go:function(){var o=Object.assign({},self.state.ce.droits);o[d[0]]=!o[d[0]];self.ceSet('droits',o);}};}),
      cePw1:e.pw1,onCePw1:set('pw1'),cePw2:e.pw2,onCePw2:set('pw2'),ceAdminPw:e.adminPw,onCeAdminPw:set('adminPw'),cePwLbl:e.isNew?'Mot de passe initial':'Nouveau mot de passe (laisser vide pour ne pas le changer)',
      ceCanEdit:isAdm,ceReadOnly:!isAdm,ceSave:function(){self.saveCompte();},ceSaveLbl:e.busy?'Enregistrement…':(e.isNew?'Créer le compte':'Enregistrer'),
      ceCanDel:isAdm&&!e.isNew&&e.id!==self.user.id&&e.id!=='admin',ceDelLbl:e.confirm?'Confirmer la suppression':'Supprimer le compte',ceDel:function(){self.deleteCompte();},
      ceClose:function(){self.setState({ce:null});},ceCloseBg:function(ev){if(ev.target===ev.currentTarget)self.setState({ce:null});}});}
  return Object.assign(ceV,{isComptes:st.mod==='comptes',cRows:rows,cLoading:this.cptes==='loading',cErr:this.cptes==='err'?'Comptes illisibles : '+(this.cptErr||''):'',cCanEdit:isAdm,cReadOnly:!isAdm,
    cNew:function(){self.openCompte(null);},cExport:function(){self.exportAll();},cCount:rows.length+' compte(s)',
    cHoursCsv:function(){self.exportHoursCsv();},cInst:function(){self.openInst();},
    cVaultShow:isAdm,cVaultLbl:st.vaultBusy?'Restauration…':(st.vaultArm?'Confirmer la restauration du coffre':'Restaurer le coffre'+(this.vaultList().length?' ('+this.vaultList().length+')':'')),
    cVault:function(){if(self.state.vaultBusy)return;if(!self.state.vaultArm){if(!self.vaultList().length){self.flash('Aucune sauvegarde locale dans ce navigateur');return;}self.setState({vaultArm:true});return;}self.vaultRestore(0);}});};


/* ═════════════ LOGISTIQUE (bons de livraison, sorties d'inventaire) et HIVERNAGE — côté bureau ═════════════
   Mêmes tables et mêmes formats que SA Platform (bons_livraison, sorties_inventaire, rapports_hivernage). */
var HIV_TAGS=[['','Sans priorité'],['urgent','Urgent'],['eleve','Priorité élevée'],['modere','Modérée'],['reglementaire','Réglementaire']];
/* Suivi des livraisons (monitoring, vue globale, opérations, dossier du client) : gradateur Brouillon → À livrer → En route → Livré.
   À livrer = articles listés et technicien assigné ; En route = « Je pars livrer » dans sa-terrain ; en retard = date passée sans livraison. */
var BL_ETAPES=['Brouillon','À livrer','En route','Livré'];
function blEtape(b){if(b.status==='livre')return 3;if(b.status==='en_route')return 2;var art=(b.items_liv||[]).some(function(i){return String(i.item||'').trim();});return art&&String(b.technicien||'').trim()?1:0;}
Comp.prototype.blSuivi=function(o){o=o||{};if(this.docs.bl===undefined)this.loadDocs('bl');var self=this,today=iso(new Date()),L=Array.isArray(this.docs.bl)?this.docs.bl:[];
  return L.filter(function(b){return b.status!=='livre'&&(!o.client||norm(b.client)===norm(o.client));}).map(function(b){var e=blEtape(b),ret=!!(b.date&&b.date<today);
    var n=(b.items_liv||[]).filter(function(i){return String(i.item||'').trim();}).length;
    return{_e:e,_r:ret,_d:b.date||'9',no:blNoTxt(b),client:b.client||'Client non précisé',tech:b.technicien||'non assigné',date:b.date?fdate(b.date):'sans date',art:n+' article'+(n>1?'s':''),
      etape:BL_ETAPES[e]+(ret?' · en retard':'')+(b.urgent?' · URGENT':''),etFw:ret||b.urgent?'700':'600',bd:ret||b.urgent?'2px solid var(--color-accent-900)':'1px solid var(--color-divider)',
      steps:BL_ETAPES.map(function(l,i){return{l:l,bg:i<=e?(ret?'var(--color-accent-900)':'var(--color-accent-700)'):'var(--color-divider)',fw:i===e?'700':'400'};}),
      open:function(){self.openDoc('bl',b.id);}};})
    .sort(function(a,b){return(b._r-a._r)||(b._e-a._e)||a._d.localeCompare(b._d);});};
/* Résumé : « 3 à livrer · 1 en route · 1 en retard » */
function blResume(rows){var n=function(f){return rows.filter(f).length;},r=n(function(x){return x._r;});
  return rows.length?[n(function(x){return x._e===0;})+' brouillon(s)',n(function(x){return x._e===1;})+' à livrer',n(function(x){return x._e===2;})+' en route'].concat(r?[r+' en retard']:[]).join(' · '):'Aucune livraison en cours';}
Comp.prototype.livVals=function(){var mod=this.state.mod;if(mod!=='monitoring'&&mod!=='globale'&&mod!=='operations')return{livRows:[],livOn:false};var self=this,rows=this.blSuivi();
  return{livOn:true,livRows:rows,livNone:Array.isArray(this.docs.bl)&&!rows.length,livResume:blResume(rows),livGo:function(){self.go('logistique',{logTab:'bl',docF:'attente'});}};};
var DOC={bl:{t:'bons_livraison',lbl:'Bon de livraison'},so:{t:'sorties_inventaire',lbl:'Sortie d’inventaire'},hv:{t:'rapports_hivernage',lbl:'Rapport d’hivernage'}};
var ROWS={items_liv:[['item','Article',3],['qteSortie','Qté sortie',1],['unite','Unité',1],['qteLivree','Qté livrée',1],['statut','Statut',2]],
  items_ret:[['item','Article récupéré',3],['qteRecuperee','Qté',1],['unite','Unité',1],['raison','Raison / remarque',3]],
  lignes:[['code','Code',1],['loc','Emplacement',1],['desc','Description',3],['qteSortie','Qté sortie',1],['qteRetour','Qté retour',1],['projet','Projet / client',2]],
  plan:[['num','N°',0.5],['element','Élément',2],['travaux','Travaux prévus',3],['periode','Période',1.2],['remarques','Remarques',2]]};
/* Cédule d'hivernement pas encore commencée (créée par un bon de travail « Hivernement ») */
function hvPrevuTxt(r){var o=r.odt||((((r.sections||[])[0]||{}).hivernement||{}).info||{}).odt||'';return'Planifié'+(r.date_inspection?' le '+r.date_inspection:'')+(o?' · ODT '+o:'');}
function nowIso(){return new Date().toISOString();}
function docNo(p){var d=new Date();return p+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+(Math.floor(Math.random()*900)+100);}
function escH(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
Comp.prototype.loadDocs=function(kind,force){var self=this,y=new Date().getFullYear();if(!force&&this.docs[kind]!==undefined)return;this.docs[kind]=null;
  var q={bl:'bons_livraison?select=*&order=date.desc',so:'sorties_inventaire?select=*&order=date.desc',hv:'rapports_hivernage?select=*&order=date_inspection.desc'}[kind];
  get(q).then(function(r){self.docs[kind]=r;self.update();}).catch(function(e){self.docs[kind]='err';self.docErr=netMsg(e);self.update();});};
Comp.prototype.openDoc=function(kind,id,preset){var me=(this.user.prenom+' '+this.user.nom).trim(),today=iso(new Date()),L=Array.isArray(this.docs[kind])?this.docs[kind]:[];
  var x=id?L.filter(function(r){return r.id===id;})[0]:null,f;
  if(x)f=JSON.parse(JSON.stringify(x));
  else f={bl:{no_bon:docNo('SA-'),urgent:false,date:today,heure:'',technicien:'',client:'',tel:'',adresse:'',items_liv:[{item:'',qteSortie:'',unite:'',qteLivree:'',statut:''}],items_ret:[],photos:[],status:'brouillon'},
    so:{no_bon:docNo('SA-INV-'),client:'',nom:me,no_employe:this.user.id,departement:'Bureau',date:today,lignes:[{code:'',loc:'',desc:'',qteSortie:'',qteRetour:'',projet:''}],status:'brouillon'},
    hv:{site_id:'',site_nom:'',client:'',objet:'Inspection pré-hivernage',titre:'Rapport de pré-hivernage',sous_titre:'',date_rapport:today,date_inspection:today,prepare_par:'Soucy Aquatik',technicien:'',
      sections:['Joints de céramique','Peinture du bassin','Structure en béton','Échelles en inox / accessoires','Marquage et visibilité'].map(function(t){return{id:pmmId(),title:t,tag:'',items:[],photos:[]};}),
      plan:[],suivi:[],timeline:{q1:'',q2:'',q3:'',q4:''},callout:'',signataire_sa:me,signataire_client:'',status:'brouillon'}}[kind];
  ['items_liv','items_ret','photos','lignes','sections','plan','suivi'].forEach(function(k){if(f[k]==null&&(kind==='bl'&&/items|photos/.test(k)||kind==='so'&&k==='lignes'||kind==='hv'&&/sections|plan|suivi/.test(k)))f[k]=[];});
  if(kind==='hv'&&!f.timeline)f.timeline={q1:'',q2:'',q3:'',q4:''};
  if(kind==='so')f.odt=soOdt(f);
  if(kind==='bl'){f.odt=blOdt(f);if(!x&&preset)Object.assign(f,preset);}
  /* Hivernage : un nouveau rapport est la liste de contrôle « Hivernement » (src/hivernage/checklist.js) ; les anciens rapports de pré-hivernage gardent leur éditeur */
  var H=window.SAHiv,hv=null,hvPh=[];
  if(kind==='hv'&&(!x||H.isChecklist(x))){hv=x?H.fromReport(x):H.blank({date:today});hvPh=x?JSON.parse(JSON.stringify(H.photosOf(x))):[];if(!x)f=Object.assign(H.toReport(hv,{status:'brouillon'}),{status:'brouillon'});}
  /* ph0 : photos du bon telles qu'ouvertes — ce que le terrain ajoute ensuite (signature du client) est repris à l'enregistrement */
  this.setState({de:{kind:kind,id:id||null,f:f,hv:hv,hvPh:hvPh,ph0:kind==='bl'?(f.photos||[]).map(phKey):null,confirm:false,busy:false}});};
function phKey(p){return p&&typeof p==='object'?[p.name||'',p.addedAt||'',String(p.data||p.url||'').slice(-48)].join('|'):String(p);}
/* Bon de livraison : le bureau a pu l'ouvrir AVANT que le livreur fasse signer le client. On relit la ligne juste avant
   d'écrire : les photos ajoutées entre-temps (signature) sont gardées, et un bon livré au serveur reste livré
   (avec l'heure et le nom du livreur) — sauf « Remettre en brouillon », choisi exprès. */
function blFusion(f,srv,ph0,extra){if(!srv)return f;f=Object.assign({},f);var vus={};(ph0||[]).forEach(function(k){vus[k]=1;});(f.photos||[]).forEach(function(p){vus[phKey(p)]=1;});
  var neuves=(srv.photos||[]).filter(function(p){return!vus[phKey(p)];});if(neuves.length)f.photos=(f.photos||[]).concat(neuves);
  var expres=extra&&extra.status==='brouillon';
  if(!expres&&srv.status==='livre'){f.status='livre';['livre_at','livre_by','livre_par_nom'].forEach(function(c){if(srv[c]!=null)f[c]=srv[c];});}
  else if(!expres&&srv.status==='en_route'&&f.status==='brouillon')f.status='en_route';
  return f;}
Comp.prototype.deHv=function(fn){var de=JSON.parse(JSON.stringify(this.state.de));fn(de.hv,de);de.confirm=false;this.setState({de:de});};
/* Site choisi : rattache le site, son client et son courriel (destinataire de « Envoyer au client ») */
Comp.prototype.hvSiteOf=function(nom){return this.D.sites.filter(function(x){return norm(x.nom)===norm(nom);})[0]||null;};
Comp.prototype.deMut=function(fn){var de=JSON.parse(JSON.stringify(this.state.de));fn(de.f,de);de.confirm=false;this.setState({de:de});};
Comp.prototype.saveDoc=function(extra,msg,hvOver,apres){var self=this,de=this.state.de;if(!de||de.busy)return;var k=de.kind,tb=DOC[k].t,f=Object.assign({},de.f,extra||{});
  if(de.hv)f=Object.assign(window.SAHiv.toReport(hvOver||de.hv,f,de.hvPh),{status:f.status&&f.status!=='planifie'?f.status:'brouillon'});
  if(k==='bl'&&!String(f.client||'').trim()){this.flash('Le client est requis');return;}
  if(k==='hv'&&!String(f.site_nom||'').trim()){this.flash('Le site est requis');return;}
  if(k==='bl'){var odtB=String(f.odt||'').trim();delete f.odt;if(odtB)f.no_bon=odtB;else if(!estNoAuto(f.no_bon))f.no_bon=docNo('SA-');
    f.items_liv=f.items_liv.filter(function(r){return String(r.item||'').trim();});f.items_ret=f.items_ret.filter(function(r){return String(r.item||'').trim();});}
  if(k==='so'){var odt=String(f.odt||'').trim();delete f.odt;f.lignes=f.lignes.filter(function(r){return String(r.desc||r.code||'').trim();}).map(function(r){r=Object.assign({},r);if(odt)r.odt=odt;else delete r.odt;return r;});if(!f.date)f.date=null;}
  if(k==='hv'){var s=this.D.sites.filter(function(x){return norm(x.nom)===norm(f.site_nom);})[0];if(s){f.site_id=s.id;if(de.hv&&!f.client){var cl=this.clientById&&this.clientById(s.client_id);if(cl)f.client=cl.nom;}}f.plan=f.plan.filter(function(r){return String(r.element||r.travaux||'').trim();});f.suivi=f.suivi.filter(function(r){return String(r.element||'').trim();});}
  f.updated_at=nowIso();delete f.id;var nid=de.id||pmmId();
  var fin=function(){auditT(self,de.id?'MODIFICATION':'CREATION',tb,de.id||'nouveau');self.setState({de:null});var row=Object.assign({},f,{id:nid}),m0=msg||(de.hv&&window.SAHiv.estInspD(de.hv)?'Rapport d’inspection enregistré':DOC[k].lbl+' enregistré');
    self.flash(m0);self.loadDocs(k,true);if(apres)apres(row);
    /* bon de livraison : sa tâche planning suit le livreur, la date, l'heure et l'état du bon */
    if(k==='bl')self.blPlanifier(row).then(function(x){if(x&&!apres)self.flash(m0+x);});};
  this.setState({de:Object.assign({},de,{busy:true})});
  var relire=k==='bl'&&de.id?get(tb+'?id=eq.'+encodeURIComponent(de.id)+'&select=status,photos,livre_at,livre_by,livre_par_nom').then(function(r){return blFusion(f,r[0],de.ph0,extra);}):Promise.resolve(f);
  relire.then(function(f2){f=f2;return de.id?rest('PATCH',tb+'?id=eq.'+encodeURIComponent(de.id),f):postRows(tb,[Object.assign({id:nid,created_by:self.user.id,created_at:nowIso()},f)]);})
    .then(fin).catch(function(e){self.setState({de:Object.assign({},self.state.de,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.deleteDoc=function(){var self=this,de=this.state.de;if(!de||!de.id)return;if(!de.confirm){this.setState({de:Object.assign({},de,{confirm:true})});return;}
  rest('DELETE',DOC[de.kind].t+'?id=eq.'+encodeURIComponent(de.id)).then(function(){auditT(self,'SUPPRESSION',DOC[de.kind].t,de.id);if(de.kind==='bl')self.blPlanifier({id:de.id});self.setState({de:null});self.flash('Supprimé');self.loadDocs(de.kind,true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.printDoc=function(){var de=this.state.de;if(!de)return;this.printHtml(de.hv?window.SAHiv.html(de.hv,{photos:de.hvPh}):this.docHtml(de.kind,de.f));};
Comp.prototype.printHtml=function(h){var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();};
Comp.prototype.docHtml=function(k,f){var E=escH,h='<!doctype html><meta charset="utf-8"><title>'+E(DOC[k].lbl)+'</title><style>body{font:12px Arial,sans-serif;margin:22px}h1{font-size:19px;margin:0 0 4px}h2{font-size:14px;background:#e8f2fb;padding:5px 8px;margin:16px 0 0}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 6px;text-align:left}th{background:#f4f6fa}.m{display:flex;gap:20px;flex-wrap:wrap;margin:6px 0 10px}.s{margin-top:30px;display:flex;gap:50px}.s div{border-top:1px solid #333;width:240px;font-size:11px;padding-top:3px}.t{display:inline-block;padding:1px 6px;border:1px solid #999;font-size:11px;margin-left:6px}img.sig{max-height:90px;border:1px solid #ccc}</style>';
  var tbl=function(cols,rows){return rows.length?'<table><tr>'+cols.map(function(c){return'<th>'+E(c[1])+'</th>';}).join('')+'</tr>'+rows.map(function(r){return'<tr>'+cols.map(function(c){return'<td>'+E(r[c[0]])+'</td>';}).join('')+'</tr>';}).join('')+'</table>':'<div>—</div>';};
  if(k==='bl')return window.SABon.html(f);/* nouvelle DA : src/impression/bon-livraison.js */
  if(k==='so')return window.SASortie.html(Object.assign({},f,{odt:f.odt||soOdt(f)}));/* nouvelle DA : src/impression/sortie-inventaire.js */
  else{var tg={};HIV_TAGS.forEach(function(t){tg[t[0]]=t[1];});
    h+='<h1>'+E(f.titre||'Rapport de pré-hivernage')+' — '+E(f.site_nom)+'</h1><div>'+E(f.objet||'')+'</div><div class="m"><span><b>Client :</b> '+E(f.client||'—')+'</span><span><b>Inspection :</b> '+E(f.date_inspection||'—')+'</span><span><b>Rapport :</b> '+E(f.date_rapport||'—')+'</span><span><b>Préparé par :</b> '+E(f.prepare_par||'—')+'</span><span><b>Technicien :</b> '+E(f.technicien||'—')+'</span></div>'
      +(f.sections||[]).map(function(s){return'<h2>'+E(s.title)+(s.tag?'<span class="t">'+E(tg[s.tag]||s.tag)+'</span>':'')+'</h2>'+((s.items||[]).length?'<ul>'+s.items.map(function(i){return'<li>'+E(i)+'</li>';}).join('')+'</ul>':'<div>Aucun constat.</div>')+(s.photos||[]).filter(function(p){return p.data;}).map(function(p){return'<img src="'+p.data+'" style="max-width:200px;margin:4px">';}).join('');}).join('')
      +((f.plan||[]).length?'<h2>Prévisionnel des travaux</h2>'+tbl([['num','N°'],['element','Élément'],['travaux','Travaux prévus'],['prio','Priorité'],['periode','Période'],['remarques','Remarques']],f.plan.map(function(r){return Object.assign({},r,{prio:tg[r.prio]||''});})):'')
      +((f.suivi||[]).length?'<h2>Suivi</h2><table><tr><th>Élément</th><th>Devis demandé</th><th>Devis reçu</th><th>Travaux complétés</th><th>Date / responsable</th></tr>'+f.suivi.map(function(r){return'<tr><td>'+E(r.element)+'</td><td>'+(r.c1?'☑':'☐')+'</td><td>'+(r.c2?'☑':'☐')+'</td><td>'+(r.c3?'☑':'☐')+'</td><td>'+E(r.who)+'</td></tr>';}).join('')+'</table>':'')
      +'<h2>Calendrier prévisionnel</h2><table><tr><th>T1</th><th>T2</th><th>T3</th><th>T4</th></tr><tr><td>'+E(f.timeline.q1)+'</td><td>'+E(f.timeline.q2)+'</td><td>'+E(f.timeline.q3)+'</td><td>'+E(f.timeline.q4)+'</td></tr></table>'
      +(f.callout?'<h2>Recommandation générale</h2><p>'+E(f.callout)+'</p>':'')+'<div class="s"><div>'+E(f.signataire_sa||'Soucy Aquatik')+'</div><div>'+E(f.signataire_client||'Client')+'</div></div>';}
  return h;};
/* Rapport d'hivernage d'une ligne de la liste : document imprimable (liste de contrôle ou ancien rapport) */
Comp.prototype.hvDocHtml=function(r){var H=window.SAHiv;if(!r.timeline)r=Object.assign({},r,{timeline:{q1:'',q2:'',q3:'',q4:''}});return H.isChecklist(r)?H.html(H.fromReport(r),{photos:H.photosOf(r)}):this.docHtml('hv',r);};
/* Destinataires : courriel saisi dans la liste, sinon courriel du site, plus les contacts gestionnaires du portail (si la gestion sécurisée est ouverte) */
Comp.prototype.hvDest=function(siteNom,saisi){var self=this,out=[],add=function(e){String(e||'').split(/[,;\s]+/).forEach(function(x){x=x.trim();if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)&&out.indexOf(x)<0)out.push(x);});};
  add(saisi);var s=this.hvSiteOf(siteNom);if(s&&!out.length)add(s.email);
  if(s&&this.adm&&this.compteOf){var c=this.compteOf(s);if(c)(this.adm.contacts||[]).forEach(function(x){if(x.compte_id===c.id&&x.actif!==false&&x.niveau!=='operateur')add(x.courriel);});}
  return out;};
/* Envoyer au client — l'app n'a pas de serveur de courriel (comme la paie) :
   téléphone/tablette → feuille de partage avec la liste jointe ; ordinateur → la liste est téléchargée et le courriel s'ouvre, prêt à l'envoi (joindre le fichier).
   Appelé directement au clic (le partage exige un geste de l'utilisateur). Renvoie la trace de l'envoi, ou null. */
Comp.prototype.hvEnvoyer=function(r){var H=window.SAHiv,hv=H.isChecklist(r)?H.fromReport(r):null,site=r.site_nom||'';
  if(!String(site).trim()){this.flash('Le site est requis');return null;}
  var h=this.hvDocHtml(r),nom=hv?H.fichier(hv):('Rapport-hivernage-'+site+'-'+(r.date_inspection||'')).replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'-')+'.html';
  var dest=this.hvDest(site,hv&&hv.courriel),sujet=(hv&&H.estInspD(hv)?H.typeDe(hv).nom:'Hivernement')+' — '+site+(r.date_inspection?' — '+r.date_inspection:''),corps=hv?H.texte(hv):'Bonjour,\n\nVoici le rapport d’hivernage de '+site+'.\n\nLe rapport complet est joint à ce courriel.\n\nSoucy Aquatik';
  var file=null;try{file=new File([h],nom,{type:'text/html'});}catch(e){}
  var tactile=false;try{tactile=matchMedia('(pointer:coarse)').matches;}catch(e){}
  if(file&&tactile&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:sujet,text:corps}).catch(function(){});this.flash('Choisissez le courriel pour l’envoyer'+(dest.length?' à '+dest.join(', '):''));return{le:nowIso(),a:dest.join(', '),via:'partage',par:(this.user.prenom+' '+this.user.nom).trim()};}
  saveBlob(new Blob([h],{type:'text/html'}),nom);
  mailto(dest.join(','),sujet,corps+'\n\n(Pièce jointe : '+nom+')');
  this.flash(dest.length?'Courriel préparé pour '+dest.join(', ')+' — joignez le fichier « '+nom+' » (téléchargé)':'Aucun courriel pour ce site — ajoutez-le dans la liste ou la fiche du site. Le fichier « '+nom+' » est téléchargé.');
  return{le:nowIso(),a:dest.join(', '),via:'courriel',par:(this.user.prenom+' '+this.user.nom).trim()};};
/* Envoi depuis la liste : la trace de l'envoi est enregistrée avec la liste de contrôle */
Comp.prototype.hvEnvoyerLigne=function(r){var self=this,H=window.SAHiv,trace=this.hvEnvoyer(r);if(!trace||!H.isChecklist(r))return;
  var hv=H.fromReport(r);hv.envois.push(trace);var sec=H.toReport(hv,r,H.photosOf(r)).sections;
  rest('PATCH','rapports_hivernage?id=eq.'+encodeURIComponent(r.id),{sections:sec,updated_at:nowIso()}).then(function(){auditT(self,'EXPORT','rapports_hivernage',r.id,{envoi_client:trace.a||'—'});self.loadDocs('hv',true);}).catch(function(e){self.flash('Envoyé, mais la trace n’a pas été enregistrée : '+netMsg(e));});};
/* ═════════════ Sortie d'inventaire → bon de livraison, et courriels automatiques à l'entrepôt ═════════════
   Le bon créé depuis une sortie reprend son numéro (SA-INV-AAAAMMJJ-NNN → SA-AAAAMMJJ-NNN) : c'est le lien entre les deux, sans colonne de plus.
   Il est « brouillon », assigné au livreur : sa-terrain le montre dans « Bons à livrer », où le client signe au doigt (ou l'employé valide sans signature). */
function blNoDeSortie(no){return /^SA-INV-/.test(no||'')?String(no).replace(/^SA-INV-/,'SA-'):'';}
function blDeSortie(so,tech,site){return{no_bon:soOdt(so)||blNoDeSortie(so.no_bon)||docNo('SA-'),urgent:false,date:iso(new Date()),heure:'',technicien:tech||'',client:so.client||'',tel:'',adresse:(site&&site.addr)||'',
  items_liv:(so.lignes||[]).filter(function(l){return String(l.desc||l.code||'').trim();}).map(function(l){var q=String(l.qteSortie==null?'':l.qteSortie);return{item:String(l.desc||l.code),qteSortie:q,unite:l.unite||'',qteLivree:q,statut:''};}),items_ret:[],photos:[],status:'brouillon'};}
Comp.prototype.blDe=function(so){var no=blNoDeSortie(so.no_bon),odt=odtCle(soOdt(so)),L=Array.isArray(this.docs.bl)?this.docs.bl:[];
  /* lien : le numéro dérivé de la sortie, ou (sortie avec ODT) le même ODT pour le même client */
  return L.filter(function(b){return(no&&b.no_bon===no)||(odt&&odtCle(blOdt(b))===odt&&norm(b.client)===norm(so.client));})[0]||null;};
Comp.prototype.openSoBl=function(so){if(this.docs.bl===undefined)this.loadDocs('bl');this.setState({sb:{so:so,tech:so.nom||'',busy:false}});};
Comp.prototype.creerBlDeSortie=function(){var self=this,sb=this.state.sb;if(!sb||sb.busy)return;var so=sb.so;
  if(this.blDe(so)){this.flash('Un bon de livraison existe déjà pour cette sortie');this.setState({sb:null});return;}
  if(!(so.lignes||[]).some(function(l){return String(l.desc||l.code||'').trim();})){this.flash('La sortie n’a aucun article à livrer');return;}
  var b=Object.assign({id:pmmId(),created_by:this.user.id,created_at:nowIso(),updated_at:nowIso()},blDeSortie(so,sb.tech,this.hvSiteOf(so.client)));
  this.setState({sb:Object.assign({},sb,{busy:true})});
  postRows('bons_livraison',[b]).then(function(){auditT(self,'CREATION','bons_livraison',b.id,{depuis_sortie:so.no_bon||so.id});self.setState({sb:null,logTab:'bl',docF:'tous',docQ:''});self.loadDocs('bl',true);
    var m='Bon '+blNoTxt(b)+' créé'+(b.technicien?' — à livrer par '+b.technicien+' (sa-terrain : Logistique › Bon de livraison)':' — choisissez le livreur');self.flash(m);
    if(b.technicien)return self.blPlanifier(b).then(function(x){if(x)self.flash(m+x);});})
    .catch(function(e){self.setState({sb:Object.assign({},self.state.sb,{busy:false})});self.flash('Échec — bon non créé : '+netMsg(e));});};
Comp.prototype.soBlVals=function(){var self=this,sb=this.state.sb;if(!sb)return{sbOpen:false};var so=sb.so,n=(so.lignes||[]).filter(function(l){return String(l.desc||l.code||'').trim();}).length;
  var techs=this.D.comptes.filter(function(c){return estAssignable(c)&&self.D.statut[c.id]!=='inactif';}).sort(triPersonne).map(function(c){var v=(c.prenom+' '+c.nom).trim();return{v:v,l:nomFonction(c),sel:sb.tech===v};});
  return{sbOpen:true,sbTitle:'Sortie '+(so.no_bon||'')+' émise',sbTxt:'Passer en bon de livraison ? '+n+' article(s) pour '+(so.client||'client à préciser')+'. Le bon apparaît dans sa-terrain : le livreur fait signer le client au doigt sur son téléphone, ou valide la livraison sans signature — pas de papier.',
    sbTechs:[{v:'',l:'— à choisir —',sel:!sb.tech}].concat(techs),onSbTech:function(e){self.setState({sb:Object.assign({},self.state.sb,{tech:e.target.value})});},
    sbGo:function(){self.creerBlDeSortie();},sbGoLbl:sb.busy?'Création…':'Créer le bon de livraison',sbLater:function(){self.setState({sb:null});},sbCloseBg:function(e){if(e.target===e.currentTarget)self.setState({sb:null});}};};
/* ═════════════ Bon de livraison ↔ ODT et planning (27/11/2026) ═════════════
   ODT : le numéro d'un bon de livraison EST son ODT (colonne no_bon), comme le système interne de Soucy. Sans ODT, le bon garde
   un numéro automatique « SA-AAAAMMJJ-NNN ». Un ODT déjà connu (bon de travail, facturation, sortie, autre bon de livraison) se
   choisit dans la liste : le client, l'adresse et le livreur du bon de travail sont repris, et un 2e bon pour le même ODT est signalé.
   Planning : un bon assigné (livreur + date) est aussi une tâche planning, id « bl-<id du bon> » — une seule par bon, mise à jour
   à chaque enregistrement, retirée si le bon n'a plus de livreur ou est supprimé, « terminée » quand il est livré. */
function estNoAuto(no){return /^SA-/.test(String(no||'').trim());}
function blOdt(b){return b&&!estNoAuto(b.no_bon)?String(b.no_bon||'').trim():'';}
function blNoTxt(b){var o=blOdt(b);return o?'ODT '+o:(b&&b.no_bon)||'—';}
function odtCle(v){return String(v||'').trim().toUpperCase().replace(/\s+/g,'');}
function blPtId(id){return'bl-'+id;}
Comp.prototype.compteDeNom=function(nom){var n=norm(nom);if(!n||!this.D)return null;return this.D.comptes.filter(function(c){return norm((c.prenom+' '+c.nom).trim())===n;})[0]||null;};
/* ODT connus : bons de travail d'abord (ils portent le client, l'adresse et les techniciens), puis facturation, sorties et bons de livraison */
Comp.prototype.odtConnus=function(){var D=this.D,m={},o=[],nm=this.names();
  var add=function(odt,x){var k=odtCle(odt);if(!k)return;if(!m[k]){m[k]={odt:String(odt).trim(),client:'',adresse:'',tech:'',wo:null,src:[],bls:[]};o.push(k);}var e=m[k];
    if(x.wo&&!e.wo)e.wo=x.wo;if(x.bl)e.bls.push(x.bl);['client','adresse','tech'].forEach(function(c){if(!e[c]&&x[c])e[c]=x[c];});if(x.src&&e.src.indexOf(x.src)<0)e.src.push(x.src);};
  (D&&D.wo||[]).forEach(function(w){if(!w.odt)return;var ids=idList(w.assignes,w.assigne);add(w.odt,{wo:w,src:'bon de travail',client:w.client,adresse:w.site,tech:ids.length?nm[ids[0]]||'':''});});
  (D&&D.fact||[]).forEach(function(f){if(f.odt)add(f.odt,{src:'facturation',client:f.client,adresse:f.ville});});
  (Array.isArray(this.docs.so)?this.docs.so:[]).forEach(function(x){var odt=soOdt(x);if(odt)add(odt,{src:'sortie',client:x.client});});
  (Array.isArray(this.docs.bl)?this.docs.bl:[]).forEach(function(b){var odt=blOdt(b);if(odt)add(odt,{bl:b,src:'bon de livraison',client:b.client,adresse:b.adresse,tech:b.technicien});});
  return{m:m,liste:o.map(function(k){var e=m[k];return{v:e.odt,l:[e.client,e.src.join(', ')].filter(Boolean).join(' · ')};})};};
/* ODT choisi dans le bon de livraison : reprend ce qui manque (client, adresse, livreur, heure) — ne remplace rien de déjà saisi */
Comp.prototype.blOdtChoisi=function(v){var e=this.odtConnus().m[odtCle(v)];this.deMut(function(ff){ff.odt=v;if(!e)return;
  if(!String(ff.client||'').trim()&&e.client)ff.client=e.client;if(!String(ff.adresse||'').trim()&&e.adresse)ff.adresse=e.adresse;
  if(!String(ff.technicien||'').trim()&&e.tech)ff.technicien=e.tech;if(e.wo&&!ff.heure&&e.wo.heure_debut)ff.heure=e.wo.heure_debut;});};
Comp.prototype.blOdtVals=function(de){var self=this,f=de.f,k=odtCle(f.odt),C=this.odtConnus(),e=k?C.m[k]:null;
  var autres=e?e.bls.filter(function(b){return b.id!==de.id;}):[],w=e&&e.wo;
  return{odtList:C.liste,onDOdt:function(ev){self.blOdtChoisi(ev.target.value);},
    dOdtLien:w?'Lié au bon de travail : '+[typeLab(WO_TYPES,w.type),w.client,w.date?fdate(w.date):''].filter(Boolean).join(' · '):e&&e.src.length&&!autres.length?'ODT connu ('+e.src.join(', ')+')':k?'Nouvel ODT : il n’est sur aucun bon de travail':'Choisissez un ODT existant dans la liste, ou saisissez-le. Sans ODT, le bon reçoit un numéro automatique.',
    dOdtDoublons:autres.map(function(b){return{txt:'Ce même ODT est déjà sur un bon de livraison : '+(b.status==='livre'?'livré':BL_ETAPES[blEtape(b)].toLowerCase())+' · '+(b.date?fdate(b.date):'sans date')+' · '+(b.technicien||'non assigné'),
      open:function(){self.openDoc('bl',b.id);}};}),hasOdtDoublon:autres.length>0,
    dOdtWo:w?function(){self.setState({de:null});self.openFE('wo',w.id);}:null,hasOdtWo:!!w};};
/* Tâche planning d'un bon de livraison : null si le bon n'a pas de livreur connu ou pas de date */
Comp.prototype.blTache=function(b){var c=this.compteDeNom(b.technicien);if(!c||!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date||'')))return null;var site=this.hvSiteOf(b.client),client=String(b.client||'').trim();
  var arts=(b.items_liv||[]).filter(function(i){return String(i.item||'').trim();}).map(function(i){return'• '+String(i.item).trim()+(i.qteSortie?' ('+i.qteSortie+(i.unite?' '+i.unite:'')+')':'');});
  return{id:blPtId(b.id),titre:'Livraison · '+(client||'client à préciser'),descr:['Bon de livraison '+blNoTxt(b)+(b.urgent?' · URGENT':''),b.adresse?'Adresse : '+b.adresse:''].concat(arts).filter(Boolean).join('\n'),
    emp:c.id,emp_nom:(c.prenom+' '+c.nom).trim(),site_id:site?String(site.id):'',site_nom:site?site.nom:client,wo_id:null,date_debut:b.date,date_fin:b.date,heure_debut:b.heure||'',heure_fin:'',
    statut:b.status==='livre'?'termine':'assigne',recurrence:null,updated_at:nowIso()};};
/* Crée, met à jour ou retire la tâche planning du bon. Renvoie le complément du message affiché. */
Comp.prototype.blPlanifier=function(b){var self=this,t=this.blTache(b),id=blPtId(b.id);
  var p=t?rest('POST','planning_tasks?on_conflict=id',[Object.assign({created_by:this.user.id},t)],'resolution=merge-duplicates,return=minimal')
    :rest('DELETE','planning_tasks?id=eq.'+encodeURIComponent(id),null,'return=minimal');
  return p.then(function(){self.pl={};self._pl={};self.rng={};if(t)auditT(self,'MODIFICATION','planning_tasks',id,{action:'bon_livraison_planifie',bl:b.id,date:t.date_debut,emp:t.emp});
      return t?(b.status==='livre'?'':' · au planning de '+t.emp_nom+' le '+fdate(t.date_debut)):'';},
    function(e){return t?' — mais le planning n’a pas été mis à jour ('+netMsg(e)+') : enregistrez de nouveau':'';});};
/* Bons assignés créés avant ce changement (ou ailleurs) : on ajoute au planning ceux à venir qui n'y sont pas encore, une fois par session */
Comp.prototype.blRattrapage=function(){var self=this,L=Array.isArray(this.docs.bl)?this.docs.bl:null;if(!L||this._blRat)return;this._blRat=true;var lim=iso(addDays(new Date(),-7));
  var cand=L.filter(function(b){return b.status!=='livre'&&b.date>=lim&&self.blTache(b);});if(!cand.length)return;
  get('planning_tasks?select=id&id=like.bl-*').then(function(r){var have={};r.forEach(function(x){have[x.id]=1;});
    var manq=cand.filter(function(b){return!have[blPtId(b.id)];});if(!manq.length)return;
    return rest('POST','planning_tasks?on_conflict=id',manq.map(function(b){return Object.assign({created_by:self.user.id},self.blTache(b));}),'resolution=merge-duplicates,return=minimal')
      .then(function(){self.pl={};self._pl={};self.rng={};auditT(self,'CREATION','planning_tasks','bl-*',{action:'bons_livraison_rattrapes',n:manq.length});self.update();});}).catch(function(){self._blRat=false;});};
/* Une tâche planning « bl-… » s'ouvre comme son bon de livraison */
Comp.prototype.openBlDe=function(ptId){var self=this,id=String(ptId).slice(3),L=Array.isArray(this.docs.bl)?this.docs.bl:null;
  if(L&&L.some(function(b){return b.id===id;})){this.openDoc('bl',id);return;}
  get('bons_livraison?id=eq.'+encodeURIComponent(id)+'&select=*').then(function(r){if(!r[0]){self.flash('Bon de livraison introuvable (supprimé ?)');return;}
    self.docs.bl=(Array.isArray(self.docs.bl)?self.docs.bl.filter(function(b){return b.id!==id;}):[]).concat(r);self.openDoc('bl',id);}).catch(function(e){self.flash('Erreur : '+netMsg(e));});};
/* Bon de travail avec un ODT : son bon de livraison (celui à livrer s'il existe, sinon un nouveau, déjà rempli) */
Comp.prototype.blPourWo=function(f,id){var self=this,odt=String(f.odt||'').trim();if(!odt)return;if(this.docs.bl===undefined){this.loadDocs('bl');}
  var go=function(){var L=Array.isArray(self.docs.bl)?self.docs.bl:[],k=odtCle(odt),b=L.filter(function(x){return odtCle(blOdt(x))===k&&x.status!=='livre';})[0];self.setState({fe:null});
    if(b){self.openDoc('bl',b.id);return;}var ids=f.assignes||[],nm=self.names(),site=self.siteDuWo(f);
    self.openDoc('bl',null,{odt:odt,client:String(f.client||'').trim(),adresse:String(f.site||'').trim()||(site?site.addr:''),technicien:ids.length?nm[ids[0]]||'':'',date:f.date||iso(new Date()),heure:f.heure_debut||''});};
  if(Array.isArray(this.docs.bl))go();else get('bons_livraison?select=*&order=date.desc').then(function(r){self.docs.bl=r;go();},function(){go();});};
/* Courriels à l'entrepôt : responsables et événements dans logistique_config (clé entrepot_courriels), envoi par la fonction serveur
   logistique-courriel (elle relit la ligne et les destinataires ; le navigateur n'envoie qu'un identifiant). Sans service de courriel :
   « Courriel à l'entrepôt » ouvre le logiciel de courriel avec un message prêt. */
var ENT_KEY='entrepot_courriels',LCF=SB+'/functions/v1/logistique-courriel',COURRIEL_RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/* ODT d'une sortie : rangé dans ses lignes (sorties_inventaire n'a pas de colonne odt) */
function soOdt(so){var l=(so.lignes||[]).filter(function(x){return x&&x.odt;})[0];return l?String(l.odt).trim():'';}
/* Courriel d'une sortie — même format que la fonction serveur (supabase/functions/logistique-courriel/lib.js, sortieTexte) */
function soQuand(so){var d=so.sent_at?new Date(so.sent_at):null;return d&&!isNaN(d)?iso(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes()):(so.date||'—');}
function soTexte(so){var L=(so.lignes||[]).filter(function(l){return l&&String(l.desc||l.code||'').trim();}),odt=soOdt(so),w=30,P=function(s,n){s=String(s);while(s.length<n)s+=' ';return s;};
  var q=function(l){return String(l.qteSortie==null||l.qteSortie===''?'?':l.qteSortie)+(l.unite?' '+l.unite:'');};
  L.forEach(function(l){w=Math.max(w,String(l.desc||l.code).length+8);});
  return{sujet:'Sortie d’inventaire '+(so.no_bon||'')+' — '+(so.client||'sans projet')+(odt?' — ODT '+odt:''),
    texte:['Bonjour,','','Sortie d’inventaire émise'+(so.nom?' par '+so.nom:'')+'.','','N° : '+(so.no_bon||'—'),'Date : '+soQuand(so),'Client / projet : '+(so.client||'—'),'ODT : '+(odt||'—'),'',
      P('Articles :',w)+P('Quantités :',14)+'Emp :'].concat(L.length?L.map(function(l){return P('• '+(l.desc||l.code)+' /',w)+P(q(l),14)+(l.loc||'—');}):['(aucun article)']).concat(['','Soucy Aquatik']).join('\n')};}
function entCfg(v){v=v&&typeof v==='object'?v:{};return{responsables:(Array.isArray(v.responsables)?v.responsables:[]).map(function(r){return{nom:String(r&&r.nom||''),courriel:String(r&&r.courriel||'')};}),sortie:v.sortie!==false,livraison:!!v.livraison};}
function entDest(c){var out=[];c.responsables.forEach(function(r){var e=r.courriel.trim().toLowerCase();if(COURRIEL_RE.test(e)&&out.indexOf(e)<0)out.push(e);});return out;}
Comp.prototype.loadEnt=function(force){var self=this;if(!force&&this.entSrv!==undefined)return;this.entSrv=null;
  get('logistique_config?select=*&id=eq.'+ENT_KEY).then(function(r){self.entSrv=entCfg(r[0]&&r[0].value);self.update();}).catch(function(e){self.entSrv='err';self.entErr=netMsg(e);self.update();});};
Comp.prototype.entNotifier=function(ev,id){return jetonFrais().catch(function(){}).then(function(){return window.fetch(LCF,avecJeton({method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({evenement:ev,id:id})}));})
  .then(function(r){return r.json().catch(function(){return{};}).then(function(j){return Object.assign({ok:false,raison:'HTTP '+r.status},j&&typeof j==='object'?j:{});});},function(){return{ok:false,raison:'reseau'};});};
/* Suite d'un événement : courriel automatique, puis message (le toast de l'enregistrement est complété) */
Comp.prototype.entApres=function(ev,row,msg){var self=this,c=this.entSrv&&typeof this.entSrv==='object'?this.entSrv:null;
  return this.entNotifier(ev,row.id).then(function(j){var x='';
    if(j.ok)x=' — courriel envoyé à l’entrepôt ('+(j.a||[]).join(', ')+')';
    else if(j.raison==='aucun_destinataire'&&ev==='sortie')x=' — aucun responsable d’entrepôt à prévenir (Logistique › Entrepôt)';
    else if(j.raison!=='desactive'&&c&&entDest(c).length&&(ev==='sortie'?c.sortie:c.livraison))x=' — courriel à l’entrepôt non envoyé (service de courriel indisponible : utilisez « Courriel à l’entrepôt »)';
    if(x)self.flash(msg+x);if(j.ok)auditT(self,'EXPORT',ev==='sortie'?'sorties_inventaire':'bons_livraison',row.id,{courriel_entrepot:(j.a||[]).join(', ')});return j;});};
/* Envoi manuel : par le service s'il répond, sinon courriel préparé dans le logiciel de courriel */
Comp.prototype.entCourriel=function(so){var self=this,c=this.entSrv&&typeof this.entSrv==='object'?this.entSrv:entCfg(null),dest=entDest(c);
  this.entNotifier('sortie',so.id).then(function(j){if(j.ok){self.flash('Courriel envoyé à l’entrepôt ('+(j.a||[]).join(', ')+')');auditT(self,'EXPORT','sorties_inventaire',so.id,{courriel_entrepot:(j.a||[]).join(', ')});return;}
    var t=soTexte(so);mailto(dest.join(','),t.sujet,t.texte);
    self.flash(dest.length?'Courriel préparé pour '+dest.join(', '):'Aucun responsable d’entrepôt réglé (Logistique › Entrepôt) — courriel préparé sans destinataire');});};
Comp.prototype.entVals=function(){var self=this,st=this.state;if(this.entSrv===undefined)this.loadEnt();
  var srv=this.entSrv&&typeof this.entSrv==='object'?this.entSrv:null,e=st.ent||(srv?JSON.parse(JSON.stringify(srv)):null);
  var mut=function(fn){var x=JSON.parse(JSON.stringify(self.state.ent||srv||entCfg(null)));fn(x);self.setState({ent:x});};
  var known={};if(e)e.responsables.forEach(function(r){known[r.courriel.trim().toLowerCase()]=1;});
  var cpt=this.D.comptes.filter(function(c){return c.email&&COURRIEL_RE.test(c.email)&&!known[String(c.email).toLowerCase()]&&self.D.statut[c.id]!=='inactif';});
  return{entLoading:this.entSrv===null,entErr:this.entSrv==='err'?'Lecture impossible : '+(this.entErr||''):'',entReady:!!e,
    entRows:e?e.responsables.map(function(r,i){return{nom:r.nom,courriel:r.courriel,bad:!!r.courriel.trim()&&!COURRIEL_RE.test(r.courriel.trim()),
      onNom:function(ev){var v=ev.target.value;mut(function(x){x.responsables[i].nom=v;});},onCourriel:function(ev){var v=ev.target.value;mut(function(x){x.responsables[i].courriel=v;});},
      del:function(){mut(function(x){x.responsables.splice(i,1);});}};}):[],
    entNone:!!e&&!e.responsables.length,entAdd:function(){mut(function(x){x.responsables.push({nom:'',courriel:''});});},
    entComptes:[{v:'',l:'Ajouter depuis les comptes…'}].concat(cpt.map(function(c){return{v:c.id,l:(c.prenom+' '+c.nom).trim()+' — '+c.email};})),hasEntComptes:cpt.length>0,
    onEntCompte:function(ev){var c=cpt.filter(function(x){return x.id===ev.target.value;})[0];ev.target.value='';if(c)mut(function(x){x.responsables.push({nom:(c.prenom+' '+c.nom).trim(),courriel:c.email});});},
    entSortie:!!(e&&e.sortie),onEntSortie:function(ev){var v=ev.target.checked;mut(function(x){x.sortie=v;});},
    entLiv:!!(e&&e.livraison),onEntLiv:function(ev){var v=ev.target.checked;mut(function(x){x.livraison=v;});},
    entDirty:!!st.ent,entSaveLbl:st.entBusy?'Enregistrement…':'Enregistrer',entSave:function(){self.saveEnt();},entCancel:function(){self.setState({ent:null});}};};
Comp.prototype.saveEnt=function(){var self=this,e=this.state.ent;if(!e||this.state.entBusy)return;
  var bad=e.responsables.filter(function(r){return r.courriel.trim()&&!COURRIEL_RE.test(r.courriel.trim());});if(bad.length){this.flash('Courriel invalide : '+bad[0].courriel);return;}
  var v={responsables:e.responsables.map(function(r){return{nom:r.nom.trim(),courriel:r.courriel.trim().toLowerCase()};}).filter(function(r){return r.courriel;}),sortie:!!e.sortie,livraison:!!e.livraison};
  this.setState({entBusy:true});
  rest('POST','logistique_config?on_conflict=id',[{id:ENT_KEY,value:v,updated_at:nowIso()}],'resolution=merge-duplicates,return=representation').then(function(){auditT(self,'MODIFICATION','logistique_config',ENT_KEY,{responsables:v.responsables.map(function(r){return r.courriel;}).join(', '),sortie:v.sortie,livraison:v.livraison});
    self.entSrv=entCfg(v);self.setState({ent:null,entBusy:false});self.flash('Responsables de l’entrepôt enregistrés');})
    .catch(function(err){self.setState({entBusy:false});self.flash('Échec — rien n’a été modifié : '+netMsg(err));});};
Comp.prototype.docsVals=function(){var self=this,st=this.state,D=this.D,mod=st.mod,lt=st.logTab,kind=mod==='hivernage'?'hv':(mod==='logistique'?(lt==='so'?'so':lt==='ent'?null:'bl'):null);
  if(kind&&this.docs[kind]===undefined)this.loadDocs(kind);if(kind==='so'&&this.docs.bl===undefined)this.loadDocs('bl');if(mod==='logistique'&&this.entSrv===undefined)this.loadEnt();
  /* à l'ouverture de Logistique : les bons à livrer déjà assignés entrent au planning (une fois par session) */
  if(mod==='logistique'&&!this._blRat&&Array.isArray(this.docs.bl)){var me=this;setTimeout(function(){me.blRattrapage();},0);}
  var L=kind&&Array.isArray(this.docs[kind])?this.docs[kind]:[],q=norm(st.docQ),flt=st.docF||'tous';
  var rows=L.filter(function(r){var hay=norm([r.no_bon,r.client,r.technicien,r.site_nom,r.nom,r.adresse].join(' '));if(q&&hay.indexOf(q)<0)return false;if(kind==='hv'&&inspRow(r))return false;
    var done=kind==='bl'?r.status==='livre':kind==='so'?r.status==='envoye':r.status==='complete';return flt==='tous'||(flt==='faits'?done:!done);}).map(function(r){
    var done=kind==='bl'?r.status==='livre':kind==='so'?r.status==='envoye':r.status==='complete',H=window.SAHiv,hv=kind==='hv'&&H.isChecklist(r)?H.fromReport(r):null,pg=hv&&H.progress(hv),env=hv&&hv.envois.length?hv.envois[hv.envois.length-1]:null;
    var acts=kind==='hv'?[{l:'Imprimer',go:function(){self.printHtml(self.hvDocHtml(r));}},{l:'Envoyer au client',go:function(){self.hvEnvoyerLigne(r);}}]:[],bl=kind==='so'?self.blDe(r):null;
    if(kind==='so'){if(done&&!bl)acts.push({l:'Bon de livraison',go:function(){self.openSoBl(r);}});acts.push({l:'Courriel à l’entrepôt',go:function(){self.entCourriel(r);}});}
    return{acts:acts,a:kind==='hv'?r.site_nom||'—':kind==='bl'?blNoTxt(r):r.no_bon||'—',b:kind==='hv'?(r.client||r.objet||''):(r.client||'—'),c:kind==='hv'?(r.date_inspection||'—')+' · '+(r.technicien||'—'):(r.date||'—')+' · '+(kind==='bl'?(r.technicien||'—'):(r.nom||'—')),
      d:(kind==='bl'?(r.items_liv||[]).length+' article(s)':kind==='so'?(r.lignes||[]).length+' ligne(s)':hv?'Hivernement · '+pg.done+' / '+pg.total+' cases ('+pg.pct+' %)':(r.sections||[]).length+' section(s)')+(r.urgent?' · URGENT':''),
      etat:(done?(kind==='bl'?'Livré':kind==='so'?'Envoyée':'Complété'):kind==='bl'?BL_ETAPES[blEtape(r)]+(r.date&&r.date<iso(new Date())?' · en retard':''):kind==='hv'&&r.status==='planifie'?hvPrevuTxt(r):'Brouillon')+(env?' · envoyé le '+String(env.le).slice(0,10):'')+(bl?' · bon '+blNoTxt(bl)+(bl.status==='livre'?' livré':' à livrer'):''),open:function(){self.openDoc(kind,r.id);}};});
  var FL3=[['attente',kind==='bl'?'À livrer':'Brouillons'],['faits',kind==='bl'?'Livrés':kind==='so'?'Envoyées':'Complétés'],['tous','Tous']];
  var out={isLogi:mod==='logistique',isLogDocs:mod==='logistique'&&lt!=='ent',isLogEnt:mod==='logistique'&&lt==='ent',isHivB:mod==='hivernage',logTabs:this.affTabs('log.',[['bl','Bons de livraison'],['so','Sorties d’inventaire'],['ent','Entrepôt · courriels']]).map(function(x){return Object.assign({label:x[1],go:function(){self.setState({logTab:x[0],docF:'tous',docQ:''});}},segS((lt||'bl')===x[0]));}),
    docFilters:FL3.map(function(x){return Object.assign({label:x[1],go:function(){self.setState({docF:x[0]});}},segS(flt===x[0]));}),docQ:st.docQ||'',onDocQ:function(e){self.setState({docQ:e.target.value});},
    docRows:rows,docNone:!!kind&&Array.isArray(this.docs[kind])&&!rows.length,docLoading:!!kind&&this.docs[kind]===null,docErr:kind&&this.docs[kind]==='err'?'Lecture impossible : '+(this.docErr||''):'',
    docNew:function(){self.openDoc(kind);},docNewLbl:kind==='bl'?'Nouveau bon de livraison':kind==='so'?'Nouvelle sortie':'Nouvel hivernement'};
  Object.assign(out,this.soBlVals(),mod==='logistique'&&lt==='ent'?this.entVals():{});
  var de=st.de;out.deOpen=!!de;if(!de)return out;var f=de.f,k=de.kind;
  var fld=function(key){return{v:f[key]==null?'':f[key],on:function(e){var v=e.target.type==='checkbox'?e.target.checked:e.target.value;self.deMut(function(ff){ff[key]=v;if(key==='client'||key==='site_nom'){var s=D.sites.filter(function(x){return norm(x.nom)===norm(v);})[0];if(s&&k==='bl'&&!ff.adresse)ff.adresse=s.addr;}});}};};
  var rowsV=function(key){return(f[key]||[]).map(function(r,i){return{cells:ROWS[key].map(function(c){return{v:r[c[0]]==null?'':r[c[0]],ph:c[1],w:c[2],on:function(e){var v=e.target.value;self.deMut(function(ff){ff[key][i][c[0]]=v;});}};}),
    del:function(){self.deMut(function(ff){ff[key].splice(i,1);});},prio:key==='plan'?HIV_TAGS.map(function(t){return{v:t[0],l:t[1],sel:(r.prio||'')===t[0]};}):[],onPrio:function(e){var v=e.target.value;self.deMut(function(ff){ff[key][i].prio=v;});}};});};
  var add=function(key,o){return function(){self.deMut(function(ff){ff[key]=(ff[key]||[]).concat([o()]);});};};
  var photos=function(arr,setArr){return(arr||[]).map(function(p,i){var src=p.data||p.url||'';return{name:p.name||('Photo '+(i+1)),src:src,has:/^data:image|^https?:/.test(src),open:function(){var w=window.open('','_blank');if(w){w.document.write('<img src="'+src+'" style="max-width:100%">');w.document.close();}},del:function(){setArr(function(a){a.splice(i,1);});}};});};
  var pick=function(cb){var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=function(){var file=inp.files&&inp.files[0];if(!file)return;var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var s=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);cb({data:c.toDataURL('image/jpeg',0.7),name:file.name,addedBy:self.user.id,addedAt:nowIso()});};img.src=u;};inp.click();};
  var techs=D.comptes.filter(function(c){return estAssignable(c)&&D.statut[c.id]!=='inactif';}).sort(triPersonne).map(function(c){var n=(c.prenom+' '+c.nom).trim();return{v:n,l:nomFonction(c),id:c.id,sel:(k==='bl'?f.technicien:k==='so'?f.nom:f.technicien)===n};});
  var done=k==='bl'?f.status==='livre':k==='so'?f.status==='envoye':f.status==='complete',me=(self.user.prenom+' '+self.user.nom).trim();
  var deV={deTitle:(de.id?'':'Nouveau · ')+DOC[k].lbl+(k==='bl'?(String(f.odt||'').trim()?' · ODT '+String(f.odt).trim():de.id&&f.no_bon?' '+f.no_bon:''):f.no_bon?' '+f.no_bon:''),isBL:k==='bl',isSO:k==='so',isHV:k==='hv',sitesList2:D.sites.map(function(s){return{v:s.nom};}),invList:(D.inv||[]).map(function(i){return{v:i.nom};}),
    dOdt:fld('odt'),dClient:fld('client'),dTel:fld('tel'),dAdr:fld('adresse'),dDate:fld('date'),dHeure:fld('heure'),dUrg:fld('urgent'),dNom:fld('nom'),dDept:fld('departement'),dNoEmp:fld('no_employe'),
    dSite:fld('site_nom'),dObjet:fld('objet'),dTitre:fld('titre'),dDR:fld('date_rapport'),dDI:fld('date_inspection'),dPrep:fld('prepare_par'),dTech:fld('technicien'),dCall:fld('callout'),dSSA:fld('signataire_sa'),dSCl:fld('signataire_client'),
    dTechs:techs,onDTech:function(e){var v=e.target.value,t=techs.filter(function(x){return x.v===v;})[0];self.deMut(function(ff){if(k==='so'){ff.nom=v;if(t)ff.no_employe=t.id;}else ff.technicien=v;});},
    dQ:['q1','q2','q3','q4'].map(function(q,i){return{l:'T'+(i+1),v:(f.timeline||{})[q]||'',on:function(e){var v=e.target.value;self.deMut(function(ff){ff.timeline=ff.timeline||{};ff.timeline[q]=v;});}};}),
    rLiv:rowsV('items_liv'),rRet:rowsV('items_ret'),rLig:rowsV('lignes'),rPlan:rowsV('plan'),
    addLiv:add('items_liv',function(){return{item:'',qteSortie:'',unite:'',qteLivree:'',statut:''};}),addRet:add('items_ret',function(){return{item:'',qteRecuperee:'',unite:'',raison:''};}),
    addLig:add('lignes',function(){return{code:'',loc:'',desc:'',qteSortie:'',qteRetour:'',projet:''};}),addPlan:add('plan',function(){return{num:String((f.plan||[]).length+1),element:'',travaux:'',prio:'',periode:'',remarques:''};}),
    addSuivi:add('suivi',function(){return{element:'',c1:false,c2:false,c3:false,who:''};}),addSec:add('sections',function(){return{id:pmmId(),title:'',tag:'',items:[],photos:[]};}),
    rSuivi:(f.suivi||[]).map(function(r,i){var ck=function(c,l){return{l:l,on:!!r[c],box:r[c]?'var(--color-text)':'transparent',go:function(){self.deMut(function(ff){ff.suivi[i][c]=!ff.suivi[i][c];});}};};
      return{el:r.element||'',onEl:function(e){var v=e.target.value;self.deMut(function(ff){ff.suivi[i].element=v;});},who:r.who||'',onWho:function(e){var v=e.target.value;self.deMut(function(ff){ff.suivi[i].who=v;});},cks:[ck('c1','Devis demandé'),ck('c2','Devis reçu'),ck('c3','Travaux complétés')],del:function(){self.deMut(function(ff){ff.suivi.splice(i,1);});}};}),
    dSecs:(f.sections||[]).map(function(s,si){return{title:s.title||'',onTitle:function(e){var v=e.target.value;self.deMut(function(ff){ff.sections[si].title=v;});},tags:HIV_TAGS.map(function(t){return{v:t[0],l:t[1],sel:(s.tag||'')===t[0]};}),onTag:function(e){var v=e.target.value;self.deMut(function(ff){ff.sections[si].tag=v;});},
      items:(s.items||[]).map(function(it,ii){return{v:it,on:function(e){var v=e.target.value;self.deMut(function(ff){ff.sections[si].items[ii]=v;});},del:function(){self.deMut(function(ff){ff.sections[si].items.splice(ii,1);});}};}),
      addItem:function(){self.deMut(function(ff){ff.sections[si].items=(ff.sections[si].items||[]).concat(['']);});},del:function(){self.deMut(function(ff){ff.sections.splice(si,1);});},
      photos:photos(s.photos,function(fn){self.deMut(function(ff){fn(ff.sections[si].photos);});}),addPhoto:function(){pick(function(p){self.deMut(function(ff){ff.sections[si].photos=(ff.sections[si].photos||[]).concat([p]);});});}};}),
    blPhotos:photos(f.photos,function(fn){self.deMut(function(ff){fn(ff.photos);});}),addBlPhoto:function(){pick(function(p){self.deMut(function(ff){ff.photos=(ff.photos||[]).concat([p]);});});},
    deDone:done,deNotDone:!done,deDoneTxt:k==='bl'&&done?'Livré le '+(f.livre_at?new Date(f.livre_at).toLocaleString('fr-CA'):'')+' — '+(f.livre_par_nom||''):(k==='so'&&done?'Envoyée au superviseur':(done?'Rapport complété':'')),
    deFinalLbl:k==='bl'?'Marquer livré':k==='so'?'Envoyer au superviseur':'Marquer complété',
    deFinal:function(){var x=k==='bl'?{status:'livre',livre_at:nowIso(),livre_by:self.user.id,livre_par_nom:me}:k==='so'?{status:'envoye',sent_at:nowIso()}:{status:'complete'},m=k==='bl'?'Bon marqué livré':k==='so'?'Sortie envoyée':'Rapport complété';
      /* Sortie émise : courriel à l'entrepôt, puis proposition de passer en bon de livraison. Bon livré : courriel à l'entrepôt (si activé). */
      self.saveDoc(x,m,null,k==='so'?function(row){self.entApres('sortie',row,m);if(!self.blDe(row))self.openSoBl(row);}:k==='bl'?function(row){self.entApres('livraison',row,m);}:null);},
    deCanBL:k==='so'&&done&&!!de.id&&!self.blDe(f),deBL:function(){var so=Object.assign({},f,{id:de.id});self.setState({de:null});self.openSoBl(so);},
    deReopen:function(){self.saveDoc({status:'brouillon'},'Remis en brouillon');},
    deSave:function(){self.saveDoc();},deSaveLbl:de.busy?'Enregistrement…':'Enregistrer',deCanDel:!!de.id,deDelLbl:de.confirm?'Confirmer la suppression':'Supprimer',deDel:function(){self.deleteDoc();},dePrint:function(){self.printDoc();},
    deClose:function(){self.setState({de:null});},deCloseBg:function(e){if(e.target===e.currentTarget)self.setState({de:null});}};
  if(de.hv){var hn=window.SAHiv.norm(de.hv);deV.deTitle=(de.id?'':'Nouveau · ')+window.SAHiv.titreDe(hn)+' · '+window.SAHiv.typeDe(hn).nom+(f.site_nom?' — '+f.site_nom:'');}
  deV.isHVold=k==='hv'&&!de.hv;deV.isHV2=!!de.hv;deV.deCanSend=k==='hv';
  deV.deSend=function(){var cur=self.state.de;if(!cur)return;
    if(!cur.hv){self.hvEnvoyer(cur.f);return;}
    var rr=window.SAHiv.toReport(cur.hv,cur.f,cur.hvPh),trace=self.hvEnvoyer(rr);if(!trace)return;var hv2=JSON.parse(JSON.stringify(cur.hv));hv2.envois.push(trace);
    self.saveDoc(null,trace.via==='partage'?'Liste enregistrée — envoi en cours':'Liste enregistrée — courriel préparé',hv2);};
  if(de.hv)Object.assign(deV,this.hvVals(de));
  if(k==='bl')Object.assign(deV,this.blOdtVals(de));
  return Object.assign(out,deV);};
Comp.prototype.hvVals=function(de){var self=this,H=window.SAHiv,hv=H.norm(de.hv),p=H.progress(hv),crit=H.critiquesManquants(hv);
  /* Saisie : travaux et matériel toujours affichés (même vides), donc numérotés à la suite des sections */
  var insp=H.estInspD(hv),NO={trav:H.sectionsDe(hv).length+2};NO.mat=NO.trav+1;NO.rem=insp?NO.trav:NO.mat+1;
  var set=function(fn){return function(e){var v=e.target.type==='checkbox'?e.target.checked:e.target.value;self.deHv(function(h,d){fn(h,v,d);});};};
  var techs=this.D.comptes.filter(function(c){return estAssignable(c)&&self.D.statut[c.id]!=='inactif';}).sort(triPersonne).map(function(c){return{v:(c.prenom+' '+c.nom).trim(),l:nomFonction(c)};});
  return{hvProg:p.done+' / '+p.total+' cases cochées ('+p.pct+' %)',hvPct:p.pct+'%',hvCrit:crit.length?'Étape(s) critique(s) non cochée(s) : '+crit.map(function(x){return /★\. /.test(x)?x.replace(/^.*?★\. /,''):x.split('.')[0];}).join(', '):'',hvTechs:techs,
    hvInfo:H.INFO.map(function(f){return{l:f[1],type:f[2],v:hv.info[f[0]]||'',span:f[3]?'span 2':'auto',list:f[0]==='site'?'deSites':(f[0]==='chef'?'deTechs':''),
      on:set(function(h,v,d){h.info[f[0]]=v;if(f[0]==='site'){d.f.site_nom=v;var s=self.hvSiteOf(v);if(s&&!h.courriel&&s.email)h.courriel=s.email;
        /* Liste pas encore commencée : étapes selon les ouvrages du site choisi */
        if(!Object.keys(h.c).some(function(k){return h.c[k];}))h.plan=s?window.SAHiv.planPourSite(s,self.D.gab,self.adjDe(s.id)):null;}})};}),
    hvIsHiv:!insp,hvAC:insp?H.aCorriger(hv).length+(H.estOpD(hv)?' étape(s) à reprendre':' point(s) à corriger'):'',
    hvTypes:H.TYPES.map(function(t){return{v:t.code,l:t.nom,sel:t.code===H.typeDe(hv).code};}),onHvType:function(e){var v=e.target.value;self.deHv(function(h){h.type=v;});},
    hvAutre:H.typeDe(hv).code==='autre',hvTypeNom:{v:hv.type_nom,on:set(function(h,v){h.type_nom=v;})},
    hvSecs:H.sectionsDe(hv).map(function(s){var mk=function(it){var on=!!hv.c[it.k],ch=H.choixDe(it),rep=H.reponse(hv,it);return{t:it.t+(it.b?' '+it.b:''),n:s.num?it.n:'',nw:s.num?'28px':'0',fw:it.crit?'700':'400',op:on&&!ch?'0.6':'1',on:on,
        isCase:!ch,isChoix:!!ch,noteOn:!!hv.notes[it.k]||/corriger|non.conforme/i.test(rep),note:hv.notes[it.k]||'',onNote:set(function(h,v){h.notes=h.notes||{};h.notes[it.k]=v;}),opts:(ch||[]).map(function(o){var sel=rep===o;return{l:o,bg:sel?'var(--color-text)':'transparent',fg:sel?'var(--color-bg)':'var(--color-text)',pr:sel?'true':'false',go:function(){self.deHv(function(h){h.c[it.k]=h.c[it.k]===o?false:o;});}};}),
        go:function(){self.deHv(function(h){h.c[it.k]=!h.c[it.k];});}};};
      var cases=s.items.filter(function(it){return!H.choixDe(it);}),all=cases.length&&cases.every(function(it){return hv.c[it.k];});
      return{titre:s.no+'. '+s.titre,cols:s.col2?'1fr 1fr':'1fr',groups:(s.col2?[[s.col,s.items.filter(function(it){return it.g!==2;})],[s.col2,s.items.filter(function(it){return it.g===2;})]]:[['',s.items]]).map(function(g){return{head:g[0],items:g[1].map(mk)};}),
        allLbl:cases.length?(all?'Tout décocher':'Tout cocher'):'',all:function(){self.deHv(function(h){cases.forEach(function(it){h.c[it.k]=!all;});});},
        tips:!!s.tips,isForm:s.id==='form'};}),
    hvNoTrav:NO.trav+'. Travaux sur mesure',hvNoMat:NO.mat+'. Matériel et produits utilisés',
    hvTravaux:hv.travaux.map(function(w,i){var m=function(k){return set(function(h,v){h.travaux[i][k]=v;});};return{t:w.t,fait:w.fait,duree:w.duree,note:w.note,onT:m('t'),onFait:m('fait'),onDuree:m('duree'),onNote:m('note'),del:function(){self.deHv(function(h){h.travaux.splice(i,1);});}};}),
    addTravail:function(){self.deHv(function(h){h.travaux.push({t:'',fait:false,note:'',duree:''});});},
    hvMat:hv.materiel.map(function(x,i){var m=function(k){return set(function(h,v){h.materiel[i][k]=v;});};return{nom:x.nom,qte:x.qte,unite:x.unite,onNom:m('nom'),onQte:m('qte'),onUnite:m('unite'),del:function(){self.deHv(function(h){h.materiel.splice(i,1);});}};}),
    addMat:function(){self.deHv(function(h){h.materiel.push({nom:'',qte:'',unite:''});});},
    hvMatSugg:H.matSugg(hv).map(function(v){return{v:v};}),
    hvTips:H.planDe(hv).conseils.map(function(t){return{t:t};}),hvAlerte:H.planDe(hv).alerte,hvNoRem:NO.rem+'. Remarques et anomalies',hvNoVal:(NO.rem+1)+'. Validation',
    hvOuv:H.planDe(hv).ouvrages.length>1?'Ouvrages : '+H.planDe(hv).ouvrages.map(function(o){return o.nom;}).join(' · '):'',
    hvEmp:hv.employes.map(function(e,i){return{nom:e.nom,onNom:set(function(h,v){h.employes[i].nom=v;}),formation:e.formation,onForm:set(function(h,v){h.employes[i].formation=v;}),demo:e.demo,onDemo:set(function(h,v){h.employes[i].demo=v;}),
      del:function(){self.deHv(function(h){h.employes.splice(i,1);});}};}),
    addEmp:function(){self.deHv(function(h){h.employes.push({nom:'',formation:false,demo:false});});},
    hvRem:{v:hv.remarques,on:set(function(h,v){h.remarques=v;})},hvResp:{v:hv.responsable,on:set(function(h,v){h.responsable=v;})},hvMail:{v:hv.courriel,on:set(function(h,v){h.courriel=v;})},
    hvPhotos:(de.hvPh||[]).map(function(ph,i){var src=ph.data||ph.url||'';return{name:ph.name||('Photo '+(i+1)),open:function(){var w=window.open('','_blank');if(w){w.document.write('<img src="'+src+'" style="max-width:100%">');w.document.close();}},del:function(){self.deHv(function(h,d){d.hvPh.splice(i,1);});}};}),
    addHvPhoto:function(){var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=function(){var file=inp.files&&inp.files[0];if(!file)return;var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var sc=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);var ph={data:c.toDataURL('image/jpeg',0.7),name:file.name,addedBy:self.user.id,addedAt:nowIso()};self.deHv(function(h,d){d.hvPh=(d.hvPh||[]).concat([ph]);});};img.src=u;};inp.click();},
    hvEnvoisTxt:hv.envois.length?'Envoyé au client : '+hv.envois.map(function(e){return String(e.le).slice(0,10)+(e.a?' → '+e.a:'')+(e.par?' (par '+e.par+')':'');}).join(' · '):''};};

/* ═════════════ STOCK (inventaire) et FLOTTE — mêmes tables et mêmes champs que SA Platform ═════════════ */
var INV_CATS=[['chimique','Chimique'],['equipement','Équipement'],['piece','Pièce'],['consommable','Consommable'],['autre','Autre']];
var INV_UNITS=['kg','L','unité','sac','boîte'];
function nbr(v){var n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)?n:0;}
function invLow(i){return nbr(i.seuil)>0&&nbr(i.qte)<=nbr(i.seuil);}
Comp.prototype.loadStock=function(kind,force){var self=this,k=kind==='fl'?'flt':'stk';if(!force&&this[k])return;this[k]='loading';
  get(kind==='fl'?'flotte?select=*&order=nom.asc':'inventaire?select=id,nom,categorie,unite,qte,seuil,notes,updated_at&order=nom.asc').then(function(r){self[k]=r;
    if(self.D){if(kind==='fl')self.D.flotte=r.map(function(v){return{id:v.id,nom:v.nom,plaque:v.plaque};});else self.D.inv=r.map(function(i){return{id:i.id,nom:i.nom,qte:i.qte,seuil:i.seuil};});}self.update();})
    .catch(function(e){self[k]='err';self.stkErr=netMsg(e);self.update();});};
Comp.prototype.openStk=function(kind,id){var L=Array.isArray(this[kind==='fl'?'flt':'stk'])?this[kind==='fl'?'flt':'stk']:[],x=id?L.filter(function(r){return r.id===id;})[0]:null;
  var f=x?JSON.parse(JSON.stringify(x)):(kind==='fl'?{nom:'',plaque:'',annee:'',couleur:'',km:'',assigne:'',notes:''}:{nom:'',categorie:'chimique',unite:'kg',qte:'',seuil:'',notes:''});
  Object.keys(f).forEach(function(k){if(f[k]==null)f[k]='';});
  this.setState({se:{kind:kind,id:id||null,f:f,delta:'',confirm:false,busy:false}});};
Comp.prototype.seSet=function(k,v){var se=this.state.se,f=Object.assign({},se.f);f[k]=v;this.setState({se:Object.assign({},se,{f:f,confirm:false})});};
Comp.prototype.saveStk=function(){var self=this,se=this.state.se;if(!se||se.busy)return;var f=se.f,fl=se.kind==='fl',tb=fl?'flotte':'inventaire';
  if(!String(f.nom).trim()){this.flash(fl?'Le nom du véhicule est requis':'Le nom du produit est requis');return;}
  var body=fl?{nom:String(f.nom).trim(),plaque:String(f.plaque||'').trim().toUpperCase(),annee:String(f.annee||''),couleur:String(f.couleur||'').trim(),km:String(f.km||''),assigne:String(f.assigne||'').trim(),notes:String(f.notes||'').trim()}
    :{nom:String(f.nom).trim(),categorie:f.categorie||'autre',unite:f.unite||'unité',qte:nbr(f.qte),seuil:nbr(f.seuil),notes:String(f.notes||'').trim()}; /* plus de prix (directive 2026-11-19) */
  body.updated_at=nowIso();this.setState({se:Object.assign({},se,{busy:true})});
  (se.id?rest('PATCH',tb+'?id=eq.'+encodeURIComponent(se.id),body):postRows(tb,[Object.assign({id:pmmId()},body)])).then(function(){
    auditT(self,se.id?'MODIFICATION':'CREATION',tb,se.id||body.nom);self.setState({se:null});self.flash(fl?'Véhicule enregistré':'Produit enregistré');self.loadStock(se.kind,true);})
    .catch(function(e){self.setState({se:Object.assign({},self.state.se,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Entrée / sortie de stock : relit la quantité sur le serveur et n'écrit que si personne ne l'a changée entre-temps */
Comp.prototype.adjustStk=function(sign){var self=this,se=this.state.se;if(!se||!se.id||se.busy)return;var d=nbr(se.delta);if(!(d>0)){this.flash('Indiquez une quantité');return;}
  var id=encodeURIComponent(se.id),tries=0;this.setState({se:Object.assign({},se,{busy:true})});
  var go=function(){return get('inventaire?select=qte,updated_at&id=eq.'+id).then(function(r){if(!r.length)throw new Error('produit supprimé entre-temps');var q=Math.round((nbr(r[0].qte)+sign*d)*1000)/1000;
    if(q<0)throw new Error('stock insuffisant ('+nbr(r[0].qte)+' en stock)');
    return rest('PATCH','inventaire?id=eq.'+id+'&updated_at='+(r[0].updated_at?'eq.'+encodeURIComponent(r[0].updated_at):'is.null'),{qte:q,updated_at:nowIso()},'return=representation').then(function(w){
      if(Array.isArray(w)&&!w.length){if(++tries<3)return go();throw new Error('modifié en même temps ailleurs, réessayez');}return q;});});};
  go().then(function(q){auditT(self,'MODIFICATION','inventaire',se.id,{mouvement:(sign>0?'+':'-')+d,qte:q});var s2=self.state.se,f=Object.assign({},s2.f,{qte:q});
    self.setState({se:Object.assign({},s2,{f:f,delta:'',busy:false})});self.flash((sign>0?'Entrée':'Sortie')+' enregistrée — stock : '+q);self.loadStock('inv',true);})
    .catch(function(e){self.setState({se:Object.assign({},self.state.se,{busy:false})});self.flash('Échec : '+netMsg(e));});};
Comp.prototype.deleteStk=function(){var self=this,se=this.state.se;if(!se||!se.id)return;if(!se.confirm){this.setState({se:Object.assign({},se,{confirm:true})});return;}var tb=se.kind==='fl'?'flotte':'inventaire';
  rest('DELETE',tb+'?id=eq.'+encodeURIComponent(se.id)).then(function(){auditT(self,'SUPPRESSION',tb,se.id);self.setState({se:null});self.flash('Supprimé');self.loadStock(se.kind,true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.exportStock=function(){var L=Array.isArray(this.stk)?this.stk:[],cat={};INV_CATS.forEach(function(c){cat[c[0]]=c[1];});
  var N=function(v){return{v:nbr(v),s:3};},data=[['Produit','Catégorie','Qté','Unité','Seuil','Sous le seuil','Notes'].map(function(h){return{v:h,s:1};})];
  L.forEach(function(i){data.push([i.nom,cat[i.categorie]||i.categorie||'',N(i.qte),i.unite||'',N(i.seuil),invLow(i)?'OUI':'',i.notes||'']);});
  saveBlob(xlsxBlob([{name:'Stock',widths:[30,14,10,8,10,12,12,12,30],rows:data}]),'SoucyAquatik_Stock_'+iso(new Date())+'.xlsx');auditT(this,'EXPORT','inventaire','xlsx');this.flash('Fichier Excel téléchargé');};
/* ---------- Produits chez les clients (niveau sur place, noté par les techniciens dans sa-terrain) ----------
   Table niveaux_produits (docs/sql/MIGRATION_2026-11-30_niveaux_produits.sql) : une ligne par produit vérifié, par jour, site et technicien.
   Ici : le dernier niveau connu de chaque produit de chaque site, et le relevé d'avant (pour voir la consommation). Base du futur suivi de réapprovisionnement. */
Comp.prototype.loadNiv=function(force){var self=this;if(!force&&this.nivL)return;this.nivL='loading';if(this.loadPc)this.loadPc(force);
  get('niveaux_produits?select=*&order=date.desc,heure.desc&limit=5000').then(function(r){self.nivL=r;self.update();})
    .catch(function(e){self.nivL='err';self.nivErr=/HTTP (404|400)/.test(String(e&&e.message))?'La base n’a pas encore la table des niveaux (migration du 30 novembre à appliquer).':'Lecture impossible : '+netMsg(e);self.update();});};
function nivDernier(L){var o={},ordre=[];(L||[]).slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))||String(b.heure||'').localeCompare(String(a.heure||''));}).forEach(function(r){var k=String(r.site_id)+'|'+String(r.produit||'').toLowerCase();if(!o[k]){o[k]={der:r,prev:null};ordre.push(k);}else if(!o[k].prev&&r.date!==o[k].der.date)o[k].prev=r;});
  return ordre.map(function(k){return o[k];});}
/* Modèle commun à l'écran et à l'export : dernier niveau par site et produit, regroupé par client (site) et par produit */
function nivModele(L,byId){var qn=function(v){return v==null||v===''?null:+v;};
  var items=nivDernier(L).map(function(x){var r=x.der,p=x.prev,s=byId[String(r.site_id)],q=qn(r.quantite),pq=p?qn(p.quantite):null;
    return{siteId:String(r.site_id),site:(s&&s.nom)||r.site_nom||String(r.site_id),produit:r.produit,unite:r.unite||'',q:q,bas:!!r.a_commander,date:r.date,heure:r.heure||'',par:r.tech_nom||r.tech||'',
      prevQ:pq,prevDate:p?p.date:null,conso:q!=null&&pq!=null&&pq>q?Math.round((pq-q)*100)/100:null,src:r.source||'terrain',note:r.note||''};});
  var fr_=function(a,b){return String(a).localeCompare(String(b),'fr',{sensitivity:'base'});},bySite={},byProd={};
  items.forEach(function(it){(bySite[it.siteId]=bySite[it.siteId]||{id:it.siteId,nom:it.site,items:[]}).items.push(it);
    var k=it.produit.toLowerCase()+'|'+it.unite;(byProd[k]=byProd[k]||{nom:it.produit,unite:it.unite,items:[]}).items.push(it);});
  var tri=function(a,b){return(b.bas-a.bas)||fr_(a.produit,b.produit)||fr_(a.site,b.site);};
  var sites=Object.keys(bySite).map(function(k){var x=bySite[k];x.items.sort(tri);x.nBas=x.items.filter(function(i){return i.bas;}).length;
    x.date=x.items.reduce(function(m,i){return i.date>m?i.date:m;},'');return x;}).sort(function(a,b){return(b.nBas>0)-(a.nBas>0)||fr_(a.nom,b.nom);});
  var prods=Object.keys(byProd).map(function(k){var x=byProd[k];x.items.sort(function(a,b){return(b.bas-a.bas)||fr_(a.site,b.site);});x.nBas=x.items.filter(function(i){return i.bas;}).length;
    var qs=x.items.filter(function(i){return i.q!=null;});x.total=qs.length?Math.round(qs.reduce(function(t,i){return t+i.q;},0)*100)/100:null;
    x.basSites=x.items.filter(function(i){return i.bas;}).map(function(i){return i.site;});return x;}).sort(function(a,b){return(b.nBas-a.nBas)||fr_(a.nom,b.nom);});
  return{items:items,sites:sites,prods:prods,nBas:items.filter(function(i){return i.bas;}).length,nSitesBas:sites.filter(function(x){return x.nBas;}).length};}
function nivQ(q,u){return q==null?'—':String(q).replace('.',',')+(u?' '+u:'');}
/* Export Excel de réapprovisionnement, dans la DA Soucy Aquatik (logo, bleu 004987, en-têtes pleins, sections par client) :
   À livrer (client par client, seulement les produits « Bas ») · Par produit (totaux et sites à livrer) · Tous les niveaux (par client) */
Comp.prototype.exportNiv=function(){var M=nivModele(Array.isArray(this.nivL)?this.nivL:[],(this.D&&this.D.byId)||{}),S=XLS.ix,c=function(v,st){return{v:v==null?'':v,s:S[st]};};
  var auj=fdateLong(iso(new Date())),N=function(q){return q==null?c('—','txt'):q;},D=function(d){return c(d?fdate(d):'—','txt');};
  var H=function(l){return l.map(function(h){return c(h,'th');});},sect=function(t,n){var r=[c(t,'sect')];for(var k=1;k<n;k++)r.push(c('','sect'));return r;};
  // À livrer
  var a=[[c('Réapprovisionnement chez les clients — à livrer','titre')],[c('Produits marqués « Bas » par les techniciens · dernier relevé de chaque produit · exporté le '+auj,'note')],[],
    H(['Client / site','Produit','Sur place','Unité','Relevé le','Par','Relevé précédent','Consommé depuis'])];
  var aS=M.sites.filter(function(x){return x.nBas;});
  if(!aS.length)a.push([c('Aucun produit à réapprovisionner pour l’instant.','note')]);
  aS.forEach(function(x){a.push(sect(x.nom+' — '+x.nBas+' produit'+(x.nBas>1?'s':'')+' à livrer',8));
    x.items.filter(function(i){return i.bas;}).forEach(function(i){a.push([c(x.nom,'txt'),c(i.produit,'gras'),N(i.q),c(i.unite,'txt'),D(i.date),c(i.par,'txt'),c(i.prevQ==null?'—':nivQ(i.prevQ,i.unite)+' · '+fdate(i.prevDate),'txt'),i.conso==null?c('','txt'):i.conso]);});});
  // Par produit
  var b=[[c('Réapprovisionnement — vue par produit','titre')],[c('Une ligne par produit : combien de sites le suivent, combien sont à livrer, et le total encore sur place · exporté le '+auj,'note')],[],
    H(['Produit','Unité','Sites suivis','À livrer (sites)','Total sur place','Sites à livrer'])];
  M.prods.forEach(function(x){b.push([c(x.nom,'gras'),c(x.unite,'txt'),c(x.items.length,'int'),x.nBas?c(x.nBas,'totI'):c(0,'int'),N(x.total),c(x.basSites.join(', '),'txt')]);});
  b.push([c('Total','tot'),c('','tot'),c(M.items.length,'totI'),c(M.nBas,'totI'),c('','tot'),c(M.nSitesBas+' site(s) à livrer','tot')]);
  // Tous les niveaux
  var t=[[c('Niveau des produits chez les clients — tous les sites','titre')],[c('Dernier niveau connu de chaque produit, client par client · exporté le '+auj,'note')],[],
    H(['Client / site','Produit','Sur place','Unité','À réapprovisionner','Relevé le','Par','Relevé précédent','Consommé depuis'])];
  M.sites.forEach(function(x){t.push(sect(x.nom+(x.nBas?' — '+x.nBas+' à livrer':''),9));
    x.items.forEach(function(i){t.push([c(x.nom,'txt'),c(i.produit,i.bas?'gras':'txt'),N(i.q),c(i.unite,'txt'),c(i.bas?'OUI':'',i.bas?'gras':'txt'),D(i.date),c(i.par,'txt'),c(i.prevQ==null?'—':nivQ(i.prevQ,i.unite)+' · '+fdate(i.prevDate),'txt'),i.conso==null?c('','txt'):i.conso]);});});
  var h={1:43.5};
  saveBlob(xlsxBlob([{name:'À livrer',widths:[34,30,11,8,12,18,20,18],rows:a,freeze:4,merge:['A1:H1','A2:H2'],heights:h,logo:true,paysage:true},
    {name:'Par produit',widths:[32,8,12,15,15,60],rows:b,freeze:4,merge:['A1:F1','A2:F2'],heights:h,logo:true,paysage:true},
    {name:'Tous les niveaux',widths:[34,30,11,8,20,12,18,20,18],rows:t,freeze:4,merge:['A1:I1','A2:I2'],heights:h,logo:true,paysage:true}]),'SoucyAquatik_Reapprovisionnement_'+iso(new Date())+'.xlsx');
  auditT(this,'EXPORT','niveaux_produits','xlsx');this.flash('Fichier Excel téléchargé');};
/* Écran : chiffres clés, puis « Par produit » (défaut : une ligne par produit, sites à livrer, détail au clic) ou « Par client »
   (sections repliables, celles à livrer ouvertes) — jamais une longue liste client après client. */
Comp.prototype.nivVals=function(){var self=this,st=this.state;if(st.mod!=='niveaux')return{isNiveaux:false};if(!this.nivL)this.loadNiv();
  var M=nivModele(Array.isArray(this.nivL)?this.nivL:[],(this.D&&this.D.byId)||{}),q=norm(st.nivQ),basOnly=!!st.nivBas,vue=st.nivVue||'prod',ouv=st.nivOuv||{};
  var tog=function(k,def){var o=Object.assign({},self.state.nivOuv||{});o[k]=!((k in o)?o[k]:def);self.setState({nivOuv:o});};
  var cf=st.nivCat||'',C=this.pcCat(),catOf=function(n){var p=self.pcProd(n);return p?p.categorie:'autres';},catN={};C.categories.forEach(function(c){catN[c.id]=c.nom;});
  var okIt=function(i){return(!basOnly||i.bas)&&(!cf||catOf(i.produit)===cf)&&(!q||norm(i.site+' '+i.produit).indexOf(q)>=0);};
  var ligne=function(i,avecSite){return{site:i.site,produit:i.produit,qte:nivQ(i.q,i.unite),bas:i.bas,etat:i.bas?'À livrer':'',fw:i.bas?700:400,date:fdate(i.date)+(i.heure?' · '+i.heure:''),par:(i.par||'—')+(i.src!=='terrain'?' · '+(PC_SRC[i.src]||'bureau'):''),ajuster:function(){self.pmOpen(i.siteId,i.produit,'apport');},aria:'Ajuster : '+i.produit+' — '+i.site,
    prev:i.prevQ==null?'—':nivQ(i.prevQ,i.unite)+' · '+fdate(i.prevDate),conso:i.conso==null?'':'−'+nivQ(i.conso,i.unite)};};
  var prods=M.prods.map(function(x){var its=x.items.filter(okIt);if(!its.length)return null;var k='p|'+x.nom+'|'+x.unite,open=(k in ouv)?ouv[k]:false;
    return{nom:x.nom,unite:x.unite||'',nSites:(catN[catOf(x.nom)]||'Autres')+' · '+x.items.length+' site'+(x.items.length>1?'s':''),total:x.total==null?'—':nivQ(x.total,x.unite),bas:x.nBas>0,
      basTxt:x.nBas?x.nBas+' à livrer : '+x.basSites.slice(0,4).join(', ')+(x.basSites.length>4?' et '+(x.basSites.length-4)+' autre(s)':''):'Rien à livrer',fw:x.nBas?700:400,
      open:open,chev:open?'down':'right',toggle:function(){tog(k,false);},rows:open?its.map(function(i){return ligne(i);}):[]};}).filter(Boolean);
  var sites=M.sites.map(function(x){var its=x.items.filter(okIt);if(!its.length)return null;var k='s|'+x.id,open=(k in ouv)?ouv[k]:x.nBas>0;
    return{nom:x.nom,n:x.items.length+' produit'+(x.items.length>1?'s':''),date:'dernier relevé '+fdate(x.date),bas:x.nBas>0,basTxt:x.nBas?x.nBas+' à livrer':'',
      open:open,chev:open?'down':'right',toggle:function(){tog(k,x.nBas>0);},rows:open?its.map(function(i){return ligne(i);}):[]};}).filter(Boolean);
  var last=M.items.reduce(function(m,i){return i.date>m?i.date:m;},'');
  return{isNiveaux:true,nivQ:st.nivQ||'',onNivQ:function(e){self.setState({nivQ:e.target.value});},
    nivKpis:[{l:'Produits à livrer',v:M.nBas,s:M.nSitesBas+' client(s) concerné(s)'},{l:'Clients suivis',v:M.sites.length,s:M.items.length+' produit(s) suivis en tout'},
      {l:'Produits différents',v:M.prods.length,s:'chez l’ensemble des clients'},{l:'Dernier relevé',v:last?fdate(last):'—',s:'noté dans sa-terrain'}],
    nivVues:[['prod','Par produit'],['site','Par client']].map(function(c){return Object.assign({label:c[1],go:function(){self.setState({nivVue:c[0]});}},segS(vue===c[0]));}),
    nivBasBtn:Object.assign({on:basOnly,label:basOnly?'✓ À livrer seulement':'À livrer seulement',go:function(){self.setState({nivBas:!basOnly});}},segS(basOnly)),
    nivCats:[{v:'',l:'Toutes les catégories',sel:!cf}].concat(C.categories.map(function(c){return{v:c.id,l:c.nom,sel:cf===c.id};})),onNivCat:function(e){self.setState({nivCat:e.target.value});},
    nivAjout:function(){self.pmOpen('','','apport');},nivCatalogue:function(){self.pcOpen();},
    nivParProd:vue==='prod',nivParSite:vue==='site',nivProds:prods,nivSites:sites,
nivOuvrirTout:function(){var o={};(vue==='prod'?M.prods.map(function(x){return'p|'+x.nom+'|'+x.unite;}):M.sites.map(function(x){return's|'+x.id;})).forEach(function(k){o[k]=true;});self.setState({nivOuv:Object.assign({},ouv,o)});},
    nivFermerTout:function(){var o={};(vue==='prod'?M.prods.map(function(x){return'p|'+x.nom+'|'+x.unite;}):M.sites.map(function(x){return's|'+x.id;})).forEach(function(k){o[k]=false;});self.setState({nivOuv:Object.assign({},ouv,o)});},
    nivAlert:M.nBas?M.nBas+' produit(s) à livrer chez '+M.nSitesBas+' client(s)':'',
    nivLoading:this.nivL==='loading',nivErr:this.nivL==='err'?this.nivErr:'',nivNone:Array.isArray(this.nivL)&&!(vue==='prod'?prods:sites).length,
    nivNoneTxt:M.items.length?'Aucun produit pour ce filtre.':'Aucun niveau noté pour l’instant. Les techniciens le notent dans sa-terrain, à la fin de la fiche (« Niveau des produits sur place »).',
    nivExport:function(){self.exportNiv();},nivReload:function(){self.loadNiv(true);}};};
Comp.prototype.stockVals=function(){var self=this,st=this.state,mod=st.mod,names=this.names();
  if(mod==='stock'&&!this.stk)this.loadStock('inv');if(mod==='flotte'&&!this.flt)this.loadStock('fl');
  var cat={};INV_CATS.forEach(function(c){cat[c[0]]=c[1];});var q=norm(st.stkQ),cf=st.stkCat||'tous';
  var inv=Array.isArray(this.stk)?this.stk:[],low=inv.filter(invLow);
  var iRows=inv.filter(function(i){return(!q||norm(i.nom+' '+(i.notes||'')).indexOf(q)>=0)&&(cf==='tous'||(cf==='bas'?invLow(i):i.categorie===cf));}).map(function(i){var lo=invLow(i);
    return{nom:i.nom,cat:cat[i.categorie]||i.categorie||'—',qte:nbr(i.qte)+' '+(i.unite||''),seuil:nbr(i.seuil)?String(nbr(i.seuil)):'—',
      low:lo,fw:lo?700:400,etat:lo?'Sous le seuil':'',open:function(){self.openStk('inv',i.id);}};});
  var fl=Array.isArray(this.flt)?this.flt:[];
  var fRows=fl.filter(function(v){return!q||norm([v.nom,v.plaque,v.assigne,names[v.assigne]].join(' ')).indexOf(q)>=0;}).map(function(v){
    return{nom:v.nom,plaque:v.plaque||'—',annee:v.annee||'—',couleur:v.couleur||'—',km:v.km?nbr(v.km).toLocaleString('fr-CA')+' km':'—',assigne:v.assigne?(names[v.assigne]||v.assigne):'Disponible',open:function(){self.openStk('fl',v.id);}};});
  var out={isStock:mod==='stock',isFlotte:mod==='flotte',stkQ:st.stkQ||'',onStkQ:function(e){self.setState({stkQ:e.target.value});},
    stkCats:[['tous','Tous']].concat([['bas','Sous le seuil ('+low.length+')']],INV_CATS).map(function(c){return Object.assign({label:c[1],go:function(){self.setState({stkCat:c[0]});}},segS(cf===c[0]));}),
    stkAlert:low.length?low.length+' produit(s) sous le seuil d’alerte : '+low.map(function(i){return i.nom;}).join(', '):'',
    stkSum:inv.length+' produit(s)',
    iRows:iRows,fRows:fRows,fSum:fl.length+' véhicule(s) · '+fl.filter(function(v){return v.assigne;}).length+' assigné(s)',
    stkLoading:(mod==='stock'&&this.stk==='loading')||(mod==='flotte'&&this.flt==='loading'),stkErr:(mod==='stock'&&this.stk==='err')||(mod==='flotte'&&this.flt==='err')?'Lecture impossible : '+(this.stkErr||''):'',
    stkNone:(mod==='stock'&&Array.isArray(this.stk)&&!iRows.length)||(mod==='flotte'&&Array.isArray(this.flt)&&!fRows.length),
    stkNew:function(){self.openStk('inv');},fltNew:function(){self.openStk('fl');},stkExport:function(){self.exportStock();}};
  var se=st.se;out.seOpen=!!se;if(!se)return out;var f=se.f,isFl=se.kind==='fl';
  var F=function(k){return{v:f[k],on:function(e){self.seSet(k,e.target.value);}};};
  return Object.assign(out,{seTitle:se.id?(isFl?f.nom+(f.plaque?' · '+f.plaque:''):f.nom):(isFl?'Nouveau véhicule':'Nouveau produit'),seFl:isFl,seInv:!isFl,
    sNom:F('nom'),sPlaque:F('plaque'),sAnnee:F('annee'),sCouleur:F('couleur'),sKm:F('km'),sNotes:F('notes'),sQte:F('qte'),sSeuil:F('seuil'),
    sCats:INV_CATS.map(function(c){return{v:c[0],l:c[1],sel:f.categorie===c[0]};}),onSCat:function(e){self.seSet('categorie',e.target.value);},
    sUnits:INV_UNITS.concat(INV_UNITS.indexOf(f.unite)<0&&f.unite?[f.unite]:[]).map(function(u){return{v:u,l:u,sel:f.unite===u};}),onSUnit:function(e){self.seSet('unite',e.target.value);},
    sAssignes:[{v:'',l:'Disponible (non assigné)',sel:!f.assigne}].concat(this.D.comptes.filter(function(c){return self.D.statut[c.id]!=='inactif'||c.id===f.assigne;}).map(function(c){return{v:c.id,l:(c.prenom+' '+c.nom).trim()||c.id,sel:f.assigne===c.id};})),onSAssigne:function(e){self.seSet('assigne',e.target.value);},
    seCanAdj:!isFl&&!!se.id,seDelta:se.delta,onSeDelta:function(e){self.setState({se:Object.assign({},self.state.se,{delta:e.target.value})});},seIn:function(){self.adjustStk(1);},seOut:function(){self.adjustStk(-1);},
    seSave:function(){self.saveStk();},seSaveLbl:se.busy?'Enregistrement…':(se.id?'Enregistrer':'Créer'),seCanDel:!!se.id,seDelLbl:se.confirm?'Confirmer la suppression':'Supprimer',seDel:function(){self.deleteStk();},
    seClose:function(){self.setState({se:null});},seCloseBg:function(e){if(e.target===e.currentTarget)self.setState({se:null});}});};

/* ═════════════ OUTILS (QR), EMPLACEMENTS et CONFIGURATION LOGISTIQUE — tables outils, outils_mouvements, logistique_config (SA Platform v61+) ═════════════ */
var LOGI_DEF={categories:[{id:'outil',icon:'🔧',label:'Outil'},{id:'equipement',icon:'⚙️',label:'Équipement'},{id:'securite',icon:'🦺',label:'Sécurité'},{id:'mesure',icon:'📏',label:'Mesure'},{id:'autre',icon:'📋',label:'Autre'}],
  prefixes:[{id:'PER',label:'Perceuses / visseuses',next:1,scope:'outils'},{id:'OUT',label:'Outils génériques',next:1,scope:'outils'},{id:'MES',label:'Instruments de mesure',next:1,scope:'outils'},{id:'SEC',label:'Équipement de sécurité',next:1,scope:'outils'},
    {id:'CHI',label:'Produits chimiques',next:1,scope:'inventaire'},{id:'EQU',label:'Équipements inventaire',next:1,scope:'inventaire'},{id:'CON',label:'Consommables',next:1,scope:'inventaire'}],
  qr_prefix:'SOUCY-DPTM:',
  emplacements:[{id:'EMP-A1',bat:'Entrepôt',zone:'Zone A — Chimiques',nom:'Étagère 1'},{id:'EMP-A2',bat:'Entrepôt',zone:'Zone A — Chimiques',nom:'Étagère 2'},{id:'EMP-B3',bat:'Entrepôt',zone:'Zone B — Outils',nom:'Étagère 3'},{id:'EMP-B4',bat:'Entrepôt',zone:'Zone B — Outils',nom:'Étagère 4'},{id:'EMP-BUR1',bat:'Bureau',zone:'Local technique',nom:'Armoire 1'}]};
var TOOL_ST={disponible:'Disponible',sorti:'Sorti',maintenance:'En maintenance'};
function cfgVal(rows,k){var r=(rows||[]).filter(function(x){return x.id===k;})[0],v=r&&r.value;if(k==='emplacements'||k==='categories'||k==='prefixes')return Array.isArray(v)&&v.length?v:JSON.parse(JSON.stringify(LOGI_DEF[k]));return v||LOGI_DEF[k];}
function qrData(text){var d=document.createElement('div');new QRCode(d,{text:text,width:240,height:240,colorDark:'#000000',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.L});var c=d.querySelector('canvas');return c?c.toDataURL('image/png'):((d.querySelector('img')||{}).src||'');}
function pickImg(user,cb){var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=function(){var file=inp.files&&inp.files[0];if(!file)return;var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var s=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);cb({data:c.toDataURL('image/jpeg',0.7),name:'photo',addedBy:user.id,addedAt:nowIso()});};img.src=u;};inp.click();}
Comp.prototype.loadOutils=function(force){var self=this;if(!force&&this.tools)return;if(!this.tools)this.tools='loading';
  Promise.all([get('outils?select=*&order=nom.asc'),get('outils_mouvements?select=*&order=created_at.desc&limit=500'),get('logistique_config?select=*')]).then(function(r){self.tools=r[0];self.tmoves=r[1];self.lcfg=r[2];self.update();})
    .catch(function(e){self.tools='err';self.toolErr=netMsg(e);self.update();});};
/* Écrit une clé de configuration en partant de la valeur relue au serveur (jamais d'une copie périmée) */
Comp.prototype.mutCfg=function(key,fn){var self=this;return get('logistique_config?select=*&id=eq.'+key).then(function(r){var v=JSON.parse(JSON.stringify(cfgVal(r,key)));var nv=fn(v);if(nv===undefined)nv=v;
  return rest('POST','logistique_config?on_conflict=id',[{id:key,value:nv,updated_at:nowIso()}],'resolution=merge-duplicates,return=representation');});};
Comp.prototype.cfg=function(k){return cfgVal(Array.isArray(this.lcfg)?this.lcfg:[],k);};
Comp.prototype.openTool=function(id){var L=Array.isArray(this.tools)?this.tools:[],t=id?L.filter(function(x){return x.id===id;})[0]:null,pres=this.cfg('prefixes').filter(function(p){return p.scope!=='inventaire';});
  var f;if(t){var rp=String(t.reperage||'').split('-');f={prefix:rp[0]||'',num:rp.slice(1).join('-')||'',nom:t.nom||'',categorie_id:t.categorie_id||'',emplacement:t.emplacement||'',notes:t.notes||'',photos:(t.photos||[]).slice()};}
  else{var p0=pres[0]||{id:'OUT',next:1};f={prefix:p0.id,num:String(p0.next||1).padStart(4,'0'),nom:'',categorie_id:(this.cfg('categories')[0]||{}).id||'',emplacement:'',notes:'',photos:[]};}
  this.setState({te:{id:id||null,f:f,confirm:false,busy:false}});};
Comp.prototype.teSet=function(k,v){var te=this.state.te,f=Object.assign({},te.f);f[k]=v;if(k==='prefix'&&!te.id){var p=this.cfg('prefixes').filter(function(x){return x.id===v;})[0];f.num=String((p&&p.next)||1).padStart(4,'0');}this.setState({te:Object.assign({},te,{f:f,confirm:false})});};
Comp.prototype.toolAudit=function(action,id,d){auditT(this,action,'outils',id,d);};
Comp.prototype.saveTool=function(){var self=this,te=this.state.te;if(!te||te.busy)return;var f=te.f,nom=String(f.nom).trim(),num=String(f.num).trim(),rep=f.prefix+'-'+num,L=Array.isArray(this.tools)?this.tools:[];
  if(!nom){this.flash('Le nom de l’outil est requis');return;}if(!num){this.flash('Le numéro de repérage est requis');return;}
  if(L.some(function(x){return x.reperage===rep&&x.id!==te.id;})){this.flash('Ce repérage existe déjà');return;}
  var body={reperage:rep,nom:nom,categorie_id:f.categorie_id,qr_payload:this.cfg('qr_prefix')+rep+'|'+nom,notes:String(f.notes||'').trim(),emplacement:f.emplacement||'',photos:f.photos||[],updated_at:nowIso()};
  this.setState({te:Object.assign({},te,{busy:true})});
  var w=te.id?rest('PATCH','outils?id=eq.'+encodeURIComponent(te.id),body)
    :postRows('outils',[Object.assign({id:pmmId(),status:'disponible',current_holder:'',current_holder_name:'',current_punch_task_id:'',current_punch_week:'',created_at:nowIso()},body)]).then(function(r){
      return self.mutCfg('prefixes',function(ps){var p=ps.filter(function(x){return x.id===f.prefix;})[0];var n=parseInt(num,10);if(p&&n>=(p.next||1))p.next=n+1;}).catch(function(){}).then(function(){return r;});});
  w.then(function(r){var id=te.id||(r&&r[0]&&r[0].id);self.toolAudit(te.id?'MODIFICATION':'CREATION',id,{reperage:rep});self.setState({te:null});self.flash('Outil enregistré');self.loadOutils(true);})
   .catch(function(e){self.setState({te:Object.assign({},self.state.te,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.toolMove=function(t,action,notes){var me=(this.user.prenom+' '+this.user.nom).trim(),n=new Date();
  return postRows('outils_mouvements',[{id:pmmId(),tool_id:t.id,tool_reperage:t.reperage,tool_nom:t.nom,uid:this.user.id,emp_nom:me,action:action,punch_task_id:'',punch_week:'',punch_date:iso(n),heure:pad(n.getHours())+':'+pad(n.getMinutes()),site_id:'',site_nom:'',wo_id:'',gps:null,notes:notes||'',created_at:nowIso(),updated_at:nowIso()}]);};
/* Statut écrit seulement si l'outil est toujours dans l'état affiché (un technicien a pu le prendre entre-temps) */
Comp.prototype.toolStatus=function(to){var self=this,te=this.state.te,L=Array.isArray(this.tools)?this.tools:[],t=te&&L.filter(function(x){return x.id===te.id;})[0];if(!t||te.busy)return;
  var from=t.status||'disponible',holder=t.current_holder_name||this.names()[t.current_holder]||t.current_holder||'';
  var body={status:to,updated_at:nowIso()};if(to==='disponible'&&from==='sorti')Object.assign(body,{current_holder:'',current_holder_name:'',current_punch_task_id:'',current_punch_week:''});
  this.setState({te:Object.assign({},te,{busy:true})});
  rest('PATCH','outils?id=eq.'+encodeURIComponent(t.id)+'&status='+(t.status?'eq.'+encodeURIComponent(t.status):'is.null'),body).then(function(w){
    if(Array.isArray(w)&&!w.length)throw new Error('l’outil vient de changer d’état (pris ou retourné sur le terrain) — rechargé');
    var forced=from==='sorti';return (forced?self.toolMove(t,'retour','Retour forcé par '+(self.user.prenom+' '+self.user.nom).trim()+' (détenu par '+holder+')'):Promise.resolve()).then(function(){
      self.toolAudit('MODIFICATION',t.id,forced?{action:'retour',force:true}:{action:'maintenance',statut:to});self.setState({te:Object.assign({},self.state.te,{busy:false})});
      self.flash(forced?'Retour forcé enregistré':(to==='maintenance'?'Mis en maintenance':'Remis en service'));self.loadOutils(true);});})
    .catch(function(e){self.setState({te:Object.assign({},self.state.te,{busy:false})});self.flash('Échec : '+netMsg(e));self.loadOutils(true);});};
Comp.prototype.deleteTool=function(){var self=this,te=this.state.te;if(!te||!te.id)return;if(!te.confirm){this.setState({te:Object.assign({},te,{confirm:true})});return;}
  rest('DELETE','outils?id=eq.'+encodeURIComponent(te.id)).then(function(){self.toolAudit('SUPPRESSION',te.id);self.setState({te:null});self.flash('Outil supprimé (historique conservé)');self.loadOutils(true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.printLabels=function(items){var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}
  var h='<!doctype html><meta charset="utf-8"><title>Étiquettes QR</title><style>@page{margin:8mm}body{margin:0;font-family:Arial,sans-serif;display:flex;flex-wrap:wrap;gap:3mm}.l{width:3cm;height:3cm;border:1px dashed #bbb;box-sizing:border-box;padding:1mm;display:flex;flex-direction:column;align-items:center;justify-content:center;page-break-inside:avoid}.l img{width:2.2cm;height:2.2cm}.r{font-size:6pt;font-weight:700;margin-top:.6mm}.s{font-size:5pt;text-align:center;overflow:hidden;white-space:nowrap;max-width:2.8cm}</style>';
  items.forEach(function(i){h+='<div class="l"><img src="'+qrData(i.payload)+'" alt=""><div class="r">'+escH(i.code)+'</div>'+(i.sub?'<div class="s">'+escH(i.sub)+'</div>':'')+'</div>';});
  w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();};
Comp.prototype.openKe=function(kind,id){var src=kind==='cat'?this.cfg('categories'):kind==='pre'?this.cfg('prefixes'):this.cfg('emplacements'),x=id?src.filter(function(r){return r.id===id;})[0]:null;
  var f=x?JSON.parse(JSON.stringify(x)):({cat:{id:'',icon:'🔧',label:''},pre:{id:'',label:'',next:1,scope:'outils'},emp:{id:'EMP-',bat:'Entrepôt',zone:'',nom:''}})[kind];
  this.setState({ke:{kind:kind,id:id||null,f:f,confirm:false,busy:false}});};
Comp.prototype.keSet=function(k,v){var ke=this.state.ke,f=Object.assign({},ke.f);f[k]=v;this.setState({ke:Object.assign({},ke,{f:f,confirm:false})});};
var KE_KEY={cat:'categories',pre:'prefixes',emp:'emplacements'};
Comp.prototype.saveKe=function(del){var self=this,ke=this.state.ke;if(!ke||ke.busy)return;var f=ke.f,k=ke.kind,L=Array.isArray(this.tools)?this.tools:[];
  if(del){var used=L.filter(function(t){return k==='cat'?t.categorie_id===ke.id:t.emplacement===ke.id;}).length;if(used){this.flash('Impossible : '+used+' outil(s) '+(k==='cat'?'dans cette catégorie':'rangé(s) ici'));return;}
    if(!ke.confirm){this.setState({ke:Object.assign({},ke,{confirm:true})});return;}}
  else{var id=k==='cat'?(ke.id||String(f.label).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')):ke.id||String(f.id).toUpperCase().replace(/[^A-Z0-9-]/g,'');
    if(k==='cat'&&!String(f.label).trim()||k==='pre'&&!String(f.label).trim()||k==='emp'&&!(String(f.zone).trim()&&String(f.nom).trim()&&String(f.bat).trim())){this.flash('Remplissez tous les champs');return;}
    if(!id||k==='emp'&&id==='EMP-'){this.flash('Code invalide');return;}
    if(!ke.id&&this.cfg(KE_KEY[k]).some(function(x){return x.id===id;})){this.flash('Ce code existe déjà');return;}
    var row=k==='cat'?{id:id,icon:String(f.icon||'📋').trim(),label:String(f.label).trim()}:k==='pre'?{id:id,label:String(f.label).trim(),next:Math.max(1,parseInt(f.next,10)||1),scope:f.scope==='inventaire'?'inventaire':'outils'}:{id:id,bat:String(f.bat).trim(),zone:String(f.zone).trim(),nom:String(f.nom).trim()};}
  this.setState({ke:Object.assign({},ke,{busy:true})});
  this.mutCfg(KE_KEY[k],function(arr){var i=arr.findIndex(function(x){return x.id===(ke.id||row.id);});if(del){if(i>=0)arr.splice(i,1);}else if(i>=0)arr[i]=Object.assign({},arr[i],row);else arr.push(row);})
    .then(function(){auditT(self,del?'SUPPRESSION':(ke.id?'MODIFICATION':'CREATION'),'logistique_config',KE_KEY[k],{id:ke.id||row.id});self.setState({ke:null});self.flash(del?'Supprimé':'Enregistré');self.loadOutils(true);})
    .catch(function(e){self.setState({ke:Object.assign({},self.state.ke,{busy:false})});self.flash('Échec : '+netMsg(e));});};
Comp.prototype.saveQrPrefix=function(){var self=this,v=String(this.state.qrIn==null?this.cfg('qr_prefix'):this.state.qrIn).trim();if(!v){this.flash('Préfixe requis');return;}
  this.mutCfg('qr_prefix',function(){return v;}).then(function(){auditT(self,'MODIFICATION','logistique_config','qr_prefix',{valeur:v});self.setState({qrIn:null});self.flash('Préfixe QR enregistré — réimprimez les étiquettes des outils modifiés ensuite');self.loadOutils(true);}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.outilsVals=function(){var self=this,st=this.state,mod=st.mod,names=this.names();if(mod==='outils'&&!this.tools)this.loadOutils();
  var tab=st.outTab||'outils',L=Array.isArray(this.tools)?this.tools:[],cats=this.cfg('categories'),emps=this.cfg('emplacements'),pres=this.cfg('prefixes'),qp=this.cfg('qr_prefix');
  var catI={};cats.forEach(function(c){catI[c.id]=c;});var empI={};emps.forEach(function(e){empI[e.id]=e;});
  var holderOf=function(t){return t.current_holder_name||names[t.current_holder]||t.current_holder||'';};
  var q=norm(st.outQ),flt=st.outF||'tous';
  var rows=L.filter(function(t){return(flt==='tous'||(t.status||'disponible')===flt)&&(!q||norm([t.nom,t.reperage,t.notes,holderOf(t)].join(' ')).indexOf(q)>=0);}).map(function(t){var s=t.status||'disponible',e=empI[t.emplacement];
    return{nom:t.nom,rep:t.reperage||'',cat:catI[t.categorie_id]?catI[t.categorie_id].icon+' '+catI[t.categorie_id].label:(t.categorie_id||'—'),etat:TOOL_ST[s]+(s==='sorti'?' — '+holderOf(t):''),fw:s==='disponible'?400:700,emp:e?e.nom+' ('+e.id+')':(t.emplacement||'—'),open:function(){self.openTool(t.id);}};});
  var cnt=function(s){return L.filter(function(t){return(t.status||'disponible')===s;}).length;};
  var bats=[],byBat={};emps.forEach(function(e){if(!byBat[e.bat]){byBat[e.bat]=[];bats.push(e.bat);}byBat[e.bat].push(e);});
  var empGroups=bats.map(function(b){return{bat:b,rows:byBat[b].map(function(e){var inn=L.filter(function(t){return t.emplacement===e.id;}),so=inn.filter(function(t){return t.status==='sorti';}).length;
    return{id:e.id,zone:e.zone,nom:e.nom,n:inn.length+' outil(s)'+(so?' · '+so+' sorti(s)':''),items:inn.length?inn.slice(0,4).map(function(t){return t.nom;}).join(' · ')+(inn.length>4?' …':''):'vide',
      edit:function(){self.openKe('emp',e.id);},print:function(){self.printLabels([{payload:qp+e.id+'|'+e.bat+' '+e.nom,code:e.id,sub:e.nom}]);}};})};});
  var sansEmp=L.filter(function(t){return!t.emplacement;}).length;
  var out={isOutils:mod==='outils',outTabs:this.affTabs('outils.',[['outils','Outils ('+L.length+')'],['emp','Emplacements'],['cfg','Configuration']]).map(function(x){return Object.assign({label:x[1],go:function(){self.setState({outTab:x[0]});}},segS(tab===x[0]));}),
    otOutils:tab==='outils',otEmp:tab==='emp',otCfg:tab==='cfg',outLoading:this.tools==='loading',outErr:this.tools==='err'?'Lecture impossible : '+(this.toolErr||''):'',
    outFilters:[['tous','Tous'],['disponible','Disponibles ('+cnt('disponible')+')'],['sorti','Sortis ('+cnt('sorti')+')'],['maintenance','Maintenance ('+cnt('maintenance')+')']].map(function(x){return Object.assign({label:x[1],go:function(){self.setState({outF:x[0]});}},segS(flt===x[0]));}),
    outQ:st.outQ||'',onOutQ:function(e){self.setState({outQ:e.target.value});},oRows:rows,oNone:Array.isArray(this.tools)&&!rows.length,
    oNew:function(){self.openTool(null);},oPrintAll:function(){var r=L.filter(function(t){return rows.some(function(x){return x.rep===t.reperage;});});if(!r.length){self.flash('Aucun outil à imprimer');return;}self.printLabels(r.map(function(t){return{payload:t.qr_payload||(qp+t.reperage+'|'+t.nom),code:t.reperage,sub:t.nom};}));},
    empGroups:empGroups,empSans:sansEmp?sansEmp+' outil(s) sans emplacement — ouvrez leur fiche pour en assigner un.':'',empNew:function(){self.openKe('emp',null);},
    empPrintAll:function(){self.printLabels(emps.map(function(e){return{payload:qp+e.id+'|'+e.bat+' '+e.nom,code:e.id,sub:e.nom};}));},
    cfgCats:cats.map(function(c){return{icon:c.icon,label:c.label,n:L.filter(function(t){return t.categorie_id===c.id;}).length+' outil(s)',edit:function(){self.openKe('cat',c.id);}};}),
    cfgPres:pres.map(function(p){return{id:p.id+'-',label:p.label,n:p.scope==='inventaire'?'(inventaire)':'prochain : '+String(p.next||1).padStart(4,'0'),edit:function(){self.openKe('pre',p.id);}};}),
    catNew:function(){self.openKe('cat',null);},preNew:function(){self.openKe('pre',null);},
    qrIn:st.qrIn==null?qp:st.qrIn,onQrIn:function(e){self.setState({qrIn:e.target.value});},qrSave:function(){self.saveQrPrefix();},qrFmt:'Format du code : '+(st.qrIn==null?qp:st.qrIn)+'{repérage}|{nom}'};
  var te=st.te;out.teOpen=!!te;
  if(te){var f=te.f,t=te.id?L.filter(function(x){return x.id===te.id;})[0]:null,s=t?(t.status||'disponible'):'disponible',rep=f.prefix+'-'+f.num,set=function(k){return function(e){self.teSet(k,e.target.value);};};
    var mv=(Array.isArray(this.tmoves)?this.tmoves:[]).filter(function(m){return te.id&&m.tool_id===te.id;}).slice(0,10).map(function(m){return{txt:(m.action==='sortie'?'Sortie':'Retour')+' — '+(m.emp_nom||m.uid||''),sub:(m.punch_date||'')+' '+(m.heure||'')+(m.site_nom?' · '+m.site_nom:'')+(m.notes?' · '+m.notes:'')};});
    Object.assign(out,{teTitle:t?t.nom:'Nouvel outil',teRep:rep,tePayload:qp+rep+'|'+(String(f.nom).trim()||'Nouvel outil'),teEtat:t?TOOL_ST[s]+(s==='sorti'?' par '+holderOf(t):''):'',teHasEtat:!!t,
      tePres:pres.filter(function(p){return p.scope!=='inventaire'||p.id===f.prefix;}).map(function(p){return{v:p.id,l:p.id+' — '+p.label,sel:f.prefix===p.id};}),onTePre:set('prefix'),teNum:f.num,onTeNum:set('num'),teNom:f.nom,onTeNom:set('nom'),teNotes:f.notes,onTeNotes:set('notes'),
      teCats:cats.map(function(c){return{v:c.id,l:c.icon+' '+c.label,sel:f.categorie_id===c.id};}),onTeCat:set('categorie_id'),
      teEmps:[{v:'',l:'— Aucun —',sel:!f.emplacement}].concat(emps.map(function(e){return{v:e.id,l:e.bat+' · '+e.zone+' · '+e.nom,sel:f.emplacement===e.id};})),onTeEmp:set('emplacement'),
      tePhotos:(f.photos||[]).map(function(p,i){return{name:'Photo '+(i+1),open:function(){var w=window.open('','_blank');if(w){w.document.write('<img src="'+p.data+'" style="max-width:100%">');w.document.close();}},del:function(){var a=f.photos.slice();a.splice(i,1);self.teSet('photos',a);}};}),
      teAddPhoto:function(){pickImg(self.user,function(p){self.teSet('photos',(self.state.te.f.photos||[]).concat([p]));});},
      teMoves:mv,teHasMoves:mv.length>0,teCanMaint:!!t&&s!=='sorti',teMaintLbl:s==='maintenance'?'Remettre en service':'Mettre en maintenance',teMaint:function(){self.toolStatus(s==='maintenance'?'disponible':'maintenance');},
      teCanForce:!!t&&s==='sorti',teForce:function(){self.toolStatus('disponible');},
      tePrint:function(){self.printLabels([{payload:qp+rep+'|'+(String(f.nom).trim()||'Nouvel outil'),code:rep,sub:String(f.nom).trim()}]);},
      teSave:function(){self.saveTool();},teSaveLbl:te.busy?'Enregistrement…':(te.id?'Enregistrer':'Créer'),teCanDel:!!te.id,teDelLbl:te.confirm?'Confirmer la suppression':'Supprimer',teDel:function(){self.deleteTool();},
      teClose:function(){self.setState({te:null});},teCloseBg:function(e){if(e.target===e.currentTarget)self.setState({te:null});}});}
  var ke=st.ke;out.keOpen=!!ke;
  if(ke){var kf=ke.f,ks=function(k){return function(e){self.keSet(k,e.target.value);};};
    Object.assign(out,{keTitle:(ke.id?'Modifier · ':'Nouveau · ')+({cat:'catégorie',pre:'préfixe de repérage',emp:'emplacement'})[ke.kind],keCat:ke.kind==='cat',kePre:ke.kind==='pre',keEmp:ke.kind==='emp',keNew:!ke.id,keOld:!!ke.id,keCode:ke.id||'',
      kIcon:kf.icon,onKIcon:ks('icon'),kLabel:kf.label,onKLabel:ks('label'),kId:kf.id,onKId:ks('id'),kNext:kf.next,onKNext:ks('next'),kZone:kf.zone,onKZone:ks('zone'),kNom:kf.nom,onKNom:ks('nom'),
      kBats:['Entrepôt','Bureau'].concat(['Entrepôt','Bureau'].indexOf(kf.bat)<0&&kf.bat?[kf.bat]:[]).map(function(b){return{v:b,l:b,sel:kf.bat===b};}),onKBat:ks('bat'),
      kScopes:[['outils','Outils'],['inventaire','Inventaire']].map(function(x){return{v:x[0],l:x[1],sel:(kf.scope||'outils')===x[0]};}),onKScope:ks('scope'),
      keSave:function(){self.saveKe(false);},keSaveLbl:ke.busy?'Enregistrement…':'Enregistrer',keCanDel:!!ke.id&&ke.kind!=='pre',keDelLbl:ke.confirm?'Confirmer la suppression':'Supprimer',keDel:function(){self.saveKe(true);},
      keClose:function(){self.setState({ke:null});},keCloseBg:function(e){if(e.target===e.currentTarget)self.setState({ke:null});}});}
  return out;};

/* ═════════════ PORTAIL : page d'accueil après la connexion — SA Platform, sa-admin, Temps · Paie, sa-terrain ═════════════
   admin.html#temps (ou #stock, #planning…) ouvre directement l'écran demandé, sans passer par le portail. */
var MODS=['globale','monitoring','carte','inspections','planmatch','operations','planning','sites','facturation','hivernage','logistique','stock','niveaux','flotte','outils','sondages','communication','temps','stats','comptes','affichage'];
function TITLES_OK(m){return MODS.indexOf(m)>=0;}
function portailPref(){try{return localStorage.getItem('sa_admin_portail')!=='off';}catch(e){return true;}}
function hashMod(){var h=String(location.hash||'').replace(/^#/,'');if(h==='configuration')return'affichage';return /^[a-z]+$/.test(h)?h:'';}
Comp.prototype.openApp=function(url){var u=this.user;
  /* sa-terrain garde sa propre session sur ce poste : on la prépare avec le même compte (déjà vérifié par le serveur) si elle est vide */
  if(/terrain/.test(url)){try{if(!localStorage.getItem('sa_terrain_user'))localStorage.setItem('sa_terrain_user',JSON.stringify({id:u.id,prenom:u.prenom,nom:u.nom,role:u.role,dept:u.dept||'',tel:u.tel||'',email:u.email||''}));}catch(e){}}
  auditT(this,'CONNEXION','portail',u.id,{vers:url});location.href=url;};
Comp.prototype.portalVals=function(){var self=this,st=this.state,D=this.D,now=new Date(),h=now.getHours(),av=null,urg=null,hz=null,live=null;
  if(D){av=0;live=0;var wk=iso(mondayOf(now)),di=(now.getDay()+6)%7;(D.ft||[]).forEach(function(r){(r.days||[]).forEach(function(d,i){((d&&d.tasks)||[]).forEach(function(t){if(t.pendingValidation)av++;if(r.week===wk&&i===di&&(t.active||!t.end))live++;});});});
    urg=D.dem.filter(function(d){return demOuverte(d)&&(d.type==='Urgence'||d.type==='Déblocage');}).length;}
  var n=function(v,one,many){return v==null?'…':v+' '+(v>1?many:one);};
  var go=function(m){return function(){self.setState({portail:false});self.go(m);try{history.replaceState(null,'','#'+m);}catch(e){}};};
  return{isPortail:!!st.portail,portHello:(h<12?'Bonjour':h<18?'Bon après-midi':'Bonsoir')+' '+(this.user.prenom||''),portDate:JS[now.getDay()]+' '+now.getDate()+' '+MOIS[now.getMonth()]+' '+now.getFullYear(),
    portTiles:[
      {icon:'activity',title:'sa-admin',sub:'Centre des opérations — monitoring en direct, opérations, sites, matériel, comptes.',info:D?n(live,'employé en punch','employés en punch')+' · '+n(urg,'urgence','urgences'):'Chargement des données…',btn:'Entrer dans sa-admin',go:go('monitoring'),primary:true,sec:false},
      {icon:'timer',title:'Temps · Paie',sub:'Feuilles de temps de l’équipe — corriger, approuver, sortir la paie en Excel ou par courriel.',info:D?n(av,'punch à valider','punchs à valider'):'Chargement des données…',btn:'Ouvrir Temps · Paie',go:go('temps'),primary:false,sec:true,_k:'temps'},
      {icon:'nav',title:'sa-terrain',sub:'L’app du technicien — punch, fiche du site, relevés, demandes, logistique.',info:'Pour téléphone ; s’ouvre aussi ici',btn:'Ouvrir sa-terrain',go:function(){self.openApp('terrain.html');},primary:false,sec:true,_k:'terrain'}].filter(function(t){return!t._k||self.affOk('accueil.'+t._k);}),
    portSkip:!portailPref(),onPortSkip:function(e){try{localStorage.setItem('sa_admin_portail',e.target.checked?'off':'on');}catch(x){}self.update();},
    openPortail:function(){self.setState({portail:true});try{history.replaceState(null,'','#');}catch(e){}},
    closePortail:go(st.mod||'monitoring')};};

/* Temps · « Par employé » : la feuille d'UN employé, avec tout le détail des punchs (notes, mesures, pièces, GPS, lien au travail)
   et toutes les actions de publication pour lui seul (imprimer, Excel, courriel, envoyée à la paie, approuver). */
/* Une ligne de trace lisible : « 9 déc. 18:42 · Kaël Test (employé) · Correction : 07:00 → 08:00 devient 06:30 → 08:00 · Motif : … » */
var CORR_ACT={ajout:'Ajout d’un punch oublié',modif:'Correction',suppression:'Suppression',validation:'Correction validée'};
function histLigne(h,nm){var d=h.at?new Date(h.at):null,q=d&&!isNaN(d)?d.getDate()+' '+MOIS[d.getMonth()].slice(0,4)+'. '+pad(d.getHours())+':'+pad(d.getMinutes()):'';
  var ch=h.action==='modif'?hTxt(h.avant)+' devient '+hTxt(h.apres):h.action==='ajout'?hTxt(h.apres):h.action==='suppression'?hTxt(h.avant):'';
  return[q,(nm[h.par]||h.par||'?')+(h.bureau?' (bureau)':' (employé)'),(CORR_ACT[h.action]||h.action)+(ch?' : '+ch:''),h.motif?'Motif : '+h.motif:''].filter(Boolean).join(' · ');}
var BP=[['cl','Chlore libre','ppm'],['ph','pH',''],['alc','Alcalinité','ppm'],['temp','Temp.','°C']];
Comp.prototype.empVals=function(){var self=this,st=this.state,D=this.D;if(!D)return{};var tMon=addDays(this.paieWeekOf(new Date()),7*st.tOff),wk=iso(tMon),today=iso(new Date()),yest=iso(addDays(new Date(),-1));
  var emps=D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';}).sort(triPersonne);
  var uid=st.eUid&&emps.some(function(c){return c.id===st.eUid;})?st.eUid:(emps[0]&&emps[0].id);
  var rows=Array.isArray(this.ftw[wk])?this.ftw[wk]:null,row=rows&&rows.filter(function(r){return r.uid===uid;})[0],e=rows?this.weekData(wk).filter(function(x){return x.id===uid;})[0]:null;
  var nm=this.names(),eDay=st.eDay==null?null:st.eDay,siteBy=function(l){return D.sites.filter(function(s){return norm(s.nom)===norm(l);})[0];};
  var days=[];for(var i=0;i<7;i++){(function(i){if(eDay!=null&&eDay!==i)return;var d=row&&row.days&&row.days[i],ts=(d&&d.tasks)||[],dd=addDays(tMon,i),date=iso(dd);
    var tot=ts.reduce(function(s,t){return s+(t.active||!t.end?0:(Number(t.hrs)||0));},0);
    days.push({jour:DLF[jw(wk,i)]+' '+dd.getDate()+' '+MOIS[dd.getMonth()]+(date===today?' — aujourd’hui':(date===yest?' — hier':'')),tot:ts.length?fmtH(tot):'',none:!ts.length,
      add:function(){self.openDay(uid,wk,i);self.newPunch();},canApprove:ts.some(function(t){return!t.approuve&&!(t.active||!t.end);}),approve:function(){self.approve(uid,wk,i);},
      punchs:ts.map(function(t,ti){var act=!!(t.active||!t.end),b=(t.bassins||[]).filter(function(x){return x;}),s=siteBy(t.lieu);
        var mes=b.map(function(x){var v=BP.filter(function(p){return x[p[0]]!=null&&x[p[0]]!=='';}).map(function(p){return p[1]+' '+x[p[0]]+(p[2]?' '+p[2]:'');});return v.length?(x.bassin||'Bassin')+' : '+v.join(' · '):'';}).filter(Boolean);
        var files=(t.files||[]).map(function(f){return f&&(f.name||'pièce jointe');}).filter(Boolean);
        return{h:(t.start||'?')+' → '+(act?'en cours':(t.end||'?')),dur:act?'en cours':fmtH(Number(t.hrs)||0),lieu:t.lieu||'—',odt:t.odt?'ODT '+t.odt:'',detail:t.detail||'',
          notes:t.notes||'',hasNotes:!!t.notes,mes:mes.join('   |   '),hasMes:mes.length>0,
          files:files.length?files.length+' pièce(s) : '+files.join(', ')+((t.files||[]).some(function(f){return f&&f._local;})?' — les photos restent sur le téléphone et dans le journal du site':''):'',hasFiles:files.length>0,
          lien:t.sourceLabel?'Lié à : '+t.sourceLabel:'',hasLien:!!t.sourceLabel,km:(t.kmDep||t.kmArr)?'Km : '+(t.kmDep||'?')+' → '+(t.kmArr||'?'):'',hasKm:!!(t.kmDep||t.kmArr),
          gps:t.gps&&t.gps.lat?'https://maps.google.com/?q='+t.gps.lat+','+t.gps.lng:'',hasGps:!!(t.gps&&t.gps.lat),gpsLbl:t.gps&&t.gps.acc?'Position GPS (±'+Math.round(t.gps.acc)+' m)':'Position GPS',
          tags:[t.pendingValidation?'À valider':'',t.forceValide?'Forcé — tâches non faites'+(t.incomplet?' ('+t.incomplet+')':''):'',t.autoValide?'Auto-validé (tâches complètes)':'',t.approuve?'Approuvé'+(t.approuvePar?' par '+(nm[t.approuvePar]||t.approuvePar):''):'',t.correctedBy?'Corrigé par '+(nm[t.correctedBy]||t.correctedBy):'',t.ajoutePar?'Ajouté au bureau':'',t.ajouteParEmploye?'Ajouté par l’employé (oublié)':'',t.autoClosed?'Fermé automatiquement':''].filter(Boolean).join(' · '),
          hist:(Array.isArray(t.hist)?t.hist:[]).map(function(h){return{t:histLigne(h,nm)};}),hasHist:Array.isArray(t.hist)&&t.hist.length>0,
          bd:act?'var(--color-accent-700)':(t.pendingValidation?'var(--color-accent-900)':'var(--color-text)'),
          edit:function(){self.openDay(uid,wk,i);self.editPunch(ti);},
          odtNew:function(){self.openFE('wo',null,{site:s?s.id:null,client:s?null:t.lieu,tech:uid,debut:today});}};})});})(i);}
  var chips=[{l:'Toute la semaine',on:eDay==null,go:function(){self.setState({eDay:null});}}];
  for(var j=0;j<7;j++)(function(j){chips.push({l:DJ[jw(wk,j)]+' '+addDays(tMon,j).getDate(),on:eDay===j,go:function(){self.setState({eDay:j});}});})(j);
  var jump=function(dt){var off=Math.round((self.paieWeekOf(dt)-self.paieWeekOf(new Date()))/(7*864e5));self.setState({tOff:off,eDay:self.paieIdx(dt)});};
  var env=e&&e.envoi;
  return{isEmpTab:st.tempsTab==='employe',eEmps:emps.map(function(c){return{v:c.id,l:(c.prenom+' '+c.nom).trim(),sel:c.id===uid};}),onEUid:function(ev){self.setState({eUid:ev.target.value});},
    eChips:chips.map(function(c){return Object.assign({label:c.l,go:c.go},segS(c.on));}),eToday:function(){jump(new Date());},eYest:function(){jump(addDays(new Date(),-1));},
    eDays:days,eLoading:!rows,eNoRow:!!rows&&!row,
    eSum:e?[{l:'Total',v:fmtH(e.total)},{l:'Régulières',v:fmtH(e.reg)},{l:'Supplémentaires',v:e.supp>0?fmtH(e.supp):'—'},{l:'Punchs',v:String(e.nbPunchs)},{l:'À valider',v:e.nbAV?String(e.nbAV):'—'}]:[],
    eEtat:e?(e.enCours?'Punch en cours — semaine pas terminée':(env?'Envoyée à la paie le '+fdate(env.le)+(env.methode?' ('+env.methode+')':''):(e.approuvee?'Semaine approuvée':(e.any?'Pas encore approuvée':'Aucun punch cette semaine')))):'',
    ePrint:function(){self.printPaie(uid);},eXlsx:function(){self.exportPaie(uid);},eMailEmp:function(){self.mailEmp(uid);},eMailPaie:function(){self.mailPaie(uid);},eSent:function(){self.markSent('sa-admin',uid);},
    eCanApprove:!!(e&&e.any&&!e.approuvee&&!e.enCours),eApprove:function(){self.approve(uid,wk,null);},eAdd:function(){self.openDay(uid,wk,eDay!=null?eDay:self.paieIdx());self.newPunch();},
    eOdt:function(){self.openFE('wo',null,{tech:uid,debut:today});},eHas:!!(e&&e.any)};};

/* ═════════════ MONITORING : période (aujourd'hui / hier / 7 jours), salles mécaniques, mur de contrôle grand écran ═════════════ */
/* Sites sous contrat d'entretien (« sous gestion ») : toujours affichés au mur de contrôle, avec les sites où un employé est punché.
   Réglé par site (sites.entretien : fiche du site ou bon de travail). Tant que la colonne n'existe pas en base, liste de départ
   donnée par Charles le 30/11/2026 : Résidence Desjardins, Cobalt, SWL, Laforest-Québec, Plaza de l'Uniforme, AULA, Aloha. */
var ENTRETIEN_DEF=['msrd8b8hv28e','msrd426h3xi6','mwyxae4ogtfr','mwza1rzb9o12','mtd26pdofeth','msrdc3ajq2u1','msrddrw1gqxv'];
/* Marquer / retirer un site comme contrat d'entretien (écrit tout de suite, sans passer par l'enregistrement de la fiche) */
Comp.prototype.setEntretien=function(id,on){var self=this,s=this.D&&this.D.byId[id];if(!s||!this.D.hasEnt)return;var prev=s.entretien;s.entretien=!!on;this.update();
  rest('PATCH','sites?id=eq.'+encodeURIComponent(id),{entretien:!!on}).then(function(){auditT(self,'MODIFICATION','sites',id,{entretien:!!on});self.flash(on?'« '+s.nom+' » : contrat d’entretien — affiché au mur de contrôle':'« '+s.nom+' » retiré des contrats d’entretien');})
    .catch(function(e){s.entretien=prev;self.update();self.flash('Échec : '+netMsg(e));});};
/* Mur de contrôle : un clic sur une salle ouvre le site dans une autre fenêtre (le mur reste affiché) */
function siteHash(){var m=/^site=(.+)$/.exec(String(location.hash||'').replace(/^#/,''));return m?decodeURIComponent(m[1]):'';}
function siteUrl(id){return location.pathname+location.search+'#site='+encodeURIComponent(id);}
/* Liens directs depuis le mur (autre fenêtre) : #bon=<id> ouvre le bon de travail, #punch=<uid> la feuille de temps du jour */
function lienHash(){var m=/^(bon|punch)=(.+)$/.exec(String(location.hash||'').replace(/^#/,''));return m?{k:m[1],id:decodeURIComponent(m[2])}:null;}
function popLien(self,h){var w=window.open(location.pathname+location.search+'#'+h,'sa_'+h.replace(/[^a-z0-9]/gi,'_'),'popup,width=1280,height=900');if(w&&w.focus)w.focus();if(!w)self.flash('Fenêtre bloquée par le navigateur — autorisez les fenêtres pour sa-admin');}
var MON_PER=[['jour','Aujourd’hui'],['hier','Hier'],['7j','7 derniers jours']];
/* Préférences d'affichage du Monitoring, propres à chaque compte (gardées sur ce poste, par identifiant de compte) :
   équipe (qui afficher, filtre, tri) et salles mécaniques (à l'horaire, alertes, mes salles, toutes ; tri). */
var MON_DEF={tShow:'tous',tSort:'statut',tSel:{},tCfg:false,sMode:'horaire',sSort:'etat',sPins:{},sCfg:false,sQ:''};
var MON_TSHOW=[['tous','Tous'],['punch','En punch'],['auj','Actifs aujourd’hui']],MON_TSORT=[['statut','Trier : statut'],['nom','Trier : nom'],['depuis','Trier : heure d’arrivée'],['site','Trier : site']];
var MON_SMODE=[['horaire','À l’horaire aujourd’hui'],['alertes','Alertes'],['suivies','Mes salles suivies'],['toutes','Toutes']],MON_SSORT=[['etat','Trier : état'],['nom','Trier : nom'],['recent','Trier : dernier relevé']];
/* Les réglages suivent le compte (table preferences_comptes) : sur chaque appareil, le mode est « compte » (mêmes réglages
   partout) ou « poste » (réglages propres à cet appareil). Sur un nouvel appareil, la question est posée une fois. */
var MON_TMP=['tCfg','sCfg','sQ'];
function devId(){try{var d=localStorage.getItem('sa_admin_appareil');if(!d){d='ap-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);localStorage.setItem('sa_admin_appareil',d);}return d;}catch(e){return 'ap-inconnu';}}
function devNom(){var u=navigator.userAgent||'';return(/iPhone|iPad/.test(u)?'iPhone / iPad':/Android/.test(u)?'Android':/Macintosh/.test(u)?'Mac':/Windows/.test(u)?'PC Windows':/Linux/.test(u)?'Linux':'Autre appareil')+' · '+(/Edg\//.test(u)?'Edge':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'navigateur');}
function tms(t){var n=Date.parse(t||'');return isNaN(n)?0:n;}
Comp.prototype.monKey=function(){return 'sa_admin_mon_'+((this.user&&this.user.id)||'');};
Comp.prototype.monMode=function(){try{return localStorage.getItem(this.monKey()+'_mode')||'';}catch(e){return '';}};
Comp.prototype.monModeSet=function(m){try{localStorage.setItem(this.monKey()+'_mode',m);}catch(e){}};
Comp.prototype.monPrefs=function(){if(!this._mp){var v=jget(this.monKey(),{});this._mp=Object.assign({},MON_DEF,v&&typeof v==='object'?v:{});}return this._mp;};
Comp.prototype.monKeep=function(p){var keep={};Object.keys(MON_DEF).forEach(function(x){if(MON_TMP.indexOf(x)<0)keep[x]=p[x];});return keep;};
Comp.prototype.monSave=function(p){this._mp=p;try{localStorage.setItem(this.monKey(),JSON.stringify(Object.assign(this.monKeep(p),{_ts:p._ts||''})));}catch(e){}};
Comp.prototype.monSet=function(k,v){var p=Object.assign({},this.monPrefs()),tmp=MON_TMP.indexOf(k)>=0,m=this.monMode();p[k]=v;if(!tmp)p._ts=nowIso();this.monSave(p);
  // au compte : en mode « compte », ou tant que le compte n'a encore aucun réglage (jamais avant la réponse à la question « nouvel appareil »)
  if(!tmp&&this.monSrv!==undefined&&(m==='compte'||(!m&&!this.monSrv)))this.monPush();this.update();};
Comp.prototype.monApply=function(row){var v=row&&row.valeur&&typeof row.valeur==='object'?row.valeur:{},cur=this.monPrefs(),p=Object.assign({},MON_DEF,v,{_ts:row.updated_at});
  MON_TMP.forEach(function(k){p[k]=cur[k];});this.monSave(p);};
/* Envoi au compte, regroupé (une écriture au plus toutes les 0,6 s) */
Comp.prototype.monPush=function(){var self=this;clearTimeout(this._mpT);this._mpT=setTimeout(function(){var p=self.monPrefs(),uid=(self.user&&self.user.id)||'';if(!uid)return;
  var row={id:uid+':monitoring',uid:uid,cle:'monitoring',valeur:self.monKeep(p),appareil:devId(),appareil_nom:devNom(),updated_at:p._ts||nowIso()};
  rest('POST','preferences_comptes',row,'resolution=merge-duplicates,return=representation').then(function(r){self.monSrv=r[0]||row;self.monModeSet('compte');})
    .catch(function(e){self.flash('Réglages gardés sur cet appareil — enregistrement au compte impossible ('+netMsg(e)+')');});},600);};
/* Après chaque lecture : rows = ligne du compte ([] si aucune), null si la table n'existe pas encore */
Comp.prototype.monSync=function(rows){if(rows==null){this.monSrv=undefined;return;}var row=rows[0]||null,mode=this.monMode(),P=this.monPrefs();this.monSrv=row;
  if(!row){if(mode!=='poste'){this.monModeSet('compte');if(P._ts)this.monPush();}return;}
  if(mode==='poste')return;
  if(mode==='compte'){if(tms(row.updated_at)>tms(P._ts))this.monApply(row);return;}
  if(row.appareil===devId()){this.monModeSet('compte');this.monApply(row);return;}
  this.state.monAsk=true;};
/* Nouvel appareil : garder les réglages du compte, ou en faire de propres à cet appareil (en partant de ceux du compte) */
Comp.prototype.monChoose=function(m){var row=this.monSrv;this.monModeSet(m);if(row)this.monApply(row);this.setState({monAsk:false});
  this.flash(m==='compte'?'Réglages du compte appliqués sur cet appareil':'Réglages propres à cet appareil — modifiez-les sans toucher à vos autres appareils');};
Comp.prototype.monModeVals=function(){var self=this,st=this.state,row=this.monSrv,mode=this.monMode(),ask=!!st.monAsk&&st.mod==='monitoring'&&!!row;
  var when=row&&row.updated_at?new Date(row.updated_at):null;
  return{monAsk:ask,monAskTxt:ask?'Vos réglages du Monitoring (employés affichés, salles suivies, filtres et tris) ont été faits sur un autre appareil'+(row.appareil_nom?' ('+row.appareil_nom+')':'')+(when&&!isNaN(when)?', le '+fdate(iso(when))+' à '+pad(when.getHours())+':'+pad(when.getMinutes()):'')+'. Que voulez-vous faire sur cet appareil ?':'',
    monKeepAcc:function(){self.monChoose('compte');},monOwnDev:function(){self.monChoose('poste');},
    monModeTxt:this.monSrv===undefined?'Réglages gardés sur cet appareil seulement':mode==='poste'?'Réglages propres à cet appareil':'Réglages liés à votre compte (tous vos appareils)',
    monModeBtn:this.monSrv===undefined?'':mode==='poste'?'Reprendre les réglages du compte':'Régler autrement sur cet appareil',hasMonModeBtn:this.monSrv!==undefined,
    monModeSwap:function(){if(mode==='poste'){self.monModeSet('compte');if(self.monSrv)self.monApply(self.monSrv);else self.monPush();self.flash('Réglages du compte appliqués');}else{self.monModeSet('poste');self.flash('Réglages propres à cet appareil');}self.update();}};};
Comp.prototype.monTeamVals=function(all){var self=this,P=this.monPrefs(),sel=P.tSel||{};
  var shown=function(t){return sel[t._uid]!=null?!!sel[t._uid]:t._def;};
  var rows=all.filter(shown).filter(function(t){return P.tShow==='punch'?t._run:P.tShow==='auj'?t._tod:true;});
  var byNom=function(a,b){return a.nom.localeCompare(b.nom,'fr');};
  rows.sort(P.tSort==='nom'?byNom:P.tSort==='depuis'?function(a,b){return a._start.localeCompare(b._start)||byNom(a,b);}:P.tSort==='site'?function(a,b){return(a.site==='—'?'~':a.site).localeCompare(b.site==='—'?'~':b.site,'fr')||byNom(a,b);}
    :function(a,b){return(b._run?1:0)-(a._run?1:0)||(b._tod?1:0)-(a._tod?1:0)||byNom(a,b);});
  var nSel=all.filter(shown).length;
  return{monTeamRows:rows,monTeamNone:!rows.length,monTeamEmpty:P.tShow==='punch'?'Aucun employé affiché n’est en punch.':P.tShow==='auj'?'Aucun employé affiché n’a punché aujourd’hui.':'Aucun employé sélectionné — cliquez « Employés affichés ».',
    monTShows:MON_TSHOW.map(function(o){return Object.assign({label:o[1],go:function(){self.monSet('tShow',o[0]);}},segS(P.tShow===o[0]));}),
    monTSorts:MON_TSORT.map(function(o){return{v:o[0],l:o[1],sel:P.tSort===o[0]};}),onMonTSort:function(e){self.monSet('tSort',e.target.value);},
    monTCfgLbl:'Employés affichés ('+nSel+' / '+all.length+')',monTCfg:!!P.tCfg,toggleMonTCfg:function(){self.monSet('tCfg',!P.tCfg);},
    monTPick:all.slice().sort(byNom).map(function(t){var on=shown(t);return{l:t.nom+(t._adm?' (bureau)':''),on:on,box:on?'var(--color-text)':'transparent',go:function(){var o=Object.assign({},self.monPrefs().tSel);o[t._uid]=!on;self.monSet('tSel',o);}};}),
    monTAll:function(){var o={};all.forEach(function(t){o[t._uid]=true;});self.monSet('tSel',o);},monTNone:function(){var o={};all.forEach(function(t){o[t._uid]=false;});self.monSet('tSel',o);},monTReset:function(){self.monSet('tSel',{});}};};
/* Salles à l'horaire aujourd'hui : bons de travail, créneaux et tâches planning du jour → { site_id: [employés prévus] } */
Comp.prototype.monSched=function(){var self=this,D=this.D,today=D.today,nm=this.names(),out={},byAddr={};
  D.sites.forEach(function(s){var k=norm(s.addr);if(k&&!byAddr[k])byAddr[k]=s;});
  var add=function(noms,emp){var s=null;noms.some(function(n){s=n?(self.siteOfTask({lieu:n})||byAddr[norm(n)]||null):null;return!!s;});if(!s)return;
    var a=out[s.id]=out[s.id]||[];var e=splitIds(emp).map(function(x){return nm[x]||x;});if(e.length)e.forEach(function(x){a.push(x);});else a.push('');};
  D.wo.forEach(function(w){if(w.date===today)add([w.client,w.site],w.assigne);});
  (D.planT||[]).forEach(function(p){add([p.client,p.addr],p.emp);});
  (D.ptT||[]).forEach(function(t){add([t.site_nom,t.titre],t.emp);});
  return out;};
function ageTxt(d){var n=Math.round((new Date(iso(new Date())+'T12:00:00')-new Date(d+'T12:00:00'))/864e5);return n<=0?'aujourd’hui':n===1?'hier':'il y a '+n+' j';}
Comp.prototype.monVals=function(){var self=this,st=this.state,D=this.D;if(!D)return{};var now=new Date(),today=D.today,yest=iso(addDays(now,-1)),per=st.monPer||'jour';
  var inPer=function(d){return per==='jour'?d===today:per==='hier'?d===yest:d>=iso(addDays(now,-6));},perLbl=per==='jour'?'aujourd’hui':per==='hier'?'hier':'sur 7 jours';
  var relP=D.rel.filter(function(r){return inPer(r.date);}).slice().sort(function(a,b){return(b.date+(b.heure||'')).localeCompare(a.date+(a.heure||''));});
  var nVals=function(r){var n=0;Object.keys(r.vals||{}).forEach(function(k){if(r.vals[k]!=null&&(!r.touched||r.touched[k]))n++;});return n;};
  var relRows=relP.map(function(r){var no=self.outOf(r).length,nv=nVals(r);return{d:(r.date===today?'':fdate(r.date)+' ')+(r.heure||''),site:r.site_nom||(D.byId[r.site_id]||{}).nom||'—',tech:r.tech_nom||r.tech||'—',
    n:nv?nv+' valeur(s)':'aucune valeur saisie',hz:no?no+' hors zone':'',fw:no?700:400,note:r.note||'',go:function(){self.setState({monWall:false});self.go('inspections',{inspSite:String(r.site_id),inspKey:null});}};});
  // Salles mécaniques : une tuile par site ayant au moins un relevé (dernier relevé, valeurs colorées, qui est sur place)
  var last={};D.rel.forEach(function(r){var k=String(r.site_id),p=last[k];if(!p||(r.date+(r.heure||''))>(p.date+(p.heure||'')))last[k]=r;});
  var onSite={};var wk=iso(mondayOf(now)),di=(now.getDay()+6)%7,nm=this.names();
  D.ft.forEach(function(f){if(f.week!==wk)return;var d=f.days&&f.days[di];((d&&d.tasks)||[]).forEach(function(t){if(!t.active)return;var s=self.siteOfTask(t);if(s)(onSite[s.id]=onSite[s.id]||[]).push({nom:nm[f.uid]||f.emp||f.uid,depuis:t.start});});});
  var sched=this.monSched(),P=this.monPrefs(),pins=P.sPins||{},ids={};Object.keys(last).forEach(function(k){ids[k]=1;});Object.keys(sched).forEach(function(k){ids[k]=1;});Object.keys(onSite).forEach(function(k){ids[k]=1;});D.sites.forEach(function(s){if(s.entretien)ids[s.id]=1;});
  var allSalles=Object.keys(ids).filter(function(sid){var s=D.byId[sid];return s?!s.interne:!!last[sid];}).map(function(sid){var r=last[sid],s=D.byId[sid],T=self.T(s?s.type:r.type_code),out=r?self.outOf(r):[],nv=r?nVals(r):0,age=r?Math.round((new Date(today+'T12:00:00')-new Date(r.date+'T12:00:00'))/864e5):null;
    var lvl=out.length?3:(r&&age>7?2:(nv?0:1)),who=onSite[sid]||[],pl=sched[sid]||[];
    return{_ent:!!(s&&s.entretien),_lvl:lvl,_age:age,_last:r?r.date+(r.heure||''):'',_sched:pl.length>0,id:sid,nom:s?s.nom:(r.site_nom||'—'),ville:s?s.ville:'',debit:T.court||'',
      headBg:lvl===3?'var(--color-accent-900)':'var(--color-text)',headFg:'#ffffff',
      etat:!r?'Aucun relevé enregistré':lvl===3?out.length+' valeur(s) hors zone':lvl===2?'Aucun relevé depuis '+age+' j':lvl===1?'Relevé sans valeur':'Dans les normes',
      rows:(T.fields||[]).map(function(f){var v=r&&r.vals&&r.vals[f.key],has=!!r&&v!=null&&(!r.touched||r.touched[f.key]),o=has&&(v<f.lo||v>f.hi);return{l:f.label,txt:has?vTxt(f,v)+(uTxt(f)?' '+uTxt(f):''):'—',bg:!has?'transparent':(o?'var(--color-accent-900)':'var(--color-accent-100)'),o:o,has:has};}),
      note:r?'Dernier relevé '+ageTxt(r.date)+(r.heure?' à '+r.heure:'')+' par '+(r.tech_nom||r.tech||'—')+(r.note?' — « '+r.note+' »':''):'',
      live:who.length?'Sur place : '+who.map(function(w){return w.nom+' depuis '+w.depuis;}).join(', '):'',hasLive:who.length>0,
      plan:pl.length?'À l’horaire aujourd’hui'+(pl.filter(Boolean).length?' : '+pl.filter(function(x,i,a){return x&&a.indexOf(x)===i;}).join(', '):''):'',hasPlan:pl.length>0&&!who.length,pinned:!!pins[sid],
      etatMot:!r?'AUCUN RELEVÉ':lvl===3?'HORS ZONE':lvl===2?'SANS RELEVÉ':lvl===1?'RELEVÉ VIDE':'DANS LES NORMES',etatFg:lvl===3?'#ff8a80':lvl===2?'#f5b841':'rgba(255,255,255,.75)',
      openSite:function(){var w=window.open(siteUrl(sid),'sa_site_'+sid,'popup,width=1280,height=900');if(w&&w.focus)w.focus();if(!w)self.flash('Fenêtre bloquée par le navigateur — autorisez les fenêtres pour sa-admin');},
      go:function(){self.setState({monWall:false});self.go('inspections',{inspSite:sid,inspKey:null});}};});
  var mode=P.sMode,salles=allSalles.filter(function(s){return mode==='toutes'?!!last[s.id]||s._sched||s.hasLive:mode==='alertes'?s._lvl>=2&&!!last[s.id]:mode==='suivies'?s.pinned:s._sched||s.hasLive;});
  var byNom=function(a,b){return a.nom.localeCompare(b.nom,'fr');};
  salles.sort(P.sSort==='nom'?byNom:P.sSort==='recent'?function(a,b){return b._last.localeCompare(a._last)||byNom(a,b);}:function(a,b){return b._lvl-a._lvl||(b.hasLive?1:0)-(a.hasLive?1:0)||byNom(a,b);});
  var withRel=allSalles.filter(function(s){return!!last[s.id];}),nOut=withRel.filter(function(s){return s._lvl===3;}).length,nOld=withRel.filter(function(s){return s._lvl===2;}).length;
  // Mur de contrôle (grand écran) : seulement les contrats d'entretien et les sites où quelqu'un est punché en ce moment
  var wallS=allSalles.filter(function(s){return s._ent||s.hasLive;}).sort(function(a,b){return b._lvl-a._lvl||(b.hasLive?1:0)-(a.hasLive?1:0)||byNom(a,b);});
  var team=[];D.ft.forEach(function(f){if(f.week!==wk)return;var d=f.days&&f.days[di],ts=(d&&d.tasks)||[],run=ts.filter(function(t){return t.active;})[0],h=ts.reduce(function(s,t){return s+(t.active||!t.end?0:(Number(t.hrs)||0));},0);
    if(ts.length)team.push({_uid:f.uid,_ts:ts,nom:nm[f.uid]||f.emp||f.uid,on:!!run,lieu:run?run.lieu:(ts[ts.length-1].lieu||'—'),depuis:run?'depuis '+run.start:'fini à '+(ts[ts.length-1].end||'—'),h:fmtH(h),dot:run?'#3C8F65':'#6b7c93'});});
  team.sort(function(a,b){return(b.on?1:0)-(a.on?1:0)||a.nom.localeCompare(b.nom,'fr');});
  var openDem=D.dem.filter(demOuverte),urg=openDem.filter(function(d){return d.type==='Urgence'||d.type==='Déblocage';});
  var woToday=D.wo.filter(function(w){return w.date===today;}),woDoneT=woToday.filter(function(w){return woDone(w.status);}).length;
  var RP=this.reapproVals(),RB=RP.reapBySite||{};
  var wallK=[{k:'punch',l:'En punch',v:String(team.filter(function(t){return t.on;}).length),s:'sur '+team.length+' au travail aujourd’hui'},{k:'releves',l:'Relevés aujourd’hui',v:String(D.rel.filter(function(r){return r.date===today;}).length),s:'hier : '+D.rel.filter(function(r){return r.date===yest;}).length},
    {k:'horszone',l:'Salles hors zone',v:String(nOut),s:nOld+' sans relevé depuis 7 j',hot:nOut>0},{k:'bons',l:'Bons de travail du jour',v:woDoneT+' / '+woToday.length,s:'terminés'},{k:'demandes',l:'Demandes ouvertes',v:String(openDem.length),s:urg.length+' urgence(s)',hot:urg.length>0}].concat(RP.reapOn?[Object.assign({k:'reappro'},RP.reapKpi)]:[]);
  var fl=[];relP.slice(0,12).forEach(function(r){var no=self.outOf(r).length;fl.push({t:r.date+' '+(r.heure||''),h:(r.date===today?'':fdate(r.date)+' ')+(r.heure||''),txt:no?'Relevé — '+no+' hors zone':'Relevé',who:r.tech_nom||r.tech,site:r.site_nom,hot:no>0,canOuvrir:true,ouvrir:function(){self.wallFiche('salle',String(r.site_id));}});});
  D.dem.slice(0,8).forEach(function(d){var t=new Date(d.created_at),ds=iso(t);var deb=d.type==='Déblocage';if(!inPer(ds)&&!((d.type==='Urgence'||deb)&&demOuverte(d)))return;fl.push({t:ds+' '+pad(t.getHours())+':'+pad(t.getMinutes()),h:(ds===today?'':fdate(ds)+' ')+pad(t.getHours())+':'+pad(t.getMinutes()),txt:d.type+' — '+(d.texte||d.motif||''),who:d.tech_nom||d.tech,site:d.site_nom||'hors site',hot:(d.type==='Urgence'||deb)&&demOuverte(d),canTraiter:demOuverte(d),traiter:function(){self.traiterDemande(d);},traiterLbl:deb?'Accorder le déblocage':'Marquer traitée',canRefuser:deb&&demOuverte(d),refuser:function(){self.traiterDemande(d,'Refusée');}});});
  fl.sort(function(a,b){return String(b.t).localeCompare(String(a.t));});
  // Mur : fiches ouvertes par-dessus le mur (compteurs, salle, punch) — le mur reste affiché derrière
  var WF=st.wallFiche||null,wf=null,ROUGE='#ff8a80',GRIS='rgba(255,255,255,.75)';
  var L=function(h,txt,det,fg,go){return{h:h||'',txt:txt,det:det||'',detFg:fg||GRIS,hasGo:!!go,simple:!go,go:go||null,acts:[],hasActs:false};};
  var ficheSalle=function(s){var r=last[s.id],rp=RB[s.id],cs=s.hasLive?(onSite[s.id]||[]).map(function(w){return w.nom+' depuis '+w.depuis;}).join(', '):'Personne';
    return{type:s._ent?'Salle mécanique · contrat d’entretien':'Salle mécanique · hors contrat',titre:s.nom,badge:s.etatMot,badgeFg:s.etatFg,
      champs:[{k:'Dernier relevé',v:r?ageTxt(r.date)+(r.heure?' à '+r.heure:''):'Aucun'},{k:'Par',v:r?(r.tech_nom||r.tech||'—'):'—'},{k:'Sur place',v:cs},{k:'À livrer',v:rp?rp.produits:'Rien'}],
      listeTitre:'Valeurs du dernier relevé',vide:'Aucune valeur enregistrée.',lignes:s.rows.map(function(x){return L('',x.l,x.txt+(x.o?' · hors zone':''),x.o?ROUGE:GRIS);}),
      actions:[{l:'Ouvrir le site dans une autre fenêtre',go:function(){s.openSite();},prim:true}]};};
  var fichePunch=function(t){var run=t._ts.filter(function(x){return x.active;})[0],ss=run?self.siteOfTask(run):null,sw=ss&&wallS.filter(function(x){return String(x.id)===String(ss.id);})[0];
    return{type:t.on?'Punch en cours':'Journée terminée',titre:t.nom,badge:t.on?'EN PUNCH':'DÉPUNCHÉ',badgeFg:GRIS,
      champs:[{k:'Lieu',v:t.lieu||'—'},{k:'Heure',v:t.depuis},{k:'Heures du jour',v:t.h},{k:'Bon / ODT',v:run&&run.odt?'ODT '+run.odt:'—'}],
      listeTitre:'Punchs d’aujourd’hui',vide:'Aucun punch.',lignes:t._ts.map(function(x){return L(x.start||'—',x.lieu||'—',x.active?'en cours':(x.end?'jusqu’à '+x.end+(x.hrs?' · '+fmtH(Number(x.hrs)||0):''):''));}),
      actions:[{l:'Ouvrir la feuille de temps',go:function(){popLien(self,'punch='+encodeURIComponent(t._uid));},prim:true}].concat(sw?[{l:'Voir la salle',go:function(){self.wallFiche('salle',String(sw.id));},prim:false}]:[])};};
  var statTxt=function(st2){return(WO_STAT.filter(function(x){return x[0]===st2;})[0]||['',st2||'—'])[1];};
  if(WF&&WF.k==='salle'){var ws=allSalles.filter(function(x){return String(x.id)===String(WF.id);})[0];if(ws)wf=ficheSalle(ws);}
  else if(WF&&WF.k==='punch'){var wt=team.filter(function(x){return x._uid===WF.id;})[0];if(wt)wf=fichePunch(wt);}
  else if(WF&&WF.k==='kpi'){var kk=wallK.filter(function(x){return x.k===WF.id;})[0]||{l:'',v:'',s:''},base={type:'Mur de contrôle',titre:kk.l,badge:kk.v,badgeFg:kk.hot?ROUGE:GRIS,champs:[],actions:[],listeTitre:kk.s,vide:'Rien à afficher.'};
    if(WF.id==='punch')wf=Object.assign(base,{lignes:team.filter(function(t){return t.on;}).map(function(t){return L(t.depuis,t.nom,t.lieu,null,function(){self.wallFiche('punch',t._uid);});}),vide:'Personne n’est en punch.'});
    else if(WF.id==='releves')wf=Object.assign(base,{lignes:D.rel.filter(function(r){return r.date===today;}).sort(function(a,b){return String(b.heure||'').localeCompare(String(a.heure||''));}).map(function(r){var no=self.outOf(r).length;
      return L(r.heure,r.site_nom||(D.byId[r.site_id]||{}).nom||'—',(no?no+' hors zone':'dans les normes')+' · '+(r.tech_nom||r.tech||'—'),no?ROUGE:null,function(){self.wallFiche('salle',String(r.site_id));});}),vide:'Aucun relevé aujourd’hui.'});
    else if(WF.id==='horszone')wf=Object.assign(base,{lignes:allSalles.filter(function(x){return x._lvl>=2&&!!last[x.id];}).sort(function(a,b){return b._lvl-a._lvl||byNom(a,b);}).map(function(x){return L('',x.nom,x.etat,x._lvl===3?ROUGE:'#f5b841',function(){self.wallFiche('salle',String(x.id));});}),vide:'Aucune salle hors zone.'});
    else if(WF.id==='bons')wf=Object.assign(base,{lignes:woToday.slice().sort(function(a,b){return String(a.heure_debut||'').localeCompare(String(b.heure_debut||''));}).map(function(w){
      return L(w.heure_debut||'',(w.odt?'ODT '+w.odt+' · ':'')+titreTravail(WO_TYPES,w,50,'Bon de travail')+' · '+(w.client||'—'),statTxt(w.status)+(w.assigne?' · '+splitIds(w.assigne).map(function(i){return nm[i]||i;}).join(', '):''),null,function(){popLien(self,'bon='+encodeURIComponent(w.id));});}),vide:'Aucun bon de travail aujourd’hui.'});
    else if(WF.id==='demandes')wf=Object.assign(base,{lignes:openDem.map(function(d){var t=new Date(d.created_at),deb=d.type==='Déblocage';var x=L(pad(t.getHours())+':'+pad(t.getMinutes()),d.type+' — '+(d.texte||d.motif||''),(d.tech_nom||d.tech||'—')+' · '+(d.site_nom||'hors site'),(d.type==='Urgence'||deb)?ROUGE:null);
      x.acts=[{l:deb?'Accorder le déblocage':'Marquer traitée',go:function(){self.traiterDemande(d);}}].concat(deb?[{l:'Refuser',go:function(){self.traiterDemande(d,'Refusée');}}]:[]);x.hasActs=true;return x;}),vide:'Aucune demande ouverte.'});
    else if(WF.id==='reappro')wf=Object.assign(base,{lignes:(RP.reapRows||[]).map(function(r){var x=(RP.reapBySite||{});var id=Object.keys(x).filter(function(k){return x[k].nom===r.nom;})[0];return L('',r.nom,r.produits+' · '+r.ced,r.hasCed?null:ROUGE,id?function(){popLien(self,'site='+encodeURIComponent(id));}:null);}),vide:'Rien à livrer chez les clients.'});
  }
  if(wf){wf.lignes=wf.lignes||[];wf.hasChamps=wf.champs.length>0;wf.aucune=!wf.lignes.length;wf.actions=wf.actions.map(function(a){return Object.assign({},a,{bg:a.prim?'#004987':'rgba(255,255,255,.12)'});});}
  return{monPers:MON_PER.map(function(p){return Object.assign({label:p[1],go:function(){self.setState({monPer:p[0]});}},segS(per===p[0]));}),monPerLbl:perLbl,
    relRows:relRows,relNone:!relRows.length,relTitle:'Relevés '+perLbl+' ('+relRows.length+')',
    salles:salles,salNone:!salles.length,sallesSummary:salles.length+' salle(s) affichée(s) · '+nOut+' hors zone · '+nOld+' sans relevé depuis 7 j (toutes salles)',
    salEmpty:mode==='horaire'?'Aucune salle mécanique à l’horaire aujourd’hui.':mode==='alertes'?'Aucune salle en alerte.':mode==='suivies'?'Aucune salle suivie — cliquez « Choisir mes salles » pour en ajouter.':'Aucun relevé enregistré pour l’instant — les salles apparaissent dès le premier relevé saisi dans sa-terrain.',
    monSModes:MON_SMODE.map(function(o){return Object.assign({label:o[1],go:function(){self.monSet('sMode',o[0]);}},segS(mode===o[0]));}),
    monSSorts:MON_SSORT.map(function(o){return{v:o[0],l:o[1],sel:P.sSort===o[0]};}),onMonSSort:function(e){self.monSet('sSort',e.target.value);},
    monSCfg:!!P.sCfg,monSCfgLbl:'Choisir mes salles ('+Object.keys(pins).filter(function(k){return pins[k];}).length+')',toggleMonSCfg:function(){self.monSet('sCfg',!P.sCfg);},
    monSQ:P.sQ||'',onMonSQ:function(e){self.monSet('sQ',e.target.value);},
    monSPick:D.sites.filter(function(s){return!s.interne&&(!P.sQ||norm(s.nom+' '+s.ville).indexOf(norm(P.sQ))>=0);}).sort(function(a,b){return(pins[b.id]?1:0)-(pins[a.id]?1:0)||byNom(a,b);}).slice(0,60).map(function(s){var on=!!pins[s.id];
      return{l:s.nom+(s.ville?' — '+s.ville:''),on:on,box:on?'var(--color-text)':'transparent',go:function(){var o=Object.assign({},self.monPrefs().sPins);if(on)delete o[s.id];else o[s.id]=true;self.monSet('sPins',o);}};}),
    monWall:!!st.monWall,openWall:function(){self.setState({monWall:true});var el=document.documentElement;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen().catch(function(){});}catch(e){}self.startWallTimer();},
    closeWall:function(){self.setState({monWall:false,wallFiche:null});try{if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen();}catch(e){}},
    wallClock:pad(now.getHours())+':'+pad(now.getMinutes()),wallDate:JS[now.getDay()]+' '+now.getDate()+' '+MOIS[now.getMonth()]+' '+now.getFullYear(),
    wallSync:this.err?'Hors ligne — dernière lecture '+(this.loadedAt?pad(this.loadedAt.getHours())+':'+pad(this.loadedAt.getMinutes()):'—'):'En direct · mis à jour à '+(this.loadedAt?pad(this.loadedAt.getHours())+':'+pad(this.loadedAt.getMinutes())+':'+pad(this.loadedAt.getSeconds()):'—'),
    wallKpis:wallK.map(function(k){return Object.assign(k,{vFg:k.hot?'#ff8a80':'#ffffff',bd:k.hot?'#e74c3c':'rgba(255,255,255,.12)',go:function(){self.wallFiche('kpi',k.k);}});}),wallTeam:team.map(function(t){return Object.assign({},t,{go:function(){self.wallFiche('punch',t._uid);}});}),wallFicheOn:!!wf,wf:wf||{champs:[],lignes:[],actions:[]},wallFicheClose:function(){self.wallFiche(null);},wallNoTeam:!team.length,wallFlux:fl.slice(0,10).map(function(f){return Object.assign(f,{bd:f.hot?'#e74c3c':'transparent'});}),
    wallSalles:wallS.map(function(s){var rp=RB[s.id];return Object.assign({},s,{hasReap:!!rp,reap:rp?'À livrer : '+rp.produits:'',reapCed:rp?(rp.ced?rp.ced.txt:'Aucune livraison cédulée'):'',reapFg:rp&&!rp.ced?'#ff8a80':'#ffffff',tag2:s._ent?'':'Hors contrat — employé sur place',hasTag2:!s._ent,open:function(e){if(e&&e.preventDefault)e.preventDefault();self.wallFiche('salle',String(s.id));},href:siteUrl(s.id),bd:s._lvl===3?'#e74c3c':s._lvl===2?'#f39c12':'rgba(255,255,255,.12)',bs:s._lvl===2&&!!last[s.id]?'dashed':'solid',
      horsRows:s.rows.filter(function(r){return r.o;}),hasHors:s.rows.some(function(r){return r.o;}),hasEtatTxt:!s.rows.some(function(r){return r.o;})&&s._lvl>0});}),wallNoSalles:!wallS.length};};
/* Mur de contrôle : relecture toutes les 30 s et horloge à la minute, tant qu'il est affiché */
Comp.prototype.wallFiche=function(k,id){this.setState({wallFiche:k?{k:k,id:id}:null});};
Comp.prototype.startWallTimer=function(){var self=this;if(this._wallT)return;this._wallT=setInterval(function(){if(!self.state.monWall){clearInterval(self._wallT);self._wallT=null;return;}self._wn=(self._wn||0)+1;if(self._wn%2===0)self.loadAuto();else self.update();},15000);};

/* ═════════════ FICHE SITE COMPLÈTE (mêmes champs que SA Platform + bassins avec leurs paramètres de relevé) ═════════════
   sites : nom, addr, tel, email, siteweb, type, annee, equips[], files[], bassins[], gps, notes — contrats : type_code (relevé par défaut), code */
var SITE_TYPES=[['','—'],['commercial','Commercial'],['creusee','Piscine creusée'],['spa','Spa'],['autre','Autre'],['interne','Bureau / entrepôt (aucun bassin, pas de relevé)']];
/* Bureau, entrepôt, garage : lieux de travail internes — jamais de bassin ni de relevé (même règle que sa-terrain) */
function isInterne(type,nom){return type==='interne'||/\b(entrepot|bureau|shop|garage)\b/.test(norm(nom));}
var BASSIN_TYPES=[['piscine','Piscine'],['spa','Spa'],['pataugeoire','Pataugeoire'],['jeuxdeau','Jeux d’eau'],['fontaine','Fontaine'],['autre','Autre']];
/* pre : valeurs de départ d'un nouveau site (ex. { client_id } depuis « Ajouter un site » d'un client) */
Comp.prototype.openSiteFiche=function(id,pre){var self=this,oc=pre&&pre.oc!=null&&pre.oc>=0?{i:pre.oc}:null;
  if(!id){this.setState({sf:{id:null,isNew:true,client_id:(pre&&pre.client_id)||'',f:{nom:'',addr:'',tel:'',email:'',siteweb:'',type:'',annee:'',equips:[],files:[],bassins:[],gps:null,notes:''},type_code:'GEN',code:'',journal:[],equipIn:'',confirm:false,busy:false,loading:false}});return;}
  var s=this.D.byId[id];this.setState({sf:{id:id,loading:true}});
  Promise.all([get('sites?id=eq.'+encodeURIComponent(id)+'&select=*'),soft('site_journal?site_id=eq.'+encodeURIComponent(id)+'&select='+SJ_COLS+'&order=date.desc,heure.desc&limit=40',[])]).then(function(r){var x=r[0][0];if(!x)throw new Error('site introuvable');self.sjPhotos(id,r[1]);
    var f={nom:x.nom||'',addr:x.addr||'',tel:x.tel||'',email:x.email||'',siteweb:x.siteweb||'',type:x.type||'',annee:x.annee||'',equips:Array.isArray(x.equips)?x.equips.slice():[],files:Array.isArray(x.files)?x.files.slice():[],
      bassins:Array.isArray(x.bassins)?x.bassins.map(function(b){return Object.assign({id:b.id||pmmId(),nom:'',type:'piscine',type_code:'',volume:'',notes:''},b);}):[],gps:x.gps||null,notes:x.notes||'',entretien:!!x.entretien};
    self.setState({oc:oc,sf:{id:id,isNew:false,client_id:x.client_id||(s&&s.client_id)||'',f:f,upd:x.updated_at||null,type_code:s?s.type:'GEN',code:s?s.contrat:'',journal:r[1],equipIn:'',confirm:false,busy:false,loading:false}});})
    .catch(function(e){self.setState({sf:null});self.flash('Fiche illisible : '+netMsg(e));});};
/* Journal du site : texte d'abord (rapide), photos ensuite (base64, jusqu'à ~2 Mo par entrée) — la fiche s'ouvre sans attendre les photos. */
var SJ_COLS='id,site_id,task_id,wo_id,uid,emp,date,heure,lieu,notes,created_at,updated_at';
Comp.prototype.sjPhotos=function(id,list){var self=this;if(!list||!list.length)return;
  soft('site_journal?site_id=eq.'+encodeURIComponent(id)+'&select=id,photos&order=date.desc,heure.desc&limit=40',[]).then(function(rows){var ph={};(rows||[]).forEach(function(x){ph[x.id]=x.photos;});
    var sf=self.state.sf;if(!sf||String(sf.id)!==String(id)||!sf.journal)return;
    sf.journal.forEach(function(j){if(ph[j.id]!==undefined)j.photos=ph[j.id];});self.update();});};
Comp.prototype.sfMut=function(fn){var sf=JSON.parse(JSON.stringify(this.state.sf));fn(sf.f,sf);sf.confirm=false;this.setState({sf:sf});};
Comp.prototype.saveSiteFiche=function(){var self=this,sf=this.state.sf;if(!sf||sf.busy)return;var f=sf.f,nom=String(f.nom).trim();if(!nom){this.flash('Le nom du site est requis');return;}
  if(sf.isNew&&this.D.sitesAll.some(function(s){return norm(s.nom)===norm(nom);})){this.flash('Un site porte déjà ce nom');return;}
  var gps=null;if(f.gps&&f.gps.lat!==''&&f.gps.lat!=null&&f.gps.lng!==''&&f.gps.lng!=null){var la=parseFloat(String(f.gps.lat).replace(',','.')),ln=parseFloat(String(f.gps.lng).replace(',','.'));if(!(Math.abs(la)<=90&&Math.abs(ln)<=180)){this.flash('Coordonnées GPS invalides');return;}gps={lat:la,lng:ln};}
  var now=nowIso(),id=sf.id||pmmId();
  var body={nom:nom,addr:String(f.addr).trim(),tel:String(f.tel).trim(),email:String(f.email).trim(),siteweb:String(f.siteweb).trim(),type:f.type||'',annee:String(f.annee||'').trim(),equips:f.equips,files:f.files,
    bassins:f.bassins.filter(function(b){return String(b.nom).trim();}).map(function(b){return Object.assign({},b,{id:b.id,nom:String(b.nom).trim(),type:b.type||'piscine',type_code:b.type_code||'',volume:String(b.volume||'').trim(),notes:String(b.notes||'').trim()});}),gps:gps,notes:String(f.notes||'').trim(),updated_at:now};
  if(this.D.hasClients)body.client_id=sf.client_id||null;
  if(this.D.hasEnt)body.entretien=!!f.entretien;
  this.setState({sf:Object.assign({},sf,{busy:true})});
  var w=sf.isNew?postRows('sites',[Object.assign({id:id},body)]).then(function(r){if(!r.length)throw new Error('identifiant déjà utilisé');})
    :rest('PATCH','sites?id=eq.'+encodeURIComponent(id)+'&updated_at='+(sf.upd?'eq.'+encodeURIComponent(sf.upd):'is.null'),body).then(function(r){if(Array.isArray(r)&&!r.length)throw new Error('la fiche a été modifiée ailleurs entre-temps — rouvrez-la');});
  w.then(function(){return rest('POST','contrats',{site_id:id,type_code:sf.type_code||'GEN',code:sf.code||null,actif:true,updated_at:now},'resolution=merge-duplicates,return=minimal');})
   .then(function(){auditT(self,sf.isNew?'CREATION':'MODIFICATION','sites',id);self.setState({sf:null});self.flash(sf.isNew?'Site créé':'Fiche du site enregistrée');return self.reloadAll();})
   .catch(function(e){self.setState({sf:Object.assign({},self.state.sf,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.deleteSiteFiche=function(){var self=this,sf=this.state.sf;if(!sf||sf.isNew)return;if(!sf.confirm){this.setState({sf:Object.assign({},sf,{confirm:true})});return;}
  rest('DELETE','sites?id=eq.'+encodeURIComponent(sf.id)).then(function(){auditT(self,'SUPPRESSION','sites',sf.id);self.setState({sf:null});self.flash('Site supprimé — une copie est conservée dans l’historique');return self.reloadAll();}).catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.sfAddFile=function(){var self=this,inp=document.createElement('input');inp.type='file';inp.accept='image/*,application/pdf';inp.onchange=function(){var file=inp.files&&inp.files[0];if(!file)return;
  var add=function(data){self.sfMut(function(f){f.files.push({name:file.name,size:file.size,type:file.type,data:data,addedBy:self.user.id,addedAt:nowIso()});});};
  if(/^image\//.test(file.type)){var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var k=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);add(c.toDataURL('image/jpeg',0.7));};img.src=u;}
  else{if(file.size>2e6){self.flash('PDF trop volumineux (max 2 Mo)');return;}var rd=new FileReader();rd.onload=function(){add(rd.result);};rd.readAsDataURL(file);}};inp.click();};
Comp.prototype.siteFicheVals=function(){var self=this,st=this.state,D=this.D,sf=st.sf;var sb={siteQ:st.siteQ||'',onSiteQ:function(e){self.setState({siteQ:e.target.value});},siteNew:function(){self.openSiteFiche(null);}};
  if(!D||!sf)return Object.assign(sb,{sfOpen:false});if(sf.loading)return Object.assign(sb,{sfOpen:true,sfLoading:true,sfReady:false,sfTitle:'Chargement…',sfClose:function(){self.setState({sf:null});},sfCloseBg:function(e){if(e.target===e.currentTarget)self.setState({sf:null});}});
  var f=sf.f,F=function(k){return{v:f[k]==null?'':f[k],on:function(e){var v=e.target.value;self.sfMut(function(x){x[k]=v;});}};},types=Object.keys(D.types);
  var tOpts=function(cur,withNone){return(withNone?[{v:'',l:'Même que le site',sel:!cur}]:[]).concat(types.map(function(k){return{v:k,l:D.types[k].label,sel:cur===k};}));};
  var nm=this.names(),sid=sf.id,wo=sid?D.wo.filter(function(w){return norm(w.client)===norm(f.nom);}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));}):[];
  var rel=sid?D.rel.filter(function(r){return String(r.site_id)===String(sid);}):[],lastR=rel[rel.length-1];
  return Object.assign(sb,{sfOpen:true,sfLoading:false,sfReady:true,sfTitle:sf.isNew?'Nouveau site':f.nom||'Site',
    sfHasEnt:!!D.hasEnt,sfEnt:!!f.entretien,onSfEnt:function(e){var v=!!e.target.checked;self.sfMut(function(x){x.entretien=v;});},
    sfHasClient:!!D.hasClients,sfClients:[{v:'',l:'— Aucun client —',sel:!sf.client_id}].concat((D.clients||[]).slice().sort(function(a,b){return(a.interne-b.interne)||a.nom.localeCompare(b.nom,'fr');}).map(function(c){return{v:c.id,l:c.nom+(c.interne?' (interne)':''),sel:c.id===sf.client_id};})),
    onSfClient:function(e){var v=e.target.value;self.setState({sf:Object.assign({},self.state.sf,{client_id:v,confirm:false})});},sfNom:F('nom'),sfAddr:F('addr'),sfTel:F('tel'),sfEmail:F('email'),sfWeb:F('siteweb'),sfAnnee:F('annee'),sfNotes:F('notes'),
    sfTypes:SITE_TYPES.map(function(t){return{v:t[0],l:t[1],sel:(f.type||'')===t[0]};}),onSfType:function(e){var v=e.target.value;self.sfMut(function(x){x.type=v;});},
    sfRelTypes:tOpts(sf.type_code,false),onSfRelType:function(e){var v=e.target.value;self.sfMut(function(x,s){s.type_code=v;});},sfCode:sf.code||'',onSfCode:function(e){var v=e.target.value;self.sfMut(function(x,s){s.code=v;});},
    sfLat:f.gps&&f.gps.lat!=null?f.gps.lat:'',sfLng:f.gps&&f.gps.lng!=null?f.gps.lng:'',onSfLat:function(e){var v=e.target.value;self.sfMut(function(x){x.gps=Object.assign({},x.gps||{},{lat:v});});},onSfLng:function(e){var v=e.target.value;self.sfMut(function(x){x.gps=Object.assign({},x.gps||{},{lng:v});});},
    sfGeoMaps:f.addr?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(f.addr):'',sfHasAddr:!!f.addr,
    sfBassins:f.bassins.map(function(b,i){var up=function(k){return function(e){var v=e.target.value;self.sfMut(function(x){x.bassins[i][k]=v;});};};
      return{nom:b.nom,onNom:up('nom'),vol:b.volume||'',onVol:up('volume'),notes:b.notes||'',onNotes:up('notes'),types:BASSIN_TYPES.map(function(t){return{v:t[0],l:t[1],sel:(b.type||'piscine')===t[0]};}),onType:up('type'),
        rel:tOpts(b.type_code,true),onRel:up('type_code'),del:function(){self.sfMut(function(x){x.bassins.splice(i,1);});},
        cfg:function(){self.setState({oc:{i:i}});},cfgLbl:'Inspection et hivernage'+((b.insp&&(b.insp.exclus||[]).length)||(b.hiv&&(b.hiv.gabarit||(b.hiv.exclus||[]).length||(b.hiv.ajouts||[]).length))?' ✎':'')};}),
    sfNoBassin:!f.bassins.length,sfAddBassin:function(){self.sfMut(function(x){x.bassins.push({id:pmmId(),nom:x.bassins.length?'':'Bassin principal',type:'piscine',type_code:'',volume:'',notes:''});});},
    sfEquips:f.equips.map(function(e,i){return{l:e,del:function(){self.sfMut(function(x){x.equips.splice(i,1);});}};}),sfEquipIn:sf.equipIn||'',onSfEquipIn:function(e){var v=e.target.value;var s2=Object.assign({},self.state.sf,{equipIn:v});self.setState({sf:s2});},
    sfEquipAdd:function(){var v=String(self.state.sf.equipIn||'').trim();if(!v)return;self.sfMut(function(x,s){x.equips.push(v);s.equipIn='';});},
    sfFiles:f.files.map(function(p,i){return{name:(p.name||'fichier')+(p.size?' ('+Math.round(p.size/1024)+' Ko)':''),has:!!p.data,noData:!p.data,open:function(){if(!p.data)return;var w=window.open('','_blank');if(w){w.document.write(/^data:image/.test(p.data)?'<img src="'+p.data+'" style="max-width:100%">':'<iframe src="'+p.data+'" style="border:0;width:100%;height:100vh"></iframe>');w.document.close();}},del:function(){self.sfMut(function(x){x.files.splice(i,1);});}};}),
    sfAddFile:function(){self.sfAddFile();},
    sfJournal:(sf.journal||[]).map(function(j){var ph=(j.photos||[]).filter(function(p){return p&&(p.data||p.url);});return{h:fdate(j.date)+(j.heure?' '+j.heure:'')+' — '+(j.emp||nm[j.uid]||j.uid||'—'),notes:j.notes||'',
      mes:(j.bassins||[]).map(function(b){return(b.bassin||'Bassin')+' : '+BP.filter(function(p){return b[p[0]]!=null;}).map(function(p){return p[1]+' '+b[p[0]];}).join(' · ');}).join(' | '),
      photos:ph.map(function(p,i){var src=p.data||p.url;return{src:src,open:function(){var w=window.open('','_blank');if(w){w.document.write('<img src="'+src+'" style="max-width:100%">');w.document.close();}}};}),hasPh:ph.length>0};}),sfNoJournal:!(sf.journal||[]).length,
    sfWo:wo.slice(0,12).map(function(w){return{txt:(w.date||'')+' · '+(w.type||'')+' · '+(WO_STAT.filter(function(s){return s[0]===w.status;})[0]||[0,w.status])[1]+(w.descr?' — '+String(w.descr).split('\n')[0].slice(0,60):''),open:function(){self.setState({sf:null});self.openFE('wo',w.id);}};}),sfHasWo:wo.length>0,sfWoN:wo.length+' bon(s) de travail',
    sfRelTxt:rel.length?rel.length+' relevé(s) — dernier le '+fdate(lastR.date)+' par '+(lastR.tech_nom||lastR.tech):'Aucun relevé',sfIsOld:!sf.isNew,
    sfNewWo:function(){var i=sf.id;self.setState({sf:null});self.openFE('wo',null,{site:i});},sfInsp:function(){var i=sf.id;self.setState({sf:null});self.go('inspections',{inspSite:i,inspKey:null});},
    sfCanAcces:!sf.isNew&&!!D.byId[sf.id]&&!D.byId[sf.id].interne,sfAcces:function(){var i=sf.id;self.setState({sf:null});self.go('inspections',{inspSite:i,inspView:'acces',inspVisite:null,isf:null,inspBassin:null});},
    sfSave:function(){self.saveSiteFiche();},sfSaveLbl:sf.busy?'Enregistrement…':(sf.isNew?'Créer le site':'Enregistrer'),sfCanDel:!sf.isNew,sfDelLbl:sf.confirm?'Confirmer la suppression':'Supprimer le site',sfDel:function(){self.deleteSiteFiche();},
    sfClose:function(){self.setState({sf:null});},sfCloseBg:function(e){if(e.target===e.currentTarget)self.setState({sf:null});}});};

/* ═════════════ INSPECTIONS : rapport imprimable, export Excel, paramètres de relevé (types_bassin) ═════════════ */
Comp.prototype.inspData=function(sid,days){var self=this,D=this.D,s=D.byId[sid];if(!s)return null;var since=iso(addDays(new Date(),-(days||90))),bl=s.bassins&&s.bassins.length?s.bassins:[null];
  return{site:s,bassins:bl.map(function(b,i){var T=self.T(b&&b.type_code?b.type_code:s.type),rel=D.rel.filter(function(r){return String(r.site_id)===String(sid)&&r.date>=since&&(bl.length<2||(r.bassin?r.bassin===b.nom:i===0));});
    return{nom:b?b.nom:'Bassin',T:T,rel:rel,stats:(T.fields||[]).map(function(f){var vs=rel.map(function(r){return r.vals&&r.vals[f.key];}).filter(function(v){return v!=null;}),n=vs.length,out=vs.filter(function(v){return v<f.lo||v>f.hi;}).length;
      return{f:f,n:n,last:n?vs[n-1]:null,avg:n?vs.reduce(function(a,b){return a+b;},0)/n:null,min:n?Math.min.apply(null,vs):null,max:n?Math.max.apply(null,vs):null,out:out,pct:n?Math.round((n-out)/n*100):null};})};})};};
Comp.prototype.printInsp=function(sid){var d=this.inspData(sid,90);if(!d)return;var E=escH,s=d.site,v=function(x,f){return x==null?'—':vTxt(f,x)+(uTxt(f)?' '+uTxt(f):'');};
  var h='<!doctype html><meta charset="utf-8"><title>Rapport d’inspection — '+E(s.nom)+'</title><style>body{font:12px Arial,sans-serif;margin:22px}h1{font-size:20px;margin:0}h2{font-size:15px;background:#e8f2fb;padding:5px 8px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;margin-bottom:8px}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left}th{background:#f4f6fa}.o{background:#fde2e2;font-weight:700}.m{color:#555;margin:4px 0 10px}</style>'
    +'<h1>Rapport d’inspection — '+E(s.nom)+'</h1><div class="m">'+E(s.addr||'')+(s.contrat?' · contrat '+E(s.contrat):'')+' · 90 derniers jours · généré le '+new Date().toLocaleString('fr-CA')+'</div>';
  d.bassins.forEach(function(b){var F=b.T.fields||[];h+='<h2>'+E(b.nom)+' — '+E(b.T.label)+(b.T.norme?' · '+E(b.T.norme):'')+' · '+b.rel.length+' relevé(s)</h2>';
    h+='<table><tr><th>Paramètre</th><th>Zone visée</th><th>Dernier</th><th>Moyenne</th><th>Min / max</th><th>Dans la zone</th><th>Hors zone</th></tr>'+b.stats.map(function(x){var f=x.f;return'<tr><td>'+E(f.label)+'</td><td>'+E(zTxt(f))+(uTxt(f)?' '+E(uTxt(f)):'')+'</td><td'+(x.last!=null&&(x.last<f.lo||x.last>f.hi)?' class="o"':'')+'>'+v(x.last,f)+'</td><td>'+(window.SAInsp&&SAInsp.estChoix(f)?'—':v(x.avg,f))+'</td><td>'+(x.n?vTxt(f,x.min)+' / '+vTxt(f,x.max):'—')+'</td><td>'+(x.pct==null?'—':x.pct+' %')+'</td><td>'+x.out+'</td></tr>';}).join('')+'</table>';
    h+='<table><tr><th>Date</th><th>Technicien</th>'+F.map(function(f){return'<th>'+E(f.label)+'</th>';}).join('')+'<th>Note</th></tr>'+b.rel.slice(-25).reverse().map(function(r){return'<tr><td>'+E(fdate(r.date))+' '+E(r.heure||'')+'</td><td>'+E(r.tech_nom||r.tech||'')+'</td>'+F.map(function(f){var x=r.vals&&r.vals[f.key],o=x!=null&&(x<f.lo||x>f.hi);return'<td'+(o?' class="o"':'')+'>'+(x==null?'—':E(vTxt(f,x)))+'</td>';}).join('')+'<td>'+E(r.note||'')+'</td></tr>';}).join('')+'</table>';});
  h+='<div style="margin-top:30px;display:flex;gap:60px"><div style="border-top:1px solid #333;width:240px;padding-top:3px">Soucy Aquatik</div><div style="border-top:1px solid #333;width:240px;padding-top:3px">Client</div></div>';
  var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();auditT(this,'EXPORT','releves',sid,{format:'impression'});};
Comp.prototype.xlsxInsp=function(sid){var d=this.inspData(sid,365);if(!d)return;var sheets=d.bassins.map(function(b){var F=b.T.fields||[],rows=[[{v:d.site.nom+' — '+b.nom+' ('+b.T.label+')',s:5}],[],[{v:'Date',s:1},{v:'Heure',s:1},{v:'Technicien',s:1}].concat(F.map(function(f){return{v:f.label+(uTxt(f)?' ('+uTxt(f)+')':''),s:1};}),[{v:'Hors zone',s:1},{v:'Note',s:1}])];
    b.rel.forEach(function(r){rows.push([r.date,r.heure||'',r.tech_nom||r.tech||''].concat(F.map(function(f){var x=r.vals&&r.vals[f.key];return x==null?'':window.SAInsp&&SAInsp.estChoix(f)?vTxt(f,x):{v:x,s:3};}),[self_out(r,F)||'',r.note||'']));});
    return{name:b.nom,widths:[12,8,18].concat(F.map(function(){return 12;}),[10,40]),rows:rows};});
  function self_out(r,F){return F.filter(function(f){var x=r.vals&&r.vals[f.key];return x!=null&&(x<f.lo||x>f.hi);}).length;}
  saveBlob(xlsxBlob(sheets),'SoucyAquatik_Releves_'+d.site.nom.replace(/[^A-Za-zÀ-ÿ0-9]+/g,'_')+'_'+iso(new Date())+'.xlsx');auditT(this,'EXPORT','releves',sid,{format:'xlsx'});this.flash('Fichier Excel téléchargé (12 derniers mois)');};
/* Paramètres de relevé : ce que le technicien saisit dans sa-terrain (plages, points de contrôle, produits) */
Comp.prototype.openTypes=function(code){var T=this.D.types,c=T[code]?code:Object.keys(T)[0];this.setState({ty:this.tyLoad(c)});};
Comp.prototype.tyLoad=function(code){var t=this.D.types[code]||{};return{code:code,isNew:!this.D.types[code],label:t.label||'',court:t.court||'',norme:t.norme||'',photo:t.photo||'',
  fields:(t.fields||[]).map(function(f){var ch=f.kind==='choix'&&Array.isArray(f.choix);return{key:f.key,label:f.label||'',unit:ch?f.choix.join(' / '):(f.unit||''),kind:ch?'choix':(f.kind||'range'),hors:f.hors||'',actions:f.actions||null,icon:f.icon||'flask',min:String(f.min),max:String(f.max),lo:String(f.lo),hi:String(f.hi),step:String(f.step)};}),
  checks:(t.checks||[]).join('\n'),produits:(t.produits||[]).map(function(p){return{nom:p[0]||'',unite:p[1]||'',pas:String(p[2]==null?'':p[2])};}),busy:false};};
Comp.prototype.tyMut=function(fn){var t=JSON.parse(JSON.stringify(this.state.ty));fn(t);this.setState({ty:t});};
Comp.prototype.saveTypes=function(){var self=this,t=this.state.ty;if(!t||t.busy)return;var code=String(t.code||'').trim().toUpperCase();
  if(!/^[A-Z0-9_]{2,12}$/.test(code)){this.flash('Code : 2 à 12 lettres majuscules ou chiffres');return;}if(t.isNew&&this.D.types[code]){this.flash('Ce code existe déjà');return;}
  if(!String(t.label).trim()){this.flash('Le nom du type est requis');return;}var keys={},err='';
  var fields=t.fields.map(function(f,i){var n=function(x){return parseFloat(String(x).replace(',','.'));},o={key:String(f.key||'').trim()||('p'+(i+1)),label:String(f.label).trim(),unit:String(f.unit).trim(),kind:f.kind==='count'?'count':f.kind==='choix'?'choix':'range',icon:f.icon||'flask',min:n(f.min),max:n(f.max),lo:n(f.lo),hi:n(f.hi),step:n(f.step)};
    // paramètre à choix (ex. écumoire) : la colonne « Unité » porte les choix « Bas / Adéquat / Débordement » ; min 1, max = nombre de choix, pas 1 ; zone = rang(s) conforme(s)
    if(o.kind==='choix'){o.choix=o.unit.split('/').map(function(x){return x.trim();}).filter(Boolean);o.unit='';o.min=1;o.max=Math.max(1,o.choix.length);o.step=1;if(o.choix.length<2)err=err||o.label+' : au moins 2 choix séparés par « / »';}
    if(f.hors==='watch')o.hors='watch';if(Array.isArray(f.actions)&&f.actions.length)o.actions=f.actions;
    if(!o.label)err=err||'Paramètre '+(i+1)+' : nom requis';else if([o.min,o.max,o.lo,o.hi,o.step].some(function(x){return!isFinite(x);}))err=err||o.label+' : valeurs numériques requises';
    else if(!(o.min<=o.lo&&o.lo<=o.hi&&o.hi<=o.max))err=err||o.label+' : il faut min ≤ zone basse ≤ zone haute ≤ max';else if(!(o.step>0))err=err||o.label+' : le pas doit être positif';
    if(keys[o.key])err=err||'Clé en double : '+o.key;keys[o.key]=1;return o;});
  if(err){this.flash(err);return;}
  var body={label:String(t.label).trim(),court:String(t.court).trim()||String(t.label).trim(),norme:String(t.norme).trim(),photo:String(t.photo).trim()||null,fields:fields,checks:String(t.checks).split('\n').map(function(x){return x.trim();}).filter(Boolean),
    produits:t.produits.filter(function(p){return String(p.nom).trim();}).map(function(p){return[String(p.nom).trim(),String(p.unite).trim(),parseFloat(String(p.pas).replace(',','.'))||1];}),updated_at:nowIso()};
  this.setState({ty:Object.assign({},t,{busy:true})});
  (t.isNew?postRows('types_bassin',[Object.assign({code:code,a_valider:false},body)]):rest('PATCH','types_bassin?code=eq.'+encodeURIComponent(code),body)).then(function(){auditT(self,t.isNew?'CREATION':'MODIFICATION','types_bassin',code);self.setState({ty:null});self.flash('Paramètres enregistrés — sa-terrain les utilise dès sa prochaine synchronisation');return self.reloadAll();})
    .catch(function(e){self.setState({ty:Object.assign({},self.state.ty,{busy:false})});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
Comp.prototype.typesVals=function(){var self=this,t=this.state.ty,D=this.D;if(!D||!t)return{tyOpen:false};
  var up=function(k){return function(e){var v=e.target.value;self.tyMut(function(x){x[k]=v;});};};
  var nSites=D.sites.filter(function(s){return s.type===t.code||(s.bassins||[]).some(function(b){return b.type_code===t.code;});}).length;
  return{tyOpen:true,tyTitle:t.isNew?'Nouveau type de bassin':'Paramètres de relevé — '+t.label,tyTypes:Object.keys(D.types).map(function(k){return{v:k,l:D.types[k].label+' ('+k+')',sel:k===t.code};}).concat([{v:'__new',l:'+ Nouveau type…',sel:!!t.isNew}]),
    onTyType:function(e){var v=e.target.value;if(v==='__new')self.setState({ty:{code:'',isNew:true,label:'',court:'',norme:'',photo:'',fields:[],checks:'',produits:[],busy:false}});else self.setState({ty:self.tyLoad(v)});},
    tyNew:!!t.isNew,tyCode:t.code,onTyCode:up('code'),tyLabel:t.label,onTyLabel:up('label'),tyCourt:t.court,onTyCourt:up('court'),tyNorme:t.norme,onTyNorme:up('norme'),tyPhoto:t.photo,onTyPhoto:up('photo'),tyChecks:t.checks,onTyChecks:up('checks'),
    tyUse:t.isNew?'':'Utilisé par '+nSites+' site(s) ou bassin(s). Les changements s’appliquent aux prochains relevés ; les anciens gardent leurs valeurs.',
    tyFields:t.fields.map(function(f,i){var c=function(k,ph,w){return{v:f[k],ph:ph,w:w,on:function(e){var v=e.target.value;self.tyMut(function(x){x.fields[i][k]=v;});}};};
      return{cells:[c('label','Nom',2.2),c('key','Clé',1),c('unit',f.kind==='choix'?'Choix (séparés par /)':'Unité',f.kind==='choix'?2.5:0.9),c('min','Min',0.8),c('lo','Zone basse',0.9),c('hi','Zone haute',0.9),c('max','Max',0.8),c('step','Pas',0.7)],del:function(){self.tyMut(function(x){x.fields.splice(i,1);});}};}),
    tyAddField:function(){self.tyMut(function(x){x.fields.push({key:'',label:'',unit:'',kind:'range',icon:'flask',min:'0',max:'10',lo:'1',hi:'3',step:'0.1'});});},
    tyAddChoix:function(){self.tyMut(function(x){x.fields.push({key:'',label:'',unit:'Bas / Adéquat / Débordement',kind:'choix',icon:'waves',min:'1',max:'3',lo:'2',hi:'2',step:'1'});});},
    tyProds:t.produits.map(function(p,i){var c=function(k,ph,w){return{v:p[k],ph:ph,w:w,on:function(e){var v=e.target.value;self.tyMut(function(x){x.produits[i][k]=v;});}};};return{cells:[c('nom','Produit',3),c('unite','Unité',1),c('pas','Pas',0.8)],del:function(){self.tyMut(function(x){x.produits.splice(i,1);});}};}),
    tyAddProd:function(){self.tyMut(function(x){x.produits.push({nom:'',unite:'L',pas:'0.5'});});},
    tySave:function(){self.saveTypes();},tySaveLbl:t.busy?'Enregistrement…':(t.isNew?'Créer le type':'Enregistrer'),tyClose:function(){self.setState({ty:null});},tyCloseBg:function(e){if(e.target===e.currentTarget)self.setState({ty:null});}};};

/* ═════════════ CARTE : position des sites (fiche ou punchs précis), filtres, tournée d'un technicien, géolocalisation des adresses ═════════════ */
function medianOf(a){var b=a.slice().sort(function(x,y){return x-y;}),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2;}
function distM(a,b,c,d){var R=6371000,r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.sqrt(x*x+y*y)*R;}
Comp.prototype.carteGeo=function(){var D=this.D,st=this.state,acc=Number(st.carteAcc||100),g={},techs={},today=D.today,q=norm(st.carteQ||''),ty=st.carteType||'all';
  D.geo.forEach(function(x){if(x.lat==null||x.lng==null)return;var a=x.acc==null?null:Number(x.acc);if(a!=null&&a>acc)return;if(x.site_id)(g[x.site_id]=g[x.site_id]||[]).push(x);if(x.date===today&&!techs[x.emp])techs[x.emp]=x;});
  var sites=[],sans=[];D.sites.forEach(function(s){if((ty!=='all'&&s.type!==ty)||(q&&norm(s.nom+' '+s.addr).indexOf(q)<0))return;
    if(s.gps){sites.push({id:s.id,nom:s.nom,type:s.type,addr:s.addr,lat:Number(s.gps.lat),lng:Number(s.gps.lng),src:'fiche',prec:null,n:(g[s.id]||[]).length});return;}
    var rows=(g[s.id]||[]).slice(0,20);if(!rows.length){sans.push(s);return;}
    /* médiane (robuste : un punch fait du camion ou avec un mauvais signal ne déplace plus le site) */
    var la=medianOf(rows.map(function(r){return Number(r.lat);})),ln=medianOf(rows.map(function(r){return Number(r.lng);})),prec=Math.round(medianOf(rows.map(function(r){return distM(la,ln,Number(r.lat),Number(r.lng));}))+medianOf(rows.map(function(r){return r.acc==null?30:Number(r.acc);}))/Math.sqrt(rows.length));
    sites.push({id:s.id,nom:s.nom,type:s.type,addr:s.addr,lat:la,lng:ln,src:'punchs',prec:prec,n:(g[s.id]||[]).length,last:g[s.id][0].date});});
  return{sites:sites,sans:sans,techs:techs};};
Comp.prototype.setSiteGps=function(id,lat,lng,why){var self=this,s=this.D.byId[id];if(!s)return;
  return rest('PATCH','sites?id=eq.'+encodeURIComponent(id),{gps:{lat:Math.round(lat*1e6)/1e6,lng:Math.round(lng*1e6)/1e6},updated_at:nowIso()}).then(function(){auditT(self,'MODIFICATION','sites',id,{gps:why||'carte'});s.gps={lat:lat,lng:lng};self.setState({carteFix:null});self.flash('Position de « '+s.nom+' » enregistrée');self._mapDirty=true;self.update();})
    .catch(function(e){self.flash('Échec : '+netMsg(e));});};
/* Géolocalise les adresses des sites sans position (OpenStreetMap / Nominatim, 1 requête par seconde comme l'exige le service) */
Comp.prototype.geocodeAll=function(){var self=this,list=this.carteGeo().sans.filter(function(s){return s.addr;});if(!list.length){this.flash('Aucun site sans position n’a d’adresse');return;}if(this._geocoding)return;this._geocoding=true;var ok=0,ko=0,i=0;
  var next=function(){if(i>=list.length){self._geocoding=false;self.flash('Géolocalisation terminée : '+ok+' site(s) placé(s)'+(ko?', '+ko+' adresse(s) introuvable(s)':''));return self.reloadAll();}var s=list[i++];self.flash('Géolocalisation '+i+' / '+list.length+' : '+s.nom);
    fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ca&q='+encodeURIComponent(s.addr)).then(function(r){return r.json();}).then(function(r){if(!r.length){ko++;return;}ok++;
      return rest('PATCH','sites?id=eq.'+encodeURIComponent(s.id),{gps:{lat:Number(r[0].lat),lng:Number(r[0].lon),src:'adresse'},updated_at:nowIso()});}).catch(function(){ko++;}).then(function(){setTimeout(next,1100);});};
  auditT(this,'MODIFICATION','sites','geocodage',{n:list.length});next();};
Comp.prototype.loadTour=function(){var self=this,st=this.state,t=st.carteTour;if(!t||!t.emp){this._tour=null;return;}var k=t.emp+'|'+t.date;if(this._tourK===k)return;this._tourK=k;this._tour='loading';
  get('punch_gps_log?emp=eq.'+encodeURIComponent(t.emp)+'&date=eq.'+t.date+'&lat=not.is.null&select=emp,heure,lieu,lat,lng,acc,site_id&order=heure.asc').then(function(r){if(self._tourK!==k)return;self._tour=r;self._mapDirty=true;self.update();})
    .catch(function(e){self._tour=[];self.flash('Tournée illisible : '+netMsg(e));});};
Comp.prototype.carteCtlVals=function(){var self=this,st=this.state,D=this.D;if(!D)return{};var G=st.mod==='carte'?this.carteGeo():{sites:[],sans:[],techs:{}},t=st.carteTour||{emp:'',date:D.today};
  if(st.mod==='carte')this.loadTour();var tour=Array.isArray(this._tour)?this._tour:[];
  var emps=D.comptes.filter(function(c){return estTravailleur(c.role)||(D.actifsPunch||{})[c.id];}).map(function(c){return(c.prenom+' '+c.nom).trim();});
  var chk=function(k,l){var on=st[k]!==false;return{l:l,on:on,box:on?'var(--color-text)':'transparent',go:function(){var o={};o[k]=!on;self._mapDirty=true;self.setState(o);}};};
  /* Schéma des tournées : pour chaque employé, ses travaux du jour dans l'ordre (fait / en cours / à venir) et ses punchs */
  var lines=[];if(st.mod==='carte'&&st.carteView==='schema'){var wk=iso(mondayOf(new Date())),di=(new Date().getDay()+6)%7;
    D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';}).forEach(function(c){var jobs=self.dayJobs(c.id,D.today),f=(D.ft||[]).filter(function(x){return x.uid===c.id&&x.week===wk;})[0],ts=(f&&f.days&&f.days[di]&&f.days[di].tasks)||[],run=ts.filter(function(t){return t.active;})[0];
      jobs.forEach(function(j){if(run&&run.sourceId&&String(run.sourceId)===String(j.id))j.cur=true;});
      var stops=jobs.length?jobs.map(function(j){return{h:j.h||'—',nom:j.t,done:j.done,cur:j.cur,go:function(){self.openFE(j.kind,j.id);}};}):ts.map(function(t){return{h:t.start||'—',nom:t.lieu||'—',done:!t.active&&!!t.end,cur:!!t.active,go:function(){self.setState({mod:'temps',tempsTab:'employe',eUid:c.id,eDay:di,tOff:0});}};});
      if(!stops.length)return;var dn=stops.filter(function(s){return s.done;}).length;
      lines.push({nom:(c.prenom+' '+c.nom).trim(),statut:run?'En punch · '+(run.lieu||''):(ts.length?'Hors punch':'Pas encore punché'),done:dn,total:stops.length,progress:Math.round(dn/Math.max(1,stops.length-1)*100),
        stops:stops.map(function(s){return{h:s.h,nom:s.nom,go:s.go,size:s.cur?18:14,mt:s.cur?-2:0,bg:s.done?'var(--color-text)':(s.cur?'var(--color-accent-700)':'var(--color-bg)'),ring:s.cur?'0 0 0 3px var(--color-bg),0 0 0 5px var(--color-text)':'none',fw:s.cur?700:400};})});});}
  var pr=st.mod==='carte'&&st.cartePlan?this.plannedRoutes(st.cartePlanDate||D.today):null;
  var planV={cPlanOn:!!st.cartePlan,onCPlan:function(e){self._mapDirty=true;self._fittedPlan=false;self.setState({cartePlan:e.target.checked});},cPlanDate:st.cartePlanDate||D.today,onCPlanDate:function(e){self._mapDirty=true;self._fittedPlan=false;self.setState({cartePlanDate:e.target.value||D.today});},
    cPlanRows:(pr||[]).map(function(r){var miss=r.stops.filter(function(s){return s.lat==null;});return{nom:r.nom,col:r.col,txt:r.stops.map(function(s,i){return(creneauTxt(s.o,s.h,s.fin)||'—')+' '+s.nom;}).join(' → '),miss:miss.length?miss.length+' arrêt(s) sans position : '+miss.map(function(s){return s.nom;}).join(', '):''};}),cPlanNone:!!pr&&!pr.length};
  return Object.assign(planV,{lines:lines,linesNone:st.carteView==='schema'&&!lines.length,cShows:[chk('carteSites','Sites'),chk('carteTechs','Techniciens aujourd’hui'),chk('cartePrec','Zone de précision')],
    cAccs:[[30,'± 30 m'],[100,'± 100 m'],[500,'± 500 m']].map(function(a){return{v:String(a[0]),l:'Punchs précis à '+a[1],sel:Number(st.carteAcc||100)===a[0]};}),onCAcc:function(e){self._mapDirty=true;self.setState({carteAcc:Number(e.target.value)});},
    cTypes:[{v:'all',l:'Tous les types',sel:(st.carteType||'all')==='all'}].concat(Object.keys(D.types).map(function(k){return{v:k,l:D.types[k].label,sel:st.carteType===k};})),onCType:function(e){self._mapDirty=true;self._fitted=false;self.setState({carteType:e.target.value});},
    cQ:st.carteQ||'',onCQ:function(e){self._mapDirty=true;self._fitted=false;self.setState({carteQ:e.target.value});},
    cEmps:[{v:'',l:'— Tournée d’un technicien —',sel:!t.emp}].concat(emps.map(function(n){return{v:n,l:n,sel:t.emp===n};})),onCEmp:function(e){self._fitted=false;self.setState({carteTour:{emp:e.target.value,date:t.date}});},
    cDate:t.date,onCDate:function(e){self._fitted=false;self.setState({carteTour:{emp:t.emp,date:e.target.value||D.today}});},
    cTour:tour.map(function(p,i){return{n:String(i+1),txt:(p.heure||'')+' · '+(p.lieu||'—'),acc:p.acc!=null?'± '+Math.round(p.acc)+' m':'',bad:p.acc!=null&&Number(p.acc)>Number(st.carteAcc||100)};}),cHasTour:!!t.emp,cTourNone:!!t.emp&&Array.isArray(this._tour)&&!tour.length,
    cTourKm:tour.length>1?'Distance à vol d’oiseau : '+(tour.reduce(function(s,p,i){return i?s+distM(Number(tour[i-1].lat),Number(tour[i-1].lng),Number(p.lat),Number(p.lng)):0;},0)/1000).toFixed(1).replace('.',',')+' km':'',
    cSans:G.sans.length?G.sans.length+' site(s) sans position'+(G.sans.filter(function(s){return s.addr;}).length?' — '+G.sans.filter(function(s){return s.addr;}).length+' avec adresse':''):'',cCanGeo:G.sans.some(function(s){return s.addr;}),cGeo:function(){self.geocodeAll();},
    cFixing:!!st.carteFix,cFixTxt:st.carteFix?'Cliquez sur la carte à l’endroit exact de « '+((D.byId[st.carteFix]||{}).nom||'')+' »':'',cFixCancel:function(){self.setState({carteFix:null});},
    carteInfo:st.mod==='carte'?G.sites.filter(function(s){return s.src==='fiche';}).length+' site(s) placé(s) par leur fiche · '+G.sites.filter(function(s){return s.src==='punchs';}).length+' d’après les punchs précis · '+G.sans.length+' sans position':''});};

/* ═════════════ PLANNING : calendrier 4 semaines et diagramme des travaux (Gantt 8 semaines, imprimable A3) ═════════════ */
var TECH_COL=['#1f6fb2','#c0392b','#16a085','#8e44ad','#d35400','#2c3e50','#7f8c8d','#27ae60','#b7950b','#e84393'];
function techCol(id){var c=EMP_COL[id];if(c)return c.col;var h=0;String(id||'').split('').forEach(function(c){h=(h*31+c.charCodeAt(0))>>>0;});return TECH_COL[h%TECH_COL.length];}
/* Planning : une couleur par employé, en dégradé sur tout le cercle des couleurs (en partant du bleu Soucy) — jamais deux fois la même.
   col = trait et barres ; fond = teinte pâle des cases ; tete = fond du nom. Recalculé quand la liste des comptes change. */
var EMP_COL={},_empColSrc=null;
function empCouleurs(comptes){if(comptes===_empColSrc)return EMP_COL;_empColSrc=comptes;EMP_COL={};
  var L=(comptes||[]).filter(function(c){return estTravailleur(c.role);}).slice().sort(triPersonne),n=L.length||1;
  L.forEach(function(c,i){var h=Math.round(212+360*i/n)%360;EMP_COL[c.id]={col:'hsl('+h+',58%,40%)',fond:'hsl('+h+',70%,95%)',tete:'hsl('+h+',62%,89%)'};});return EMP_COL;}
var QUOTA_H=40; /* heures minimum par employé et par semaine : le planning affiche ce qui reste à combler */
function resteQuota(min){var h=(min||0)/60,r=QUOTA_H-h;return r>0.004?fmtH(r)+' à combler sur '+QUOTA_H+' h':(r<-0.004?'Quota atteint · +'+fmtH(-r):'Quota de '+QUOTA_H+' h atteint');}
Comp.prototype.loadRange=function(a,b){var self=this,k=a+'|'+b;this.rng=this.rng||{};if(this.rng[k]!==undefined)return;this.rng[k]=null;
  Promise.all([soft('plan?select=id,client,addr,date,heure,emp,descr,type,status,wo_id&date=gte.'+a+'&date=lte.'+b,[]),soft('planning_tasks?select=id,titre,emp,site_nom,date_debut,date_fin,heure_debut,heure_fin,statut,recurrence,wo_id,plan_id&date_debut=lte.'+b+'&date_fin=gte.'+a,[])])
    .then(function(r){self.rng[k]={plan:r[0],pt:r[1]};self.update();});};
Comp.prototype.rangeItems=function(a,b){var self=this,D=this.D,R=this.rng&&this.rng[a+'|'+b];if(!R)return null;var nm=this.names(),out=[],sup={};
  /* bon prolongé : sa barre va de sa date à sa dernière journée ; dans le calendrier, il n'apparaît que ses journées de travail */
  R.pt.forEach(function(t){var w=self.woDe(t);if(w)sup[w.id]=(sup[w.id]||[]).concat(joursPT(t,w.date));});
  D.wo.forEach(function(w){if(!w.date)return;var days=[w.date].concat(sup[w.id]||[]).filter(function(x,i,L){return L.indexOf(x)===i;}).sort();if(!days.some(function(x){return x>=a&&x<=b;}))return;
    out.push({kind:'wo',id:w.id,d0:days[0],d1:days[days.length-1],days:days.length>1?days:null,h:w.heure_debut||'',t:w.client+(w.type?' · '+typeLab(WO_TYPES,w.type):''),emps:splitIds(w.assigne),done:woDone(w.status),urg:w.priorite==='urgent',grp:w.client||'Sans client',lbl:'Bon de travail'+(w.type?' · '+typeLab(WO_TYPES,w.type):'')});});
  R.plan.forEach(function(p){if(p.wo_id&&D.wo.some(function(w){return w.id===p.wo_id;}))return;out.push({kind:'plan',id:p.id,d0:p.date,d1:p.date,h:p.heure||'',t:(p.client||'Créneau')+' · '+titreTravail(PM_TYPES,p,60,'Créneau'),emps:splitIds(p.emp),done:p.status==='termine',grp:p.client||'Créneau',lbl:'Créneau · '+titreTravail(PM_TYPES,p,60,'Intervention')});});
  R.pt.forEach(function(t){if(t.statut==='annule'||t.wo_id||t.plan_id)return;out.push({kind:'pt',id:t.id,d0:t.date_debut,d1:t.date_fin||t.date_debut,h:t.heure_debut||'',t:t.titre||'Tâche',emps:splitIds(t.emp),done:t.statut==='termine',rec:!!t.recurrence,lbl:t.titre||'Tâche',grp:t.site_nom||(splitIds(t.emp).map(function(e){return nm[e]||e;}).join(', ')||'Sans site')});});
  return out;};
Comp.prototype.plan2Vals=function(){var self=this,st=this.state,D=this.D;if(!D||st.mod!=='planning')return{};empCouleurs(D.comptes);var view=st.pView||'semaine',nm=this.names(),today=iso(new Date()),ini=function(id){var n=nm[id]||id;return n.split(' ').map(function(x){return x[0]||'';}).join('').toUpperCase().slice(0,2);};
  var base={pViews:this.affTabs('planning.',[['semaine','Semaine'],['mois','4 semaines'],['gantt','Diagramme des travaux'],['series','Séries récurrentes']]).map(function(x){return Object.assign({label:x[1],go:function(){self.setState({pView:x[0]});}},segS(view===x[0]));}),pIsWeek:view==='semaine',pIsMonth:view==='mois',pIsGantt:view==='gantt'};
  if(view==='semaine'||view==='series')return base;
  var nW=view==='mois'?4:8,mon=addDays(mondayOf(new Date()),7*(st.pOff||0)),a=iso(mon),b=iso(addDays(mon,7*nW-1));this.loadRange(a,b);var items=this.rangeItems(a,b),hide=!!st.gHideDone;
  var label=fdate(a)+' → '+fdate(b),open=function(it){return function(){self.openFE(it.kind,it.id);};};
  Object.assign(base,{p2Label:label,p2Loading:!items,p2Prev:function(){self.setState({pOff:(st.pOff||0)-(view==='mois'?4:4)});},p2Next:function(){self.setState({pOff:(st.pOff||0)+4});},p2Today:function(){self.setState({pOff:0});}});
  if(!items)return base;
  if(view==='mois'){var weeks=[];for(var w=0;w<4;w++){var days=[];for(var d=0;d<7;d++){var dt=addDays(mon,w*7+d),ds=iso(dt);
      var its=items.filter(function(it){return it.days?it.days.indexOf(ds)>=0:(it.d0<=ds&&it.d1>=ds);}).sort(function(x,y){return(x.h||'99').localeCompare(y.h||'99');});
      days.push({n:dt.getDate()+(dt.getDate()===1||d===0?' '+MOIS[dt.getMonth()].slice(0,4)+'.':''),bg:ds===today?'var(--color-accent-100)':(d>4?'rgba(0,0,0,.03)':'transparent'),fw:ds===today?700:400,
        items:its.slice(0,6).map(function(it){return{txt:(it.h?it.h+' ':'')+it.t,who:it.emps.map(ini).join(' '),bd:it.emps.length?techCol(it.emps[0]):'var(--color-divider)',op:it.done?0.5:1,open:open(it),tip:it.t+' — '+(it.emps.map(function(e){return nm[e]||e;}).join(', ')||'non assigné')};}),more:its.length>6?'+ '+(its.length-6)+' autre(s)':''});}
    weeks.push({days:days});}
    return Object.assign(base,{p2Weeks:weeks,p2Dows:['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']});}
  // Gantt : une ligne par chantier (client / site), une barre par travail, 8 semaines
  var groups={},order=[],tot=nW*7;items.forEach(function(it){if(hide&&it.done)return;var g=groups[it.grp];if(!g){g=groups[it.grp]={label:it.grp,bars:[],late:false,active:false};order.push(it.grp);}
    var s=Math.max(0,(new Date(it.d0+'T12:00:00')-mon)/864e5),e=Math.min(tot-1,(new Date(it.d1+'T12:00:00')-mon)/864e5);if(it.kind==='wo'&&!it.done&&it.d1<today)g.late=true;if(it.d0<=today&&it.d1>=today&&!it.done)g.active=true;
    g.bars.push({left:(s/tot*100).toFixed(2),width:Math.max((e-s+1)/tot*100,1.2).toFixed(2),lbl:(it.h?it.h+' ':'')+(it.lbl||it.t),who:it.emps.map(ini).join(' '),bg:it.done?'#9aa5b1':(it.urg?'#c0392b':(it.emps.length?techCol(it.emps[0]):'#5b6b7b')),open:open(it),tip:it.d0+(it.d1!==it.d0?' → '+it.d1:'')+' · '+it.t+' — '+(it.emps.map(function(e){return nm[e]||e;}).join(', ')||'non assigné')});});
  order.sort(function(x,y){return groups[x].label.localeCompare(groups[y].label,'fr');});
  var wks=[];for(var i=0;i<nW;i++){var wd=addDays(mon,i*7);wks.push({l:'S'+isoWeek(wd),r:wd.getDate()+' '+MOIS[wd.getMonth()].slice(0,4)+'.',bg:iso(wd)<=today&&today<=iso(addDays(wd,6))?'var(--color-accent-100)':'transparent'});}
  var rows=order.map(function(k){var g=groups[k];return{label:g.label,etat:g.late?'En retard':(g.active?'En cours':'À venir'),etatBg:g.late?'#c0392b':(g.active?'#16a085':'#1f6fb2'),bars:g.bars,h:Math.max(1,g.bars.length)*26+14};});
  return Object.assign(base,{gWeeks:wks,gRows:rows,gNone:!rows.length,gHide:hide,onGHide:function(e){self.setState({gHideDone:e.target.checked});},gPrint:function(){self.printGantt(a,b,wks,rows);}});};
function isoWeek(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);var y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/864e5+1)/7);}
Comp.prototype.printGantt=function(a,b,wks,rows){var E=escH,h=daPrint('Diagramme des travaux',fdate(a)+' au '+fdate(b),'A3 landscape')+'<style>.g{display:grid;grid-template-columns:220px 1fr;border-top:2px solid #1B4F8C}.h div{color:#1B4F8C;font:700 13px "Barlow Condensed","Arial Narrow",Arial,sans-serif}.h{display:grid;grid-template-columns:repeat('+wks.length+',1fr)}.h div{border-left:1px solid #bbb;text-align:center;padding:3px 0;font-weight:700}.r{display:contents}.l{border-bottom:1px solid #ccc;padding:5px 6px;font-weight:700}.t{position:relative;border-bottom:1px solid #ccc;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/'+wks.length+' - 1px),#ddd calc(100%/'+wks.length+' - 1px) calc(100%/'+wks.length+'))}.b{position:absolute;height:20px;color:#fff;font-size:10px;line-height:20px;padding:0 4px;overflow:hidden;white-space:nowrap;border-radius:3px;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>'
  +'<div class="g"><div class="l">Chantier</div><div class="h">'+wks.map(function(w){return'<div'+(w.bg!=='transparent'?' style="background:#e8f2fb"':'')+'>'+E(w.l)+'<br>'+E(w.r)+'</div>';}).join('')+'</div>';
  rows.forEach(function(r){h+='<div class="l">'+E(r.label)+'<br><span style="font-weight:400">'+E(r.etat)+'</span></div><div class="t" style="height:'+r.h+'px">'+r.bars.map(function(x,i){return'<div class="b" style="left:'+x.left+'%;width:'+x.width+'%;top:'+(6+i*26)+'px;background:'+x.bg+'">'+E(x.lbl)+(x.who?' · '+E(x.who):'')+'</div>';}).join('')+'</div>';});
  this.ouvrirImpression(h+'</div>'+daPied());};

/* ═════════════ LIEN CALENDRIER OUTLOOK / GMAIL (même table et même service que SA Platform : tech_calendar_connections + planning-ics) ═════════════ */
var ICS_ENDPOINT=SB+'/functions/v1/planning-ics';
function icsToken(){var a=new Uint8Array(24);(window.crypto||window.msCrypto).getRandomValues(a);return Array.prototype.map.call(a,function(x){return('0'+x.toString(16)).slice(-2);}).join('');}
Comp.prototype.loadCal=function(emp){var self=this;this.cal=this.cal||{};if(this.cal[emp]!==undefined)return;this.cal[emp]=null;
  get('tech_calendar_connections?emp=eq.'+encodeURIComponent(emp)+'&provider=eq.ics&select=id,emp,ics_token,statut,updated_at').then(function(r){self.cal[emp]=r[0]||false;self.update();}).catch(function(e){self.cal[emp]=false;self.flash('Calendrier : '+netMsg(e));});};
Comp.prototype.calGenerate=function(emp){var self=this,c=this.cal&&this.cal[emp],now=nowIso(),row={id:c&&c.id||pmmId(),emp:emp,provider:'ics',ics_token:icsToken(),statut:'actif',updated_at:now};if(!c)row.created_at=now;
  rest('POST','tech_calendar_connections?on_conflict=id',[row],'resolution=merge-duplicates,return=representation').then(function(r){self.cal[emp]=r[0]||row;auditT(self,c?'MODIFICATION':'CREATION','tech_calendar_connections',emp,{action:'lien_calendrier'});self.flash(c?'Nouveau lien créé — l’ancien ne fonctionne plus':'Lien calendrier créé');self.update();})
    .catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.calRevoke=function(emp){var self=this,c=this.cal&&this.cal[emp];if(!c)return;
  rest('PATCH','tech_calendar_connections?id=eq.'+encodeURIComponent(c.id),{statut:'revoque',updated_at:nowIso()}).then(function(){c.statut='revoque';auditT(self,'MODIFICATION','tech_calendar_connections',emp,{action:'revocation'});self.flash('Lien révoqué — le calendrier de l’employé cesse de se mettre à jour');self.update();})
    .catch(function(e){self.flash('Échec : '+netMsg(e));});};
Comp.prototype.calVals=function(){var self=this,e=this.state.ce;if(!e||e.isNew||!e.id)return{calShow:false};var emp=e.id;this.loadCal(emp);var c=this.cal&&this.cal[emp],on=!!(c&&c.statut==='actif');
  var link=on?ICS_ENDPOINT+'?token='+encodeURIComponent(c.ics_token):'',copy=function(t){return function(){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){self.flash('Lien copié');}).catch(function(){self.flash('Copie impossible — sélectionnez le lien');});};};
  return{calShow:true,calLoading:c===null,calOn:on,calOff:c!==null&&!on,calWebcal:link.replace(/^https:/,'webcal:'),calHttps:link,calCopyW:copy(link.replace(/^https:/,'webcal:')),calCopyH:copy(link),
    calGen:function(){self.calGenerate(emp);},calGenLbl:on?'Générer un nouveau lien':(c&&c.statut==='revoque'?'Réactiver avec un nouveau lien':'Créer le lien calendrier'),calRevoke:function(){self.calRevoke(emp);},
    calMail:function(){var u=(self.D.comptes.filter(function(x){return x.id===emp;})[0]||{});mailto(u.email||'','Ton planning Soucy Aquatik dans ton calendrier','Bonjour '+(e.prenom||'')+',\n\nPour voir ton planning (tâches, bons de travail, créneaux) dans ton calendrier :\n\nOutlook : Calendrier → Ajouter un calendrier → S’abonner à partir du web → colle ce lien :\n'+link.replace(/^https:/,'webcal:')+'\n\nGmail : Autres agendas (+) → À partir de l’URL → colle ce lien :\n'+link+'\n\nMise à jour automatique environ toutes les 30 minutes.\n\nMerci.');}};};

/* ═════════════ LIEN D'INSTALLATION DE SA-TERRAIN (2026-12-10) ═════════════
   À chaque installation ou réinstallation, le bureau donne à l'employé le lien de l'app terrain : code QR à scanner
   sur l'écran, lien à copier, texto, courriel ou partage, avec son identifiant (jamais le mot de passe) et les étapes
   iPhone / Android. Ouvrir l'app par ce lien règle aussi une ancienne copie restée figée sur le téléphone.
   Lien et message réglables par l'équipe (Comptes › Lien d'installation) : ligne affichage_regles
   « admin|reglage:installation », masques = {url, message}. Aucune migration. */
var INST_REG_ID='admin|reglage:installation',INST_URL='https://sa-platform.pages.dev/terrain';
var INST_MSG='Bonjour {prenom},\n\nVoici le lien de l’app des techniciens Soucy Aquatik (sa-terrain) :\n{lien}\n\nTon identifiant : {identifiant}\n\n'
  +'Sur iPhone : ouvre le lien dans Safari, touche Partager (le carré avec une flèche), puis « Sur l’écran d’accueil » et Ajouter.\n'
  +'Sur Android : ouvre le lien dans Chrome, touche le menu ⋮, puis « Ajouter à l’écran d’accueil ».\n\n'
  +'Ouvre ensuite toujours l’app avec cette icône. Si elle reste figée ou vide, supprime l’icône et recommence avec ce lien.';
function instUrlOk(u){return/^https?:\/\/[^\s]+\.[^\s]+$/i.test(String(u||'').trim());}
function instTexte(tpl,o){return String(tpl||'').replace(/\{(prenom|nom|identifiant|lien)\}/g,function(_,k){return o[k]==null?'':String(o[k]);}).replace(/^Bonjour ,/,'Bonjour,');}
function ouvrirUri(u){if(window.__openMail)return window.__openMail(u);if(window.SAGarde)SAGarde.ignorer();try{window.location.href=u;}catch(e){window.open(u,'_blank');}}
Comp.prototype.instReg=function(){var r=(this.affRows?this.affRows():[]).filter(function(x){return x.id===INST_REG_ID;})[0],m=(r&&r.masques)||{};
  return{url:instUrlOk(m.url)?String(m.url).trim():INST_URL,message:String(m.message||'').trim()?String(m.message):INST_MSG,perso:!!(m.url||m.message),
    quand:r&&r.updated_at?'Modifié le '+fdate(String(r.updated_at).slice(0,10))+(r.updated_by?' par '+r.updated_by:''):''};};
Comp.prototype.setInstReg=function(m){var self=this;if(this._instBusy)return Promise.resolve(false);
  var row={id:INST_REG_ID,app:'admin',cible:'reglage:installation',masques:m,updated_by:this.user.id,updated_at:new Date().toISOString()};this._instBusy=true;this.update();
  return rest('POST','affichage_regles',row,'resolution=merge-duplicates,return=minimal').then(function(){self._instBusy=false;
    self.affSet(self.affRows().filter(function(r){return r.id!==INST_REG_ID;}).concat([row]));auditT(self,'MODIFICATION','affichage_regles',INST_REG_ID,m);return true;})
  .catch(function(e){self._instBusy=false;self.update();self.flash('Échec — rien n’a été modifié : '+netMsg(e));return false;});};
Comp.prototype.instQr=function(u){if(!this._instQr||this._instQr.u!==u){var d='';try{d=qrData(u);}catch(e){}this._instQr={u:u,d:d};}return this._instQr.d;};
/* Actions pour un employé (c = {id, prenom, nom, tel, email}) ou pour tout le monde (c = null) */
Comp.prototype.instActions=function(c){var self=this,R=this.instReg(),lien=R.url;
  var o={prenom:c?String(c.prenom||'').trim():'',nom:c?String(c.nom||'').trim():'',identifiant:c&&c.id?c.id:'(ton identifiant de connexion)',lien:lien},msg=instTexte(R.message,o);
  if(msg.indexOf(lien)<0)msg+='\n\n'+lien; /* le lien est toujours dans le message, même si le gabarit l'a oublié */
  var tel=c?String(c.tel||'').replace(/[^\d+]/g,''):'',email=c&&c.email&&COURRIEL_RE.test(c.email)&&!/@comptes\.soucyaquatik\.local$/i.test(c.email)?String(c.email).trim():'';
  var copy=function(t,ok){return function(){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){self.flash(ok);}).catch(function(){self.flash('Copie impossible — sélectionnez le texte');});};};
  var trace=function(canal){auditT(self,'ENVOI','installation_terrain',c&&c.id?c.id:'equipe',{canal:canal,lien:lien});};
  return{lien:lien,qr:this.instQr(lien),msg:msg,ident:c&&c.id?c.id:'',
    copyLien:copy(lien,'Lien copié'),copyMsg:copy(msg,'Message copié — collez-le dans un texto ou un courriel'),
    sms:function(){trace('texto');ouvrirUri('sms:'+tel+'?&body='+encodeURIComponent(msg));if(!tel)self.flash('Aucun téléphone au compte — choisissez le destinataire dans Messages');},
    mail:function(){trace('courriel');mailto(email,'Installer l’app sa-terrain sur ton téléphone',msg);if(!email)self.flash('Aucun courriel au compte — ajoutez le destinataire');},
    canShare:!!navigator.share,share:function(){if(!navigator.share)return;trace('partage');navigator.share({title:'App sa-terrain — Soucy Aquatik',text:msg}).catch(function(){});},
    telTxt:tel?'Texto au '+String(c.tel).trim():'Texto',mailTxt:email?'Courriel à '+email:'Courriel'};};
/* Bloc « Installer sa-terrain » dans la fiche d'un compte */
Comp.prototype.instFicheVals=function(){var e=this.state.ce;if(!e||e.isNew||!e.id)return{instShow:false};
  var a=this.instActions({id:e.id,prenom:e.prenom,nom:e.nom,tel:e.tel,email:e.email});
  return{instShow:true,instQr:a.qr,instLien:a.lien,instIdent:e.id,instCopy:a.copyLien,instCopyMsg:a.copyMsg,instSms:a.sms,instMail:a.mail,instSmsLbl:a.telTxt,instMailLbl:a.mailTxt,instCanShare:a.canShare,instShare:a.share};};
/* Fenêtre « Lien d'installation » (Comptes) : QR pour tous + réglages du lien et du message */
Comp.prototype.openInst=function(){var R=this.instReg();this.setState({inst:{url:R.url,message:R.message,arm:false}});};
Comp.prototype.instSet=function(k,v){var o={};o[k]=v;this.setState({inst:Object.assign({},this.state.inst,o,{arm:false})});};
Comp.prototype.saveInst=function(){var self=this,f=this.state.inst;if(!f)return;if(!estAdmin(this.user.role)){this.flash('Réservé aux administrateurs');return;}
  var u=String(f.url||'').trim(),m=String(f.message||'');if(!instUrlOk(u)){this.flash('Lien invalide : il doit commencer par https://');return;}
  if(!m.trim()){this.flash('Le message ne peut pas être vide');return;}
  if(m.indexOf('{lien}')<0&&m.indexOf(u)<0){this.flash('Ajoutez {lien} dans le message, là où le lien doit apparaître');return;}
  this.setInstReg({url:u,message:m}).then(function(ok){if(ok){self.setState({inst:Object.assign({},self.state.inst,{url:u,message:m})});self.flash('Lien d’installation enregistré — pour toute l’équipe');}});};
Comp.prototype.resetInst=function(){var self=this,f=this.state.inst;if(!f)return;if(!f.arm){this.setState({inst:Object.assign({},f,{arm:true})});return;}
  this.setInstReg({}).then(function(ok){if(ok){self.setState({inst:{url:INST_URL,message:INST_MSG,arm:false}});self.flash('Lien et message d’origine rétablis');}});};
Comp.prototype.instVals=function(){var self=this,f=this.state.inst;if(!f)return{instOpen:false};var R=this.instReg(),a=this.instActions(null),adm=estAdmin(this.user.role);
  var modif=String(f.url).trim()!==R.url||f.message!==R.message;
  return{instOpen:true,instClose:function(){self.setState({inst:null});},instCloseBg:function(ev){if(ev.target===ev.currentTarget)self.setState({inst:null});},
    instGQr:a.qr,instGLien:a.lien,instGCopy:a.copyLien,instGCopyMsg:a.copyMsg,instGMail:a.mail,instGCanShare:a.canShare,instGShare:a.share,
    instAdm:adm,instLecture:!adm,instUrl:f.url,onInstUrl:function(ev){self.instSet('url',ev.target.value);},instMsg:f.message,onInstMsg:function(ev){self.instSet('message',ev.target.value);},
    instSave:function(){self.saveInst();},instSaveLbl:this._instBusy?'Enregistrement…':(modif?'Enregistrer':'Enregistré'),
    instPerso:R.perso&&adm,instReset:function(){self.resetInst();},instResetLbl:f.arm?'Confirmer : revenir au lien d’origine':'Revenir au lien et au message d’origine',instQuand:R.quand};};
/* Tournée PRÉVUE d'une journée : arrêts (bons de travail, créneaux, tâches) de chaque technicien, dans l'ordre des heures,
   placés sur la position du site (fiche ou punchs précis). Comme renderRouteMap de SA Platform. */
Comp.prototype.plannedRoutes=function(day){var self=this,D=this.D,mon=iso(mondayOf(new Date(day+'T12:00:00'))),PL=this.pl[mon];
  if(!PL){if(!this._pl[mon]){this._pl[mon]=1;this.loadPlan(mondayOf(new Date(day+'T12:00:00'))).then(function(){self._mapDirty=true;self.update();});}return null;}
  var G=this.carteGeo(),pos={};G.sites.forEach(function(s){pos[norm(s.nom)]=s;});var byNom=function(n){return pos[norm(n)]||null;};
  var techs=D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';});
  return techs.map(function(c,i){var has=function(v){return splitIds(v).indexOf(c.id)>=0;},st=[];
    PL.wo.forEach(function(w){if(w.date===day&&has(w.assigne))st.push({h:w.heure_debut||'',o:w.ordre,fin:w.heure_fin||'',nom:w.client,kind:'wo',id:w.id});});
    PL.plan.forEach(function(p){if(p.date===day&&has(p.emp))st.push({h:p.heure||'',o:p.ordre,fin:p.heure_fin||'',nom:p.client,kind:'plan',id:p.id});});
    PL.pt.forEach(function(t){var w=self.woDe(t);if(w){if(t.date_debut<=day&&t.date_fin>=day&&day!==w.date&&has(t.emp))st.push({h:t.heure_debut||'',o:t.ordre,fin:t.heure_fin||'',nom:w.client,kind:'wo',id:w.id});return;}
      if(t.date_debut<=day&&t.date_fin>=day&&has(t.emp))st.push({h:t.heure_debut||'',o:t.ordre,fin:t.heure_fin||'',nom:t.site_nom||t.titre,kind:'pt',id:t.id});});
    st.sort(parOrdre);
    st.forEach(function(s){var p=byNom(s.nom);s.lat=p?p.lat:null;s.lng=p?p.lng:null;});
    return{id:c.id,nom:(c.prenom+' '+c.nom).trim(),col:TECH_COL[i%TECH_COL.length],stops:st};}).filter(function(r){return r.stops.length;});};

/* ═════════════ SÉRIES RÉCURRENTES : tâches planning (recurrence.serie) et dossiers de bons de travail (groupe_id) ═════════════
   (Les « tâches récurrentes » de SA Platform ne sont gardées que sur l'appareil qui les crée — jamais au serveur ;
    les séries partagées par toute l'équipe sont celles-ci.) */
Comp.prototype.loadSeries=function(force){var self=this;if(!force&&this.series!==undefined)return;this.series=null;var from=iso(addDays(new Date(),-60));
  soft('planning_tasks?select=id,titre,emp,site_nom,date_debut,date_fin,heure_debut,statut,recurrence&recurrence=not.is.null&date_fin=gte.'+from+'&order=date_debut.asc',[]).then(function(r){self.series=r;self.update();});};
Comp.prototype.seriesList=function(){var self=this,D=this.D,td=iso(new Date()),nm=this.names(),g={};
  (Array.isArray(this.series)?this.series:[]).forEach(function(t){var k='pt:'+t.recurrence.serie;var s=g[k]=g[k]||{kind:'pt',serie:t.recurrence.serie,titre:t.titre||t.site_nom||'Tâche',rec:t.recurrence,items:[]};s.items.push({d:t.date_debut,h:t.heure_debut||'',emp:t.emp,done:t.statut==='termine'});});
  D.wo.forEach(function(w){if(!w.groupe_id)return;var k='wo:'+w.groupe_id;var s=g[k]=g[k]||{kind:'wo',serie:w.groupe_id,titre:w.client||'Bon de travail',items:[]};s.items.push({d:w.date,h:'',emp:w.assigne,done:woDone(w.status)});});
  return Object.keys(g).map(function(k){var s=g[k],it=s.items.sort(function(a,b){return String(a.d).localeCompare(String(b.d));}),fut=it.filter(function(x){return x.d>=td&&!x.done;});
    var emps={};it.forEach(function(x){splitIds(x.emp).forEach(function(e){emps[e]=1;});});var dows={};it.forEach(function(x){dows[(new Date(x.d+'T12:00:00').getDay()+6)%7]=1;});
    var freq=s.rec&&s.rec.freq?({hebdo:'chaque semaine',quot:'chaque jour',ouvr:'jours ouvrables',mensuel:'chaque mois'}[s.rec.freq]||s.rec.freq):'';
    return Object.assign(s,{n:it.length,fut:fut.length,next:fut[0]?fut[0].d:'',last:it[it.length-1].d,first:it[0].d,h:(fut[0]||it[0]).h,emps:Object.keys(emps),regle:(freq?freq+' · ':'')+Object.keys(dows).sort().map(function(i){return DJ[i];}).join(', ')});})
    .filter(function(s){return s.n>1;}).sort(function(a,b){return(a.fut?0:1)-(b.fut?0:1)||String(a.next||a.last).localeCompare(String(b.next||b.last));});};
Comp.prototype.serieFilt=function(s,from){return s.kind==='wo'?'workorders?groupe_id=eq.'+encodeURIComponent(s.serie)+'&status=eq.ouvert&date=gte.'+from:'planning_tasks?recurrence->>serie=eq.'+encodeURIComponent(s.serie)+'&statut=eq.assigne&date_debut=gte.'+from;};
Comp.prototype.serieSave=function(){var self=this,e=this.state.sr;if(!e||e.busy)return;var s=e.s,from=e.from||iso(new Date());
  var body=s.kind==='wo'?{assigne:e.emps.join(', '),updated_at:nowIso()}:{titre:String(e.titre).trim()||s.titre,heure_debut:e.h||'',emp:e.emps.join(', '),emp_nom:e.emps.map(function(x){return self.names()[x]||x;}).join(', '),updated_at:nowIso()};
  if(s.kind==='wo'&&String(e.titre).trim()&&e.titre!==s.titre)body.client=String(e.titre).trim();
  this.setState({sr:Object.assign({},e,{busy:true})});
  rest('PATCH',this.serieFilt(s,from),body).then(function(r){auditT(self,'MODIFICATION',s.kind==='wo'?'workorders':'planning_tasks',s.serie,{action:'serie_modifiee',a_partir_du:from,n:r.length});self.setState({sr:null});self.flash(r.length+' élément(s) à venir modifié(s)');self.loadSeries(true);return self.reloadAll();})
    .catch(function(x){self.setState({sr:Object.assign({},self.state.sr,{busy:false})});self.flash('Échec : '+netMsg(x));});};
Comp.prototype.serieStop=function(){var self=this,e=this.state.sr;if(!e)return;if(!e.confirm){this.setState({sr:Object.assign({},e,{confirm:true})});return;}var s=e.s,from=e.from||iso(new Date());
  rest('DELETE',this.serieFilt(s,from)).then(function(r){auditT(self,'SUPPRESSION',s.kind==='wo'?'workorders':'planning_tasks',s.serie,{action:'serie_arretee',a_partir_du:from,n:r.length});self.setState({sr:null});self.flash('Série arrêtée : '+r.length+' élément(s) supprimé(s) — une copie est conservée');self.loadSeries(true);return self.reloadAll();})
    .catch(function(x){self.flash('Échec : '+netMsg(x));});};
Comp.prototype.seriesVals=function(){var self=this,st=this.state,D=this.D;if(!D||st.mod!=='planning'||st.pView!=='series')return{pIsSeries:false,srOpen:false};this.loadSeries();var nm=this.names(),L=this.series===null?null:this.seriesList();
  var out={pIsSeries:true,srLoading:L===null,srNone:!!L&&!L.length,srRows:(L||[]).map(function(s){return{titre:s.titre,type:s.kind==='wo'?'Bons de travail':'Tâches planning',regle:s.regle,h:s.h||'—',qui:s.emps.map(function(e){return nm[e]||e;}).join(', ')||'non assigné',
    etat:s.fut?s.fut+' à venir · prochaine le '+fdate(s.next):'Terminée (dernière le '+fdate(s.last)+')',op:s.fut?1:0.55,canEdit:s.fut>0,edit:function(){self.setState({sr:{s:s,titre:s.titre,h:s.h,emps:s.emps.slice(),from:iso(new Date()),confirm:false,busy:false}});}};})};
  var e=st.sr;out.srOpen=!!e;if(!e)return out;var set=function(k){return function(ev){var o={};o[k]=ev.target.value;self.setState({sr:Object.assign({},self.state.sr,o,{confirm:false})});};};
  return Object.assign(out,{srTitle:'Série — '+e.s.titre,srIsPt:e.s.kind==='pt',srT:e.titre,onSrT:set('titre'),srH:e.h,onSrH:set('h'),srFrom:e.from,onSrFrom:set('from'),
    srEmps:D.comptes.filter(function(c){return estAssignable(c)&&(D.statut[c.id]!=='inactif'||e.emps.indexOf(c.id)>=0);}).sort(triPersonne).map(function(c){var on=e.emps.indexOf(c.id)>=0;return{l:nomFonction(c),on:on,box:on?'var(--color-text)':'transparent',go:function(){var a=self.state.sr.emps.slice(),i=a.indexOf(c.id);if(i>=0)a.splice(i,1);else a.push(c.id);self.setState({sr:Object.assign({},self.state.sr,{emps:a,confirm:false})});}};}),
    srSave:function(){self.serieSave();},srSaveLbl:e.busy?'Enregistrement…':'Modifier les éléments à venir',srStop:function(){self.serieStop();},srStopLbl:e.confirm?'Confirmer : supprimer à partir de cette date':'Arrêter la série à partir de cette date',
    srClose:function(){self.setState({sr:null});},srCloseBg:function(ev){if(ev.target===ev.currentTarget)self.setState({sr:null});}});};

/* ═════════════ VUE GLOBALE (le tableau de bord « Vue globale » de SA Platform) ═════════════
   Chiffres clés, charge de chaque technicien sur 4 semaines, alertes, travaux des 7 prochains jours,
   et la file « terminé par l'équipe → à valider » (bons de travail, créneaux, tâches planning). */
var ABS_RE=/vacance|absen|maladie|cong/i;
Comp.prototype.loadGlob=function(force){var self=this;if(!force&&this.glob!==undefined)return;this.glob=null;var mon=mondayOf(new Date()),a=iso(mon),b=iso(addDays(mon,27));
  Promise.all([soft('workorders?select=id,client,site,type,priorite,status,date,assigne,assignes,descr,termine,termine_by,termine_at,valide,updated_at&order=date.asc',[]),
    soft('plan?select=id,client,addr,date,heure,emp,emps,descr,status,termine,termine_by,termine_at,valide,updated_at&date=gte.'+iso(addDays(new Date(),-90)),[]),
    soft('planning_tasks?select=id,titre,emp,site_nom,date_debut,date_fin,heure_debut,statut,termine,termine_by,termine_at,valide,updated_at&date_fin=gte.'+iso(addDays(new Date(),-90)),[])])
    .then(function(r){self.glob={wo:r[0],plan:r[1],pt:r[2],a:a,b:b};self.update();});};
/* Les employés d'un élément, en identifiants : SA Platform range des NOMS dans assigne/emp et les identifiants dans assignes/emps. */
Comp.prototype.globIds=function(arr,str){var nm=this.names(),by={};Object.keys(nm).forEach(function(k){by[norm(nm[k])]=k;});
  return idList(arr,str).map(function(x){return nm[x]?x:(by[norm(x)]||x);});};
Comp.prototype.globData=function(){var self=this,D=this.D,G=this.glob,today=iso(new Date()),mon=mondayOf(new Date()),nm=this.names();
  var wos=G.wo,open=wos.filter(function(w){return!woDone(w.status)&&w.status!=='annule';}),late=open.filter(function(w){return w.date&&self.woFin(w)<today;});
  var pts=G.pt.filter(function(t){return t.statut!=='annule';}),actives=pts.filter(function(t){return t.date_debut<=today&&t.date_fin>=today;});
  var abs=actives.filter(function(t){return ABS_RE.test(t.titre||'');});
  var q=[];
  wos.forEach(function(w){if(w.termine&&!w.valide)q.push({kind:'wo',table:'workorders',id:w.id,u:w.updated_at,quoi:'Bon de travail',nom:w.client||'Bon de travail',d:w.date,qui:w.termine_by,at:w.termine_at,txt:w.descr||''});});
  G.plan.forEach(function(p){if(p.termine&&!p.valide)q.push({kind:'plan',table:'plan',id:p.id,u:p.updated_at,quoi:'Créneau',nom:p.client||'Créneau',d:p.date,qui:p.termine_by,at:p.termine_at,txt:p.descr||''});});
  G.pt.forEach(function(t){if(t.termine&&!t.valide)q.push({kind:'pt',table:'planning_tasks',id:t.id,u:t.updated_at,quoi:'Tâche planning',nom:t.titre||t.site_nom||'Tâche',d:t.date_debut,qui:t.termine_by,at:t.termine_at,txt:t.site_nom&&t.titre?t.site_nom:''});});
  q.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''));});
  var techs=D.comptes.filter(function(c){return (estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&D.statut[c.id]!=='inactif';}).sort(triPersonne);
  var busy=function(id,day){return pts.some(function(t){return t.date_debut<=day&&t.date_fin>=day&&!ABS_RE.test(t.titre||'')&&self.globIds(null,t.emp).indexOf(id)>=0;})
      ||open.some(function(w){return w.date===day&&self.globIds(w.assignes,w.assigne).indexOf(id)>=0;})
      ||G.plan.some(function(p){return p.date===day&&self.globIds(p.emps,p.emp).indexOf(id)>=0;});},
    away=function(id,day){return pts.some(function(t){return t.date_debut<=day&&t.date_fin>=day&&ABS_RE.test(t.titre||'')&&self.globIds(null,t.emp).indexOf(id)>=0;});};
  var weeks=[0,1,2,3].map(function(w){var m=addDays(mon,7*w);return{m:m,lbl:'Sem. '+isoWeek(m)+' · '+m.getDate()+' '+MOIS[m.getMonth()].slice(0,4)+'.'};});
  var charge=techs.map(function(c){var cells=weeks.map(function(w){var occ=0,ab=0;for(var d=0;d<5;d++){var day=iso(addDays(w.m,d));if(away(c.id,day))ab++;else if(busy(c.id,day))occ++;}
      var dispo=5-ab;return{pct:dispo?Math.round(occ/dispo*100):0,ab:ab,occ:occ};});
    return{id:c.id,nom:(c.prenom+' '+c.nom).trim(),cells:cells,abs:abs.some(function(t){return self.globIds(null,t.emp).indexOf(c.id)>=0;})};})
    .sort(function(a,b){return b.cells[0].pct-a.cells[0].pct||a.nom.localeCompare(b.nom,'fr');});
  var pend=0;(D.ft||[]).forEach(function(r){(r.days||[]).forEach(function(d){((d&&d.tasks)||[]).forEach(function(t){if(t.pendingValidation)pend++;});});});
  var al=[];
  late.slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date));}).slice(0,5).forEach(function(w){var j=Math.round((new Date(today+'T12:00:00')-new Date(w.date+'T12:00:00'))/86400000);
    al.push({lvl:'Retard',t:(w.client||'Client')+' — bon de travail en retard',s:'Prévu le '+fdate(w.date)+', '+j+' jour'+(j>1?'s':'')+' de retard',go:'planning'});});
  if(late.length>5)al.push({lvl:'Retard',t:(late.length-5)+' autre(s) bon(s) de travail en retard',s:'Voir le Planning équipe',go:'planning'});
  charge.filter(function(c){return c.cells[0].pct>=90&&c.cells[0].ab<5;}).forEach(function(c){al.push({lvl:'Charge',t:c.nom+' — charge élevée',s:c.cells[0].pct+' % cette semaine',go:'planning'});});
  if(q.length)al.push({lvl:'À valider',t:q.length+' élément(s) terminé(s) à valider',s:'Bons de travail, créneaux et tâches marqués terminés par l’équipe — voir plus bas',go:null});
  if(pend)al.push({lvl:'Temps',t:pend+' punch(s) à valider',s:'Feuilles de temps — onglet « À valider »',go:'temps'});
  var urg=(D.dem||[]).filter(function(d){return demOuverte(d)&&(d.type==='Urgence'||d.type==='Déblocage');}).length;if(urg)al.push({lvl:'Urgence',t:urg+' demande(s) urgente(s) non traitée(s)',s:'Demandes du terrain',go:'monitoring'});
  var low=(D.inv||[]).filter(function(i){return i.seuil!=null&&i.seuil!==''&&Number(i.qte)<Number(i.seuil);});if(low.length)al.push({lvl:'Stock',t:low.length+' produit(s) sous le seuil',s:low.slice(0,3).map(function(i){return i.nom;}).join(', '),go:'stock'});
  var end=iso(addDays(new Date(),7)),nx=[],who=function(ids){return ids.map(function(x){return nm[x]||x;}).join(', ')||'non assigné';};
  pts.forEach(function(t){if(t.date_debut>=today&&t.date_debut<=end&&!ABS_RE.test(t.titre||''))nx.push({d:t.date_debut,h:t.heure_debut||'',quoi:'Tâche planning',nom:t.titre||t.site_nom||'Tâche',sub:t.site_nom&&t.site_nom!==t.titre?t.site_nom:'',qui:who(self.globIds(null,t.emp))});});
  open.forEach(function(w){if(w.date>=today&&w.date<=end)nx.push({d:w.date,h:'',quoi:'Bon de travail'+(w.priorite==='urgent'?' · urgent':''),nom:w.client||'Bon de travail',sub:w.descr||'',qui:who(self.globIds(w.assignes,w.assigne))});});
  G.plan.forEach(function(p){if(p.date>=today&&p.date<=end&&p.status!=='termine')nx.push({d:p.date,h:p.heure||'',quoi:'Créneau',nom:p.client||'Créneau',sub:p.descr||'',qui:who(self.globIds(p.emps,p.emp))});});
  nx.sort(function(a,b){return(a.d+(a.h||'99')).localeCompare(b.d+(b.h||'99'));});
  return{open:open,late:late,actives:actives,abs:abs,q:q,charge:charge,weeks:weeks,al:al,nx:nx,jobs:actives.filter(function(t){return!ABS_RE.test(t.titre||'');}).length+open.filter(function(w){return w.status==='en_cours';}).length};};
/* Valider : écriture conditionnelle (updated_at) — si l'employé a modifié l'élément entre-temps, rien n'est écrasé. */
Comp.prototype.globValider=function(it){var self=this,now=nowIso();if(this._gv)return;this._gv=true;
  var path=it.table+'?id=eq.'+encodeURIComponent(it.id)+'&updated_at='+(it.u?'eq.'+encodeURIComponent(it.u):'is.null');
  rest('PATCH',path,{valide:true,valide_by:this.user.id,valide_at:now,updated_at:now}).then(function(r){self._gv=false;
    if(!r.length){self.flash('Cet élément vient d’être modifié ailleurs — liste rechargée, vérifie et valide à nouveau');self.loadGlob(true);return;}
    auditT(self,'VALIDATION',it.table,it.id,{nom:it.nom,termine_by:it.qui||''});self.flash('Validé : '+it.nom);self.loadGlob(true);})
  .catch(function(x){self._gv=false;self.flash('Échec : '+netMsg(x));});};
Comp.prototype.globVals=function(){var self=this,st=this.state,D=this.D;if(!D||st.mod!=='globale')return{isGlobale:false};this.loadGlob();
  if(!this.glob)return{isGlobale:true,gLoading:true,gReady:false};
  var g=this.globData(),nm=this.names(),cls=function(p,ab){return ab>=5?'var(--color-divider)':p>=85?'var(--color-accent-900)':p>=50?'var(--color-text)':'var(--color-accent-300,#9ab)';};
  return{isGlobale:true,gLoading:false,gReady:true,
    gKpis:[['Jobs actifs aujourd’hui',g.jobs],['Bons de travail ouverts',g.open.length],['En retard',g.late.length],['Absences en cours',g.abs.length],['À valider',g.q.length]].map(function(k){return{l:k[0],v:k[1]};}),
    gWeeks:g.weeks.map(function(w){return{lbl:w.lbl};}),
    gCharge:g.charge.map(function(c){return{nom:c.nom,cells:c.cells.map(function(x){return{txt:x.ab>=5?'Absent':x.pct+' %'+(x.ab?' · abs. '+x.ab+' j':''),w:(x.ab>=5?100:x.pct)+'%',bg:cls(x.pct,x.ab)};})};}),gNoTech:!g.charge.length,
    gAlerts:g.al.length?g.al.map(function(a){return{lvl:a.lvl,t:a.t,s:a.s,hasGo:!!a.go,go:function(){if(a.go)self.go(a.go);}};}):[{lvl:'OK',t:'Aucune alerte',s:'Tout est sous contrôle.',hasGo:false,go:function(){}}],
    gNext:g.nx.slice(0,12).map(function(x){return{d:fdate(x.d)+(x.h?' · '+x.h:''),quoi:x.quoi,nom:x.nom,sub:x.sub,qui:x.qui};}),gNoNext:!g.nx.length,
    gQueue:g.q.map(function(it){return{sub:it.quoi+(it.txt?' · '+it.txt:''),nom:it.nom,d:fdate(it.d),qui:'Terminé par '+(nm[it.qui]||it.qui||'—')+(it.at?' le '+fdate(it.at):''),ok:function(){self.globValider(it);}};}),gNoQueue:!g.q.length,
    gReload:function(){self.loadGlob(true);self.update();}};};

/* ═════════════ COMMUNICATION : infolettre du lundi, informations, lettres et procédures — internes ou externes ═════════════
   Tables communications / communication_lectures. Les communications internes publiées se lisent dans sa-terrain
   (« J'ai lu ») ; une procédure à confirmer doit être relue à chaque nouvelle version. */
var COM_T=[['annonce','Annonce'],['infolettre','Infolettre'],['information','Information'],['lettre','Lettre'],['procedure','Procédure']],COM_L={};COM_T.forEach(function(t){COM_L[t[0]]=t[1];});
var COM_S={brouillon:'Brouillon',publie:'Publiée',archive:'Archivée'};
/* Destinataires d'une communication interne (colonne cibles, jsonb) — null = toute l'équipe ;
   {mode:'groupes',roles:[],depts:[]} = un ou plusieurs rôles / départements ; {mode:'personnes',uids:[]} = des personnes choisies.
   Même règle que sa-terrain (comVise dans src/terrain/app.js). */
var COM_ROLES={technicien:'Techniciens',employe:'Employés',superviseur:'Superviseurs',admin:'Administrateurs',superadmin:'Administrateurs'};
function comVise(c,p){var k=c&&c.cibles;if(!k||typeof k!=='object'||!k.mode||k.mode==='tous')return true;
  if(k.mode==='personnes')return(k.uids||[]).indexOf(p.id)>=0;
  if(k.mode==='groupes')return(k.roles||[]).indexOf(p.role)>=0||(k.depts||[]).indexOf(p.dept)>=0;return true;}
function comCibleMode(f){var k=f&&f.cibles;return k&&typeof k==='object'&&(k.mode==='personnes'||k.mode==='groupes')?k.mode:'tous';}
Comp.prototype.loadComms=function(force){var self=this;if(!force&&this.comms!==undefined)return;this.comms=null;
  Promise.all([soft('communications?select=*&order=created_at.desc',[]),soft('communication_lectures?select=id,comm_id,uid,emp_nom,version,lu_at',[])])
    .then(function(r){self.comms=r[0];self.comLect=r[1];self.update();});};
Comp.prototype.comEquipe=function(com){var D=this.D;return D.comptes.filter(function(c){return D.statut[c.id]!=='inactif'&&(estTravailleur(c.role)||(D.actifsPunch||{})[c.id])&&(!com||comVise(com,c));}).sort(triPersonne);};
/* Résumé lisible des destinataires (liste, impression, colonne destinataires) */
Comp.prototype.comPourTxt=function(f){var m=comCibleMode(f),k=f.cibles||{},nm=this.names();if(m==='tous')return'Toute l’équipe';
  if(m==='personnes')return(k.uids||[]).map(function(u){return nm[u]||u;}).join(', ');
  return(k.roles||[]).map(function(r){return COM_ROLES[r]||r;}).concat(k.depts||[]).join(', ');};
Comp.prototype.comCible=function(op,v){var cm=this.state.cm;if(!cm)return;var f=Object.assign({},cm.f),k=Object.assign({mode:'tous',uids:[],roles:[],depts:[]},f.cibles||{});
  if(op==='mode'){k.mode=v;}else{var l=(k[op]||[]).slice(),i=l.indexOf(v);if(i>=0)l.splice(i,1);else l.push(v);k[op]=l;}
  f.cibles=k.mode==='tous'?null:(k.mode==='personnes'?{mode:'personnes',uids:k.uids||[]}:{mode:'groupes',roles:k.roles||[],depts:k.depts||[]});this.setState({cm:Object.assign({},cm,{f:f})});};
/* Qui a lu (la version en cours, pour une procédure) — et qui ne l'a pas encore fait */
Comp.prototype.comLus=function(c){var v=c.version||1,L=(this.comLect||[]).filter(function(l){return l.comm_id===c.id&&(c.type!=='procedure'||(l.version||1)>=v);}),by={};L.forEach(function(l){by[l.uid]=l;});
  var eq=this.comEquipe(c);return{lus:eq.filter(function(e){return by[e.id];}).map(function(e){return{nom:(e.prenom+' '+e.nom).trim(),at:by[e.id].lu_at};}),manque:eq.filter(function(e){return!by[e.id];}).map(function(e){return(e.prenom+' '+e.nom).trim();}),n:eq.length};};
function comMonday(d){return iso(mondayOf(d||new Date()));}
Comp.prototype.comBlank=function(type){var u=this.user,now=new Date(),mon=comMonday(now);
  var f={id:'com-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:type,portee:type==='lettre'?'externe':'interne',titre:'',resume:'',contenu:'',sections:[],semaine:null,destinataires:type==='lettre'?'':'Toute l’équipe',courriels:'',reference:'',version:1,cibles:null,
    confirmation:type==='procedure',statut:'brouillon',date_pub:iso(now),epingle:false,auteur:u.id,auteur_nom:(u.prenom+' '+u.nom).trim(),created_at:null,updated_at:null};
  if(type==='infolettre'){f.semaine=mon;f.date_pub=mon;f.titre='L’Hebdo terrain · semaine du '+fdate(mon);f.sections=[{titre:'Mot de la semaine',texte:''},{titre:'Retour sur la semaine dernière',texte:''},{titre:'Heures terrain par technicien',texte:''},{titre:'Cette semaine',texte:''},{titre:'Rappel sécurité',texte:''},{titre:'Bons coups',texte:''}];}
  return f;};
Comp.prototype.comNew=function(type){var f=this.comBlank(type);this.setState({cm:{f:f,isNew:true,busy:false,confirm:false}});if(type==='infolettre')this.comFill();};
Comp.prototype.comOpen=function(c){var f=JSON.parse(JSON.stringify(c));f.sections=Array.isArray(f.sections)?f.sections:[];this.setState({cm:{f:f,isNew:false,busy:false,confirm:false,hadCibles:comCibleMode(c)!=='tous',orig:c.contenu+'|'+JSON.stringify(c.sections||[])}});};
Comp.prototype.comSet=function(k,v){var cm=this.state.cm;if(!cm)return;var f=Object.assign({},cm.f);f[k]=v;this.setState({cm:Object.assign({},cm,{f:f})});};
Comp.prototype.comSec=function(i,k,v){var cm=this.state.cm,f=Object.assign({},cm.f),s=f.sections.slice();if(k==='del')s.splice(i,1);else if(k==='up'){if(i>0){var x=s[i-1];s[i-1]=s[i];s[i]=x;}}else if(k==='add')s.push({titre:'',texte:''});else{s[i]=Object.assign({},s[i]);s[i][k]=v;}f.sections=s;this.setState({cm:Object.assign({},cm,{f:f})});};
/* Remplit l'infolettre avec les vrais chiffres : semaine dernière (heures, relevés, sites, bons) et travaux prévus cette semaine */
Comp.prototype.comFill=function(){var self=this,cm=this.state.cm;if(!cm)return;var D=this.D,mon=new Date((cm.f.semaine||comMonday())+'T12:00:00'),p0=iso(addDays(mon,-7)),p1=iso(addDays(mon,-1)),a=iso(mon),b=iso(addDays(mon,6)),nm=this.names();
  var hrs=(D.ftAll||[]).filter(function(r){return r.week===p0;}),tot=hrs.reduce(function(s,r){return s+(Number(r.total_h)||0);},0);
  var rel=D.rel.filter(function(r){return r.date>=p0&&r.date<=p1;}),sites={};rel.forEach(function(r){sites[r.site_id]=1;});var hz=rel.filter(function(r){return r.hors_zone;}).length;
  var wf=D.wo.filter(function(w){return w.date>=p0&&w.date<=p1&&woDone(w.status);}).length;
  var retour='• '+decTxt(tot)+' h travaillées par l’équipe\n• '+rel.length+' relevé(s) sur '+Object.keys(sites).length+' site(s)'+(hz?' — '+hz+' hors des normes, à suivre':'')+'\n• '+wf+' bon(s) de travail terminé(s)';
  var parTech=hrs.filter(function(r){return Number(r.total_h)>0;}).sort(function(x,y){return y.total_h-x.total_h;}).map(function(r){return'• '+(nm[r.uid]||r.uid)+' : '+decTxt(Number(r.total_h))+' h';}).join('\n')||'Aucune heure enregistrée.';
  Promise.all([soft('workorders?select=client,date,assigne,status&date=gte.'+a+'&date=lte.'+b,[]),soft('planning_tasks?select=titre,site_nom,emp,date_debut,date_fin,statut&date_debut=lte.'+b+'&date_fin=gte.'+a,[]),soft('plan?select=client,date,heure,emp,emps&date=gte.'+a+'&date=lte.'+b,[])]).then(function(r){
    var it=[];r[0].forEach(function(w){if(!woDone(w.status))it.push([w.date,w.client,self.globIds(null,w.assigne)]);});
    r[1].forEach(function(t){if(t.statut!=='annule')it.push([t.date_debut<a?a:t.date_debut,(t.titre||t.site_nom)+(t.date_fin>t.date_debut?' (jusqu’au '+fdate(t.date_fin)+')':''),self.globIds(null,t.emp)]);});
    r[2].forEach(function(p){it.push([p.date,p.client+(p.heure?' · '+p.heure:''),self.globIds(p.emps,p.emp)]);});
    it.sort(function(x,y){return String(x[0]).localeCompare(String(y[0]));});
    var cette=it.length?it.slice(0,25).map(function(x){var d=new Date(x[0]+'T12:00:00');return'• '+JS[d.getDay()]+' '+d.getDate()+' — '+x[1]+(x[2].length?' ('+x[2].map(function(e){return nm[e]||e;}).join(', ')+')':'');}).join('\n')+(it.length>25?'\n… et '+(it.length-25)+' autre(s)':''):'Rien de planifié pour l’instant.';
    var cur=self.state.cm;if(!cur)return;var f=Object.assign({},cur.f),auto={'Retour sur la semaine dernière':retour,'Heures terrain par technicien':parTech,'Cette semaine':cette};
    f.sections=f.sections.map(function(s){return auto[s.titre]!=null?{titre:s.titre,texte:auto[s.titre]}:s;});
    Object.keys(auto).forEach(function(k){if(!f.sections.some(function(s){return s.titre===k;}))f.sections.push({titre:k,texte:auto[k]});});
    self.setState({cm:Object.assign({},cur,{f:f})});self.flash('Chiffres de la semaine insérés');});};
Comp.prototype.comText=function(f){var t=(f.resume?f.resume+'\n\n':'');if(f.type==='infolettre')t+=f.sections.filter(function(s){return String(s.texte||'').trim();}).map(function(s){return s.titre.toUpperCase()+'\n'+s.texte;}).join('\n\n');else t+=f.contenu||'';return t.trim();};
/* Enregistrer : nouvelle → POST ; existante → PATCH conditionnel (updated_at) : jamais d'écrasement d'une modification faite ailleurs */
Comp.prototype.comSave=function(statut,opts){var self=this,cm=this.state.cm;if(!cm||cm.busy)return;var f=cm.f,now=nowIso();opts=opts||{};
  if(!String(f.titre).trim()){this.flash('Le titre est requis');return;}
  if(f.type!=='infolettre'&&!String(f.contenu||'').trim()&&statut==='publie'){this.flash('Le contenu est vide');return;}
  var mode=f.portee==='interne'?comCibleMode(f):'tous',k=f.cibles||{};
  if(mode==='personnes'&&!(k.uids||[]).length){this.flash('Choisissez au moins une personne');return;}
  if(mode==='groupes'&&!(k.roles||[]).length&&!(k.depts||[]).length){this.flash('Choisissez au moins un groupe');return;}
  var row={type:f.type,portee:f.portee,titre:String(f.titre).trim(),resume:f.resume||null,contenu:f.contenu||null,sections:f.sections||[],semaine:f.semaine||null,destinataires:f.destinataires||null,courriels:f.courriels||null,reference:f.reference||null,
    version:Number(f.version)||1,confirmation:!!f.confirmation,statut:statut||f.statut,date_pub:f.date_pub||null,epingle:!!f.epingle,updated_at:now};
  /* Ciblage : la colonne cibles n'est envoyée que si elle sert (base pas encore à jour = « Toute l'équipe » fonctionne quand même) */
  if(f.portee==='interne')row.destinataires=this.comPourTxt(mode==='tous'?{cibles:null}:f);
  if(mode!=='tous')row.cibles=f.cibles;else if(cm.hadCibles)row.cibles=null;
  if(opts.bump){row.version=(Number(f.version)||1)+1;}
  this.setState({cm:Object.assign({},cm,{busy:true})});
  var p=cm.isNew?rest('POST','communications',Object.assign({id:f.id,auteur:f.auteur,auteur_nom:f.auteur_nom,created_at:now},row)):rest('PATCH','communications?id=eq.'+encodeURIComponent(f.id)+'&updated_at='+(f.updated_at?'eq.'+encodeURIComponent(f.updated_at):'is.null'),row);
  p.then(function(r){if(!cm.isNew&&!r.length){self.setState({cm:Object.assign({},self.state.cm,{busy:false})});self.flash('Cette communication vient d’être modifiée ailleurs — fermez et rouvrez-la avant d’enregistrer');return;}
    auditT(self,cm.isNew?'CREATION':'MODIFICATION','communications',f.id,{type:f.type,statut:row.statut,version:row.version});
    self.setState({cm:null});self.flash(row.statut==='publie'?(opts.bump?'Nouvelle version '+row.version+' publiée — chaque employé doit la relire':'Communication publiée'):row.statut==='archive'?'Communication archivée':'Brouillon enregistré');self.loadComms(true);})
  .catch(function(x){self.setState({cm:Object.assign({},self.state.cm,{busy:false})});
    if(row.cibles&&/cibles/.test(String((x&&x.message)||x)+' '+netMsg(x))){self.flash('Envoi ciblé pas encore activé : la base doit être mise à jour (migration du 10 décembre). En attendant, choisissez « Toute l’équipe ».');return;}
    self.flash('Échec : '+netMsg(x));});};
Comp.prototype.comDelete=function(){var self=this,cm=this.state.cm;if(!cm)return;if(!cm.confirm){this.setState({cm:Object.assign({},cm,{confirm:true})});return;}
  rest('DELETE','communications?id=eq.'+encodeURIComponent(cm.f.id)).then(function(){auditT(self,'SUPPRESSION','communications',cm.f.id,{titre:cm.f.titre});self.setState({cm:null});self.flash('Supprimé');self.loadComms(true);}).catch(function(x){self.flash('Échec : '+netMsg(x));});};
Comp.prototype.comDup=function(){var cm=this.state.cm;if(!cm)return;var f=JSON.parse(JSON.stringify(cm.f)),b=this.comBlank(f.type);
  Object.assign(f,{id:b.id,statut:'brouillon',version:1,created_at:null,updated_at:null,auteur:b.auteur,auteur_nom:b.auteur_nom,date_pub:b.date_pub,titre:f.titre+' (copie)'});if(f.type==='infolettre'){f.semaine=b.semaine;f.titre=b.titre;}
  this.setState({cm:{f:f,isNew:true,busy:false,confirm:false}});};
Comp.prototype.comPrint=function(){var cm=this.state.cm;if(!cm)return;var f=cm.f,E=escH,nl=function(s){return E(s).replace(/\n/g,'<br>');};
  var h='<!doctype html><meta charset="utf-8"><title>'+E(f.titre)+'</title><style>body{font:14px/1.5 Arial,sans-serif;margin:32px 40px;color:#111}header{display:flex;align-items:center;gap:16px;border-bottom:2px solid #0b4f8a;padding-bottom:10px;margin-bottom:18px}header img{height:56px}'
    +'header div{font-size:12px;color:#444}h1{font-size:22px;margin:0 0 6px}h2{font-size:15px;margin:18px 0 4px;color:#0b4f8a;text-transform:uppercase;letter-spacing:.04em}.m{font-size:12px;color:#444;margin-bottom:14px}.sig{margin-top:40px}</style>'
    +'<header>'+(window.SA_LOGO?'<img src="'+window.SA_LOGO+'" alt="Soucy Aquatik">':'<b>Soucy Aquatik</b>')+'<div>Soucy Aquatik · Département des opérations<br>'+E(COM_L[f.type])+' '+(f.portee==='externe'?'externe':'interne')+'</div></header>';
  if(f.type==='lettre'){h+='<div class="m">'+E(fdateLong(f.date_pub))+'</div>'+(f.destinataires?'<div style="margin-bottom:14px">'+nl(f.destinataires)+'</div>':'')+(f.reference?'<div class="m">Référence : '+E(f.reference)+'</div>':'')+'<p><b>Objet : '+E(f.titre)+'</b></p>';}
  else h+='<h1>'+E(f.titre)+'</h1><div class="m">'+(f.type==='procedure'?'Procédure '+E(f.reference||'')+' · version '+(f.version||1)+' · ':'')+'Publiée le '+E(fdateLong(f.date_pub))+(f.destinataires?' · Pour : '+E(f.destinataires):'')+'</div>';
  if(f.resume)h+='<p><i>'+nl(f.resume)+'</i></p>';
  if(f.type==='infolettre')f.sections.forEach(function(s){if(String(s.texte||'').trim())h+='<h2>'+E(s.titre)+'</h2><div>'+nl(s.texte)+'</div>';});else h+='<div>'+nl(f.contenu||'')+'</div>';
  if(f.type==='lettre')h+='<div class="sig">'+E(f.auteur_nom||'')+'<br>Soucy Aquatik</div>';
  if(f.type==='procedure'&&f.confirmation)h+='<div class="sig">Lu et compris — signature de l’employé : ____________________________ Date : ____________</div>';
  var w=window.open('','_blank');if(!w){this.flash('Fenêtre bloquée — autorisez les fenêtres pour imprimer');return;}w.document.write(h+'<script>(function(){var go=function(){setTimeout(function(){print();},300);},F=document.fonts,im=[].slice.call(document.images).map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});});Promise.race([Promise.all([F?Promise.all([].slice.call(F).map(function(f){return f.load().catch(function(){});})):0].concat(im)),new Promise(function(r){setTimeout(r,4000);})]).then(go,go);})()<\/script>');w.document.close();
  auditT(this,'EXPORT','communications',f.id,{action:'impression'});};
function fdateLong(s){if(!s)return'';var d=new Date(String(s).slice(0,10)+'T12:00:00');return d.getDate()+(d.getDate()===1?'er':'')+' '+MOIS[d.getMonth()]+' '+d.getFullYear();}
Comp.prototype.comMail=function(){var cm=this.state.cm;if(!cm)return;var f=cm.f,D=this.D,to=String(f.courriels||'').trim();
  if(!to&&f.portee==='interne')to=this.comEquipe(f).map(function(c){return c.email;}).filter(Boolean).join(',');
  if(!to)this.flash('Aucune adresse — ajoutez des courriels (le message s’ouvre quand même)');
  var corps=(f.type==='lettre'&&f.destinataires?f.destinataires.split('\n')[0]+',\n\n':'Bonjour,\n\n')+this.comText(f)+'\n\n'+(f.auteur_nom||'')+'\nSoucy Aquatik';
  if(corps.length>1800){corps=corps.slice(0,1700)+'\n\n[… texte complet dans la version imprimée / PDF jointe]';this.flash('Texte long : joignez la version PDF (Imprimer → Enregistrer en PDF)');}
  mailto(to,f.titre,corps);auditT(this,'EXPORT','communications',f.id,{action:'courriel'});};
Comp.prototype.commVals=function(){var self=this,st=this.state,D=this.D;if(!D||st.mod!=='communication')return{isCommunication:false,cmOpen:false};this.loadComms();
  var tab=st.comTab||'tous',stat=st.comStat||'actifs',q=norm(st.comQ||''),all=Array.isArray(this.comms)?this.comms:[],mon=comMonday();
  var rows=all.filter(function(c){return(tab==='tous'||c.type===tab)&&(stat==='archive'?c.statut==='archive':c.statut!=='archive')&&(!q||norm(c.titre+' '+(c.resume||'')+' '+(c.reference||'')+' '+(c.destinataires||'')).indexOf(q)>=0);})
    .sort(function(a,b){return(b.epingle?1:0)-(a.epingle?1:0)||String(b.date_pub||b.created_at||'').localeCompare(String(a.date_pub||a.created_at||''));});
  var hebdo=all.filter(function(c){return c.type==='infolettre'&&c.semaine===mon&&c.statut!=='archive';})[0];
  var out={isCommunication:true,comLoading:this.comms===null,comNone:this.comms!==null&&!rows.length,
    comTabs:[['tous','Toutes']].concat(COM_T).map(function(t){var n=t[0]==='tous'?all.filter(function(c){return c.statut!=='archive';}).length:all.filter(function(c){return c.type===t[0]&&c.statut!=='archive';}).length;return Object.assign({label:t[1]+' ('+n+')',go:function(){self.setState({comTab:t[0]});}},segS(tab===t[0]));}),
    comStats:[['actifs','En cours'],['archive','Archives']].map(function(t){return Object.assign({label:t[1],go:function(){self.setState({comStat:t[0]});}},segS(stat===t[0]));}),
    comQ:st.comQ||'',onComQ:function(e){self.setState({comQ:e.target.value});},
    comHebdo:hebdo?('Infolettre de la semaine du '+fdate(mon)+' : '+(hebdo.statut==='publie'?'publiée':'en brouillon')):'L’infolettre du lundi '+fdate(mon)+' n’est pas encore préparée.',comHebdoBtn:hebdo?'Ouvrir l’infolettre':'Préparer l’infolettre',
    comHebdoGo:function(){if(hebdo)self.comOpen(hebdo);else self.comNew('infolettre');},
    comNewAnnonce:function(){self.comNew('annonce');},comNewInfo:function(){self.comNew('information');},comNewLettre:function(){self.comNew('lettre');},comNewProc:function(){self.comNew('procedure');},comNewNews:function(){self.comNew('infolettre');},
    comRows:rows.map(function(c){var l=c.portee==='interne'&&c.statut==='publie'?self.comLus(c):null;
      return{type:COM_L[c.type]||c.type,titre:(c.epingle?'📌 ':'')+c.titre,sub:[c.reference,c.type==='procedure'?'v'+(c.version||1):'',c.resume].filter(Boolean).join(' · '),portee:c.portee==='externe'?'Externe'+(c.destinataires?' · '+c.destinataires.split('\n')[0]:''):'Interne · '+(comCibleMode(c)==='tous'?'Toute l’équipe':self.comPourTxt(c)),
        statut:COM_S[c.statut]||c.statut,date:fdate(c.date_pub||c.created_at),lu:l?(c.confirmation?'Confirmé ':'Lu ')+l.lus.length+' / '+l.n:'—',open:function(){self.comOpen(c);}};})};
  var cm=st.cm;out.cmOpen=!!cm;
  if(cm){var f=cm.f,set=function(k){return function(e){self.comSet(k,e.target.type==='checkbox'?e.target.checked:e.target.value);};},pub=f.statut==='publie',lus=!cm.isNew&&pub&&f.portee==='interne'?self.comLus(f):null;
    var changed=!cm.isNew&&cm.orig!==(f.contenu+'|'+JSON.stringify(f.sections||[]));
    Object.assign(out,{cmTitle:(cm.isNew?'Nouvelle ':'')+(COM_L[f.type]||'communication').toLowerCase()+(cm.isNew?'':' · '+(COM_S[f.statut]||'')),
      cmTypes:COM_T.map(function(t){return{v:t[0],l:t[1],sel:f.type===t[0]};}),onCmType:set('type'),
      cmPortees:[['interne','Interne (l’équipe)'],['externe','Externe (clients, partenaires)']].map(function(t){return Object.assign({label:t[1],go:function(){self.comSet('portee',t[0]);}},segS(f.portee===t[0]));}),
      cmF:{titre:f.titre,resume:f.resume||'',contenu:f.contenu||'',dest:f.destinataires||'',mails:f.courriels||'',ref:f.reference||'',date:f.date_pub||'',version:'Version '+(f.version||1)},
      onCmTitre:set('titre'),onCmResume:set('resume'),onCmContenu:set('contenu'),onCmDest:set('destinataires'),onCmMails:set('courriels'),onCmRef:set('reference'),onCmDate:set('date_pub'),
      cmIsNews:f.type==='infolettre',cmNotNews:f.type!=='infolettre',cmHasRef:f.type==='procedure'||f.type==='lettre',cmIsProc:f.type==='procedure',cmInterne:f.portee==='interne',
      cmContenuPh:f.type==='lettre'?'Madame, Monsieur,\n\n…':f.type==='procedure'?'1. Objet\n2. Équipement de protection\n3. Étapes\n4. En cas de problème':'Le message à communiquer…',
      cmExterne:f.portee!=='interne',
      cmCibModes:[['tous','Toute l’équipe'],['groupes','Par groupe (rôle, département)'],['personnes','Personnes choisies']].map(function(t){return Object.assign({label:t[1],go:function(){self.comCible('mode',t[0]);}},segS(comCibleMode(f)===t[0]));}),
      cmCibGroupes:f.portee==='interne'&&comCibleMode(f)==='groupes',cmCibPersonnes:f.portee==='interne'&&comCibleMode(f)==='personnes',
      cmCibGrp:(function(){var eq=self.comEquipe(),k=f.cibles||{},roles={},depts={};eq.forEach(function(e){if(e.role)roles[e.role]=1;if(e.dept)depts[e.dept]=1;});
        return Object.keys(roles).sort().map(function(r){return{lbl:COM_ROLES[r]||r,on:(k.roles||[]).indexOf(r)>=0,tog:function(){self.comCible('roles',r);}};})
          .concat(Object.keys(depts).sort().map(function(d){return{lbl:'Département : '+d,on:(k.depts||[]).indexOf(d)>=0,tog:function(){self.comCible('depts',d);}};}));})(),
      cmCibPers:(function(){var k=f.cibles||{},q=norm(st.comCibQ||'');return self.comEquipe().filter(function(e){return!q||norm(e.prenom+' '+e.nom+' '+(e.dept||'')).indexOf(q)>=0;})
        .map(function(e){return{lbl:(e.prenom+' '+e.nom).trim()+(e.dept?' · '+e.dept:''),on:(k.uids||[]).indexOf(e.id)>=0,tog:function(){self.comCible('uids',e.id);}};});})(),
      cmCibQ:st.comCibQ||'',onCmCibQ:function(e){self.setState({comCibQ:e.target.value});},
      cmCibTxt:(function(){if(f.portee!=='interne')return'';var eq=self.comEquipe(f),m=comCibleMode(f);
        return m==='tous'?'Tout le personnel de terrain le verra dans sa-terrain ('+eq.length+' personne'+(eq.length>1?'s':'')+').':
          eq.length?eq.length+' personne'+(eq.length>1?'s':'')+' le verr'+(eq.length>1?'ont':'a')+' dans sa-terrain : '+eq.map(function(e){return(e.prenom+' '+e.nom).trim();}).join(', ')+'.':'Personne n’est encore choisi.';})(),
      cmConf:!!f.confirmation,onCmConf:set('confirmation'),cmEpingle:!!f.epingle,onCmEpingle:set('epingle'),
      cmSecs:f.sections.map(function(s,i){return{titre:s.titre,texte:s.texte,n:i+1,onT:function(e){self.comSec(i,'titre',e.target.value);},onX:function(e){self.comSec(i,'texte',e.target.value);},del:function(){self.comSec(i,'del');},up:function(){self.comSec(i,'up');},notFirst:i>0};}),
      cmAddSec:function(){self.comSec(0,'add');},cmFill:function(){self.comFill();},
      cmHasLus:!!lus,cmLusTxt:lus?(f.confirmation?'Lecture confirmée par ':'Lu par ')+lus.lus.length+' / '+lus.n+(f.type==='procedure'?' (version '+(f.version||1)+')':''):'',
      cmLus:lus?lus.lus.map(function(l){return l.nom+' — '+fdate(l.at);}).join(' · ')||'Personne pour l’instant':'',cmManque:lus&&lus.manque.length?'Pas encore : '+lus.manque.join(', '):'',
      cmSaveLbl:cm.busy?'Enregistrement…':pub?'Enregistrer les modifications':'Enregistrer le brouillon',cmSave:function(){self.comSave(pub?'publie':'brouillon');},
      cmCanPub:!pub,cmPubLbl:f.portee==='interne'?'Publier à l’équipe':'Marquer envoyée',cmPub:function(){self.comSave('publie');},
      cmCanBump:pub&&f.type==='procedure'&&changed,cmBump:function(){self.comSave('publie',{bump:true});},
      cmArchLbl:f.statut==='archive'?'Désarchiver':'Archiver',cmArch:function(){self.comSave(f.statut==='archive'?'brouillon':'archive');},cmCanArch:!cm.isNew,
      cmPrint:function(){self.comPrint();},cmMail:function(){self.comMail();},cmDup:function(){self.comDup();},cmCanDup:!cm.isNew,
      cmCanDel:!cm.isNew,cmDelLbl:cm.confirm?'Confirmer la suppression':'Supprimer',cmDel:function(){self.comDelete();},
      cmClose:function(){self.setState({cm:null});},cmCloseBg:function(e){if(e.target===e.currentTarget)self.setState({cm:null});}});}
  return out;};

/* Valeurs d'écran : Temps (Semaine · À valider · Paie · Cumul) et Stats */
Comp.prototype.tempsVals=function(punchRows){var self=this,st=this.state,D=this.D,mod=st.mod,tMon=addDays(this.paieWeekOf(new Date()),7*st.tOff),wk=iso(tMon),today=iso(new Date());
  if((mod==='temps'||mod==='stats'||st.hj)&&this.ftw[wk]===undefined)this.loadWeekFT(wk);
  var loaded=Array.isArray(this.ftw[wk]),data=loaded?this.weekData(wk):[],tt=st.tempsTab;
  var days=[];for(var i=0;i<7;i++){var d=addDays(tMon,i);days.push({label:DJ[jw(wk,i)]+' '+d.getDate(),bg:iso(d)===today?'var(--color-accent-100)':'transparent'});}
  var rows=data.map(function(e){return{nom:e.nom,total:e.any?fmtH(e.total):'—',reg:e.any?fmtH(e.reg):'—',supp:e.supp>0?'+'+fmtH(e.supp):'—',suppFg:e.supp>0?'var(--color-accent-900)':'var(--color-text)',
    etat:e.enCours?'● en cours':(e.approuvee?'Approuvée':(e.nbAV?e.nbAV+' à valider':'')),canApprove:e.any&&!e.approuvee&&!e.enCours,approve:function(){self.approve(e.id,wk,null);},fiche:function(){self.setState({tempsTab:'employe',eUid:e.id,eDay:null});},
    jours:e.jours.map(function(j,i){return{txt:j.nb?(j.h>0?fmtH(j.h):'')+(j.live?' ●':''):'—',ok:j.ap?'✓':'',bg:j.ap?'var(--color-accent-100)':'transparent',open:function(){self.openDay(e.id,wk,i);}};})};});
  var teamT=data.reduce(function(s,e){return s+e.total;},0),teamS=data.reduce(function(s,e){return s+e.supp;},0);
  // Paie
  var sel=loaded?this.paieSel(wk,data):{},op=st.paieOpen,mode=st.paieMode;
  var paie=data.filter(function(e){return e.any;}).map(function(e){var on=!!sel[e.id],open=!!op[e.id];
    var detail=[];if(open){for(var i=0;i<7;i++){var ps=e.punchs.filter(function(p){return p.di===i;});if(!ps.length)continue;
      var lines=mode==='journal'?ps.map(function(p){return{lieu:p.lieu,odt:p.odt,debut:p.start,fin:p.act?'en cours':p.end,h:p.act?'—':decTxt(p.hrs),note:[p.av?'à valider':'',p.ap?'approuvé':''].filter(Boolean).join(' · ')};})
        :grouperJour(ps).map(function(l){return{lieu:l.lieu,odt:l.odt,debut:l.debut,fin:l.act?'en cours':l.fin,h:decTxt(l.h),note:[l.nb>1?l.nb+' punchs regroupés':'',l.av?'à valider':''].filter(Boolean).join(' · ')};});
      detail.push({jour:DLF[jw(wk,i)]+' '+addDays(tMon,i).getDate(),lines:lines});}}
    return{nom:e.nom,total:decTxt(e.total),reg:decTxt(e.reg),supp:decTxt(e.supp),punchs:e.nbPunchs+(e.nbPunchs>1?' punchs':' punch'),box:on?'var(--color-text)':'transparent',on:on,
      statut:e.enCours?'Punch en cours — semaine pas finie':(e.envoi?'Envoyée à la paie le '+fdate(e.envoi.le):(e.nbAV?e.nbAV+' punch(s) à valider':(e.approuvee?'Approuvée':'Prête'))),
      toggle:function(){var s=Object.assign({},sel);s[e.id]=!on;var o={};o[wk]=s;self.setState({paieSel:Object.assign({},st.paieSel,o)});},
      open:open,chev:open?'down':'right',expand:function(){var o=Object.assign({},op);o[e.id]=!open;self.setState({paieOpen:o});},detail:detail,mail:function(){self.mailEmp(e.id);},mailLbl:'Courriel à '+e.nom.split(' ')[0]+(e.email?' ('+e.email+')':' (aucune adresse)')};});
  var nSel=paie.filter(function(p){return p.on;}).length;
  // Journée d'un employé (dialogue)
  var hj=st.hj,hp=st.hp,hjRows=hj&&Array.isArray(this.ftw[hj.wk])?this.ftw[hj.wk]:null,tasks=this.dayTasks(),nm=this.names();
  var setP=function(k){return function(e){var o={};o[k]=e.target.value;self.setState({hp:Object.assign({},st.hp,o,{confirm:false})});};};
  var hjV={hjOpen:!!hj,hjLoading:!!hj&&!hjRows,hjTitle:hj?(nm[hj.uid]||hj.uid)+' — '+DLF[jw(hj.wk,hj.di)]+' '+fdate(iso(addDays(new Date(hj.wk+'T12:00:00'),hj.di))):'',
    hjTotal:fmtH(tasks.reduce(function(s,t){return s+(t.active||!t.end?0:(Number(t.hrs)||0));},0)),hjCount:tasks.length+' punch'+(tasks.length>1?'s':''),hjEmpty:!!hjRows&&!tasks.length,
    hjTasks:tasks.map(function(t,i){var act=!!(t.active||!t.end);return{lieu:t.lieu||'—',h:(t.start||'?')+' → '+(act?'en cours':(t.end||'?')),dur:act?'en cours':fmtH(Number(t.hrs)||0),
      detail:[t.odt?'ODT '+t.odt:'',t.detail||''].filter(Boolean).join(' · '),tags:[t.pendingValidation?'À valider':'',t.approuve?'Approuvé':'',t.correctedBy?'Corrigé':'',t.ajoutePar?'Ajouté au bureau':''].filter(Boolean).join(' · '),
      edit:function(){self.editPunch(i);},bd:act?'var(--color-accent-700)':'var(--color-text)'};}),
    hjCanApprove:tasks.some(function(t){return!t.approuve&&!(t.active||!t.end);}),hjApprove:function(){self.approve(hj.uid,hj.wk,hj.di);},hjAdd:function(){self.newPunch();},
    hjClose:function(){self.setState({hj:null,hp:null});},hjCloseBg:function(e){if(e.target===e.currentTarget)self.setState({hj:null,hp:null});},
    hpOpen:!!hp,hpNew:!!hp&&hp.i<0,hpTitle:hp?(hp.i<0?'Ajouter un punch':'Corriger le punch'):'',hpLieu:hp?hp.lieu:'',hpStart:hp?hp.start:'',hpEnd:hp?hp.end:'',hpDetail:hp?hp.detail:'',hpOdt:hp?hp.odt:'',hpActive:!!(hp&&hp.active),
    onHpLieu:setP('lieu'),onHpStart:setP('start'),onHpEnd:setP('end'),onHpDetail:setP('detail'),onHpOdt:setP('odt'),hpSave:function(){self.savePunch();},hpDel:function(){self.delPunch();},hpCancel:function(){self.setState({hp:null});},
    hpClosed:!hp,hpCanDel:!!hp&&hp.i>=0,hpDelLbl:hp&&hp.confirm?'Confirmer la suppression':'Supprimer ce punch'};
  // Corrections des employés : réglages + historique de la semaine affichée
  var CR=this.corrReg(),tr=loaded&&tt==='corr'?corrTraces(this.ftw[wk],wk):[],cq=st.corrQ||'';
  var corrRows=tr.filter(function(x){return!cq||x.uid===cq;}).map(function(x){var d=new Date(x.jour+'T12:00:00'),q=x.at?new Date(x.at):null;
    return{quand:q&&!isNaN(q)?fdate(iso(q))+' '+pad(q.getHours())+':'+pad(q.getMinutes()):'—',emp:nm[x.uid]||x.emp||x.uid,jour:DJ[(d.getDay()+6)%7]+' '+d.getDate(),
      action:CORR_ACT[x.action]||x.action,par:(nm[x.par]||x.par||'—')+(x.bureau?' (bureau)':(x.par===x.uid?' (lui-même)':'')),avant:x.action==='ajout'?'—':hTxt(x.avant),apres:x.action==='suppression'?'supprimé':(x.action==='validation'?'—':hTxt(x.apres)),motif:x.motif||'—',
      etat:x.t?(x.t.pendingValidation?'À valider':(x.t.approuve?'Approuvé':'Validé')):(x.action==='suppression'?'Supprimé':''),bg:x.t&&x.t.pendingValidation?'var(--color-accent-100)':'transparent',
      open:function(){self.openDay(x.uid,wk,x.di);}};});
  var corrEmps=[{v:'',l:'Tous les employés',sel:!cq}];tr.forEach(function(x){if(!corrEmps.some(function(o){return o.v===x.uid;}))corrEmps.push({v:x.uid,l:nm[x.uid]||x.emp||x.uid,sel:cq===x.uid});});
  var corrV={corrRows:corrRows,corrNone:loaded&&!corrRows.length,corrEmps:corrEmps,onCorrQ:function(ev){self.setState({corrQ:ev.target.value});},corrCount:corrRows.length+' trace'+(corrRows.length>1?'s':'')+' cette semaine',
    corrActifs:[[true,'Permises'],[false,'Au bureau seulement']].map(function(x){return Object.assign({label:x[1],go:function(){self.setCorrReg({actif:x[0]});}},segS(CR.actif===x[0]));}),
    corrDelais:CORR_DELAIS.map(function(n){return Object.assign({label:n===0?'Aujourd’hui':(n===1?'1 jour':n+' jours'),go:function(){self.setCorrReg({delai:n});}},segS(CR.delai===n));}),
    corrApprobs:[[true,'Oui, à valider'],[false,'Non, directe']].map(function(x){return Object.assign({label:x[1],go:function(){self.setCorrReg({approbation:x[0]});}},segS(CR.approbation===x[0]));}),
    corrMotifs:[[true,'Obligatoire'],[false,'Facultatif']].map(function(x){return Object.assign({label:x[1],go:function(){self.setCorrReg({motif:x[0]});}},segS(CR.motif===x[0]));}),
    corrDispenses:CORR_DISP_ROLES.map(function(x){var on=CR.dispenses.indexOf(x[0])>=0;return Object.assign({label:(on?'✓ ':'')+x[1],go:function(){self.setCorrReg({dispenses:on?CR.dispenses.filter(function(y){return y!==x[0];}):CR.dispenses.concat([x[0]])});}},segS(on));}),
    corrDispTxt:CR.motif?(CR.dispenses.length?'Ces profils corrigent leurs heures sans avoir à se justifier ; la correction reste tracée (qui, quand, avant / après).':'Tout le monde doit donner un motif.'):'Le motif est facultatif pour tout le monde.',
    corrRegTxt:this._corrBusy?'Enregistrement…':(CR.actif?'Dans sa-terrain (onglet Temps), chaque technicien peut corriger, supprimer ou ajouter un punch oublié'+(CR.delai?' jusqu’à '+CR.delai+' jour'+(CR.delai>1?'s':'')+' en arrière':' le jour même')+'. '+(CR.approbation?'Ses corrections arrivent dans « À valider ».':'Ses corrections s’appliquent tout de suite.')+' Tout reste tracé ici et dans le journal d’audit.':'Les techniciens voient leurs heures mais ne peuvent plus les modifier : les corrections se font ici, au bureau.')
      +(CR.maj?' Modifié le '+fdate(String(CR.maj).slice(0,10))+(CR.par?' par '+(nm[CR.par]||CR.par):'')+'.':'')};
  var TT=this.affTabs('temps.',[['semaine','Semaine',''],['employe','Par employé',''],['valider','À valider',punchRows.length||''],['corr','Corrections',''],['paie','Paie',''],['cumul','Cumul','']]);
  return Object.assign(hjV,corrV,{isCorrTab:tt==='corr',tempsTabs:TT.map(function(x){var on=tt===x[0];return{label:x[1],n:x[2],bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState({tempsTab:x[0]});}};}),
    isTempsTab:tt==='semaine',isSuiviTab:tt==='valider',isPaieTab:tt==='paie',isCumulTab:tt==='cumul',tWeekLoading:!loaded&&this.ftw[wk]!=='err',tWeekErr:this.ftw[wk]==='err'?'Feuilles de temps illisibles : '+(this.ftwErr||''):'',
    tLabel:wkLabelP(tMon),tPrev:function(){self.setState({tOff:st.tOff-1});},tNext:function(){self.setState({tOff:Math.min(0,st.tOff+1)});},tToday:function(){self.setState({tOff:0});},
    tDays:days,tRows:rows,tTeam:fmtH(teamT),tTeamSupp:teamS>0?'dont +'+fmtH(teamS)+' supplémentaires':'',noTRows:loaded&&!rows.length,
    paie:paie,paieNone:loaded&&!paie.length,paieCount:nSel+' sélectionné(s) sur '+paie.length,paieAll:function(){var s={};data.forEach(function(e){s[e.id]=e.any;});var o={};o[wk]=s;self.setState({paieSel:Object.assign({},st.paieSel,o)});},
    paieNoneSel:function(){var o={};o[wk]={};self.setState({paieSel:Object.assign({},st.paieSel,o)});},paieXlsx:function(){self.exportPaie();},paiePrint:function(){self.printPaie();},paieSent:function(){self.markSent();},paieMail:function(){self.mailPaie();},emailPaie:st.emailPaie!=null?st.emailPaie:emailPaie(),onEmailPaie:function(ev){var v=ev.target.value;try{localStorage.setItem('sa_admin_email_paie',v.trim());}catch(x){}self.setState({emailPaie:v});},
    paieDebuts:[[1,'Du lundi au dimanche'],[0,'Du dimanche au samedi']].map(function(x){return Object.assign({label:x[1],go:function(){self.setPaieDebut(x[0]);}},segS(self.paieDebut()===x[0]));}),
    paieDebutTxt:this._paieBusy?'Enregistrement…':'Les totaux, les heures supplémentaires (au-delà de 40 h), l’Excel, l’impression et les courriels suivent cette semaine. Réglage commun à toute l’équipe.',
    paieModes:[['synthese','Feuille (regroupée)'],['journal','Journal des punchs']].map(function(x){return Object.assign({label:x[1],go:function(){self.setState({paieMode:x[0]});}},segS(mode===x[0]));})});};

Comp.prototype.statsVals=function(){var self=this,st=this.state,D=this.D,sMon=addDays(this.paieWeekOf(new Date()),7*st.sOff),wk=iso(sMon);
  if(st.mod==='stats'&&this.ftw[wk]===undefined)this.loadWeekFT(wk);
  var loaded=Array.isArray(this.ftw[wk]),data=loaded?this.weekData(wk):[],max=Math.max(40,data.reduce(function(m,e){return Math.max(m,e.total);},0));
  var tot=data.reduce(function(s,e){return s+e.total;},0),supp=data.reduce(function(s,e){return s+e.supp;},0);
  var woOuv=D.wo.filter(function(w){return!woDone(w.status);}).length,woUrg=D.wo.filter(function(w){return w.priorite==='urgent'&&!woDone(w.status);}).length;
  var bas=(D.inv||[]).filter(function(i){return Number(i.seuil)>0&&Number(i.qte)<=Number(i.seuil);});
  var av=data.reduce(function(s,e){return s+e.nbAV;},0);
  var WS=[['ouvert','Ouverts'],['en_cours','En cours'],['complete','Complétés'],['facture','Facturés']];
  var prevWk=iso(addDays(sMon,-7));if(st.mod==='stats'&&loaded&&this.ftw[prevWk]===undefined)this.loadWeekFT(prevWk);
  var copyT=function(prompt,thenOpen){var t=self.teamReport(wk,prompt);if(!t){self.flash('Aucune heure cette semaine');return;}self.audit('CONSULTATION',wk,{action:'rapport_equipe',format:prompt?'claude':'copie'});
    var w=thenOpen?window.open('https://claude.ai/new','_blank'):null;
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){self.flash(thenOpen?(w?'Copié — collez-le dans Claude (Ctrl+V / ⌘V) dans l’onglet qui vient de s’ouvrir':'Copié — ouvrez claude.ai et collez-le'):(prompt?'Copié avec la demande d’analyse — collez-le dans Claude':'Rapport copié — collez-le directement dans Claude'));})
      .catch(function(){self.flash('Copie impossible — utilisez Télécharger');});};
  var copy=function(){copyT(false,false);};
  return{isStats:st.mod==='stats',sLabel:wkLabelP(sMon),sPrev:function(){self.setState({sOff:st.sOff-1});},sNext:function(){self.setState({sOff:Math.min(0,st.sOff+1)});},sToday:function(){self.setState({sOff:0});},sLoading:!loaded,
    sKpis:[{l:'Heures de l’équipe',v:fmtH(tot),s:supp>0?'dont '+fmtH(supp)+' supplémentaires':'aucune heure supplémentaire'},{l:'Punchs à valider',v:String(av),s:'cette semaine'},
      {l:'Bons de travail ouverts',v:String(woOuv),s:woUrg?woUrg+' urgent(s)':'aucun urgent'},{l:'Stock sous le seuil',v:String(bas.length),s:bas.slice(0,3).map(function(i){return i.nom;}).join(', ')||'—'}],
    sBars:data.filter(function(e){return e.any||e.total>0;}).sort(function(a,b){return b.total-a.total;}).map(function(e){return{nom:e.nom,h:fmtH(e.total),w:Math.round(e.total/max*100),bg:e.total>40?'var(--color-accent-900)':'var(--color-accent-700)',
      sub:e.supp>0?'+'+fmtH(e.supp)+' supp.':'',open:function(){self.setState({mod:'temps',tempsTab:'employe',eUid:e.id,eDay:null,tOff:st.sOff});}};}),sNoBars:loaded&&!data.some(function(e){return e.any;}),
    sWo:WS.map(function(x){return{l:x[1],n:D.wo.filter(function(w){return w.status===x[0]||(x[0]==='complete'&&w.status==='termine');}).length};}),
    sCopy:copy,sClaude:function(){copyT(true,true);},sCopyPrompt:function(){copyT(true,false);},sDownload:function(){var t=self.teamReport(wk);if(!t){self.flash('Aucune heure cette semaine');return;}saveBlob(new Blob([t],{type:'text/plain;charset=utf-8'}),'SoucyAquatik_Equipe_Semaine_'+wk+'.txt');},
    sXlsx:function(){self.setState({mod:'temps',tempsTab:'paie',tOff:st.sOff});self.flash('Choisissez les employés puis « Télécharger Excel »');}};};

Comp.prototype.vals=function(){
  this.affNorm();
  var self=this,st=this.state,D=this.D,mod=st.mod;
  var base={rootRef:this.rootRef,hasToast:!!st.toast,toast:st.toast,q:st.q,onQ:function(e){self.setState({q:e.target.value});},onQKey:function(e){if(e.key==='Escape'&&st.q){self.setState({q:''});}},meNom:(this.user.prenom+' '+this.user.nom).trim(),meIni:((this.user.prenom||'?')[0]+(this.user.nom||'?')[0]).toUpperCase(),meRole:estSuper(this.user.role)?'Supervision':(estAdmin(this.user.role)?'Administration':'Supervision'),
    logout:function(){jetonFin();localStorage.removeItem('sa_admin_user');location.reload();}};
  Object.assign(base,this.portalVals());
  if(!D)return Object.assign(base,{navGroups:[],modTitle:'Chargement…',modSub:this.err||'Lecture des données en cours',results:[],hasResults:false,liveTxt:'Connexion…',isLoading:true,loadErr:this.err,isMonitoring:false,isInspections:false,isOperations:false,isSites:false,isSoon:false});
  Object.assign(base,this.demBanVals());
  var now=new Date(),lastRel=this.latest();
  // ---- équipe (feuilles de temps de la semaine : lecture seule)
  var di=(now.getDay()+6)%7,wk=iso(mondayOf(now)),team={};
  D.comptes.forEach(function(c){if(D.statut[c.id]!=='inactif')team[c.id]={c:c,seen:false,task:null,running:false};});
  D.ft.forEach(function(f){var t=team[f.uid];if(!t)return;t.seen=true;if(f.week===wk){var d=f.days&&f.days[di];var ts=(d&&d.tasks)||[];t.n=ts.length;t.task=ts.length?ts[ts.length-1]:null;t.running=ts.some(function(x){return x.active;});var run=ts.filter(function(x){return x.active;})[0];if(run)t.task=run;}});
  var teamAll=Object.keys(team).map(function(k){return team[k];}).map(function(t){
    var nom=(t.c.prenom+' '+t.c.nom).trim(),tk=t.task,s=tk&&self.siteOfTask(tk),run=t.running;
    return{ini:((t.c.prenom||'?')[0]+(t.c.nom||'?')[0]).toUpperCase(),nom:nom,statut:run?'Punché':(tk?'Hors punch':'Aucun punch'),site:tk?(s?s.nom:(tk.lieu||'—')):'—',ville:s?s.ville:'',depuis:run&&tk?tk.start:'—',
      last:tk?((tk.end||tk.start||'')+' · '+(tk.lieu||'')):'—',stBg:run?'var(--color-accent-700)':'transparent',stFg:run?'#ffffff':'var(--color-text)',stBd:run?'var(--color-accent-700)':'var(--color-text)',op:tk?1:0.55,
      go:function(){if(s)self.go('inspections',{inspSite:s.id,inspKey:null});},_run:run,_uid:t.c.id,_def:estTravailleur(t.c.role)&&t.seen,_adm:estAdmin(t.c.role),_tod:!!tk,_start:run&&tk?tk.start:'99'};});
  var techRows=teamAll.filter(function(t){return t._def;}),monTeam=this.monTeamVals(teamAll);
  var nPunched=techRows.filter(function(t){return t._run;}).length;
  // ---- relevés / hors zone
  var horsZone=[];Object.keys(lastRel).forEach(function(sid){var r=lastRel[sid];self.outOf(r).forEach(function(o){var s=D.byId[sid];horsZone.push({site:s?s.nom:r.site_nom,param:o.f.label,val:fr(o.v,o.f.step)+(o.f.unit?' '+o.f.unit:''),dir:o.v<o.f.lo?'bas':'élevé',zone:fr(o.f.lo,o.f.step)+' – '+fr(o.f.hi,o.f.step),tech:r.tech_nom||r.tech,go:function(){self.go('inspections',{inspSite:sid,inspKey:o.f.key});}});});});
  var relToday=D.rel.filter(function(r){return r.date===D.today;});
  var woToday=D.wo.filter(function(w){return w.date===D.today;}).length+D.nPlan+D.nPt;
  var suivis=Object.keys(lastRel).filter(function(s){return lastRel[s].date>=iso(addDays(now,-30));}).length;
  var openDem=D.dem.filter(demOuverte),urgDem=openDem.filter(function(d){return d.type==='Urgence'||d.type==='Déblocage';});
  var kpis=[{label:'Techniciens punchés',val:nPunched,of:' / '+techRows.length,sub:techRows.length-nPunched+' hors punch'},
    {label:'Visites du jour',val:woToday,of:'',sub:'WO, créneaux et tâches'},
    {label:'Relevés saisis aujourd’hui',val:relToday.length,of:'',sub:relToday.length?'par les techniciens':'aucun encore'},
    {label:'Relevés hors zone',val:horsZone.length,of:'',sub:'à la dernière visite',hot:horsZone.length>0},
    {label:'Demandes ouvertes',val:openDem.length,of:'',sub:urgDem.length?urgDem.length+' urgence(s)':'du terrain',hot:urgDem.length>0},
    {label:'Sites avec relevé (30 j)',val:suivis,of:' / '+D.sites.length,sub:'sa-terrain'}].map(function(k){return Object.assign(k,{bg:k.hot?'var(--color-accent-900)':'transparent',fg:k.hot?'#ffffff':'var(--color-text)'});});
  // ---- flux
  var flux=[];
  D.gps.forEach(function(g){flux.push({t:D.today+' '+(g.heure||''),h:g.heure||'',txt:'Punch',who:g.emp,site:g.lieu||'—',icon:'login',bg:'transparent',fg:'var(--color-text)'});});
  relToday.forEach(function(r){var no=self.outOf(r).length;flux.push({t:D.today+' '+(r.heure||''),h:r.heure||'',txt:no?'Relevé — '+no+' valeur(s) hors zone':'Relevé enregistré',who:r.tech_nom||r.tech,site:r.site_nom,icon:no?'alert':'clipboard',bg:no?'var(--color-accent-900)':'transparent',fg:no?'#ffffff':'var(--color-text)'});});
  D.dem.slice(0,10).forEach(function(d){var t=new Date(d.created_at),deb=d.type==='Déblocage',urg=(d.type==='Urgence'||deb)&&demOuverte(d),tod=iso(t)===D.today;flux.push({t:iso(t)+' '+pad(t.getHours())+':'+pad(t.getMinutes()),h:(tod?'':t.getDate()+' '+MOIS[t.getMonth()].slice(0,3)+'. ')+pad(t.getHours())+':'+pad(t.getMinutes()),txt:d.type+' — '+(d.texte||d.motif||''),who:d.tech_nom||d.tech,site:d.site_nom||'hors site',hasPhoto:!!d.has_photo,openPhoto:function(){self.openDemPhoto(d.id);},canTraiter:demOuverte(d),traiter:function(){self.traiterDemande(d);},traiterLbl:deb?'Accorder le déblocage':'Marquer traitée',canRefuser:deb&&demOuverte(d),refuser:function(){self.traiterDemande(d,'Refusée');},icon:urg?'alert':'message',bg:urg?'var(--color-accent-900)':'transparent',fg:urg?'#ffffff':'var(--color-text)'});});
  flux.sort(function(a,b){return String(b.t).localeCompare(String(a.t));});flux=flux.slice(0,16);
  // ---- inspections
  var fil=st.inspFilter,typesArr=Object.keys(D.types);
  var typeOptions=[{v:'all',l:'Tous les types de bassin'}].concat(typesArr.map(function(k){return{v:k,l:D.types[k].label};})).map(function(o){return Object.assign({},o,{sel:o.v===fil});});
  var inspSites=D.sites.filter(function(s){return!s.interne&&(fil==='all'||s.type===fil);}).map(function(s){var on=s.id===st.inspSite,r=lastRel[s.id],n=r?self.outOf(r).length:0;
    return{nom:s.nom,ville:s.ville,court:self.T(s.type).court,nOut:n||null,bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState({inspSite:s.id,inspKey:null});}};});
  var is=D.byId[st.inspSite]||D.sites[0]||{id:'',nom:'—',type:'GEN',ville:'',contrat:'',bassins:[]},ibl=is.bassins||[],ib=ibl.filter(function(b){return(b.id||b.nom)===st.inspBassin;})[0]||ibl[0]||null;
  /* Plusieurs bassins : chaque bassin a ses relevés et ses paramètres ; le 1er bassin reprend les anciens relevés sans bassin */
  var inB=function(r){if(!ib||ibl.length<2)return true;return r.bassin?r.bassin===ib.nom:ib===ibl[0];},IT=this.T(ib&&ib.type_code?ib.type_code:is.type),fields=IT.fields||[];
  var f=fields.filter(function(x){return x.key===st.inspKey;})[0]||fields[0]||{key:'',label:'—',unit:'',min:0,max:1,lo:0,hi:1,step:0.1};
  var hist=D.rel.filter(function(r){return r.site_id===is.id&&inB(r)&&r.vals&&r.vals[f.key]!=null;}).slice(-30),n=hist.length;
  var yp=function(v){return(1-(v-f.min)/(f.max-f.min))*100;},outV=function(v){return v<f.lo||v>f.hi;};
  var vs=hist.map(function(h){return h.vals[f.key];}),avg=n?vs.reduce(function(a,b){return a+b;},0)/n:0,nOutH=vs.filter(outV).length,xpos=function(i){return n>1?i/(n-1)*100:50;};
  var chart={path:n>1?hist.map(function(h,i){return(i?'L':'M')+(xpos(i)*10).toFixed(1)+' '+(yp(h.vals[f.key])*2.6).toFixed(1);}).join(' '):'',
    dots:hist.map(function(h,i){var v=h.vals[f.key];return{x:xpos(i),y:yp(v),s:outV(v)?12:8,bg:outV(v)?'var(--color-text)':'var(--color-bg)',tip:fdate(h.date)+' · '+vTxt(f,v)+' '+uTxt(f)};}),
    xl:hist.map(function(h,i){return{x:xpos(i),d:fdate(h.date)};}).filter(function(_,i){return i%5===0||i===n-1;}),
    hiTop:yp(f.hi),loTop:yp(f.lo),bandH:yp(f.lo)-yp(f.hi),minTxt:vTxt(f,f.min),maxTxt:vTxt(f,f.max),loTxt:vTxt(f,f.lo),hiTxt:vTxt(f,f.hi),
    stats:[{l:'Dernier relevé',v:n?vTxt(f,vs[n-1])+' '+uTxt(f):'—'},{l:'Moyenne 30 j',v:n&&!(window.SAInsp&&SAInsp.estChoix(f))?fr(avg,f.step):'—'},{l:'Min / max',v:n?vTxt(f,Math.min.apply(null,vs))+' / '+vTxt(f,Math.max.apply(null,vs)):'—'},{l:'Dans la zone',v:n?Math.round((n-nOutH)/n*100)+' %':'—'},{l:'Jours hors zone',v:String(nOutH)}]};
  var siteRel=D.rel.filter(function(r){return r.site_id===is.id&&inB(r);}).slice(-10).reverse();
  var inspTable={cols:fields.map(function(x){return x.label+(uTxt(x)?' ('+uTxt(x)+')':'');}),rows:siteRel.map(function(r){return{d:fdate(r.date)+' '+(r.heure||''),cells:fields.map(function(x){var v=r.vals&&r.vals[x.key],has=v!=null&&r.touched&&r.touched[x.key],o=has&&(v<x.lo||v>x.hi);return{v:has?vTxt(x,v):'—',bg:o?'var(--color-accent-900)':'transparent',fg:o?'#ffffff':'var(--color-text)'};})};})};
  var lastR=lastRel[is.id];
  // ---- opérations (WO groupés par dossier)
  var names={};D.comptes.forEach(function(c){names[c.id]=(c.prenom+' '+c.nom).trim();});
  var groups={};D.wo.forEach(function(w){var k=w.groupe_id||(norm(w.client)+'|'+norm(w.site)+'|'+norm(w.type));(groups[k]=groups[k]||[]).push(w);});
  var OST={'Urgent':['var(--color-accent-900)','#ffffff','var(--color-accent-900)'],'En cours':['var(--color-accent-700)','#ffffff','var(--color-accent-700)'],'Fermé':['transparent','var(--color-neutral-700)','var(--color-divider)']};
  var VST={'fait':['var(--color-accent-700)','#ffffff'],'en cours':['var(--color-text)','var(--color-bg)'],'planifié':['transparent','var(--color-text)'],'à assigner':['var(--color-accent-100)','var(--color-accent-900)']};
  var all=Object.keys(groups).map(function(k){var g=groups[k],faits=g.filter(function(w){return woDone(w.status);}).length,urg=g.some(function(w){return w.priorite==='urgent';})&&faits<g.length;
    var stt=faits===g.length?'Fermé':(urg?'Urgent':'En cours'),f0=g[0],as={};g.forEach(function(w){String(w.assigne||'').split(/,\s*/).filter(Boolean).forEach(function(a){as[a]=1;});});
    var s=null;D.sites.forEach(function(x){if(!s&&(norm(x.nom)===norm(f0.client)))s=x;});var c=OST[stt];
    return{id:String(f0.id).slice(-6).toUpperCase(),client:f0.client,objet:(f0.type?f0.type.charAt(0).toUpperCase()+f0.type.slice(1):'Visite')+(f0.site?' · '+f0.site:''),contrat:s&&s.contrat||'—',nVisites:g.length,
      resp:Object.keys(as).map(function(a){return names[a]||a;}).join(', ')||'À assigner',faits:faits,total:g.length,pct:faits/g.length*100,statut:stt,stBg:c[0],stFg:c[1],stBd:c[2],_next:g.filter(function(w){return!woDone(w.status);})[0],_g:g,_s:s};});
  var opsF=['Tous','Urgent','En cours','Fermé'];
  var opsFilters=opsF.map(function(o){var n=o==='Tous'?all.length:all.filter(function(d){return d.statut===o;}).length;return Object.assign({label:o,n:n,go:function(){self.setState({opsFilter:o});}},segS(st.opsFilter===o));});
  var dossiers=all.filter(function(d){return st.opsFilter==='Tous'||d.statut===st.opsFilter;}).sort(function(a,b){var r=function(x){return x.statut==='Urgent'?0:x.statut==='En cours'?1:2;};return r(a)-r(b)||String((a._next||{}).date||'9').localeCompare(String((b._next||{}).date||'9'));}).map(function(d){var open=!!st.opsOpen[d.id];
    return Object.assign({},d,{open:open,chev:open?'down':'right',rowBg:open?'var(--color-accent-100)':'transparent',toggle:function(){self.setState(function(s2){var o=Object.assign({},s2.opsOpen);o[d.id]=!o[d.id];return{opsOpen:o};});},
      visites:d._g.map(function(w){var open=function(){self.openEdit({kind:'wo',id:w.id});};var sv=woDone(w.status)?'fait':w.status==='en_cours'?'en cours':(w.assigne?'planifié':'à assigner'),c=VST[sv];return{open:open,date:fdate(w.date),tache:titreTravail(WO_TYPES,w,80,'Bon de travail'),tech:String(w.assigne||'').split(/,\s*/).filter(Boolean).map(function(a){return names[a]||a;}).join(', ')||'—',statut:sv,bg:c[0],fg:c[1]};}),
      sites:d._s?[{nom:d._s.nom,go:function(){self.go('inspections',{inspSite:d._s.id,inspKey:null});}}]:[],
      livs:open?self.blSuivi({client:d.client}):[],
      addVisit:function(){var e=String(d._g[0].assigne||'').split(/,\s*/)[0]||'';self.openDlg({type:'Bon de travail',site:d._s?d._s.id:'',tech:e});},goFact:function(){self.setState({mod:'facturation',factFilter:'Tous'});}});});
  // ---- sites
  var nouveaux=D.sites.filter(function(s){return/automatiquement/i.test(s.notes);}).map(function(s){var dup=null;D.sites.forEach(function(x){if(!dup&&x.id!==s.id&&!/automatiquement/i.test(x.notes)&&norm(x.nom).length>3&&(norm(s.nom).indexOf(norm(x.nom))>=0||norm(x.nom).indexOf(norm(s.nom))>=0))dup=x;});
    return{nom:s.nom,source:'Détecté depuis un punch',gps:'—',icon:'pin',isNew:!dup,isDup:!!dup,pending:true,done:false,doneTxt:'',dupNom:dup?dup.nom:'',dupGps:'—',op:1,suggestion:dup?'Probable doublon de « '+dup.nom+' »':'Nouveau site à confirmer',
      primaryLabel:dup?'Fusionner dans « '+dup.nom+' »':'Valider ce site',primary:function(){self.siteAction(s.id,dup?'merge':'validate',dup?dup.id:null);},altLabel:'Garder séparé',alt:function(){self.siteAction(s.id,'validate',null);},ignore:function(){self.flash('Aucune modification effectuée');}};});
  var stype=st.siteType;
  var siteTypeOptions=[{v:'all',l:'Tous les types de bassin'}].concat(typesArr.map(function(k){return{v:k,l:D.types[k].label};})).map(function(o){return Object.assign({},o,{sel:o.v===stype});});
  var sq=norm(st.siteQ||''),lastBy=this.latest();
  var siteRows=D.sites.filter(function(s){return(stype==='all'||s.type===stype)&&(!sq||norm(s.nom+' '+s.addr+' '+s.contrat).indexOf(sq)>=0);}).map(function(s){var r=lastBy[s.id],nb=s.bassins.length,wo=D.wo.filter(function(w){return norm(w.client)===norm(s.nom)&&!woDone(w.status);}).length;
    var cli_=self.clientById(s.client_id);return{nom:s.nom,client:cli_?cli_.nom:'—',ville:(s.ville||'—')+' · '+(nb?nb+' bassin'+(nb>1?'s':''):'1 bassin'),court:self.T(s.type).court,freq:r?fdate(r.date):'—',tech:wo?wo+' ouvert(s)':'—',gps:s.gps?'Défini':(s.addr?'Adresse':'—'),bassin:s.addr||'sans adresse',contrat:s.contrat||'—',go:function(){self.openSiteEdit(s.id);}};});

  // ---- TEMPS · SUIVI · CUMUL (lecture seule des feuilles de temps existantes)
  var tMon=addDays(this.paieWeekOf(now),7*st.tOff),tWk=iso(tMon),ftT=Array.isArray(this.ftw[tWk])?this.ftw[tWk]:D.ft.filter(function(f){return f.week===tWk;}),allTeam=D.comptes.filter(function(c){return estTravailleur(c.role)||(D.actifsPunch||{})[c.id];}),actif=function(id){return D.statut[id]!=='inactif';},team=allTeam.filter(function(c){return actif(c.id);}),cn={};D.comptes.forEach(function(c){cn[c.id]=(c.prenom+' '+c.nom).trim();});
  var tempsRows=allTeam.map(function(c){var row=ftT.filter(function(f){return f.uid===c.id;})[0],tot=0,live=false,jours=[];
    for(var i=0;i<7;i++){var d=row&&row.days&&row.days[i],h=0,lv=false;((d&&d.tasks)||[]).forEach(function(t){h+=Number(t.hrs)||0;if(t.active)lv=true;});tot+=h;if(lv)live=true;jours.push((h>0?fmtH(h):'—')+(lv?' ●':''));}
    var cum=D.ftAll.filter(function(f){return f.uid===c.id;}).reduce(function(s,f){return s+(Number(f.total_h)||0);},0);
    return{_keep:actif(c.id)||tot>0||live,nom:(c.prenom+' '+c.nom).trim()+(actif(c.id)?'':' (inactif)'),op:(tot>0||live)?1:0.5,jours:jours,semaine:tot>0?fmtH(tot):'—',cumul:fmtH(cum),banque:'—',sup:'—'};}).filter(function(r){return r._keep||st.tempsTab==='cumul';});
  var punchRows=[],JT=paieJours(tWk);ftT.forEach(function(f){(f.days||[]).forEach(function(d,i){var di=iso(addDays(tMon,i));((d&&d.tasks)||[]).forEach(function(t){
    var flag=t.pendingValidation?(t.pendingReason==='nouveau_site'?'Nouveau site à valider':t.pendingReason==='correction_employe'?((t.ajouteParEmploye?'Ajouté par l’employé (oublié)':'Corrigé par l’employé')+(t.hist&&t.hist.length&&t.hist[t.hist.length-1].avant?' — avant : '+hTxt(t.hist[t.hist.length-1].avant):'')+(t.motifCorrection?' — motif : '+t.motifCorrection:'')+' — à valider'):'Entrepôt / bureau à confirmer'):(t.autoClosed?'Fermé automatiquement à 20 h':((t.active&&di<D.today)?'Punch resté ouvert':''));if(!flag)return;
    var nomE=cn[f.uid]||f.emp||f.uid,pRow={uid:f.uid,week:JT[i].wk,dayIdx:JT[i].idx,_start:t.start||'',_lieu:t.lieu||'',nom:nomE,jour:DJ[jw(tWk,i)]+' '+addDays(tMon,i).getDate(),entree:t.start||'—',sortie:t.end||'—',site:t.lieu||'—',flag:flag,pending:true,done:false,etat:'',bg:'var(--color-accent-100)'};
    pRow.fix=function(){self.openFix(pRow);};pRow.ok=function(){self.validerPunch(pRow);};punchRows.push(pRow);});});});
  var tt=st.tempsTab,tempsTabs=[['temps','Temps',''],['suivi','Suivi',punchRows.length||''],['cumul','Cumul','']].map(function(x){var on=tt===x[0];return{label:x[1],n:x[2],bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState({tempsTab:x[0]});}};});
  var tDays=[];for(var ti=0;ti<7;ti++)tDays.push({label:DJ[jw(tWk,ti)]+' '+addDays(tMon,ti).getDate()});
  // ---- PLANNING ÉQUIPE (vraie semaine du lundi ; 7 jours lun → dim ou 5 jours lun → ven, réglage commun)
  var pMon=addDays(mondayOf(now),7*st.pOff),pk=iso(pMon),PL=this.pl[pk],pN=this.planJours(),vide=function(){var a=[];for(var i=0;i<pN;i++)a.push([]);return a;};
  if(mod==='planning'&&!PL&&!this._pl[pk]){this._pl[pk]=1;this.loadPlan(pMon).then(function(){self.update();});}
  var planRows=[],pDays=[];
  for(var pi=0;pi<pN;pi++){var pdt=addDays(pMon,pi),isT=iso(pdt)===D.today;pDays.push({label:DJ[pi]+' '+pdt.getDate(),bg:isT?'var(--color-text)':'transparent',fg:isT?'var(--color-bg)':'var(--color-text)'});}
  if(PL){var rowsP={},order=[];
    /* Un employé saisi par son nom (« Cheikh Ndiaye ») au lieu de son identifiant (cndiaye) : même ligne, pas une 2e ligne en double */
    var byNom={};D.comptes.forEach(function(c){byNom[norm((c.prenom+' '+c.nom).trim())]=c.id;byNom[norm(c.id)]=c.id;});
    var addSlot=function(emp,di,slot){if(di<0||di>=pN)return;emp=emp&&(byNom[norm(emp)]||emp);var k=emp||'_none';if(!rowsP[k]){rowsP[k]={nom:emp?(cn[emp]||emp):'Non assigné',cells:vide(),n:0,min:0};order.push(k);}var ec=EMP_COL[k];slot.col=ec?ec.col:'var(--color-text)';if(!slot.done&&ec)slot.bg=ec.fond;rowsP[k].cells[di].push(Object.assign({},slot));rowsP[k].n++;if(slot._min)rowsP[k].min+=slot._min;};
    team.forEach(function(c){rowsP[c.id]={nom:(c.prenom+' '+c.nom).trim(),cells:vide(),n:0,min:0};order.push(c.id);});
    var idx=function(dt){return Math.round((new Date(dt+'T12:00:00')-pMon)/86400000);};
    empCouleurs(D.comptes);
    var mk=function(h,nom,tache,rec,done,mn,kind,id,o,fin){return{h:creneauTxt(o,h,fin)||'—',_o:o,_h:h||'',nom:nom||'—',tache:tache||'',rec:!!rec,done:!!done,bg:done?'var(--color-accent-700)':'var(--color-bg)',fg:done?'#ffffff':'var(--color-text)',_min:mn||0,open:function(e){if(e&&e.stopPropagation)e.stopPropagation();self.openEdit({kind:kind,id:id});}};};
    var woIds={},plIds={};PL.wo.forEach(function(w){woIds[w.id]=1;});PL.plan.forEach(function(p){plIds[p.id]=1;});
    PL.wo.forEach(function(w){var as=String(w.assigne||'').split(/,\s*/).filter(Boolean);if(!as.length)as=[''];as.forEach(function(e){addSlot(e,idx(w.date),mk(w.heure_debut,w.client,titreTravail(WO_TYPES,w,48,'Bon de travail'),w.groupe_id,woDone(w.status),minsFrom(w.heure_debut,w.heure_fin),'wo',w.id,w.ordre,w.heure_fin));});});
    PL.plan.forEach(function(p){var as=String(p.emp||'').split(/,\s*/).filter(Boolean);if(!as.length)as=[''];as.forEach(function(e){addSlot(e,idx(p.date),mk(p.heure,p.client,titreTravail(PM_TYPES,p,48,'Intervention'),false,p.status==='termine',minsFrom(p.heure,p.heure_fin),'plan',p.id,p.ordre,p.heure_fin));});});
    /* Journées de plus d'un bon prolongé : le bon lui-même, ces jours-là (un clic l'ouvre) */
    PL.pt.forEach(function(t){var w=self.woDe(t);if(!w)return;var as=splitIds(t.emp);if(!as.length)as=[''];
      joursPT(t,w.date).forEach(function(dd){as.forEach(function(e){addSlot(e,idx(dd),mk(t.heure_debut,w.client,'Suite · '+titreTravail(WO_TYPES,w,40,'Bon de travail'),false,woDone(w.status),minsFrom(t.heure_debut,t.heure_fin),'wo',w.id,t.ordre,t.heure_fin));});});});
    PL.pt.forEach(function(t){if(self.woDe(t)||(t.wo_id&&woIds[t.wo_id])||(t.plan_id&&plIds[t.plan_id]))return;var as=String(t.emp||'').split(/,\s*/).filter(Boolean);if(!as.length)as=[''];
      for(var d=0;d<pN;d++){var dd=iso(addDays(pMon,d));if(dd<t.date_debut||dd>t.date_fin)continue;as.forEach(function(e){addSlot(e,d,mk(t.heure_debut,t.site_nom,t.titre,t.recurrence,t.statut==='termine',minsFrom(t.heure_debut,t.heure_fin),'pt',t.id,t.ordre,t.heure_fin));});}});
    order.forEach(function(k){rowsP[k].cells.forEach(function(sl){sl.sort(function(a,b){return parOrdre({o:a._o,h:a._h},{o:b._o,h:b._h});});});});
    planRows=order.map(function(k){var r=rowsP[k];var kk=k,ec=EMP_COL[k],quota=!!ec;return{nom:r.nom,op:1,col:ec?ec.col:'var(--color-divider)',tete:ec?ec.tete:'transparent',hours:r.n+(r.n>1?' travaux':' travail')+(r.min?' · '+fmtH(r.min/60)+' planifiées':''),reste:quota?resteQuota(r.min):'',resteFg:quota&&r.min/60<QUOTA_H?'#a3361f':'#1d6b40',pct:quota?Math.min(100,Math.round(r.min/60/QUOTA_H*100)):0,cells:r.cells.map(function(sl,d){return{slots:sl,bg:iso(addDays(pMon,d))===D.today?'var(--color-accent-100)':'transparent',add:function(e){if(e&&e.target!==e.currentTarget)return;self.openDlg({tech:k==='_none'?'':k,debut:iso(addDays(pMon,d))});}};})};});}


  var f=st.f,setF=function(k,v){var o={};o[k]=v;self.setState({f:Object.assign({},st.f,o)});},occ=occurrences(f);
  var techOpts=[{v:'',l:'Non assigné',sel:!f.tech}].concat(D.comptes.filter(function(c){return estAssignable(c)&&D.statut[c.id]!=='inactif';}).sort(triPersonne).map(function(c){return{v:c.id,l:nomFonction(c),sel:c.id===f.tech};}));
  var siteOpts=[{v:'',l:'— Choisir un site —',sel:!f.site}].concat(D.sites.map(function(s){return{v:s.id,l:s.nom+(s.ville?' — '+s.ville:''),sel:s.id===f.site};}));
  var DLd=[['L',1],['M',2],['M',3],['J',4],['V',5],['S',6],['D',0]],fd=function(d){return DJ[(d.getDay()+6)%7]+' '+d.getDate()+' '+MOIS[d.getMonth()].slice(0,4)+'.';};
  var dlgV={dlgOpen:!!st.dlg,closeDlg:function(){self.setState({dlg:false});},closeDlgBg:function(e){if(e.target===e.currentTarget)self.setState({dlg:false});},stop:function(e){e.stopPropagation();},
    dlgTypes:['Bon de travail','Créneau','Tâche'].map(function(t){return Object.assign({label:t,go:function(){setF('type',t);}},segS(f.type===t));}),
    fv:f,onF:{site:function(e){setF('site',e.target.value);},tech:function(e){setF('tech',e.target.value);},debut:function(e){setF('debut',e.target.value);},heure:function(e){setF('heure',e.target.value);},fin:function(e){setF('fin',e.target.value);}},
    siteOptions:siteOpts,techOptions:techOpts,recOpts:[['aucune','Une seule fois']].concat(recFreqs(f.debut)).map(function(x){return Object.assign({label:x[1],go:function(){setF('rec',x[0]);}},segS(f.rec===x[0]));}),hasRec:f.rec!=='aucune',
    dayToggles:REC_MOIS[f.rec]?[]:DLd.map(function(x){return Object.assign({l:x[0],go:function(){var j=Object.assign({},f.jours);j[x[1]]=!j[x[1]];setF('jours',j);}},segS(!!f.jours[x[1]]));}),
    occCount:occ.length,occLabel:(occ.length>1?'occurrences · ':'occurrence · ')+((D.byId[f.site]||{}).nom||'site à choisir'),occList:occ.slice(0,14).map(fd).concat(occ.length>14?['+ '+(occ.length-14)+' autres']:[]),
    createLabel:st.busy?'Création…':(occ.length>1?'Créer la série ('+occ.length+')':'Créer'),createSeries:function(){self.createSeries();}};

  var ed=st.ed,sd=st.sed,setE=function(k,v){var o={};o[k]=v;self.setState({ed:Object.assign({},st.ed,o)});},setS=function(k,v){var o={};o[k]=v;self.setState({sed:Object.assign({},st.sed,o)});};
  var edTechs=[{v:'',l:'Non assigné',sel:ed&&!ed.tech}].concat(D.comptes.filter(function(c){return estAssignable(c)&&(D.statut[c.id]!=='inactif'||(ed&&ed.tech===c.id));}).sort(triPersonne).map(function(c){return{v:c.id,l:nomFonction(c),sel:!!ed&&c.id===ed.tech};}));
  var edStat=ed?(ed.kind==='wo'?[['ouvert','À faire'],['en_cours','En cours'],['termine','Terminé']]:[['ouvert','À faire'],['termine','Terminé']]).map(function(x){return Object.assign({label:x[1],go:function(){setE('statut',x[0]);}},segS(ed.statut===x[0]));}):[];
  var edV={edOpen:!!ed,edLoading:!!(ed&&ed.loading),edReady:!!(ed&&!ed.loading),edTitle:ed&&!ed.loading?ed.label+' — '+ed.titre:'Chargement…',edDate:ed?ed.date:'',edHeure:ed?ed.heure:'',edShowHeure:!!(ed&&ed.kind!=='wo'),edCanDate:!!(ed&&!ed.multiJour),edMulti:!!(ed&&ed.multi),edMultiJour:!!(ed&&ed.multiJour),
    edTechOpts:edTechs,edStatuts:edStat,edSerie:!!(ed&&ed.serie),edC0:!!(ed&&ed.confirm===0),edC1:!!(ed&&ed.confirm===1),edC2:!!(ed&&ed.confirm===2),edSerieN:ed?ed.serieN:0,edBusy:!!(ed&&ed.busy),
    onEdDate:function(e){setE('date',e.target.value);},onEdHeure:function(e){setE('heure',e.target.value);},onEdTech:function(e){setE('tech',e.target.value);},
    edSave:function(){self.saveEdit();},edClose:function(){self.setState({ed:null});},edCloseBg:function(e){if(e.target===e.currentTarget)self.setState({ed:null});},
    edAsk1:function(){self.askDel(1);},edAsk2:function(){self.askDel(2);},edDo1:function(){self.doDel(1);},edDo2:function(){self.doDel(2);},edBack:function(){self.setState({ed:Object.assign({},st.ed,{confirm:0})});}};
  var sdTypes=sd?Object.keys(D.types).map(function(k){return{v:k,l:D.types[k].label,sel:sd.type===k};}):[];
  var sdV={sdOpen:!!sd,sdNom:sd?sd.nom:'',sdAddr:sd?sd.addr:'',sdCode:sd?sd.code:'',sdTypes:sdTypes,sdBusy:!!(sd&&sd.busy),
    onSdNom:function(e){setS('nom',e.target.value);},onSdAddr:function(e){setS('addr',e.target.value);},onSdCode:function(e){setS('code',e.target.value);},onSdType:function(e){setS('type',e.target.value);},
    sdSave:function(){self.saveSite();},sdClose:function(){self.setState({sed:null});},sdCloseBg:function(e){if(e.target===e.currentTarget)self.setState({sed:null});},sdRelevés:function(){var id=st.sed.id;self.setState({sed:null});self.go('inspections',{inspSite:id,inspKey:null});}};

  // ---- SONDAGES (résultats lus via la clé du superviseur)
  var RAMP=['var(--color-accent-100)','var(--color-accent-300)','var(--color-accent-500)','var(--color-accent-700)','var(--color-accent-900)'],sk=st.sondKey,slugS=st.survey||(D.sond[0]&&D.sond[0].slug),SV=D.sond.filter(function(x){return x.slug===slugS;})[0],rowsS=slugS?this.sd[slugS]:undefined;
  if(mod==='sondages'&&sk&&slugS&&rowsS===undefined&&!this._sd[slugS]){this._sd[slugS]=1;this.loadSond(slugS);}
  var avgS=function(k,rs){var v=rs.map(function(r){return Number(r[k]);}).filter(function(x){return x>0;});return v.length?v.reduce(function(a,b){return a+b;},0)/v.length:0;};
  var distS=function(k,rs){var d=[0,0,0,0,0];rs.forEach(function(r){var v=Number(r[k]);if(v>=1&&v<=5)d[v-1]++;});return d;};
  var npsS=function(rs){var v=rs.map(function(r){return r.q10_nps;}).filter(function(x){return x!=null;});if(!v.length)return null;var pr=v.filter(function(x){return x>=9;}).length,de=v.filter(function(x){return x<=6;}).length;return Math.round((pr-de)/v.length*100);};
  var surveys=D.sond.map(function(x){var rs=self.sd[x.slug],on=x.slug===slugS,n=rs?npsS(rs):null;return{titre:x.titre,statut:x.actif?'Actif':'Fermé',reponses:rs?rs.length:'—',envoyes:'',scoreTxt:rs&&rs.length?'NPS '+(n>0?'+':'')+n:'—',bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState({survey:x.slug});}};});
  var rsx=rowsS||[],nN=npsS(rsx),qs=[['q2_qualite','Qualité globale de la formation'],['q3_clarte','Clarté des explications']].map(function(q){var d=distS(q[0],rsx),tot=d.reduce(function(a,b){return a+b;},0)||1;return{q:q[1],avg:avgS(q[0],rsx)?fr(avgS(q[0],rsx),'0.1'):'—',n:rsx.length,segs:d.map(function(n,i){return{w:n/tot*100,bg:RAMP[i],fg:i>=2?'#ffffff':'var(--color-accent-900)',label:n/tot>0.08?n:'',tip:(i+1)+' : '+n+' réponse(s)'};})};});
  var verb=[];rsx.forEach(function(r){[['q7_utile','Le plus utile'],['q8_ameliorer','À améliorer'],['q11_commentaire','Commentaire']].forEach(function(k){if(r[k[0]]&&String(r[k[0]]).trim().length>2)verb.push(k[1]+' — '+r[k[0]]+'  ('+(r.nom||'anonyme')+(r.fonction?', '+r.fonction:'')+')');});});
  var svV={surveys:surveys,scaleLegend:RAMP,needKey:mod==='sondages'&&!sk,noSurvey:mod==='sondages'&&!!sk&&!D.sond.length,showResults:mod==='sondages'&&!!sk&&!!SV&&rowsS!==undefined,builder:false,
    keyVal:st.keyIn,onKey:function(e){self.setState({keyIn:e.target.value});},saveKey:function(){var k=String(st.keyIn||'').trim();if(!k)return;try{localStorage.setItem('sa_admin_sondkey',k);}catch(e){}self.sd={};self._sd={};self.setState({sondKey:k,keyIn:''});},
    openBuilder:function(){self.flash('La création d’un sondage se fait dans SA Platform › Stats');},closeBuilder:function(){},
    sv:{titre:SV?SV.titre:'',cible:SV?SV.client:'',ferme:SV?(SV.actif?'non fixée':'terminée'):'',hasQ:rsx.length>0,noQ:false,reponses:rsx.length,scoreTxt:nN==null?'—':(nN>0?'+':'')+nN,
      kpis:[{l:'Réponses',v:rsx.length},{l:'Qualité moy.',v:avgS('q2_qualite',rsx)?fr(avgS('q2_qualite',rsx),'0.1')+' / 5':'—'},{l:'Clarté moy.',v:avgS('q3_clarte',rsx)?fr(avgS('q3_clarte',rsx),'0.1')+' / 5':'—'},{l:'NPS',v:nN==null?'—':(nN>0?'+':'')+nN}],questions:qs,verbatims:verb}};
  var carteView=st.carteView,segCV=function(v){return segS(carteView===v);};
  var carteV={isGeo:carteView==='geo',isSchema:carteView==='schema',viewGeo:function(){self.setState({carteView:'geo'});},viewSchema:function(){self.setState({carteView:'schema'});},
    geoBg:segCV('geo').bg,geoFg:segCV('geo').fg,schBg:segCV('schema').bg,schFg:segCV('schema').fg,techRows:[],lines:[]};
  var carteInfo=(function(){if(mod!=='carte')return'';var G=self.geoData(),n=Object.keys(G.techs).length;return G.sites.length+' site(s) positionnés d’après les punchs GPS · '+(D.sites.length-G.sites.length)+' sans position · '+n+' technicien(s) punché(s) aujourd’hui (points noirs)';})();

  var fx=st.fx,setFx=function(k,v){var o={};o[k]=v;self.setState({fx:Object.assign({},st.fx,o)});};
  var fxV={fxOpen:!!fx,fxTitle:fx?(fx.nom+' — '+fx.jour):'',fxLieu:fx?fx.lieu2:'',fxEntree:fx?fx.entree2:'',fxSortie:fx?fx.sortie2:'',
    onFxLieu:function(e){setFx('lieu2',e.target.value);},onFxEntree:function(e){setFx('entree2',e.target.value);},onFxSortie:function(e){setFx('sortie2',e.target.value);},
    fxSave:function(){self.saveFix();},fxClose:function(){self.setState({fx:null});},fxCloseBg:function(e){if(e.target===e.currentTarget)self.setState({fx:null});}};

  // ---- FACTURATION (issue de ton fichier Excel, lue en direct)
  /* AUCUN PRIX (directive de la direction, 2026-11-19) : ni prix calculé, ni prix facturé, ni écart — seulement le suivi des dossiers. */
  var pnom={};D.proj.forEach(function(p){pnom[p.id_projet]=p.nom;});
  var factAll=D.fact.map(function(f){
    return{id:f.id,odt:f.odt||'—',po:f.po,hasPo:!!f.po,noPo:!f.po,client:f.client||pnom[f.id_projet]||f.id_projet,site:f.ville||'—',date:f.date?fdate(f.date):'—',
      statut:f.statut_facturation||'—',cycle:function(){self.cycleStatut(f);},_idp:f.id_projet,_ville:f.ville,_tech:f.technicien,
      stBg:{'À facturer':'var(--color-accent-100)','Facturé':'var(--color-text)','Payé':'var(--color-accent-700)'}[f.statut_facturation]||'transparent',stFg:{'Facturé':'var(--color-bg)','Payé':'#ffffff'}[f.statut_facturation]||'var(--color-text)'};});
  var ffilt=st.factFilter||'Tous';
  var factRows=factAll.filter(function(b){return ffilt==='Tous'||b.statut===ffilt;});
  var nSt=function(x){return factAll.filter(function(b){return b.statut===x;}).length;};
  var factKpis=[{l:'Dossiers',v:factAll.length,s:D.proj.length+' projets au répertoire'},{l:'À facturer',v:nSt('À facturer'),s:'dossiers en attente'},
    {l:'Facturés',v:nSt('Facturé'),s:nSt('Payé')+' payé(s)'},{l:'PO manquant',v:factAll.filter(function(b){return b.noPo;}).length,s:'à obtenir du client'}];
  var FF=['Tous','À facturer','Facturé','Payé'];
  var factFilters=FF.map(function(x){var n=x==='Tous'?factAll.length:factAll.filter(function(b){return b.statut===x;}).length;return Object.assign({label:x,n:n,go:function(){self.setState({factFilter:x});}},segS(ffilt===x));});
  var factCount=factRows.length;
  var exportXls=function(){self.exportFact(factRows);};
  var poManquant=factAll.filter(function(b){return b.noPo;}).length;

  // ---- navigation
  var G=[['Terrain',[['monitoring','Monitoring','activity',horsZone.length+urgDem.length,true],['carte','Carte des sites','map'],['sites','Sites et inspections','building',nouveaux.length]]],['Gestion',[['globale','Vue globale','grid'],['planmatch','Plan de Match','clipboard'],['operations','Opérations','folder'],['planning','Planning équipe','calendar'],['facturation','Facturation','receipt']]],['Matériel',[['logistique','Logistique','send'],['stock','Stock','package'],['niveaux','Produits chez les clients','flask'],['flotte','Flotte','truck'],['outils','Outils · QR','wrench']]],['Équipe',[['sondages','Sondages clients','star'],['communication','Communication','megaphone'],['temps','Temps · Paie','timer'],['stats','Stats','chart'],['comptes','Comptes','users']]],['Configuration',[['affichage','Configuration de la plateforme','layers']]]];
  /* affichage configurable (sa-admin › Affichage des apps) : modules masqués retirés du menu, groupes vides aussi */
  G=G.map(function(g){return[g[0],g[1].filter(function(i){return self.affOk('menu.'+i[0]);})];}).filter(function(g){return g[1].length;});
  var LIVE=['communication','globale','outils','stock','niveaux','flotte','logistique','hivernage','comptes','planmatch','stats','monitoring','inspections','operations','sites','temps','planning','sondages','carte','facturation','affichage'];
  // Sites et inspections : une seule entrée ; elle rouvre le dernier des deux écrans utilisé
  var cur=function(k){return mod===k||(k==='sites'&&(mod==='inspections'||mod==='hivernage'));};if(mod==='sites'||mod==='inspections'||mod==='hivernage')this._lastSiteCat=mod;
  var navGroups=G.map(function(g){return{label:g[0],items:g[1].map(function(i){return{label:i[1],icon:i[2],badge:i[3]||null,badgeBg:i[4]?'var(--color-text)':'transparent',badgeFg:i[4]?'var(--color-bg)':'var(--color-text)',go:function(){self.go(i[0]==='sites'?(self._lastSiteCat||'inspections'):i[0]);},bar:cur(i[0])?'var(--color-text)':'transparent',bg:cur(i[0])?'var(--color-accent-100)':'transparent',fw:cur(i[0])?600:400};})};});
  var TITLES={affichage:['Configuration de la plateforme','Tous les réglages au même endroit : modules activés, ce que chaque profil voit, et les autres réglages des apps'],globale:['Vue globale','Charge de l’équipe sur 4 semaines, alertes, travaux à venir et tâches terminées à valider'],monitoring:['Monitoring en direct','Qui est où, activité terrain et relevés hors zone'],inspections:['Sites et inspections','Inspections, rapports, clients, sites et répertoire — tout au même endroit'],operations:['Opérations','Dossiers clients — les visites d’un même contrat restent regroupées'],sites:['Sites et inspections','Inspections, rapports, clients, sites et répertoire — tout au même endroit'],
    carte:['Carte des sites','Sites et techniciens, d’après les punchs GPS'],sondages:['Sondages clients','Créer, réutiliser, modifier et suivre les sondages de satisfaction'],planning:['Planning équipe','Qui fait quoi — la semaine, 4 semaines ou le diagramme des travaux sur 8 semaines'],temps:['Temps · Paie','Feuilles de temps de l’équipe — corriger, ajouter, approuver, sortir la paie'],comptes:['Comptes','Employés, rôles, droits, statut et mots de passe — partagés avec SA Platform et sa-terrain'],planmatch:['Plan de Match','Le plan de la journée de chaque employé — tâches, véhicule, travaux du jour'],stats:['Stats','Heures de l’équipe, bons de travail, stock — par semaine'],facturation:['Facturation','Suivi des dossiers — ODT, PO et statut (aucun prix). PO manquant sur '+poManquant+' dossier(s).'],communication:['Communication','Infolettre du lundi, informations, lettres et procédures — internes et externes au département'],logistique:['Logistique','Bons de livraison et sorties d’inventaire — les mêmes que SA Platform et sa-terrain'],outils:['Outils · QR','Outils étiquetés, qui les a en main, emplacements de l’entrepôt et du bureau, étiquettes QR'],stock:['Stock','Inventaire de l’entrepôt — quantités, seuils d’alerte, prix, entrées et sorties'],flotte:['Flotte','Véhicules de l’entreprise et à qui ils sont assignés'],niveaux:['Produits chez les clients','Niveau des produits laissés sur place, noté par les techniciens à chaque visite — pour savoir quoi livrer'],hivernage:['Sites et inspections','Hivernement : listes de contrôle par site — type d’intervention, travaux sur mesure et matériel ; remplies sur le terrain, complétées ici, imprimées ou envoyées au client']};
  var soonName={communication:'Communication d’équipe'};
  var qq=st.q.trim().toLowerCase();
  var results=qq.length<2?[]:D.sites.filter(function(s){return(s.nom+s.ville+s.contrat).toLowerCase().indexOf(qq)>=0;}).slice(0,5).map(function(s){return{label:s.nom,sub:s.ville+' · '+self.T(s.type).court,go:function(){self.go('inspections',{inspSite:s.id,inspKey:null});}};})
    .concat(all.filter(function(d){return(d.client+d.objet+d.id).toLowerCase().indexOf(qq)>=0;}).slice(0,3).map(function(d){return{label:d.id+' · '+d.client,sub:d.objet,go:function(){var o={};o[d.id]=true;self.go('operations',{opsOpen:o,opsFilter:'Tous'});}};}));
  return Object.assign(base,dlgV,edV,sdV,svV,carteV,fxV,{isFacturation:mod==='facturation',factKpis:factKpis,factFilters:factFilters,factRows:factRows,factCount:factCount,exportXls:exportXls,isSondages:mod==='sondages',isCarte:mod==='carte',carteInfo:carteInfo,navGroups:navGroups,modTitle:TITLES[mod][0],modSub:TITLES[mod][1],results:results,hasResults:results.length>0,
    hasWarn:!!(this.err||(this.softErr&&this.softErr.length)),retry:function(){self.flash('Rechargement…');self.reloadAll();},
    warnTxt:this.err?(this.err+' — données affichées : dernière lecture réussie à '+pad(this.loadedAt.getHours())+':'+pad(this.loadedAt.getMinutes())+'.'):('Données incomplètes — lecture impossible : '+(this.softErr||[]).join(', ')+'. Les écrans qui en dépendent peuvent paraître vides à tort.'),
    liveTxt:(this.err?'Hors ligne · ':'En direct · ')+JS[now.getDay()]+' '+now.getDate()+' '+MOIS[now.getMonth()].slice(0,4)+'. · '+pad(now.getHours())+':'+pad(now.getMinutes()),isLoading:false,loadErr:this.err,
    isTemps:mod==='temps',isTempsTab:tt==='temps',isSuiviTab:tt==='suivi',isCumulTab:tt==='cumul',tempsTabs:tempsTabs,weekDays:mod==='planning'?pDays:tDays,tempsRows:tempsRows,punchRows:punchRows,tLabel:wkLabelP(tMon),tPrev:function(){self.setState({tOff:Math.max(-7,st.tOff-1)});},tNext:function(){self.setState({tOff:Math.min(0,st.tOff+1)});},
    isPlanning:mod==='planning',planRows:planRows,pGrid:'180px repeat('+pN+',minmax('+(pN>5?120:150)+'px,1fr))',pMinW:(pN>5?1080:960)+'px',
    pJoursSeg:[[7,'Lun → dim'],[5,'Lun → ven']].map(function(x){return Object.assign({label:x[1],go:function(){self.setPlanJours(x[0]);}},segS(pN===x[0]));}),pPrint:function(){self.printPlanning(planRows,pDays,wkLabel(pMon));},pLabel:wkLabel(pMon),pPrev:function(){self.setState({pOff:st.pOff-1});},pNext:function(){self.setState({pOff:st.pOff+1});},openDlg:function(){self.openDlg({});},pLoading:!PL,
    isMonitoring:mod==='monitoring',isInspections:mod==='inspections',isOperations:mod==='operations',isSites:mod==='sites',isSoon:LIVE.indexOf(mod)<0,soonTitle:soonName[mod]||'',
    kpis:kpis,techRows:techRows,monTeamRows:monTeam.rows,flux:flux,salles:[],sallesSummary:'Aucune salle mécanique suivie pour l’instant — les fiches de salle arrivent avec la prochaine version de sa-terrain.',horsZone:horsZone,horsZoneCount:horsZone.length,
    typeOptions:typeOptions,inspFilter:fil,onInspFilter:function(e){self.setState({inspFilter:e.target.value});},inspSites:inspSites,
    insp:{nom:is.nom,client:is.ville||'—',bassin:ib?ib.nom+(ibl.length>1?' ('+ibl.length+' bassins)':''):'1 bassin',contrat:is.contrat||'—',typeLabel:IT.label+(is.type==='GEN'?' · valeurs par défaut':''),norme:IT.norme||'',tech:lastR?(lastR.tech_nom||lastR.tech):'—'},
    inspParams:fields.map(function(x){return Object.assign({label:x.label,go:function(){self.setState({inspKey:x.key});}},segS(x.key===f.key));}),chart:chart,inspTable:inspTable,noHist:n===0,histMsg:n===0?'Aucun relevé enregistré pour ce site et ce paramètre. Les relevés apparaissent ici dès que les techniciens valident une fiche dans sa-terrain.':'',
    inspBassins:ibl.length>1?ibl.map(function(b){return Object.assign({label:b.nom,go:function(){self.setState({inspBassin:b.id||b.nom,inspKey:null});}},segS(b===ib));}):[],inspHasB:ibl.length>1,
    inspPrint:function(){self.printInsp(is.id);},inspXlsx:function(){self.xlsxInsp(is.id);},inspParamsEdit:function(){self.openTypes(ib&&ib.type_code?ib.type_code:is.type);},
    exportMsg:function(){self.printInsp(is.id);},
    opsFilters:opsFilters,dossiers:dossiers,newDossier:function(){self.openDlg({type:'Bon de travail'});},noDossier:dossiers.length===0,
    nouveaux:nouveaux,siteTypeOptions:siteTypeOptions,siteType:stype,onSiteType:function(e){self.setState({siteType:e.target.value});},siteRows:siteRows,siteCount:siteRows.length,noNouveaux:nouveaux.length===0},
    monTeam,this.monModeVals(),this.siteCatVals(),this.livVals(),this.tempsVals(punchRows),this.empVals(),this.statsVals(),this.feVals(),this.pmmVals(),this.comptesVals(),this.docsVals(),this.stockVals(),this.nivVals(),this.pcVals(),this.reapproVals(),this.outilsVals(),this.monVals(),this.siteFicheVals(),this.typesVals(),this.carteCtlVals(),this.plan2Vals(),this.calVals(),this.instFicheVals(),this.instVals(),this.seriesVals(),this.globVals(),this.commVals(),this.inspVals(),this.clientsVals(),this.sondagesVals(),this.ocVals(),this.gbVals(),this.affVals());
};
Comp.prototype.update=function(){if(!this._host)return;SARender(document.getElementById('tpl'),this._host,this.vals());this.syncMap();var el=this.rootRef.current;if(el)el.style.setProperty('--sa-row','10px');};
Comp.prototype.mount=function(host){var self=this;this._host=host;
  /* Garde-saisie : clic à côté d'une fenêtre, touches de navigation, départ de la page ; brouillon des fenêtres en cours */
  if(window.SAGarde)SAGarde.init({dom:true,brouillons:'sa_admin_'+this.user.id});var hm=hashMod();if(hm&&TITLES_OK(hm))this.state.mod=hm;var hs=siteHash();if(hs)Object.assign(this.state,{portail:false,mod:'inspections',inspSite:hs,inspKey:null});var lh=lienHash();if(lh)this.state.portail=false;this.update();
  window.addEventListener('hashchange',function(){var m=hashMod();if(m&&TITLES_OK(m)&&(m!==self.state.mod||self.state.portail)){self.setState({portail:false});self.go(m);}});
  this.load().then(function(){self.update();
    if(lh&&lh.k==='bon')self.openFE('wo',lh.id);else if(lh&&lh.k==='punch')self.setState({mod:'temps',tempsTab:'employe',eUid:lh.id,eDay:(new Date().getDay()+6)%7,tOff:0});
    /* Coffre : un snapshot local par session, pour l'admin/superadmin — filet de sécurité silencieux. */
    if(estAdmin(self.user.role)){try{if(!sessionStorage.getItem('sa_admin_vault_done')){sessionStorage.setItem('sa_admin_vault_done','1');if(vaultAFaire(self.vaultList()))setTimeout(function(){self.vaultSnapshot();},5000);}}catch(e){}}});
  setInterval(function(){if(document.visibilityState==='visible')self.loadAuto();},60000);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')self.loadAuto();});};

/* Mot de passe temporaire (doit_changer_mdp) : la personne choisit son nouveau mot de passe ici même, puis la session s'ouvre.
   Le mot de passe temporaire reste dans cette fermeture le temps du changement : jamais enregistré sur l'appareil. */
function choisirMdp(c,tmp,ouvrir){var lf=document.getElementById('loginForm'),mf=document.getElementById('mdpForm'),err=document.getElementById('lme'),busy=false;
  lf.style.display='none';mf.style.display='flex';err.textContent='';document.getElementById('ln').value='';document.getElementById('lc').value='';
  try{document.getElementById('ln').focus();}catch(e){}
  document.getElementById('mdpRetour').onclick=function(){mf.style.display='none';lf.style.display='flex';document.getElementById('lp').value='';document.getElementById('le').textContent='';tmp=null;};
  mf.onsubmit=function(e){e.preventDefault();if(busy)return;var n=document.getElementById('ln').value,cf=document.getElementById('lc').value;
    if(n.length<8){err.textContent='Le nouveau mot de passe doit contenir au moins 8 caractères.';return;}
    if(n!==cf){err.textContent='La confirmation ne correspond pas.';return;}
    if(n===tmp){err.textContent='Le nouveau mot de passe doit être différent de l’actuel.';return;}
    busy=true;err.textContent='Enregistrement…';
    fetch(SB+'/rest/v1/rpc/changer_mdp',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({p_id:c.id,p_ancien:tmp,p_nouveau:n})})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});}).then(function(x){busy=false;
        if(!x.ok){err.textContent=(x.j&&x.j.message)||'Changement refusé par le serveur.';return;}
        if(x.j!==true){err.textContent='Le mot de passe temporaire n’est plus valide — revenez en arrière et reconnectez-vous.';return;}
        ouvrir(c,n);})
      .catch(function(){busy=false;err.textContent='Réseau indisponible — réessayez.';});};}
/* Ouvre la session (même enregistrement local qu’avant : jamais de mot de passe) */
function ouvrirSession(c,mdp){var le=document.getElementById('le');if(le)le.textContent='Connexion…';
  jetonConnexion(c.id,mdp).then(function(auth){var u={id:c.id,prenom:c.prenom,nom:c.nom,role:c.role};u.auth=auth||null;localStorage.setItem('sa_admin_user',JSON.stringify(u));location.reload();});}
function sessionExpiree(){if(sessionExpiree.vu||!jget(SES_KEY,null))return;sessionExpiree.vu=true;var u=jget(SES_KEY,null);showLogin('Session expirée — reconnectez-vous.');document.getElementById('lu').value=u.id||'';}
/* Session expirée pendant que l'app est ouverte : l'écran de connexion revient, mais le formulaire du mot de passe temporaire
   avait été retiré au démarrage → avec un mot de passe temporaire, l'écran restait vide (cas réel du 2026-12-09). On le remet. */
var mdpFormGarde=null;
function showLogin(msg){var el=document.getElementById('login');el.style.display='flex';if(mdpFormGarde&&!document.getElementById('mdpForm')){var lf0=document.getElementById('loginForm');mdpFormGarde.style.display='none';lf0.parentNode.insertBefore(mdpFormGarde,lf0.nextSibling);}document.getElementById('loginForm').style.display='flex';if(msg)document.getElementById('le').textContent=msg;
  document.getElementById('loginForm').onsubmit=function(e){e.preventDefault();var u=document.getElementById('lu').value.trim().toLowerCase(),p=document.getElementById('lp').value,err=document.getElementById('le');err.textContent='Vérification…';
    fetch(SB+'/rest/v1/rpc/verifier_connexion',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({p_id:u,p_mdp:p})}).then(function(r){return r.json();}).then(function(rows){
      if(!Array.isArray(rows)||!rows.length){err.textContent='Identifiant ou mot de passe incorrect';return;}
      var c=rows[0];if(estTravailleur(c.role)&&c.role!=='superviseur'){err.textContent='Accès réservé à la supervision.';return;}
      if(c.doit_changer_mdp){err.textContent='';choisirMdp(c,p,ouvrirSession);return;}
      ouvrirSession(c,p);
    }).catch(function(){err.textContent='Réseau indisponible — réessayez.';});};}
window.addEventListener('DOMContentLoaded',function(){var user=jget('sa_admin_user',null);if(!user){showLogin();return;}
  document.getElementById('login').style.display='none';var mf=document.getElementById('mdpForm');if(mf){mdpFormGarde=mf;mf.parentNode.removeChild(mf);}/* formulaire du mot de passe temporaire : retiré une fois connecté, gardé de côté pour une session expirée */var c=new Comp(user);window.__admin=c;c.mount(document.getElementById('app'));});
})();
