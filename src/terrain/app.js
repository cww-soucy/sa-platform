(function(){
'use strict';
var SB='https://ldqvdiaewvhnukuaxdmc.supabase.co',KEY='sb_publishable_qVd_6eoAvwrDGs9u81woAg_RrMpTJxn';
var H={apikey:KEY,Authorization:'Bearer '+KEY};
/* ---------- Jeton de session (Supabase Auth — docs/sql/SECURISATION_ETAPE3*.sql) ----------
   Après la connexion, chaque requête à la base porte le jeton signé par le serveur (identifiant + rôle) au lieu de la seule
   clé publique. Il dure 1 h et se renouvelle avec le jeton de renouvellement, même après des heures hors réseau. Si le serveur
   refuse de le renouveler (compte désactivé, session révoquée), l'écran de connexion revient — rien d'autre n'est effacé.
   Sans jeton (session ouverte avant cette version), la clé publique sert encore tant que la base l'accepte. */
var SES_KEY='sa_terrain_user';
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
function get(p){return fetch(SB+'/rest/v1/'+p,{headers:H}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();});}
function post(p,b,pref,sig){return fetch(SB+'/rest/v1/'+p,{method:'POST',headers:Object.assign({'Content-Type':'application/json',Prefer:pref||'return=minimal'},H),body:JSON.stringify(b),signal:sig});}
function netMsg(e){var m=String(e&&e.message||e);return /Failed to fetch|NetworkError|Load failed/i.test(m)?'réseau injoignable':m;}
/* Un identifiant figure-t-il EXACTEMENT dans une liste « a, b, c » ? (le filtre serveur ilike.*id* accepte aussi les sous-chaînes) */
function hasId(list,id){return String(list||'').split(/,\s*/).indexOf(String(id))>=0;}
function jget(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
var JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
function pad(n){return n<10?'0'+n:''+n;}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function addDays(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x;}
function mondayOf(d){var x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function hhmm(d){return pad(d.getHours())+':'+pad(d.getMinutes());}
function dnum(d){return d.getDate()===1?'1er':String(d.getDate());}
function fd(s){if(!s)return'';var d=new Date(String(s).slice(0,10)+'T12:00:00');return dnum(d)+' '+MOIS[d.getMonth()];}
function fr(n){return String(n).replace('.',',');}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}
function minsFrom(s,e){if(!s||!e)return 0;var sp=s.split(':'),ep=e.split(':'),sm=parseInt(sp[0],10)*60+parseInt(sp[1],10),em=parseInt(ep[0],10)*60+parseInt(ep[1],10);if(em<sm)em+=1440;return Math.max(0,em-sm);}
function hrsFrom(s,e){return minsFrom(s,e)/60;}
function fmtH(h){if(!h||h<=0)return '0 h 00';var m=Math.round(h*60);return Math.floor(m/60)+' h '+pad(m%60);}
function fmtMin(m){return m>=60?Math.floor(m/60)+' h '+pad(m%60):m+' min';}
function clone(x){return JSON.parse(JSON.stringify(x));}
function emptyDay(){return{status:'idle',tasks:[],saved:false,kmArr:'',stopFiles:[],del:[]};}
function isBureau(l){var n=String(l||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();return /\b(entrepot|bureau|shop|garage)\b/.test(n);}
var LSK_OPS='sa_terrain_ftops',LSK_FT='sa_terrain_ft_';
/* ---------- Photos hors réseau : gardées dans IndexedDB ----------
   localStorage plafonne à ~5 Mo : quelques photos de salle mécanique suffisaient à le remplir, et la fiche
   (ou ses photos) était alors perdue. Les fiches et l'état du jour gardent seulement une référence « idb:… »,
   la photo elle-même est remise en place au moment de l'envoi, quand le réseau revient. */
var PH={mem:{},keys:{},
  open:function(){if(!PH._p)PH._p=new Promise(function(ok){try{var r=indexedDB.open('sa_terrain_photos',1);r.onupgradeneeded=function(){r.result.createObjectStore('p');};r.onsuccess=function(){ok(r.result);};r.onerror=function(){ok(null);};}catch(e){ok(null);}});return PH._p;},
  tx:function(mode,fn){return PH.open().then(function(db){if(!db)return null;return new Promise(function(ok){try{var t=db.transaction('p',mode),res=fn(t.objectStore('p'));t.oncomplete=function(){ok(res&&res.result!==undefined?res.result:true);};t.onerror=t.onabort=function(){ok(null);};}catch(e){ok(null);}});});},
  put:function(k,v){PH.mem[k]=v;return PH.tx('readwrite',function(st){return st.put({v:v,t:Date.now()},k);});},
  get:function(k){if(PH.mem[k]!=null)return Promise.resolve(PH.mem[k]);return PH.tx('readonly',function(st){return st.get(k);}).then(function(r){var v=r&&r.v||null;if(v)PH.mem[k]=v;return v;});},
  /* Toutes les photos gardées sur ce téléphone (récupération d'une signature) */
  all:function(){return PH.tx('readonly',function(st){var out=[],c=st.openCursor();c.onsuccess=function(){var cur=c.result;if(!cur)return;out.push({k:cur.key,v:cur.value&&cur.value.v,t:cur.value&&cur.value.t||0});cur.continue();};return{get result(){return out;}};}).then(function(r){return Array.isArray(r)?r:[];});},
  /* Efface les photos de plus de 21 jours qui ne sont plus référencées nulle part */
  purge:function(keep){var lim=Date.now()-21*864e5;return PH.tx('readwrite',function(st){var c=st.openCursor();c.onsuccess=function(){var cur=c.result;if(!cur)return;if(!keep[cur.key]&&(cur.value&&cur.value.t||0)<lim)cur.delete();cur.continue();};});}};
function isPh(x){return typeof x==='string'&&x.slice(0,11)==='data:image/'&&x.length>1000;}
function isRef(x){return typeof x==='string'&&x.slice(0,4)==='idb:';}
function phWalk(o,fn){if(Array.isArray(o)){var a=[];o.forEach(function(x){var y=phWalk(x,fn);if(y!==undefined)a.push(y);});return a;}
  if(o&&typeof o==='object'){var r={};Object.keys(o).forEach(function(k){var y=phWalk(o[k],fn);r[k]=y===undefined?null:y;});return r;}return fn(o);}
function phRefs(o,acc){acc=acc||{};phWalk(o,function(x){if(isRef(x))acc[x.slice(4)]=1;return x;});return acc;}
/* data:image → idb:clé (une fois la photo écrite) ; si IndexedDB est indisponible, l'objet reste tel quel */
function phOut(o){var w=[],r=phWalk(o,function(x){if(!isPh(x))return x;var k=PH.keys[x];if(!k){k=PH.keys[x]='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);w.push(PH.put(k,x).then(function(ok){if(!ok)throw 0;}));}return'idb:'+k;});
  return Promise.all(w).then(function(){return r;},function(){return o;});}
/* idb:clé → data:image (une photo introuvable est retirée plutôt que d'envoyer une référence) */
function phFill(o){return phWalk(o,function(x){if(!isRef(x))return x;var v=PH.mem[x.slice(4)];return v?v:undefined;});}
function phIn(o){var ks=Object.keys(phRefs(o));return Promise.all(ks.map(PH.get)).then(function(){return phFill(o);});}
/* Ferme une tâche active en portant l'état de validation choisi à la fermeture :
   closeComplete → auto-validée (toutes les tâches de l'ouvrage faites) ; closeForce → fermée « quand même »
   malgré des tâches manquantes : reste « à valider » et signalée au superviseur (forceValide + incomplet). */
function closeTask(t,op,at){t.end=at;t.hrs=hrsFrom(t.start,at);t.active=false;
  if(op.closeForce){t.forceValide=true;t.pendingValidation=true;t.pendingReason=t.pendingReason||'incomplet_force';if(op.closeManque)t.incomplet=op.closeManque;}
  else if(op.closeComplete){t.autoValide=true;}}
/* Applique UNE opération de punch à la liste des 7 jours — même format que SA Platform. Idempotent. */
function applyOp(days,op){
  days=clone(days||[]);while(days.length<7)days.push(emptyDay());
  var d=days[op.dayIdx];d.tasks=d.tasks||[];
  if(op.type==='start'){
    if(d.tasks.some(function(t){return t.opId===op.id;}))return days;
    d.tasks.forEach(function(t){if(t.active)closeTask(t,op,op.hhmm);});
    var mx=0;days.forEach(function(dd){(dd.tasks||[]).forEach(function(t){if(typeof t.id==='number'&&t.id>mx)mx=t.id;});});
    var t={id:mx+1,lieu:op.lieu,odt:op.odt||'',detail:op.detail||'',addr:op.addr||'',siteId:op.siteId||null,start:op.hhmm,startTs:op.ts,end:'',hrs:0,active:true,kmDep:op.kmDep||'',kmArr:'',files:[],gps:null,
      pendingValidation:!!op.pendingReason,pendingReason:op.pendingReason||null,sourceType:op.srcType||null,sourceId:op.srcId||null,sourceLabel:op.srcLabel||null,opId:op.id,k:op.id};
    t.k0=t.start+'|'+t.lieu;d.tasks.push(t);d.status='running';
  }else if(op.type==='stop'){
    var any=false;d.tasks.forEach(function(t){if(t.active){closeTask(t,op,op.hhmm);t.kmArr=op.kmArr||'';any=true;}});
    if(any){d.kmArr=op.kmArr||d.kmArr||'';d.status='done';}
  }else if(op.type==='autoclose'){
    var c=false;d.tasks.forEach(function(t){if(t.active){t.end='20:00';t.hrs=hrsFrom(t.start,'20:00');t.active=false;t.autoClosed=true;c=true;}});
    if(c)d.status='done';
  }else if(op.type==='gps'){
    d.tasks.forEach(function(t){if(t.opId===op.opId&&!t.gps)t.gps=op.gps;});
  }else if(op.type==='add'){
    /* Punch oublié ajouté par l'employé (réglage « Corrections des heures ») : fermé, tracé, à valider si le bureau l'exige */
    if(d.tasks.some(function(t){return t.opId===op.id;}))return days;
    var mx2=0;days.forEach(function(dd){(dd.tasks||[]).forEach(function(t){if(typeof t.id==='number'&&t.id>mx2)mx2=t.id;});});
    var at=new Date(op.ts).toISOString(),ap=op.appro!==false;
    var na={id:mx2+1,lieu:op.lieu,odt:'',detail:'',addr:'',siteId:op.siteId||null,start:op.start,end:op.end,hrs:hrsFrom(op.start,op.end),active:false,kmDep:'',kmArr:'',files:[],gps:null,
      pendingValidation:ap,pendingReason:ap?'correction_employe':null,opId:op.id,k:op.id,mod:op.ts,ajouteParEmploye:op.uid,ajouteLe:at,correctedBy:op.uid,correctedAt:at,motifCorrection:op.motif||'',
      hist:[{id:op.id,at:at,par:op.uid,action:'ajout',avant:null,apres:{lieu:op.lieu,start:op.start,end:op.end},motif:op.motif||''}]};
    na.k0=sig(na);d.tasks.push(na);d.tasks.sort(function(a,b){return String(a.start||'').localeCompare(String(b.start||''));});
    d.status=d.tasks.some(function(x){return x.active;})?'running':'done';
  }else if(op.type==='edit'||op.type==='delete'){
    /* Même protocole que SA Platform (v64) : identité stable k (+ k0 = signature d'origine), heure de modification
       mod, et pierre tombale dans d.del pour une suppression — sinon la synchro d'index.html ramènerait l'ancien punch.
       Trace (2026-12-10) : chaque correction garde qui, quand, avant / après et le motif (tâche.hist, ou la pierre tombale). */
    var tk=findTask(d,op);if(!tk)return days;
    var avant={lieu:tk.lieu||'',start:tk.start||'',end:tk.end||''},quand=new Date(op.ts).toISOString();
    if(op.type==='edit'){
      if(!tk.k){tk.k0=sig(tk);tk.k=op.id;}tk.mod=op.ts;tk.lieu=op.lieu;tk.start=op.start;
      if(op.end){tk.end=op.end;tk.active=false;}if(tk.end&&!tk.active)tk.hrs=hrsFrom(tk.start,tk.end);
      if(op.appro!==false){tk.pendingValidation=true;tk.pendingReason='correction_employe';}
      tk.correctedBy=op.uid;tk.correctedAt=quand;if(op.motif)tk.motifCorrection=op.motif;
      tk.hist=Array.isArray(tk.hist)?tk.hist:[];
      if(!tk.hist.some(function(h){return h.id===op.id;}))tk.hist.push({id:op.id,at:quand,par:op.uid,action:'modif',avant:op.avant||avant,apres:{lieu:tk.lieu,start:tk.start,end:tk.end||''},motif:op.motif||''});
    }else{
      d.del=d.del||[];if(!d.del.some(function(x){return x.at===op.ts;}))d.del.push({k:tk.k||'',sig:sig(tk),at:op.ts,par:op.uid||'',motif:op.motif||'',avant:avant,quand:quand});
      d.tasks=d.tasks.filter(function(x){return x!==tk;});
    }
    d.status=d.tasks.some(function(x){return x.active;})?'running':(d.tasks.length?'done':'idle');
  }
  return days;
}
function sig(t){return(t.start||'')+'|'+(t.lieu||'');}
function findTask(d,op){return(d.tasks||[]).filter(function(t){return(op.k&&t.k===op.k)||sig(t)===op.sig||(t.k0&&t.k0===op.sig);})[0]||null;}
var HM=/^([01]\d|2[0-3]):[0-5]\d$/;
function rid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
/* Ajustements d'un site (ouvrage_ajustements) : étapes et points retirés ou ajoutés, sur le terrain ou au bureau */
function adjDe(sid){return(REF.adj||[]).filter(function(r){return String(r.site_id)===String(sid)&&r.actif!==false;});}
/* Ouvrage d'inspection : le bassin choisi avec ses retraits ; site sans bassin déclaré : « site:<id> » */
function ouvrageInsp(s,bsel){var a=adjDe(s.id);if(bsel)return window.SAHiv.avecAjustements([bsel],a)[0];return{id:'site:'+s.id,insp:{exclus:a.filter(function(r){return!r.bassin_id&&r.domaine==='insp'&&r.action==='exclure';}).map(function(r){return r.ref;})}};}
function noBon(prefix){var d=new Date();return prefix+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+(Math.floor(Math.random()*900)+100);}
function cap(s){s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1);}
/* Type d'un travail tel que choisi dans sa-admin (Entretien, Réparation, Mise en eau…) */
var TYPE_LAB={installation:'Installation',entretien:'Entretien',reparation:'Réparation',inspection:'Inspection',miseeneau:'Mise en eau',hivernement:'Hivernement',livraison:'Livraison',autre:'Autre'};
function typeLab(v){return TYPE_LAB[v]||cap(v);}
function titreTravail(o,n,def){var ty=typeLab(o&&o.type),d=String((o&&o.descr)||'').split('\n')[0].trim();if(d&&ty&&d.toLowerCase().indexOf(ty.toLowerCase())===0)ty='';return((ty&&d)?ty+' · '+d:(ty||d||def||'')).slice(0,n||90);}

/* ---------- Données de référence (types, sites, contrats) : cache local pour le hors-ligne ---------- */
var REF={types:{},sites:{},list:[],cat:[],gab:[],adj:[]};
function villeOf(addr){var p=String(addr||'').split(',').map(function(x){return x.trim();}).filter(function(x){return x&&!/^(qc|québec|quebec|canada)$/i.test(x)&&!/[a-z]\d[a-z]\s?\d[a-z]\d/i.test(x);});return p.length>1?p[p.length-1].replace(/^Ville de\s+/i,''):'';}
function buildRef(raw){
  /* Catalogue des produits chez les clients (sa-admin › Produits chez les clients) : produits suivis en plus par site */
  REF.pcli=raw.pcli&&typeof raw.pcli==='object'?raw.pcli:{};
  REF.cat=Array.isArray(raw.cat)?raw.cat:[];REF.gab=Array.isArray(raw.gab)?raw.gab:[];REF.adj=Array.isArray(raw.adj)?raw.adj:[];
  REF.types={};(raw.types||[]).forEach(function(t){REF.types[t.code]={label:t.label,court:t.court||t.label,norme:t.norme||'',fields:t.fields||[],checks:t.checks||[],produits:t.produits||[],photo:t.photo||'Vue d’ensemble du bassin'};});
  var ct={};(raw.contrats||[]).forEach(function(c){ct[c.site_id]=c;});
  REF.sites={};REF.list=[];
  (raw.sites||[]).forEach(function(s){var c=ct[s.id];var code=(c&&c.type_code&&REF.types[c.type_code])?c.type_code:'GEN';
    /* Bassins déclarés dans la fiche du site (sa-admin / SA Platform) : chacun peut avoir ses propres paramètres de relevé */
    var bs=(Array.isArray(s.bassins)?s.bassins:[]).filter(function(b){return b&&String(b.nom||'').trim();}).map(function(b,i){return{id:String(b.id||('b'+i)),nom:String(b.nom).trim(),code:(b.type_code&&REF.types[b.type_code])?b.type_code:code,type:b.type||'',type_code:b.type_code||'',hiv:b.hiv||null,insp:b.insp||null,first:i===0};});
    var o={id:String(s.id),nom:s.nom||'(sans nom)',ville:villeOf(s.addr),addr:s.addr||'',type:code,bassin:'',bassins:bs,contrat:(c&&c.code)||'',client:'',interne:s.type==='interne'||isBureau(s.nom)};REF.sites[o.id]=o;if(!/^Fusionné →/.test(s.notes||''))REF.list.push(o);});
}
function siteById(id){return REF.sites[String(id)]||null;}
function pseudoSite(nom,addr){var id='x:'+norm(nom||addr||'inconnu').replace(/ /g,'-');
  if(!REF.sites[id])REF.sites[id]={id:id,nom:nom||addr||'Site non répertorié',ville:villeOf(addr),addr:addr||'',type:'GEN',bassin:'',contrat:'',client:'',interne:isBureau(nom)};return REF.sites[id];}
function matchSite(a,b){var keys=[a,b].filter(Boolean).map(norm).filter(Boolean);if(!keys.length)return null;
  for(var i=0;i<REF.list.length;i++){var n=norm(REF.list[i].nom);if(keys.indexOf(n)>=0)return REF.list[i];}
  for(var j=0;j<REF.list.length;j++){var m=norm(REF.list[j].nom);if(m.length>4&&keys.some(function(k){return k.indexOf(m)>=0||m.indexOf(k)>=0&&k.length>4;}))return REF.list[j];}
  return null;}
var TYPE_FALLBACK=null;
/* Niveau des produits sur place (réapprovisionnement) : liste des produits du site = produits des types de ses bassins, sans doublon */
function produitsSite(s){var seen={},out=[],codes=(s.bassins&&s.bassins.length)?s.bassins.map(function(b){return b.code;}):[s.type];
  codes.forEach(function(c){(TY(c).produits||[]).forEach(function(p){var k=String(p[0]||'').trim();if(!k||seen[k.toLowerCase()])return;seen[k.toLowerCase()]=1;out.push({nom:k,unite:p[1]||''});});});
  /* + produits ajoutés pour ce site dans sa-admin (catalogue « produits_clients ») */
  var P=(REF.pcli&&REF.pcli.produits)||[],ex=(REF.pcli&&REF.pcli.sites&&REF.pcli.sites[String(s.id)])||[];
  (Array.isArray(ex)?ex:[]).forEach(function(n){var k=String(n||'').trim();if(!k||seen[k.toLowerCase()])return;seen[k.toLowerCase()]=1;var c=P.filter(function(x){return String(x&&x.nom||'').toLowerCase()===k.toLowerCase();})[0];out.push({nom:k,unite:(c&&c.unite)||''});});return out;}
function nivId(t){return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function TY(code){return REF.types[code]||REF.types.GEN||{label:'Bassin',court:'Bassin',norme:'',fields:[],checks:[],produits:[],photo:'Vue d’ensemble'};}

/* ---------- Composant ---------- */
function Comp(user){
  var self=this;this.user=user;this.today=iso(new Date());
  this.rootRef={current:null};this.contentRef={current:null};this.sigRef={current:null};
  this.jobs=[];this.days=[];this.punch=null;this.last={};this.hours=null;this.bureau='';this.me={nom:(user.prenom+' '+user.nom).trim(),role:cap(user.dept||'Technicien'),dept:user.dept||'—',tel:user.tel||'—'};
  this.online=navigator.onLine;this.syncAt=null;this.loadErr={};this.sendErr='';this.queueN=(jget('sa_terrain_queue',[])).length;
  var prefs=jget('sa_terrain_prefs',{});this.prefs={sun:!!prefs.sun,big:!!prefs.big};
  var saved=jget('sa_terrain_state_'+user.id+'_'+this.today,{});
  this.inv=[];this.bons=[];this.hivRep={};this.hivPrevu={};this.lastSortie=null;this._sig={strokes:[],w:0};
  this.dem=[];this.ft=jget(LSK_FT+user.id+'_'+iso(mondayOf(new Date())),null);this.state=Object.assign({pf:{q:'',lieu:'',siteId:null,odt:'',detail:'',km:'',src:null},sf:{km:''},demande:null,demChip:null,demandeTxt:'',screen:'today',logTab:'sortie',sortie:{},invQ:'',bonSel:null,signer:'',hivFilter:'todo',hivSel:null,hivData:{},hivPh:{},hivSent:{},demPhoto:null,pe:null,openJob:null,vals:{},touched:{},checks:{},prods:{},photo:{},photoData:{},notes:{},validated:{},sync:{},pts:{},acts:{},niv:{},step:{},planDay:0,toast:null,soon:''},saved);
  this.state.toast=null;this.state.screen='today';this.state.pf={q:'',lieu:'',siteId:null,odt:'',detail:'',km:'',src:null};this.state.sf={km:''};
  /* Saisie en cours (punch, fin de journée, correction, demande, sortie) retrouvée après une sortie involontaire de l'app */
  var br=jget(BRK+user.id,null);this._recup=false;
  if(br&&br.jour===this.today&&Date.now()-(br.t||0)<12*3600e3){var self0=this;['pf','sf','pe','demande','demChip','demandeTxt','sortie','soLoc','signer'].forEach(function(k){if(br[k]!==undefined&&br[k]!==null)self0.state[k]=br[k];});
    if(['punchform','stopform','punchedit','demandes'].indexOf(br.screen)>=0&&(br.screen!=='punchedit'||br.pe))this.state.screen=br.screen;this._recup=true;}
}
var BRK='sa_terrain_brouillon_';
/* Vrai quand l'écran contient une saisie qui n'est pas encore enregistrée (les fiches, elles, sont déjà gardées sur l'appareil) */
Comp.prototype.saisieEnCours=function(){var s=this.state,scr=s.screen,pf=s.pf||{};
  if(scr==='punchform'&&(pf.odt||pf.detail||pf.km||(pf.lieu&&!pf.siteId)))return true;
  if(scr==='stopform'&&s.sf&&s.sf.km)return true;
  if(scr==='punchedit'&&s.pe)return true;
  if(s.demande&&(s.demandeTxt||s.demChip||s.demPhoto))return true;
  if(s.sortie&&Object.keys(s.sortie).some(function(k){return s.sortie[k]>0;}))return true;
  if(s.bonSel&&String(s.signer||'').trim())return true;
  return false;};
Comp.prototype.brouillon=function(){var s=this.state,k=BRK+this.user.id;
  if(!this.saisieEnCours()){try{localStorage.removeItem(k);}catch(e){}return;}
  jset(k,{t:Date.now(),jour:this.today,screen:s.screen,pf:s.pf,sf:s.sf,pe:s.pe,demande:s.demande,demChip:s.demChip,demandeTxt:s.demandeTxt,sortie:s.sortie,soLoc:s.soLoc,signer:s.signer});};
/* Geste ou bouton « retour » du téléphone : revient à l'écran précédent de l'app au lieu de la quitter ;
   une saisie en cours reste à l'écran (Annuler pour l'abandonner). */
Comp.prototype.armerRetour=function(){if(this._arme)return;try{history.pushState({saRetour:1},'');this._arme=true;}catch(e){}};
Comp.prototype.retour=function(){var s=this.state,scr=s.screen;
  if(this.saisieEnCours()){this.flash('Saisie en cours — touchez « Annuler » pour la quitter');return true;}
  if(s.demande){this.setState({demande:null});return true;}
  if(scr==='punchedit'){this.setState({pe:null,screen:'temps'});return true;}
  if(scr==='commView'){this.go('comm');return true;}
  if(scr==='hivForm'){this.setState({hivSel:null,screen:'hivernage'});return true;}
  if(scr!=='today'){this.go('today');return true;}
  return false;};
Comp.prototype.persist=function(){var s=this.state,keep={vals:s.vals,touched:s.touched,checks:s.checks,prods:s.prods,photo:s.photo,notes:s.notes,validated:s.validated,sync:s.sync,photoData:s.photoData,pts:s.pts,acts:s.acts,niv:s.niv,step:s.step,hivData:s.hivData,hivPh:s.hivPh,hivSent:s.hivSent};
  var self=this,n=this._pseq=(this._pseq||0)+1,key='sa_terrain_state_'+this.user.id+'_'+this.today;
  phOut(keep).then(function(k2){if(n!==self._pseq)return;if(!jset(key,k2)){k2.photoData={};jset(key,k2);}});};
Comp.prototype.setState=function(p){var n=typeof p==='function'?p(this.state):p;this.state=Object.assign({},this.state,n);this.persist();this.brouillon();this.update();
  if(this.state.screen!=='today'||this.state.demande)this.armerRetour();};
Comp.prototype.flash=function(t){var s=this;clearTimeout(this._tt);this.state.toast=t;this.update();this._tt=setTimeout(function(){s.state.toast=null;s.update();},2600);};
Comp.prototype.go=function(s){this.setState({screen:s});var c=this.contentRef.current;if(c)c.scrollTop=0;if(s==='logistique')this.loadLog();if(s==='hivernage')this.loadHiv();if(s==='comm')this.loadComm();};
Comp.prototype.applyTheme=function(){var el=this.rootRef.current;if(!el)return;
  var SUN={'--color-bg':'#ffffff','--color-surface':'#ededed','--color-text':'#000000','--color-divider':'rgba(0,0,0,.6)','--color-accent':'#1d2d3d','--color-accent-600':'#000000','--color-accent-700':'#1d2d3d','--color-accent-800':'#000000','--color-accent-200':'#94bce3','--color-accent-300':'#416180','--color-neutral-500':'#6a6a6d','--color-neutral-600':'#3a3a3c','--color-neutral-700':'#2b2b2d'};
  var on=this.prefs.sun;Object.keys(SUN).forEach(function(k){if(on)el.style.setProperty(k,SUN[k]);else el.style.removeProperty(k);});
  el.style.fontWeight=on?'500':'';var c=this.contentRef.current;if(c)c.style.zoom=this.prefs.big?'1.12':'';};
Comp.prototype.setPref=function(k){this.prefs[k]=!this.prefs[k];jset('sa_terrain_prefs',this.prefs);this.update();};
Comp.prototype.curJob=function(){var id=this.state.openJob,j=id&&this.jobs.filter(function(x){return x.id===id;})[0];if(j)return j;
  /* Ouvert par le code QR d'un site (terrain.html?site=ID) : la visite du jour à ce site, sinon une visite hors tournée */
  if(id&&String(id).indexOf('qr:')===0){var sid=String(id).slice(3);j=this.jobs.filter(function(x){return x.site===sid;})[0];
    return j||{id:id,date:this.today,site:sid,h:'',fin:'',statut:'à venir',tache:'Visite — code QR du site',rec:''};}
  if(this.punch){var p=this.punch;j=this.jobs.filter(function(x){return x.site===String(p.siteId);})[0];if(j)return j;
    var s=siteById(p.siteId)||matchSite(p.lieu,p.addr)||pseudoSite(p.lieu,p.addr);
    return{id:'punch',site:s.id,h:p.start||'',fin:'',statut:'en cours',tache:'Punch en cours',rec:''};}
  return null;};
Comp.prototype.dec=function(step){return(String(step).split('.')[1]||'').length;};
Comp.prototype.fmt=function(v,step){return Number(v).toFixed(this.dec(step)).replace('.',',');};
/* Pas de saisie calibré : un pas trop grossier pour la zone du contrat (ex. pH 7,3–7,6 au pas de 0,5 ne donnait que 7,2 ou 7,8)
   est ramené à une valeur ronde qui laisse au moins 3 crans dans la zone. */
var PAS_RONDS=[0.01,0.02,0.05,0.1,0.2,0.5,1,2,5,10,20,50,100];
Comp.prototype.stepOf=function(f){var s=+f.step||1;if(f.kind!=='range'||!(f.hi>f.lo))return s;var m=Math.min(s,(f.hi-f.lo)/3);return PAS_RONDS.filter(function(x){return x<=m+1e-9;}).pop()||s;};
/* Température : affichage et saisie en °C ou °F au choix du technicien (gardé sur le téléphone) ; toujours enregistrée en °C */
Comp.prototype.isTemp=function(f){return f.key==='temp'||/°\s*C/i.test(f.unit||'');};
Comp.prototype.tempF=function(v){var K='sa_terrain_temp_f';if(v===undefined){try{return localStorage.getItem(K)==='1';}catch(e){return false;}}try{localStorage.setItem(K,v?'1':'0');}catch(e){}this.update();};
/* Saisie au clavier : n'importe quelle valeur (même hors de l'échelle du curseur), virgule ou point, 2 décimales */
Comp.prototype.setValRaw=function(sid,f,v){v=Math.round(v*100)/100;this.setState(function(s){var a={},b={};a[sid]=Object.assign({},s.vals[sid]||{});a[sid][f.key]=v;b[sid]=Object.assign({},s.touched[sid]||{});b[sid][f.key]=1;
    return{vals:Object.assign({},s.vals,a),touched:Object.assign({},s.touched,b),numEdit:null};});};
/* Bouton − / + maintenu : répète après 0,4 s, de plus en plus vite */
Comp.prototype.hold=function(fn){var self=this;this.unhold();var n=0;this._holdT=setTimeout(function tick(){fn();n++;self._holdT=setTimeout(tick,n>8?40:90);},400);
  var stop=function(){self.unhold();window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop);};window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);};
Comp.prototype.unhold=function(){clearTimeout(this._holdT);this._holdT=null;};
Comp.prototype.setVal=function(sid,f,v,step){var self=this;step=step||this.stepOf(f);v=Math.min(f.max,Math.max(f.min,Math.round(v/step)*step));v=+v.toFixed(Math.max(this.dec(step),this.dec(f.step)));
  this.setState(function(s){var a={},b={};a[sid]=Object.assign({},s.vals[sid]||{});a[sid][f.key]=v;b[sid]=Object.assign({},s.touched[sid]||{});b[sid][f.key]=1;
    return{vals:Object.assign({},s.vals,a),touched:Object.assign({},s.touched,b)};});};
Comp.prototype.open=function(id){this.setState({openJob:id});this.go('fiche');var j=this.jobs.filter(function(x){return x.id===id;})[0];if(j)this.loadLast(j.site);};
Comp.prototype.closeFiche=function(){this.setState({openJob:null});this.go('today');};
Comp.prototype.soon=function(t){this.setState({soon:t});this.go('soon');};

/* ---------- Chargements ---------- */
Comp.prototype.loadRef=function(){var self=this;var cached=jget('sa_terrain_ref',null);if(cached)buildRef(cached);
  return Promise.all([get('types_bassin?select=*'),get('sites?select=id,nom,addr,notes,bassins,type'),get('contrats?select=*'),get('inspection_points?select=*&actif=eq.true').catch(function(){return null;}),get('gabarits_hivernage?select=*').catch(function(){return null;}),get('ouvrage_ajustements?select=*&actif=eq.true').catch(function(){return null;}),get('logistique_config?select=value&id=eq.produits_clients').catch(function(){return null;})]).then(function(r){var raw={types:r[0],sites:r[1],contrats:r[2],cat:r[3]||(cached&&cached.cat)||[],gab:r[4]||(cached&&cached.gab)||[],adj:r[5]||(cached&&cached.adj)||[],pcli:r[6]?((r[6][0]&&r[6][0].value)||{}):((cached&&cached.pcli)||{})};
    /* ajustements faits sur ce téléphone et pas encore envoyés : gardés jusqu’à leur envoi */
    var enAttente=jget('sa_terrain_queue',[]).filter(function(x){return x._t==='ouvrage_ajustements'||x._t==='inspection_points';});enAttente.forEach(function(x){if(x._t==='inspection_points'){if(!raw.cat.some(function(p){return p.id===x.id;}))raw.cat=raw.cat.concat([x]);}else if(x._m==='PATCH')raw.adj=raw.adj.filter(function(a){return'annul-'+a.id!==x.id;});else if(!raw.adj.some(function(a){return a.id===x.id;}))raw.adj=raw.adj.concat([x]);});jset('sa_terrain_ref',raw);buildRef(raw);self.syncAt=new Date();self.okLoad('ref');self.nivSonde();}).catch(function(e){self.failLoad('ref','sites et contrats'+(cached?' (copie locale utilisée)':''),e);});};
/* La section « Niveau des produits » n'apparaît que si la base a la table niveaux_produits (MIGRATION_2026-11-30_niveaux_produits.sql).
   Réponse gardée sur le téléphone : hors réseau, on garde la dernière connue. */
Comp.prototype.nivSonde=function(){var self=this;get('niveaux_produits?select=id&limit=1').then(function(){if(!self._nivOk){self._nivOk=true;jset('sa_terrain_niv_ok',true);self.update();}})
  .catch(function(e){if(/HTTP (404|400)/.test(String(e&&e.message))){self._nivOk=false;jset('sa_terrain_niv_ok',false);self.update();}});};
Comp.prototype.nivOk=function(){if(this._nivOk==null)this._nivOk=!!jget('sa_terrain_niv_ok',false);return this._nivOk;};
Comp.prototype.setNiv=function(sk,nom,patch){this.setState(function(s2){var o=Object.assign({},s2.niv||{}),x=Object.assign({},o[sk]||{});x[nom]=Object.assign({},x[nom]||{},patch);o[sk]=x;return{niv:o};});};
Comp.prototype.loadJobs=function(){var self=this,uid=encodeURIComponent(this.user.id),d0=this.today,d6=iso(addDays(new Date(),6));
  var q=[get('workorders?select=id,client,site,type,date,heure_debut,heure_fin,ordre,assigne,status,descr,notes,odt,tasks,groupe_id,req_bassin,req_photo,req_notes&date=gte.'+d0+'&date=lte.'+d6+'&assigne=ilike.*'+uid+'*'),
    get('planning_tasks?select=id,titre,descr,emp,site_id,site_nom,date_debut,date_fin,heure_debut,heure_fin,ordre,statut,recurrence,wo_id,plan_id&date_debut=lte.'+d6+'&date_fin=gte.'+d0+'&emp=ilike.*'+uid+'*'),
    get('plan?select=id,client,addr,date,heure,heure_fin,ordre,emp,site_id,descr,notes,type,status&date=gte.'+d0+'&date=lte.'+d6+'&emp=ilike.*'+uid+'*')];
  var me=this.user.id,ck='sa_terrain_jobs_'+me,cached=jget(ck,null);
  /* Tournée gardée sur le téléphone : la page rouverte sans réseau (salle mécanique) affiche quand même les visites du jour */
  if(cached&&cached.d===this.today&&!this.jobs.length){this.jobsFromRows(cached.r);this.update();}
  /* Bon de travail prolongé au bureau (« Prolonger ») : la journée de plus est une tâche planning liée (wo_id) ; on relit le bon
     lui-même, même s'il date d'avant cette semaine, pour l'afficher tel quel ce jour-là (tâches, notes, photos) */
  return Promise.all(q).then(function(r){var have={},need=[];r[0].forEach(function(w){have[w.id]=1;});
    r[1].forEach(function(t){if(t.wo_id&&!have[t.wo_id]&&need.indexOf(t.wo_id)<0)need.push(t.wo_id);});
    if(!need.length)return r.concat([[]]);
    return get('workorders?select=id,client,site,type,date,assigne,status,descr,notes,odt,tasks,groupe_id,req_bassin,req_photo,req_notes&id=in.('+need.map(encodeURIComponent).join(',')+')')
      .then(function(x){return r.concat([x.filter(function(w){return need.indexOf(w.id)>=0;})]);},function(){return r.concat([[]]);});})
  .then(function(r){jset(ck,{d:self.today,r:r});self.jobsFromRows(r);self.syncAt=new Date();self.okLoad('jobs');}).catch(function(e){self.failLoad('jobs','tournée du jour',e);});};
/* Numérotation des tâches d'un bon : réglage de l'équipe dans sa-admin (affichage_regles « admin|reglage:bons », numérotées par défaut) */
function numTaches(self){var L=(self&&self.affRegles)||jget('sa_terrain_affichage',[]),r=(Array.isArray(L)?L:[]).filter(function(x){return x&&x.id==='admin|reglage:bons';})[0];return!(r&&r.masques&&r.masques.numeroter===false);}
/* Travaux à faire saisis au bureau (SA Platform / sa-admin) : description complète, notes et liste de tâches du bon de travail */
function todoView(t,h,self){var n=t.tasks.length,nd=t.tasks.filter(function(x){return x.done;}).length;
  return{quoi:t.quoi,titre:t.titre,h:h||'',descr:t.descr,hasDescr:!!t.descr,notes:t.notes,hasNotes:!!t.notes,hasTasks:n>0,nTxt:n?nd+'/'+n+' fait'+(nd>1?'s':''):'',
    tasks:t.tasks.map(function(x,i){return{num:numTaches(self)?(i+1)+'.':'',label:x.label,mark:x.done?'✓':'',box:x.done?'☑':'☐',deco:x.done?'line-through':'none',op:x.done?0.6:1,on:x.done?'true':'false',
      aria:(x.done?'Décocher : ':'Cocher : ')+x.label,go:function(){if(self&&t.wo)self.toggleTask(t,x);}};})};}
/* Clé d'une tâche dans workorders.tasks : son id (SA Platform en donne un), sinon son libellé */
/* Ordre d'exécution (1, 2, 3…) saisi par le superviseur : les arrêts numérotés d'abord, puis l'heure de début */
function ordreNum(v){var n=parseInt(v,10);return n>0?n:null;}
function parOrdre(a,b){var oa=ordreNum(a.o)||999,ob=ordreNum(b.o)||999;return oa-ob||(a.h||'99').localeCompare(b.h||'99');}
/* Libellé court du créneau : « 1. 08:00–10:30 », « 08:00 », « 2. » */
function creneauTxt(o,h,fin){o=ordreNum(o);var t=h?(fin&&fin>h?h+'–'+fin:h):'';return((o?o+'. ':'')+t).trim();}
function taskKey(x){return x.id?String(x.id):'label:'+x.label;}
function todoOf(quoi,titre,descr,notes,tasks,wo){if(typeof tasks==='string'){try{tasks=JSON.parse(tasks);}catch(e){tasks=[];}}
  tasks=(Array.isArray(tasks)?tasks:[]).map(function(t){return typeof t==='string'?{label:t,done:false}:{id:t&&t.id,label:String((t&&(t.label||t.titre||t.text))||'').trim(),done:!!(t&&t.done)};}).filter(function(t){return t.label;});
  descr=String(descr||'').trim();notes=String(notes||'').trim();return{wo:wo||null,quoi:quoi,titre:titre,descr:descr,notes:notes,tasks:tasks,vide:!descr&&!notes&&!tasks.length};}
Comp.prototype.jobsFromRows=function(r){var self=this,me=this.user.id;
  var coches={};jget('sa_terrain_queue',[]).forEach(function(q){if(q._m==='TASK')coches[q.wo+'|'+q.key]=q.done;});
  var coche=function(w){var ts=w.tasks;if(typeof ts==='string'){try{ts=JSON.parse(ts);}catch(e){ts=[];}}if(!Array.isArray(ts))return w;
    return Object.assign({},w,{tasks:ts.map(function(t){if(!t||typeof t!=='object')return t;var k=w.id+'|'+taskKey({id:t.id,label:String(t.label||t.titre||t.text||'').trim()});return k in coches?Object.assign({},t,{done:coches[k]}):t;})});};
  r=[r[0].map(coche),r[1],r[2],(r[3]||[]).map(coche)];{var wo=r[0].filter(function(w){return hasId(w.assigne,me);}),pt=r[1].filter(function(t){return hasId(t.emp,me);}),pl=r[2].filter(function(p){return hasId(p.emp,me);});var all=[];
    var woIds={},plIds={};wo.forEach(function(w){woIds[w.id]=1;});pl.forEach(function(p){plIds[p.id]=1;});
    var woJob=function(w,date,rec,t){var s=matchSite(w.client,w.site)||pseudoSite(w.client,w.site),tache=titreTravail(w,90,'Bon de travail');
      return{id:'wo:'+w.id,odt:String(w.odt||'').trim(),date:date,site:s.id,h:t?(t.heure_debut||''):(w.heure_debut||''),fin:t?(t.heure_fin||''):(w.heure_fin||''),o:t?t.ordre:w.ordre,statut:(w.status==='termine'||w.status==='complete'||w.status==='facture')?'fait':'à venir',tache:t?'Suite · '+tache:tache,rec:rec,req:{b:!!w.req_bassin,p:!!w.req_photo,n:!!w.req_notes},todo:todoOf('Bon de travail',typeLab(w.type)||'Bon de travail',w.descr,w.notes,w.tasks,w.id)};};
    wo.forEach(function(w){all.push(woJob(w,w.date,w.groupe_id?'Visite récurrente':''));});
    /* Journées de plus d'un bon prolongé : le bon lui-même ces jours-là, jamais deux fois le même jour */
    var woTous={};r[0].concat(r[3]).forEach(function(w){woTous[w.id]=w;});
    pt=pt.filter(function(t){var w=t.wo_id&&t.statut!=='annule'&&woTous[t.wo_id];if(!w||!w.date)return true;
      for(var i=0;i<7;i++){var dd=iso(addDays(new Date(),i));if(dd>=t.date_debut&&dd<=t.date_fin&&dd!==w.date&&!all.some(function(j){return j.id==='wo:'+w.id&&j.date===dd;}))all.push(woJob(w,dd,'',t));}
      return false;});
    pl.forEach(function(p){var s=(p.site_id&&siteById(p.site_id))||matchSite(p.client,p.addr)||pseudoSite(p.client,p.addr);
      all.push({id:'pl:'+p.id,date:p.date,site:s.id,h:p.heure||'',fin:p.heure_fin||'',o:p.ordre,statut:p.status==='termine'?'fait':'à venir',tache:titreTravail(p,90,'Intervention'),rec:'',todo:todoOf('Créneau',typeLab(p.type)||'Intervention',p.descr,p.notes,[])});});
    pt.forEach(function(t){if((t.wo_id&&woIds[t.wo_id])||(t.plan_id&&plIds[t.plan_id]))return;
      var s=(t.site_id&&siteById(t.site_id))||matchSite(t.site_nom,'')||pseudoSite(t.site_nom||t.titre,'');
      for(var i=0;i<7;i++){var dd=iso(addDays(new Date(),i));if(dd>=t.date_debut&&dd<=t.date_fin)all.push({id:'pt:'+t.id+':'+dd,date:dd,site:s.id,h:t.heure_debut||'',fin:t.heure_fin||'',o:t.ordre,statut:t.statut==='termine'?'fait':'à venir',tache:t.titre||'Tâche',rec:t.recurrence?'Récurrent':'',todo:todoOf('Tâche planning',t.titre||'Tâche',t.descr,'',[])});}});
    all.forEach(function(j){j.hl=creneauTxt(j.o,j.h,j.fin);});
    self.jobs=all.filter(function(j){return j.date===self.today;}).sort(parOrdre);
    self.days=[];for(var i=0;i<7;i++){var dt=addDays(new Date(),i),ds=iso(dt);
      self.days.push({dow:JOURS[dt.getDay()].slice(0,3),num:dnum(dt),title:(i===0?'Aujourd’hui · ':'')+JOURS[dt.getDay()].toLowerCase()+' '+dnum(dt)+' '+MOIS[dt.getMonth()],
        items:all.filter(function(j){return j.date===ds;}).sort(parOrdre).map(function(j){return[j.hl,j.site,j.tache,j.rec,j.todo];})});}
  }};
/* Cocher une tâche du bon de travail : affiché tout de suite, envoyé par la file d'attente (hors réseau compris) */
Comp.prototype.toggleTask=function(t,x){var done=!x.done,key=taskKey(x),now=new Date().toISOString();
  this.jobs.forEach(function(j){if(j.todo&&j.todo.wo===t.wo)j.todo.tasks.forEach(function(y){if(taskKey(y)===key)y.done=done;});});
  this.days.forEach(function(d){d.items.forEach(function(it){var td=it[4];if(td&&td.wo===t.wo)td.tasks.forEach(function(y){if(taskKey(y)===key)y.done=done;});});});
  var ck='sa_terrain_jobs_'+this.user.id,c=jget(ck,null);if(c&&c.r&&c.r[0]){c.r[0].forEach(function(w){if(w.id===t.wo&&Array.isArray(w.tasks))w.tasks=w.tasks.map(function(y){return y&&typeof y==='object'&&taskKey({id:y.id,label:String(y.label||y.titre||y.text||'').trim()})===key?Object.assign({},y,{done:done}):y;});});jset(ck,c);}
  this.enqueue({_t:'workorders',_m:'TASK',id:'tache-'+t.wo+'-'+key,wo:t.wo,key:key,label:x.label,done:done,par:this.user.id,at:now});};
/* Relit le bon de travail, change seulement cette tâche, et n'écrit que si personne ne l'a modifié entre-temps (updated_at) */
function envoyerTache(item,essai){return get('workorders?id=eq.'+encodeURIComponent(item.wo)+'&select=tasks,updated_at').then(function(r){
  if(!r[0])return true;var ts=r[0].tasks;if(typeof ts==='string'){try{ts=JSON.parse(ts);}catch(e){ts=[];}}ts=Array.isArray(ts)?ts.slice():[];
  var i=-1;ts.forEach(function(t,k){if(i<0&&t&&typeof t==='object'&&taskKey({id:t.id,label:String(t.label||t.titre||t.text||'').trim()})===item.key)i=k;});
  if(i<0||!!ts[i].done===item.done)return true;
  ts[i]=Object.assign({},ts[i],{done:item.done,doneBy:item.done?item.par:null,doneAt:item.done?item.at:null});
  var u=r[0].updated_at,q='id=eq.'+encodeURIComponent(item.wo)+'&updated_at='+(u?'eq.'+encodeURIComponent(u):'is.null');
  return fetch(SB+'/rest/v1/workorders?'+q,{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=representation'},H),body:JSON.stringify({tasks:ts,updated_at:new Date().toISOString()})})
    .then(function(p){if(!p.ok)throw new Error('HTTP '+p.status);return p.json();}).then(function(rows){if(rows.length)return true;if(essai>=4)throw new Error('bon de travail modifié pendant l’envoi');return envoyerTache(item,essai+1);});});}
Comp.prototype.weekKey=function(){return iso(mondayOf(new Date()));};
Comp.prototype.ftSet=function(row){this.ft={days:row.days,updated_at:row.updated_at,total_h:row.total_h};jset(LSK_FT+this.user.id+'_'+this.weekKey(),this.ft);};
Comp.prototype.ops=function(){return jget(LSK_OPS,[]);};
Comp.prototype.viewDays=function(){var wk=this.weekKey(),d=this.ft&&this.ft.days?this.ft.days:[];d=clone(d);while(d.length<7)d.push(emptyDay());this.ops().forEach(function(op){if(op.week===wk)d=applyOp(d,op);});return d;};
/* Semaine affichée dans l'onglet Temps (0 = cette semaine, -1 = la précédente…) : les feuilles passées sont lues à la demande */
Comp.prototype.tWeek=function(){return iso(addDays(mondayOf(new Date()),7*(this.state.tOff||0)));};
Comp.prototype.ftOf=function(wk){if(wk===this.weekKey())return this.ft;this.fts=this.fts||{};if(this.fts[wk]===undefined){var c=jget(LSK_FT+this.user.id+'_'+wk,null);if(c)this.fts[wk]=c;}return this.fts[wk];};
Comp.prototype.viewDaysWk=function(wk){if(wk===this.weekKey())return this.viewDays();var f=this.ftOf(wk),d=f&&f.days?clone(f.days):[];while(d.length<7)d.push(emptyDay());this.ops().forEach(function(op){if(op.week===wk)d=applyOp(d,op);});return d;};
Comp.prototype.loadFtWeek=function(wk){var self=this;if(wk===this.weekKey())return;this.fts=this.fts||{};this._ftL=this._ftL||{};if(this._ftL[wk])return;this._ftL[wk]=1;
  get('feuilles_temps?id=eq.'+encodeURIComponent(this.user.id+'_'+wk)+'&select=days,updated_at,total_h').then(function(r){var f=r[0]?{days:r[0].days,updated_at:r[0].updated_at,total_h:r[0].total_h}:{days:[],updated_at:null,total_h:0};
    self.fts[wk]=f;jset(LSK_FT+self.user.id+'_'+wk,f);self.update();}).catch(function(){self._ftL[wk]=0;});};
Comp.prototype.activeTask=function(days){var i=(new Date().getDay()+6)%7,ts=(days[i]&&days[i].tasks)||[];for(var k=ts.length-1;k>=0;k--)if(ts[k].active)return ts[k];return null;};
Comp.prototype.syncDerived=function(){var d=this.viewDays(),act=this.activeTask(d),h=0;d.forEach(function(x){(x.tasks||[]).forEach(function(t){h+=t.hrs||0;});});this.hours=h;this.punch=act?{start:act.start,siteId:act.siteId,lieu:act.lieu,addr:act.addr}:null;};
Comp.prototype.loadPunch=function(){return this.loadWeek();};
Comp.prototype.loadWeek=function(){var self=this,id=this.user.id+'_'+this.weekKey();
  return get('feuilles_temps?id=eq.'+encodeURIComponent(id)+'&select=days,updated_at,total_h').then(function(r){if(r[0])self.ftSet(r[0]);else if(!self.ft)self.ft={days:[],updated_at:null,total_h:0};self.okLoad('week');self.autoClose();}).catch(function(e){self.failLoad('week','feuille de temps',e);});};
/* Relit la feuille, applique l'opération sur la version LA PLUS RÉCENTE, écrit seulement si la ligne n'a pas changé entre-temps. */
Comp.prototype.writeWeek=function(week,fn,tries){var self=this,id=this.user.id+'_'+week;tries=tries||0;
  return get('feuilles_temps?id=eq.'+encodeURIComponent(id)+'&select=*').then(function(r){
    var row=r[0],days=row&&row.days?row.days:[];while(days.length<7)days.push(emptyDay());var nd=fn(days);
    var tot=0;nd.forEach(function(d){(d.tasks||[]).forEach(function(t){tot+=t.hrs||0;});});var now=new Date().toISOString();
    if(row){
      return fetch(SB+'/rest/v1/feuilles_temps?id=eq.'+encodeURIComponent(id)+'&updated_at='+(row.updated_at==null?'is.null':'eq.'+encodeURIComponent(row.updated_at)),{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=representation'},H),body:JSON.stringify({days:nd,total_h:tot,saved_at:now,updated_at:now})})
        .then(function(res){if(!res.ok)throw new Error('HTTP '+res.status);return res.json();})
        .then(function(rows){if(rows.length)return{row:rows[0]};if(tries>=5)throw new Error('conflit');return self.writeWeek(week,fn,tries+1);});
    }
    var nr={id:id,uid:self.user.id,emp:self.me.nom,email:self.user.email||'',week:week,days:nd,total_h:tot,saved_at:now,updated_at:now};
    return post('feuilles_temps',nr,'return=representation').then(function(res){
      if(res.status===409){if(tries>=5)throw new Error('conflit');return self.writeWeek(week,fn,tries+1);}
      if(!res.ok)throw new Error('HTTP '+res.status);return res.json().then(function(rows){return{row:rows[0]};});});
  });};
Comp.prototype.enqueueOp=function(op){var q=this.ops();q.push(op);jset(LSK_OPS,q);this.update();this.flushOps();};
Comp.prototype.flushOps=function(){var self=this;if(this._fl||!navigator.onLine||!this.ops().length)return;this._fl=true;
  (function next(){var q=self.ops();if(!q.length){self._fl=false;self.update();return;}var op=q[0];
    self.writeWeek(op.week,function(days){return applyOp(days,op);}).then(function(res){
      if(op.type==='start')self.logGps(op,res.row);
      if(op.type==='gps')self.updGps(op);
      jset(LSK_OPS,self.ops().filter(function(x){return x.id!==op.id;}));
      if(res.row&&op.week===self.weekKey())self.ftSet(res.row);
      else if(res.row){self.fts=self.fts||{};self.fts[op.week]={days:res.row.days,updated_at:res.row.updated_at,total_h:res.row.total_h};jset(LSK_FT+self.user.id+'_'+op.week,self.fts[op.week]);}
      if(op.type==='add'||op.type==='edit'||op.type==='delete')self.auditCorr(op);
      self.sendErr='';self.update();next();
    }).catch(function(e){self._fl=false;if(navigator.onLine)self.sendErr='punch non envoyé ('+netMsg(e)+')';self.update();});})();};
Comp.prototype.logGps=function(op,row){var tk=null;((row&&row.days&&row.days[op.dayIdx]&&row.days[op.dayIdx].tasks)||[]).forEach(function(t){if(t.opId===op.id)tk=t;});
  post('punch_gps_log',{id:'g'+op.id,uid:this.user.id,emp:this.me.nom,date:op.date,heure:op.hhmm,lieu:op.lieu,addr:op.addr||'',site_id:op.siteId||null,task_id:tk?tk.id:null,src:'pending',created_at:new Date(op.ts).toISOString(),updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal').catch(function(){});};
/* uid toujours envoyé : un ajout-ou-mise-à-jour est vérifié comme un ajout (« ses lignes seulement », SECURISATION_ETAPE3) */
Comp.prototype.updGps=function(op){post('punch_gps_log',{id:'g'+op.opId,uid:this.user.id,lat:op.gps.lat,lng:op.gps.lng,acc:op.gps.acc,src:'gps',updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal').catch(function(){});};
Comp.prototype.captureGps=function(op){var self=this;if(!navigator.geolocation)return;
  navigator.geolocation.getCurrentPosition(function(p){self.enqueueOp({type:'gps',id:'g-'+op.id,opId:op.id,week:op.week,dayIdx:op.dayIdx,gps:{lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)}});},function(){},{enableHighAccuracy:true,timeout:9000,maximumAge:60000});};
/* Règle existante de SA Platform : un punch resté actif après 20 h (ou un jour passé) est fermé à 20:00. Semaine en cours seulement. */
Comp.prototype.autoClose=function(){var wk=this.weekKey(),d=this.viewDays(),now=new Date(),ti=(now.getDay()+6)%7,nm=now.getHours()*60+now.getMinutes(),n=0,self=this;
  d.forEach(function(x,i){var act=(x.tasks||[]).some(function(t){return t.active;});if(!act)return;if(i<ti||(i===ti&&nm>=1200)){self.enqueueOp({type:'autoclose',id:'ac-'+self.user.id+'-'+wk+'-'+i,week:wk,dayIdx:i});n++;}});
  if(n)this.flash('Un punch resté actif a été fermé à 20 h — repunchez si vous travaillez encore');};
Comp.prototype.openPunchForm=function(job){var pf={q:'',lieu:'',siteId:null,odt:'',detail:'',km:'',src:null};
  if(job){var s=siteById(job.site);if(s){pf.siteId=s.id;pf.lieu=s.nom;}var m=String(job.id).split(':');if(m[0]==='wo'){pf.src={type:'wo',id:m[1],label:job.tache};pf.odt=job.odt||'';pf.odtReq=!job.odt;}else if(m[0]==='pl')pf.src={type:'plan',id:m[1],label:job.tache};}
  this.setState({pf:pf,screen:'punchform'});};
Comp.prototype.openStopForm=function(){this.setState({sf:{km:''},screen:'stopform'});};
/* Tâches demandées (ouvrage/bon) non encore cochées pour un site, aujourd'hui — sert à l'auto-validation
   du punch à la fermeture : si vide → le punch s'auto-valide ; sinon on ne peut pas dépuncher (tâches obligatoires). */
/* Paramètres obligatoires d'un site aujourd'hui (30/11/2026) : tâches des bons du jour, et exigences du bon
   (« Exigences obligatoires au punch » : fiche de relevés validée, photo, note). Tant qu'il en manque un, on ne change pas
   de site et on ne termine pas la journée — sauf OK du superviseur (demande « Déblocage » approuvée au bureau)
   ou accès superviseur (compte superviseur / admin qui fait lui-même la visite). Le punch fermé ainsi reste « à valider ». */
function cleSite(k,sid){k=String(k);sid=String(sid);return k===sid||k.indexOf(sid+'#')===0;}
Comp.prototype.siteManque=function(siteId){if(!siteId)return[];var st=this.state,m=[],req={b:0,p:0,n:0},add=function(x){if(m.indexOf(x)<0)m.push(x);};
  (this.jobs||[]).filter(function(j){return String(j.site)===String(siteId);}).forEach(function(j){((j.todo&&j.todo.tasks)||[]).forEach(function(t){if(!t.done)add(t.label);});
    if(j.req){if(j.req.b)req.b=1;if(j.req.p)req.p=1;if(j.req.n)req.n=1;}});
  var a=function(o){return Object.keys(o||{}).some(function(k){return cleSite(k,siteId)&&o[k]&&String(o[k]).trim();});};
  if(req.b&&!a(st.validated))add('Fiche de relevés validée');
  if(req.p&&!a(st.photoData))add('Photo dans la fiche');
  if(req.n&&!a(st.notes))add('Note dans la fiche');
  return m;};
/* Rôle lu sans tenir compte des majuscules ni des espaces (« Superviseur », « admin ») */
function estSuperviseur(u){return!!u&&['superviseur','admin','superadmin'].indexOf(String(u.role||'').trim().toLowerCase())>=0;}
/* OK du superviseur pour ce site aujourd'hui : demande « Déblocage » approuvée au bureau */
Comp.prototype.deblocage=function(siteId){var td=this.today;return(this.dem||[]).filter(function(d){return d.type==='Déblocage'&&String(d.site_id)===String(siteId)&&d.created_at&&iso(new Date(d.created_at))===td;});};
Comp.prototype.etatDepunch=function(act){var manque=act&&act.siteId?this.siteManque(act.siteId):[];if(!manque.length)return{mode:'ok',manque:manque};
  if(estSuperviseur(this.user))return{mode:'superviseur',manque:manque};
  var D=this.deblocage(act.siteId);if(D.some(function(d){return d.statut==='Approuvée';}))return{mode:'deblocage',manque:manque};
  return{mode:'bloque',manque:manque,demande:D.some(function(d){return d.statut!=='Refusée'&&d.statut!=='Traitée';})};};
/* Fermeture du punch en cours : refusée (true) s'il manque un paramètre sans OK ; sinon complète ou « forcée » (marquée) */
Comp.prototype.fermerPunch=function(act,op){var e=this.etatDepunch(act);
  if(e.mode==='bloque'){this.flash('Impossible de dépuncher : '+e.manque.length+' paramètre'+(e.manque.length>1?'s':'')+' obligatoire'+(e.manque.length>1?'s':'')+' sur '+act.lieu+' ('+e.manque.join(', ')+')'+(e.demande?' — OK du superviseur demandé, en attente':''));return true;}
  if(e.mode==='ok')op.closeComplete=true;else{op.closeForce=true;op.closeManque=(e.mode==='superviseur'?'Accès superviseur':'OK du superviseur')+' — '+e.manque.join(', ');}return false;};
/* Demander un OK au superviseur (demande « Déblocage », vue et approuvée dans sa-admin) */
Comp.prototype.demanderDeblocage=function(){var act=this.activeTask(this.viewDays());if(!act||!act.siteId)return;var e=this.etatDepunch(act);if(e.mode!=='bloque')return;
  if(e.demande){this.loadDem();this.flash('OK déjà demandé — on vérifie la réponse du superviseur');return;}
  var now=new Date(),s=siteById(act.siteId),rec={_t:'demandes',id:this.user.id+'-deb-'+now.getTime(),site_id:act.siteId,site_nom:s?s.nom:act.lieu,tech:this.user.id,tech_nom:this.me.nom,type:'Déblocage',motif:'Paramètres obligatoires',
    texte:'Dépuncher sans : '+e.manque.join(', '),statut:'Envoyée',photo:null,created_at:now.toISOString()};
  this.dem=[{type:'Déblocage',texte:rec.texte,statut:'Envoyée',site_id:act.siteId,created_at:now.toISOString()}].concat(this.dem||[]);this.enqueue(rec);
  this.flash('OK demandé au superviseur — vous pourrez dépuncher dès qu’il l’accorde');};
/* Textes et boutons communs au formulaire de punch et à la fin de journée */
Comp.prototype.depunchVals=function(act){var self=this,e=act?this.etatDepunch(act):{mode:'ok',manque:[]},n=e.manque.length,L=e.manque.join(', '),pl=n>1?'s':'';
  return{e:e,bloque:e.mode==='bloque',
    txt:e.mode==='bloque'?'⚠️ Impossible de dépuncher « '+act.lieu+' » : paramètre'+pl+' obligatoire'+pl+' à faire d’abord — '+L+'.'+(e.demande?' OK du superviseur demandé, en attente.':''):
      e.mode==='deblocage'?'✓ OK du superviseur reçu : vous pouvez dépuncher sans '+L+' (noté au rapport).':
      e.mode==='superviseur'?'Accès superviseur : vous pouvez dépuncher sans '+L+' (noté au rapport).':'',
    voir:function(){self.go('fiche');},demander:function(){self.demanderDeblocage();},demLbl:e.demande?'Vérifier la réponse du superviseur':'Demander un OK au superviseur'};};
Comp.prototype.submitPunch=function(){var st=this.state,pf=st.pf,s=pf.siteId?siteById(pf.siteId):null,lieu=String(pf.lieu||'').trim()||(s?s.nom:'');
  if(!lieu){this.flash('Choisissez un site ou tapez un lieu');return;}
  /* Bon de travail sans ODT (ex. visite récurrente) : le numéro de bon ou d'ODT est demandé au punch (Charles, 08/12/2026),
     puis inscrit sur le bon. Un ODT n'est jamais inventé : c'est l'employé qui le tape. */
  var odtSaisi=String(pf.odt||'').trim();if(pf.odtReq&&pf.src&&pf.src.type==='wo'&&!odtSaisi){this.flash('Entrez le numéro de bon ou d’ODT de ce bon de travail');return;}
  var km=String(pf.km||'').trim().replace(',','.');if(km&&(isNaN(parseFloat(km))||parseFloat(km)<0)){this.flash('Km départ invalide');return;}
  var now=new Date(),op={type:'start',id:'p'+now.getTime().toString(36)+Math.random().toString(36).slice(2,5),week:this.weekKey(),dayIdx:(now.getDay()+6)%7,date:iso(now),hhmm:hhmm(now),ts:now.getTime(),
    lieu:lieu,addr:s?s.addr:'',siteId:s?s.id:null,odt:String(pf.odt||'').trim(),detail:String(pf.detail||'').trim(),kmDep:km,pendingReason:isBureau(lieu)?'entrepot_bureau':null,
    srcType:pf.src?pf.src.type:null,srcId:pf.src?pf.src.id:null,srcLabel:pf.src?pf.src.label:null};
  /* Fermeture du punch précédent : les tâches du bon de travail sont OBLIGATOIRES (demande de Charles, 30/11/2026) —
     tant qu'il en reste une non cochée sur ce site aujourd'hui, on ne dépunche pas (plus de « Terminer quand même »).
     Toutes cochées → le punch précédent s'auto-valide. */
  var act=this.activeTask(this.viewDays());
  if(act&&this.fermerPunch(act,op))return;
  this.setState({screen:'today'});this.enqueueOp(op);this.captureGps(op);
  if(pf.odtReq&&pf.src&&pf.src.type==='wo'&&odtSaisi){var wid=pf.src.id;this.enqueue({_t:'workorders',_m:'PATCH',_q:'id=eq.'+encodeURIComponent(wid),id:'odt-'+wid,body:{odt:odtSaisi,updated_at:new Date().toISOString()}});
    (this.jobs||[]).forEach(function(j){if(j.id==='wo:'+wid)j.odt=odtSaisi;});}
  if(s)this.loadLast(s.id);this.flash('Punch démarré : '+lieu+' à '+op.hhmm);};
Comp.prototype.submitStop=function(){var st=this.state,km=String(st.sf.km||'').trim().replace(',','.');if(km&&(isNaN(parseFloat(km))||parseFloat(km)<0)){this.flash('Km arrivée invalide');return;}
  var now=new Date(),op={type:'stop',id:'s'+now.getTime().toString(36)+Math.random().toString(36).slice(2,5),week:this.weekKey(),dayIdx:(now.getDay()+6)%7,hhmm:hhmm(now),kmArr:km};
  var act=this.activeTask(this.viewDays());
  if(act&&this.fermerPunch(act,op))return;
  this.setState({screen:'today'});this.enqueueOp(op);this.flash('Journée terminée à '+op.hhmm);};
Comp.prototype.loadPunchOLD=function(){var self=this,wk=iso(mondayOf(new Date())),di=(new Date().getDay()+6)%7;
  return get('feuilles_temps?uid=eq.'+encodeURIComponent(this.user.id)+'&week=eq.'+wk+'&select=days,total_h').then(function(r){var row=r[0];self.hours=row?Number(row.total_h)||0:0;
    var d=row&&row.days&&row.days[di];var t=d&&d.tasks&&d.tasks.slice().reverse().filter(function(x){return x.active;})[0];
    self.punch=t?{start:t.start,siteId:t.siteId,lieu:t.lieu,addr:t.addr}:null;}).catch(function(){});};
/* sid = id du site, ou « site#bassin » quand le site a plusieurs bassins (le 1er bassin reprend aussi les anciens relevés sans bassin) */
Comp.prototype.loadLast=function(sid){var self=this;if(self.last[sid]!==undefined)return;self.last[sid]=null;var p=String(sid).split('#'),s=siteById(p[0]),b=p[1]&&s&&(s.bassins||[]).filter(function(x){return x.id===p[1];})[0];
  var bf=b?(b.first?'&or=(bassin.eq.'+encodeURIComponent('"'+b.nom+'"')+',bassin.is.null)':'&bassin=eq.'+encodeURIComponent(b.nom)):'';
  get('releves?site_id=eq.'+encodeURIComponent(p[0])+bf+'&select=vals,date&order=date.desc,updated_at.desc&limit=1').then(function(r){self.last[sid]=r[0]||null;self.update();}).catch(function(){self.last[sid]=undefined;});};
Comp.prototype.okLoad=function(k){delete this.loadErr[k];};
Comp.prototype.failLoad=function(k,label,e){var first=!Object.keys(this.loadErr).length;this.loadErr[k]=label+' ('+netMsg(e)+')';if(first&&navigator.onLine)this.flash('Lecture impossible : '+this.loadErr[k]);};
Comp.prototype.loadDem=function(){var self=this;return get('demandes?tech=eq.'+encodeURIComponent(this.user.id)+'&select=id,type,motif,texte,statut,site_id,created_at&order=created_at.desc&limit=15').then(function(r){self.dem=r;self.okLoad('dem');self.update();}).catch(function(e){self.failLoad('dem','demandes',e);});};
Comp.prototype.loadLog=function(){var self=this;return Promise.all([get('inventaire?select=id,nom,unite,qte,categorie&order=nom.asc'),
    get('bons_livraison?select=id,no_bon,client,tel,adresse,date,heure,technicien,urgent,status,items_liv,photos&status=neq.livre&order=date.asc')])
  .then(function(r){var cur=self.curBon();self.inv=r[0];self.bons=r[1].filter(function(b){return b.status!=='livre';});self.bonsMoi=self.compteBons(self.bons);
    // le bon qu'on vient de faire signer reste affiché (avec sa confirmation) jusqu'au retour à la liste
    if(cur&&cur.status==='livre'&&!self.bons.some(function(b){return b.id===cur.id;}))self.bons.unshift(cur);self.okLoad('log');self.update();}).catch(function(e){self.failLoad('log','logistique',e);self.update();});};
/* Bons à livrer assignés à l'employé : compte affiché sur la tuile Logistique de l'accueil */
Comp.prototype.compteBons=function(L){var me=norm(this.me.nom);return L.filter(function(b){return b.status!=='livre'&&norm(b.technicien)===me;}).length;};
Comp.prototype.loadBonsMoi=function(){var self=this;return get('bons_livraison?select=id,technicien,status&status=neq.livre').then(function(r){self.bonsMoi=self.compteBons(r);self.update();}).catch(function(){});};
Comp.prototype.loadHiv=function(){var self=this,y=new Date().getFullYear();
  return get('rapports_hivernage?select=id,site_id,site_nom,status,date_inspection,technicien&date_inspection=gte.'+y+'-01-01&order=date_inspection.desc')
  .then(function(r){self.hivRep={};self.hivPrevu={};r.filter(function(x){return String(x.date_inspection||'').slice(0,4)===String(y);}).forEach(function(x){if(!x.site_id)return;
      /* Cédule « planifiée » (bon de travail Hivernement, sa-admin) : à faire, pas faite — la plus proche gardée */
      if(x.status==='planifie'){var p=self.hivPrevu[x.site_id];if(!p||String(x.date_inspection||'')<String(p.date_inspection||''))self.hivPrevu[x.site_id]=x;return;}
      if(!self.hivRep[x.site_id])self.hivRep[x.site_id]=x;});self.okLoad('hiv');self.update();})
  .catch(function(e){self.failLoad('hiv','hivernage',e);self.update();});};
/* ---------- Communications du bureau (infolettre, informations, procédures) : lues ici, lecture confirmée au bureau ---------- */
/* Destinataires choisis dans sa-admin (colonne cibles) : null = toute l'équipe ; sinon des rôles / départements, ou des personnes.
   Même règle que sa-admin (comVise dans src/admin/app.js). */
function comVise(c,p){var k=c&&c.cibles;if(!k||typeof k!=='object'||!k.mode||k.mode==='tous')return true;
  if(k.mode==='personnes')return(k.uids||[]).indexOf(p.id)>=0;
  if(k.mode==='groupes')return(k.roles||[]).indexOf(p.role)>=0||(k.depts||[]).indexOf(p.dept)>=0;return true;}
Comp.prototype.loadComm=function(){var self=this,c=jget('sa_terrain_comm_'+this.user.id,null);if(c&&!this.comm){this.comm=c.l;this.commLus=c.r;}
  /* select=* : fonctionne avant comme après l'ajout de la colonne cibles */
  return Promise.all([get('communications?statut=eq.publie&portee=eq.interne&select=*&order=date_pub.desc&limit=60'),
    get('communication_lectures?uid=eq.'+encodeURIComponent(this.user.id)+'&select=comm_id,version')])
  .then(function(r){var lus={};r[1].forEach(function(l){lus[l.comm_id]=Math.max(lus[l.comm_id]||0,l.version||1);});
    jget('sa_terrain_queue',[]).forEach(function(q){if(q._t==='communication_lectures')lus[q.comm_id]=Math.max(lus[q.comm_id]||0,q.version||1);});
    var moi={id:self.user.id,role:self.user.role,dept:self.user.dept};
    self.comm=r[0].filter(function(x){return comVise(x,moi);}).slice(0,40).map(function(x){return{id:x.id,type:x.type,titre:x.titre,resume:x.resume,contenu:x.contenu,sections:x.sections,reference:x.reference,version:x.version,confirmation:x.confirmation,date_pub:x.date_pub,epingle:x.epingle,auteur_nom:x.auteur_nom};});
    self.commLus=lus;r[0]=self.comm;jset('sa_terrain_comm_'+self.user.id,{l:r[0],r:lus});self.okLoad('comm');self.update();})
  .catch(function(e){self.failLoad('comm','communications',e);self.update();});};
Comp.prototype.commUnread=function(c){var v=this.commLus&&this.commLus[c.id];return!v||(c.type==='procedure'&&v<(c.version||1));};
Comp.prototype.commRead=function(c){if(!this.commUnread(c))return;var now=new Date().toISOString(),v=c.version||1;this.commLus=Object.assign({},this.commLus);this.commLus[c.id]=v;
  jset('sa_terrain_comm_'+this.user.id,{l:this.comm||[],r:this.commLus});
  this.enqueue({_t:'communication_lectures',id:c.id+'_'+this.user.id,comm_id:c.id,uid:this.user.id,emp_nom:this.me.nom,version:v,lu_at:now,updated_at:now});};
/* Rôle à jour depuis le serveur : un compte promu superviseur n'a pas à se reconnecter */
Comp.prototype.loadRole=function(){var self=this;if(!this.user||!this.user.id)return Promise.resolve();
  return get('comptes_publics?id=eq.'+encodeURIComponent(this.user.id)+'&select=role,dept').then(function(r){var ro=r&&r[0]&&r[0].role,dp=r&&r[0]&&r[0].dept;
    if(dp&&dp!==self.user.dept){self.user.dept=dp;try{var v=jget(SES_KEY,null);if(v&&v.id===self.user.id){v.dept=dp;localStorage.setItem(SES_KEY,JSON.stringify(v));}}catch(e){}}
    if(!ro||ro===self.user.role)return;
    self.user.role=ro;try{var u=jget(SES_KEY,null);if(u&&u.id===self.user.id){u.role=ro;localStorage.setItem(SES_KEY,JSON.stringify(u));}}catch(e){}self.update();}).catch(function(){});};
Comp.prototype.loadBureau=function(){var self=this;return get('comptes_publics?id=eq.cwweil&select=tel').then(function(r){self.bureau=(r[0]&&r[0].tel)||'';}).catch(function(){});};
Comp.prototype.refresh=function(){var self=this;this.loadComm();this.loadBonsMoi();this.loadAff();return Promise.all([this.loadRef(),this.loadBureau(),this.loadDem(),this.loadRole()]).then(function(){return Promise.all([self.loadJobs(),self.loadPunch()]);}).then(function(){var c=self.curJob();if(c)self.loadLast(c.site);self.flush();self.flushOps();self.update();});};

/* ---------- File d'attente : rien n'est perdu si le réseau tombe ---------- */
Comp.prototype.flush=function(){var self=this,q=jget('sa_terrain_queue',[]);if(!q.length||!navigator.onLine||this._fq){self.queueN=q.length;return;}
  var item=q[0],tbl=item._t||'releves',body0=Object.assign({},item);delete body0._t;delete body0._sk;this._fq=true;
  /* Sous-sol : le réseau peut sembler présent sans rien laisser passer ; on abandonne après 45 s et on réessaie plus tard */
  var ac=window.AbortController?new AbortController():null,to=setTimeout(function(){if(ac)ac.abort();},45000);
  /* _m:'FN' → appel d'une fonction serveur (courriel à l'entrepôt) : retiré de la file dès que le serveur répond, même par un refus
     (service non déployé ou non configuré) — un courriel ne bloque jamais les fiches qui suivent */
  if(item._m==='FN'){jetonFrais().catch(function(){}).then(function(){return window.fetch(SB+'/functions/v1/'+tbl,avecJeton({method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify(item.body),signal:ac&&ac.signal}));})
    .then(function(){clearTimeout(to);self._fq=false;var cur=jget('sa_terrain_queue',[]).filter(function(x){return x.id!==item.id;});jset('sa_terrain_queue',cur);self.queueN=cur.length;self.update();if(cur.length)self.flush();})
    .catch(function(){clearTimeout(to);self._fq=false;self.queueN=q.length;self.update();});return;}
  if(item._m==='TASK'){envoyerTache(item,0).then(function(){clearTimeout(to);self._fq=false;var cur=jget('sa_terrain_queue',[]).filter(function(x){return x.id!==item.id;});jset('sa_terrain_queue',cur);self.queueN=cur.length;self.sendErr='';self.update();if(cur.length)self.flush();})
    .catch(function(){clearTimeout(to);self._fq=false;self.queueN=q.length;self.update();});return;}
  phIn(item._m==='PATCH'?item.body:body0).then(function(body){
  /* _addPh (signature du client) : on relit le bon. Ses photos actuelles sont gardées et la signature ajoutée ;
     s'il est déjà livré (marqué par le bureau), seule la signature est ajoutée, le reste n'est pas touché. */
  if(!item._addPh)return{body:body,q:item._q};
  return get(tbl+'?'+item._q+'&select=status,photos').then(function(rows){var cur=rows[0];if(!cur)return{body:null};
    var have=cur.photos||[],add=(body.photos||[]).filter(function(p){return!have.some(function(h){return h&&h.name===p.name&&h.addedAt===p.addedAt;});}),ph=have.concat(add);
    return cur.status==='livre'?{body:{photos:ph,updated_at:body.updated_at},q:item._q}:{body:Object.assign({},body,{photos:ph}),q:item._q};});
  }).then(function(x){var body=x.body;
  /* bon introuvable (supprimé par le bureau) : rien à envoyer */
  if(!body){clearTimeout(to);self._fq=false;var c0=jget('sa_terrain_queue',[]).filter(function(y){return y.id!==item.id;});jset('sa_terrain_queue',c0);self.queueN=c0.length;self.update();if(c0.length)self.flush();return;}
  /* _m:'PATCH' → mise à jour partielle (ex. bon de livraison validé) : on ne réécrit jamais toute la ligne,
     pour ne pas écraser ce que le bureau a modifié entre-temps. */
  var req=item._m==='PATCH'?fetch(SB+'/rest/v1/'+tbl+'?'+x.q,{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=minimal'},H),body:JSON.stringify(body),signal:ac&&ac.signal}):post(tbl,body,'resolution=merge-duplicates,return=minimal',ac&&ac.signal);
  return req.then(function(r){clearTimeout(to);self._fq=false;
    if(r.ok){var cur=jget('sa_terrain_queue',[]).filter(function(x){return x.id!==item.id;});jset('sa_terrain_queue',cur);self.queueN=cur.length;
      self.sendErr='';if(tbl==='releves'){var s=Object.assign({},self.state.sync);s[item._sk||item.site_id]='ok';self.state=Object.assign({},self.state,{sync:s});self.persist();}else if(tbl==='demandes'){self.loadDem();}else if(tbl==='rapports_hivernage'){self.loadHiv();}else if(tbl==='bons_livraison'){self.loadLog();}self.update();if(cur.length)self.flush();}
    else if(tbl==='niveaux_produits'&&(r.status===404||r.status===400)){/* base pas encore prête : la ligne est mise de côté sur le téléphone, la file continue */
      var cur2=jget('sa_terrain_queue',[]).filter(function(x){return x.id!==item.id;});jset('sa_terrain_queue',cur2);jset('sa_terrain_niv_attente',jget('sa_terrain_niv_attente',[]).concat([item]).slice(-200));self.queueN=cur2.length;self.update();if(cur2.length)self.flush();}
    else{self.queueN=q.length;self.sendErr=(tbl==='demandes'?'demande':'fiche')+' refusée par le serveur (HTTP '+r.status+') — gardée sur le téléphone, prévenez le bureau';self.update();}});}).catch(function(){clearTimeout(to);self._fq=false;self.queueN=q.length;self.update();});};
Comp.prototype.enqueue=function(rec0){var self=this;this.queueN++;this._pend=(this._pend||0)+1;this.update();
  phOut(rec0).then(function(rec){self._pend--;var q=jget('sa_terrain_queue',[]).filter(function(x){return x.id!==rec.id;});q.push(rec);
    if(!jset('sa_terrain_queue',q)){rec=Object.assign({},rec,{photo:null});q[q.length-1]=rec;if(!jset('sa_terrain_queue',q))self.sendErr='mémoire du téléphone pleine — fiche non gardée, prévenez le bureau';}
    self.queueN=q.length;self.update();self.flush();});};

/* ---------- Photo compressée (max 900 px, JPEG) ---------- */
/* opt.galerie : choisir dans la galerie (sans forcer l'appareil photo) ; opt.max : nombre de photos acceptées d'un coup.
   Chaque image est réduite (900 px, JPEG 0,6 ≈ 100 Ko) avant d'être gardée : le poids des photos ralentit la plateforme. */
Comp.prototype.pickImage=function(cb,opt){opt=opt||{};var inp=document.getElementById('photoInput');inp.value='';
  if(opt.galerie)inp.removeAttribute('capture');else inp.setAttribute('capture','environment');
  if((opt.max||1)>1)inp.setAttribute('multiple','');else inp.removeAttribute('multiple');
  inp.onchange=function(){var fs=Array.prototype.slice.call(inp.files||[]).slice(0,opt.max||1);
    (function suite(i){var f=fs[i];if(!f)return;var img=new Image(),u=URL.createObjectURL(f);
      img.onload=function(){var k=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);cb(c.toDataURL('image/jpeg',0.6));suite(i+1);};
      img.onerror=function(){URL.revokeObjectURL(u);suite(i+1);};img.src=u;})(0);};inp.click();};
/* Photos de la fiche : liste (l'ancienne version gardait une seule photo, en texte) */
var PH_MAX=4;
function phListe(v){return Array.isArray(v)?v.filter(Boolean):(v?[v]:[]);}
/* ---------- Visite d'inspection : état d'un point, étape, photo d'un point ---------- */
Comp.prototype.setPt=function(sid,id,patch){this.setState(function(s2){var o=Object.assign({},s2.pts||{}),p=Object.assign({},o[sid]||{});p[id]=Object.assign({},p[id]||{},patch);o[sid]=p;return{pts:o};});};
Comp.prototype.setStep=function(sid,v){var o=Object.assign({},this.state.step||{});o[sid]=v;this.setState({step:o});var c=this.contentRef&&this.contentRef.current;if(c&&c.scrollTo)c.scrollTo(0,0);};
Comp.prototype.ptPhoto=function(sid,id){var self=this;this.pickImage(function(data){var x=((self.state.pts||{})[sid]||{})[id]||{};self.setPt(sid,id,{photos:(x.photos||[]).concat([data]).slice(-3)});});};
Comp.prototype.pickPhoto=function(sid,galerie){var self=this,reste=PH_MAX-phListe(this.state.photoData[sid]).length;if(reste<=0){this.flash(PH_MAX+' photos maximum par fiche');return;}
  this.pickImage(function(data){
    self.setState(function(s){var a={},b={},l=phListe(s.photoData[sid]);if(l.length>=PH_MAX)return{};a[sid]=hhmm(new Date());b[sid]=l.concat([data]);return{photo:Object.assign({},s.photo,a),photoData:Object.assign({},s.photoData,b)};});},{galerie:!!galerie,max:reste});};
Comp.prototype.retirerPhoto=function(sid,i){if(typeof confirm==='function'&&!confirm('Retirer cette photo de la fiche ?'))return;
  this.setState(function(s){var b={},a={},l=phListe(s.photoData[sid]).slice();l.splice(i,1);b[sid]=l;a[sid]=l.length?s.photo[sid]:null;return{photo:Object.assign({},s.photo,a),photoData:Object.assign({},s.photoData,b)};});};

/* ---------- Corrections des heures par l'employé : modifier, supprimer ou ajouter un punch oublié ----------
   Réglage de l'équipe dans sa-admin › Temps · Paie › Corrections (affichage_regles « admin|reglage:corrections ») :
   actif (oui par défaut), délai en jours (7 par défaut, 0 = aujourd'hui seulement), approbation du superviseur (oui par défaut),
   motif obligatoire (oui par défaut), profils dispensés du motif (2026-12-11 : superviseur, admin, direction par défaut).
   Chaque correction garde une trace : qui, quand, avant / après, motif (vide si non exigé). */
var CORR_ID='admin|reglage:corrections',CORR_DISPENSES=['superviseur','admin','superadmin'];
function corrReg(self){var L=(self&&self.affRegles)||jget('sa_terrain_affichage',[]),r=(Array.isArray(L)?L:[]).filter(function(x){return x&&x.id===CORR_ID;})[0],m=(r&&r.masques)||{};
  var dl=parseInt(m.delai,10),disp=Array.isArray(m.dispenses)?m.dispenses:CORR_DISPENSES,ro=String((self&&self.user&&self.user.role)||'').trim().toLowerCase();
  return{actif:m.actif!==false,delai:isNaN(dl)||dl<0?7:Math.min(dl,62),appro:m.approbation!==false,motif:m.motif!==false&&disp.indexOf(ro)<0};}
/* Date (AAAA-MM-JJ) du jour i de la semaine wk */
function jourDe(wk,i){return iso(addDays(new Date(wk+'T12:00:00'),i));}
Comp.prototype.corrOk=function(date){var R=corrReg(this);if(!R.actif)return false;var t=iso(new Date()),min=iso(addDays(new Date(),-R.delai));return date<=t&&date>=min;};
Comp.prototype.corrRefus=function(){var R=corrReg(this);return R.actif?'Ce jour dépasse le délai de correction ('+(R.delai?R.delai+' jour'+(R.delai>1?'s':''):'aujourd’hui seulement')+') — demandez au bureau':'Les corrections se font au bureau — appelez votre superviseur';};
Comp.prototype.openPunchEdit=function(dayIdx,t,wk){wk=wk||this.weekKey();if(!this.corrOk(jourDe(wk,dayIdx))){this.flash(this.corrRefus());return;}
  this.setState({pe:{dayIdx:dayIdx,wk:wk,k:t.k||'',sig:sig(t),lieu:t.lieu||'',start:t.start||'',end:t.end||'',active:!!t.active,motif:'',avant:{lieu:t.lieu||'',start:t.start||'',end:t.end||''},confirm:false},screen:'punchedit'});};
Comp.prototype.openPunchAdd=function(dayIdx,wk){wk=wk||this.weekKey();if(!this.corrOk(jourDe(wk,dayIdx))){this.flash(this.corrRefus());return;}
  this.setState({pe:{isNew:true,dayIdx:dayIdx,wk:wk,lieu:'',siteId:null,start:'',end:'',active:false,motif:'',confirm:false},screen:'punchedit'});};
/* Le nouveau créneau ne doit pas chevaucher un autre punch fermé de la même journée */
function chevauche(tasks,st,en,skip){var a=minsOf(st),b=minsOf(en);if(b<=a)b+=1440;
  return(tasks||[]).filter(function(t){return t!==skip&&t.start&&t.end&&!t.active;}).some(function(t){var x=minsOf(t.start),y=minsOf(t.end);if(y<=x)y+=1440;return a<y&&x<b;});}
function minsOf(h){var p=String(h).split(':');return(+p[0])*60+(+p[1]);}
Comp.prototype.savePunchEdit=function(){var e=this.state.pe;if(!e)return;var R=corrReg(this),lieu=String(e.lieu||'').trim(),st=String(e.start||'').trim(),en=String(e.end||'').trim(),motif=String(e.motif||'').trim(),wk=e.wk||this.weekKey();
  if(!lieu){this.flash('Le lieu ne peut pas être vide');return;}if(!HM.test(st)){this.flash('Heure de début invalide (HH:MM)');return;}if(en&&!HM.test(en)){this.flash('Heure de fin invalide (HH:MM)');return;}
  if(!e.active&&!en){this.flash('Indiquez l’heure de fin');return;}
  if(en&&st===en){this.flash('Le début et la fin sont identiques');return;}
  if(R.motif&&motif.length<3){this.flash('Indiquez le motif de la correction (ex. : oublié de puncher, app bloquée)');return;}
  if(!this.corrOk(jourDe(wk,e.dayIdx))){this.flash(this.corrRefus());return;}
  var d=this.viewDaysWk(wk)[e.dayIdx]||emptyDay(),moi=e.isNew?null:findTask(d,e);
  if(en&&chevauche(d.tasks,st,en,moi)){this.flash('Ce créneau chevauche un autre punch de la journée');return;}
  var now=Date.now();this.setState({pe:null,screen:'temps'});
  if(e.isNew){var sm=REF.list.filter(function(x){return norm(x.nom)===norm(lieu);})[0];
    this.enqueueOp({type:'add',id:rid('a'),ts:now,uid:this.user.id,week:wk,dayIdx:e.dayIdx,lieu:lieu,siteId:e.siteId||(sm&&sm.id)||null,start:st,end:en,motif:motif,appro:R.appro});}
  else this.enqueueOp({type:'edit',id:rid('e'),ts:now,uid:this.user.id,week:wk,dayIdx:e.dayIdx,k:e.k,sig:e.sig,lieu:lieu,start:st,end:en,motif:motif,avant:e.avant||null,appro:R.appro});
  this.flash((e.isNew?'Punch ajouté':'Correction enregistrée')+(R.appro?' — le superviseur la validera':' — gardée dans l’historique du bureau'));};
Comp.prototype.deletePunch=function(){var e=this.state.pe;if(!e||e.isNew)return;var R=corrReg(this),motif=String(e.motif||'').trim();
  if(R.motif&&motif.length<3){this.flash('Indiquez le motif de la suppression');return;}
  if(!e.confirm){this.setState({pe:Object.assign({},e,{confirm:true})});return;}
  this.setState({pe:null,screen:'temps'});this.enqueueOp({type:'delete',id:rid('x'),ts:Date.now(),uid:this.user.id,week:e.wk||this.weekKey(),dayIdx:e.dayIdx,k:e.k,sig:e.sig,motif:motif});this.flash('Punch supprimé — le bureau en garde la trace');};
/* Journal d'audit (même table que sa-admin et SA Platform) : trace permanente, jamais bloquante */
Comp.prototype.auditCorr=function(op){var A={add:'AJOUT_PUNCH',edit:'CORRECTION_PUNCH',delete:'SUPPRESSION_PUNCH'};
  post('audit_log',{acteur:this.user.id,acteur_nom:this.me.nom,action:A[op.type],ressource:'feuilles_temps',ressource_id:this.user.id+'_'+op.week,
    details:{jour:jourDe(op.week,op.dayIdx),avant:op.avant||(op.type==='add'?null:{sig:op.sig}),apres:op.type==='delete'?null:{lieu:op.lieu,start:op.start,end:op.end},motif:op.motif||'',approbation:op.appro!==false},appareil:'sa-terrain'}).catch(function(){});};

/* ---------- Logistique : sortie d'inventaire → bon de livraison signé (mêmes tables et formats que SA Platform) ---------- */
Comp.prototype.logSiteObj=function(){var cj=this.curJob();return cj?(siteById(cj.site)||pseudoSite(cj.site,'')):null;};
Comp.prototype.saveSortie=function(){var self=this,sel=this.state.sortie,items=this.inv.filter(function(p){return sel[p.id]>0;}).map(function(p){return{nom:p.nom,qty:sel[p.id],unite:p.unite||''};});
  if(!items.length){this.flash('Choisissez au moins un article');return;}var s=this.logSiteObj(),dest=s?s.nom:'',now=new Date(),id=rid('so'),no=noBon('SA-INV-'),odt=this.soOdtVal(),loc=String(this.state.soLoc||'').trim();
  this.enqueue({_t:'sorties_inventaire',id:id,no_bon:no,nom:this.me.nom,no_employe:this.user.id,departement:this.user.dept||'',date:iso(now),client:dest,
    lignes:items.map(function(i){var l={code:'',loc:loc,desc:i.nom,qteSortie:String(i.qty),qteRetour:'',projet:dest,unite:i.unite};if(odt)l.odt=odt;return l;}),status:'envoye',sent_at:now.toISOString(),created_by:this.user.id,created_at:now.toISOString(),updated_at:now.toISOString()});
  this.notifier('sortie',id);
  /* On propose tout de suite de passer en bon de livraison (signature du client sur le téléphone, ou livraison validée sans signature) */
  this.lastSortie={site:s,items:items,no:no};this.setState({sortie:{},soAsk:true,soOdt:null});this.flash('Sortie enregistrée · '+items.length+' article(s)');};
/* Courriel automatique aux responsables de l'entrepôt (fonction serveur logistique-courriel) : passe par la file d'attente,
   après la ligne qu'il annonce ; le serveur relit la ligne et les destinataires réglés dans sa-admin › Logistique › Entrepôt. */
/* ODT de la sortie : saisi, sinon celui du punch en cours. Rangé dans chaque ligne (sorties_inventaire n'a pas de colonne odt). */
Comp.prototype.soOdtVal=function(){var v=this.state.soOdt;if(v!=null)return String(v).trim();var t=this.activeTask(this.viewDays());return String(t&&t.odt||'').trim();};
Comp.prototype.notifier=function(ev,id){this.enqueue({_t:'logistique-courriel',_m:'FN',id:'ce-'+ev+'-'+id,body:{evenement:ev,id:id}});};
/* Numéro affiché d'un bon de livraison : son ODT (« ODT 24-1187 »), sinon le numéro automatique SA-… */
function blNo(b){var n=String(b&&b.no_bon||'').trim();return n?(/^SA-/.test(n)?n:'ODT '+n):'—';}
Comp.prototype.newBonFromSortie=function(){var L=this.lastSortie;if(!L)return;var s=L.site,now=new Date();
  /* même numéro que la sortie (SA-INV-AAAAMMJJ-NNN → SA-AAAAMMJJ-NNN) : le bureau relie ainsi le bon à sa sortie */
  var b={id:rid('bl'),no_bon:L.no?String(L.no).replace(/^SA-INV-/,'SA-'):noBon('SA-'),client:s?s.nom:'',tel:'',adresse:s?s.addr:'',date:iso(now),heure:hhmm(now),technicien:this.me.nom,urgent:false,status:'brouillon',
    items_liv:L.items.map(function(i){return{item:i.nom,qteSortie:String(i.qty),unite:i.unite,qteLivree:String(i.qty),statut:''};}),items_ret:[],photos:[],created_by:this.user.id,created_at:now.toISOString(),_new:true};
  this.bons=[b].concat(this.bons);this.lastSortie=null;this.openBon(b.id);};
Comp.prototype.openBon=function(id){this._sig={strokes:[],w:0};this.setState({bonSel:id,signer:'',logTab:'bon',soAsk:false,noSig:false});};
Comp.prototype.curBon=function(){var id=this.state.bonSel;return id?this.bons.filter(function(b){return b.id===id;})[0]||null:null;};
Comp.prototype.clearSig=function(){this._sig.strokes=[];this.drawSig(true);this.update();};
Comp.prototype.drawSig=function(force){var c=this.sigRef.current;if(!c)return;var w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  if(!force&&c.width===w*2&&c.height===h*2)return;c.width=w*2;c.height=h*2;var g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
  g.lineWidth=2.5;g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(c).color||'#000';
  this._sig.strokes.forEach(function(s){g.beginPath();s.forEach(function(p,i){if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);});g.stroke();});};
/* Le rendu (morphing) retire les attributs width/height du canvas : on redessine les traits après chaque mise à jour. */
Comp.prototype.bindSig=function(){var self=this,c=this.sigRef.current;if(!c)return;this.drawSig(false);if(c.__sa)return;c.__sa=true;var cur=null;
  var pt=function(e){var r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  c.addEventListener('pointerdown',function(e){if(self.curBon()&&self.curBon().status==='livre')return;c.setPointerCapture(e.pointerId);cur=[pt(e)];self._sig.strokes.push(cur);});
  c.addEventListener('pointermove',function(e){if(!cur)return;cur.push(pt(e));var g=c.getContext('2d'),n=cur.length;g.beginPath();g.moveTo(cur[n-2][0],cur[n-2][1]);g.lineTo(cur[n-1][0],cur[n-1][1]);g.stroke();});
  var end=function(){if(cur){cur=null;self.update();}};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);};
Comp.prototype.confirmSig=function(){var b=this.curBon();if(!b)return;var nom=String(this.state.signer||'').trim();
  if(!nom){this.flash('Inscrivez le nom du signataire');return;}if(!this._sig.strokes.some(function(s){return s.length>1;})){this.flash('Faites signer dans le cadre');return;}
  var c=this.sigRef.current,out=document.createElement('canvas');out.width=c.width;out.height=c.height;var g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,out.width,out.height);g.drawImage(c,0,0);
  var now=new Date(),ph={data:out.toDataURL('image/jpeg',0.7),name:'Signature — '+nom,addedBy:this.user.id,addedAt:now.toISOString()};
  this.livrer(b,now,{photos:(b.photos||[]).concat([ph])},{_signedBy:nom},ph);};
/* Livraison validée sans signature (client absent, dépôt convenu) : deux touches, pour ne pas le faire par erreur */
Comp.prototype.validerSansSig=function(){var b=this.curBon();if(!b||b.status==='livre')return;if(!this.state.noSig){this.setState({noSig:true});return;}
  this.setState({noSig:false});this.livrer(b,new Date(),{},{_noSig:true});};
/* « Je pars livrer » : le bon passe « en route » (suivi des livraisons dans sa-admin : monitoring, vue globale, dossier du client) */
Comp.prototype.enRoute=function(){var b=this.curBon();if(!b||b.status==='livre'||b.status==='en_route')return;var now=new Date(),patch={status:'en_route',updated_at:now.toISOString()};
  if(b._new){var full=Object.assign({},b,patch,{_t:'bons_livraison'});delete full._new;delete full._signedBy;delete full._signedAt;delete full._noSig;this.enqueue(full);delete b._new;}
  else this.enqueue({_t:'bons_livraison',_m:'PATCH',_q:'id=eq.'+encodeURIComponent(b.id)+'&status=neq.livre',id:'blr-'+b.id,body:patch});
  Object.assign(b,patch);this.update();this.flash('Bon '+blNo(b)+' en route — le bureau suit la livraison');};
Comp.prototype.livrer=function(b,now,extra,local,sigPh){var patch=Object.assign({status:'livre',livre_at:now.toISOString(),livre_by:this.user.id,livre_par_nom:this.me.nom,updated_at:now.toISOString()},extra);
  if(b._new){var full=Object.assign({},b,patch,{_t:'bons_livraison'});delete full._new;delete full._signedBy;delete full._signedAt;delete full._noSig;this.enqueue(full);}
  /* Signature : _addPh → à l'envoi, la signature est AJOUTÉE aux photos du serveur (relues), même si le bureau
     a déjà marqué le bon livré — elle n'est plus jamais perdue (voir flush) */
  else if(sigPh)this.enqueue({_t:'bons_livraison',_m:'PATCH',_addPh:true,_q:'id=eq.'+encodeURIComponent(b.id),id:'bl-'+b.id,body:Object.assign({},patch,{photos:[sigPh]})});
  else this.enqueue({_t:'bons_livraison',_m:'PATCH',_q:'id=eq.'+encodeURIComponent(b.id)+'&status=neq.livre',id:'bl-'+b.id,body:patch});
  this.notifier('livraison',b.id);
  /* sa tâche planning (bon assigné au bureau, id « bl-<id> ») passe « terminée » ; sans tâche, rien n'est modifié */
  if(!b._new)this.enqueue({_t:'planning_tasks',_m:'PATCH',_q:'id=eq.'+encodeURIComponent('bl-'+b.id),id:'blpt-'+b.id,body:{statut:'termine',termine:true,termine_by:this.user.id,termine_at:now.toISOString(),updated_at:now.toISOString()}});
  Object.assign(b,patch,local,{_signedAt:hhmm(now)});delete b._new;this.update();this.flash('Bon '+blNo(b)+' marqué livré');};

/* ---------- Hivernage : liste de contrôle « Hivernement » (src/hivernage/checklist.js, la même que sa-admin) → rapport (brouillon)
   que le bureau complète, imprime ou envoie au client depuis sa-admin ---------- */
/* Hivernement : sites clients seulement — ni spas (SP), ni piscines intérieures (MI), ni bureau / entrepôt (sites internes) */
Comp.prototype.hivSites=function(){return REF.list.filter(function(s){return s.type!=='SP'&&s.type!=='MI'&&!s.interne;});};
/* Plan de la liste : gabarit de chaque ouvrage du site (sa-admin › fiche du site), figé dans le brouillon une fois commencé */
Comp.prototype.hivCur=function(sid){var s=siteById(sid),d=this.state.hivData[sid],H=window.SAHiv;return H.norm(d||H.blank({site:s?s.nom:'',chef:this.me.nom,date:iso(new Date()),plan:H.planPourSite(s,REF.gab,adjDe(sid))}));};
/* Ajustement mémorisé pour le site : envoyé comme une fiche (file d'attente, hors réseau compris), appliqué tout de suite ici */
Comp.prototype.refCache=function(){var c=jget('sa_terrain_ref',null);if(c){c.adj=REF.adj;c.cat=REF.cat;jset('sa_terrain_ref',c);}};
Comp.prototype.ajuster=function(row){var now=new Date().toISOString();row=Object.assign({id:rid('adj'),actif:true,par:this.user.id,par_nom:this.me.nom,cree_le:now},row);
  REF.adj=(REF.adj||[]).concat([row]);this.refCache();this.enqueue(Object.assign({_t:'ouvrage_ajustements'},row));return row;};
Comp.prototype.annulerAjust=function(id){REF.adj=(REF.adj||[]).filter(function(r){return r.id!==id;});this.refCache();
  this.enqueue({_t:'ouvrage_ajustements',_m:'PATCH',_q:'id=eq.'+encodeURIComponent(id),id:'annul-'+id,body:{actif:false,annule_par:this.user.id,annule_par_nom:this.me.nom,annule_le:new Date().toISOString()}});};
/* Liste en cours refaite avec les ajustements du site : les cases déjà cochées gardent leur clé */
Comp.prototype.hivReplan=function(sid){var s=siteById(sid);this.hivSet(sid,function(d){d.plan=window.SAHiv.planPourSite(s,REF.gab,adjDe(sid));});};
Comp.prototype.hivRetirer=function(sid,it){var self=this;if(it.aj)this.annulerAjust(it.aj);else(it.grefs||[it.gref]).forEach(function(g){self.ajuster({site_id:String(sid),bassin_id:it.ob||null,domaine:'hiv',action:'exclure',ref:g});});
  this.hivReplan(sid);this.flash('Étape retirée pour ce site — le bureau la voit dans sa-admin');};
Comp.prototype.hivAjouter=function(sid,sec){var t=String((this.state.hivAdd||{})[sec.id]||'').trim();if(!t)return;
  this.ajuster({site_id:String(sid),bassin_id:sec.libre?null:(sec.ob||null),domaine:'hiv',action:'ajouter',section:sec.libre?window.SAHiv.LIBRE+sec.libre:sec.sid,texte:t,crit:false});
  var o=Object.assign({},this.state.hivAdd);delete o[sec.id];this.setState({hivAdd:o});this.hivReplan(sid);this.flash('Étape ajoutée pour ce site');};
/* Nouvelle section propre au site (ex. « Glissade », « Bâtiment des pompes ») : gardée pour les prochaines années, le bureau la voit */
Comp.prototype.hivNouvelleSection=function(sid){var n=this.state.hivNewSec||{},titre=String(n.titre||'').trim(),t=String(n.t||'').trim();
  if(!titre||!t){this.flash('Titre de la section et première étape requis');return;}
  this.ajuster({site_id:String(sid),bassin_id:null,domaine:'hiv',action:'ajouter',section:window.SAHiv.LIBRE+titre,texte:t,crit:false});
  this.setState({hivNewSec:{}});this.hivReplan(sid);this.flash('Section « '+titre+' » ajoutée pour ce site');};
Comp.prototype.ptRetirer=function(s,bsel,sid,p){this.ajuster({site_id:String(s.id),bassin_id:bsel?bsel.id:null,domaine:'insp',action:'exclure',ref:p.id});
  this.setPt(sid,p.id,{etat:null});this.flash('« '+p.libelle+' » ne sera plus demandé à ce site');};
Comp.prototype.ptAjouter=function(s,bsel,step){var t=String(this.state.ptAdd||'').trim();if(!t)return;var n=window.SAInsp.propres(REF.cat,bsel?bsel.id:'site:'+s.id).length;
  var p={id:rid('ouv-'),systeme_code:step,type_code:'_ouvrage',bassin_id:bsel?bsel.id:'site:'+s.id,site_id:String(s.id),libelle:t,mode:step==='securite'?'ouinon':'etat',obligatoire:false,actions_correctives:[],ordre:100+n,actif:true,updated_at:new Date().toISOString()};
  REF.cat=(REF.cat||[]).concat([p]);this.refCache();this.enqueue(Object.assign({_t:'inspection_points'},p));this.setState({ptAdd:''});this.flash('Point ajouté pour ce site');};
/* Affichage de la liste sur le chantier, gardé sur l'appareil : menus repliés par section ou détaillés, texte court ou complet, toutes les sections ou une à la fois */
var HIV_VUE=[['mode','Menus',[['section','Par section'],['detail','Détaillé']]],['texte','Texte',[['court','Court'],['complet','Complet']]],['ordre','Organisation',[['toutes','Toutes les sections'],['une','Une à la fois']]]];
Comp.prototype.hivVue=function(){return Object.assign({mode:'section',texte:'court',ordre:'toutes'},jget('sa_hiv_vue',null),this.state.hivVue||{});};
Comp.prototype.setHivVue=function(v){jset('sa_hiv_vue',v);this.setState({hivVue:v,hivPos:0});};
Comp.prototype.hivSet=function(sid,fn){var d=this.hivCur(sid);fn(d);var o={};o[sid]=d;this.setState(function(s2){return{hivData:Object.assign({},s2.hivData,o)};});this.persist();};
Comp.prototype.sendHiv=function(){var st=this.state,sid=st.hivSel,s=sid&&siteById(sid);if(!s)return;var now=new Date(),d=this.hivCur(sid);
  d.info.site=s.nom;if(!d.info.date)d.info.date=iso(now);if(!String(d.info.chef||'').trim())d.info.chef=this.me.nom;
  var row=window.SAHiv.toReport(d,{site_id:s.id,site_nom:s.nom,prepare_par:this.me.nom},st.hivPh[sid]||[]);
  var prevu=(this.hivPrevu||{})[sid];if(prevu)delete this.hivPrevu[sid];
  this.enqueue(Object.assign({_t:'rapports_hivernage',id:prevu?prevu.id:rid('hv')},row,{status:'brouillon',created_by:this.user.id,created_at:now.toISOString(),updated_at:now.toISOString()}));
  var o={};o[sid]=iso(now);this.setState(function(s2){var hd=Object.assign({},s2.hivData),hp=Object.assign({},s2.hivPh);delete hd[sid];delete hp[sid];return{hivData:hd,hivPh:hp,hivSent:Object.assign({},s2.hivSent,o),screen:'hivernage'};});
  this.persist();this.flash('Liste envoyée au bureau — '+s.nom);};

/* ---------- Valeurs dérivées pour le gabarit ---------- */
/* ---------- Affichage configurable (sa-admin › Affichage des apps) : onglets, tuiles et sections masqués par le bureau ----------
   Règles lues à chaque actualisation (table affichage_regles), gardées sur le téléphone pour le hors-réseau.
   Sans règle (ou table absente) : tout est visible, comme avant. */
var AFF_ECRANS={temps:'onglet.temps',planning:'onglet.planning',demandes:'onglet.demandes',soon:'onglet.demandes',logistique:'accueil.logistique',hivernage:'accueil.hivernage',hivForm:'accueil.hivernage',comm:'accueil.comm',commView:'accueil.comm'};
Comp.prototype.loadAff=function(){var self=this;
  /* modules désactivés par l'administration (table modules_etat, 2026-11-19) : leurs onglets et tuiles disparaissent, pour tout le monde */
  get('modules_etat?select=id,actif').then(function(r){if(!Array.isArray(r))return;self.modEtat=r;jset('sa_terrain_modules',r);self.update();}).catch(function(){});
  return get('affichage_regles?select=*').then(function(r){if(!Array.isArray(r))return;self.affRegles=r;jset('sa_terrain_affichage',r);self.update();}).catch(function(){});};
Comp.prototype.affEtat=function(){var A=window.SAAff;if(!A)return null;if(!this.affRegles)this.affRegles=jget('sa_terrain_affichage',[]);
  if(!this.modEtat)this.modEtat=jget('sa_terrain_modules',[]);
  return A.resoudre(this.affRegles,'terrain',{role:this.user.role,compte:this.user.id},null,this.modEtat);};
Comp.prototype.vals=function(){
  var aff=this.affEtat(),affOk=function(k){return!window.SAAff||window.SAAff.visible(aff,k);};if(window.SAAff)window.SAAff.appliquer(document,aff);
  if(AFF_ECRANS[this.state.screen]&&!affOk(AFF_ECRANS[this.state.screen]))this.state.screen='today';
  var self=this,st=this.state,scr=st.screen,me=this;this.syncDerived();
  var titles={logistique:'Logistique',hivernage:'Hivernage',hivForm:'Hivernage',punchedit:st.pe&&st.pe.isNew?'Punch oublié':'Corriger un punch',temps:'Temps',punchform:'Démarrer un punch',stopform:'Terminer la journée',demandes:'Demandes',comm:'Communications',commView:'Communication',today:'La Tournée',fiche:'Fiche technique',planning:'Planning',profil:'Profil',soon:st.soon||'Bientôt'};
  var cj=this.curJob();
  var jobs=this.jobs.map(function(j){var s=siteById(j.site)||pseudoSite(j.site,''),isDone=j.statut==='fait'||!!st.validated[j.site],isCur=!!cj&&cj.id===j.id&&!isDone;
    return Object.assign({},j,{h:j.hl,nom:s.nom,ville:s.ville,typeCourt:TY(s.type).court,isDone:isDone,isCur:isCur,canPunch:!isDone&&!isCur,nodeBg:isDone?'var(--color-accent-700)':isCur?'var(--color-text)':'var(--color-bg)',op:isDone?0.6:1,fw:isCur?600:400,punch:function(){self.open(j.id);}});});
  var next=jobs.filter(function(j){return j.canPunch;})[0];
  var cur={},fields=[],checks=[],prods=[],niveaux=[],ph=null,phs=[];
  if(cj){var s=siteById(cj.site)||pseudoSite(cj.site,''),bl=s.interne?[]:(s.bassins||[]),bsel=bl.length?(bl.filter(function(x){return x.id===(st.bassinSel||{})[s.id];})[0]||bl[0]):null,T=TY(bsel?bsel.code:s.type),sid=bsel&&bl.length>1?s.id+'#'+bsel.id:s.id;
    if(sid!==s.id&&self.last[sid]===undefined)self.loadLast(sid);var vals=st.vals[sid]||{},tch=st.touched[sid]||{},lastRow=self.last[sid];
    fields=T.fields.map(function(f){var stp=self.stepOf(f),lv=lastRow&&lastRow.vals&&lastRow.vals[f.key],hasLast=lv!=null;var base=hasLast?lv:(f.lo+f.hi)/2;base=Math.min(f.max,Math.max(f.min,+(Math.round(base/stp)*stp).toFixed(self.dec(stp))));
      var v=vals[f.key]!=null?vals[f.key]:base,touched=!!tch[f.key],cur_=function(){var x=(self.state.vals[sid]||{})[f.key];return x!=null?x:base;};
      var pc=function(x){return Math.max(0,Math.min(100,(x-f.min)/(f.max-f.min)*100));};
      // affichage : °F au choix pour la température (1 °F par cran), sinon l'unité du contrat
      var isT=self.isTemp(f),inF=isT&&self.tempF(),dv=function(x){return inF?x*9/5+32:x;},dStep=inF?1:stp,unit=inF?'°F':f.unit,F_=function(x){return self.fmt(dv(x),dStep);};
      // valeur saisie au clavier : jusqu'à 2 décimales, sans l'arrondir au pas du curseur
      var V_=function(x){if(inF)return F_(x);var c=Math.round(dv(x)*100),d=Math.max(self.dec(dStep),c%10?2:(c%100?1:0));return(c/100).toFixed(Math.min(2,d)).replace('.',',');};
      var bump=function(sgn){var x=cur_();if(inF)self.setValRaw(sid,f,Math.min(f.max,Math.max(f.min,((Math.round(dv(x))+sgn)-32)*5/9)));else self.setVal(sid,f,x+sgn*stp);};
      // paramètre à choix (ex. écumoire : Bas / Adéquat / Débordement) : boutons au lieu du curseur ; valeur = rang du choix
      var SI=window.SAInsp,isC=SI.estChoix(f);if(isC){unit='';V_=function(x){return SI.choixTxt(f,x)||'';};}
      var out=v<f.lo?'bas':v>f.hi?'haut':null,zone=isC?SI.zoneTxt(f):f.lo===f.hi?F_(f.lo):f.hi>=f.max&&f.lo>f.min?'≥ '+F_(f.lo):F_(f.lo)+' – '+F_(f.hi);
      // pastille de couleur : vert dans la zone, hors zone jaune « à surveiller » (paramètre hors:'watch', ex. alcalinité hors 80–150) ou rouge « hors norme »
      var et=!touched?'na':!out?'ok':f.hors==='watch'?'watch':'action',DOT={ok:['#2e9e4f','Conforme'],watch:['#f2c200','À surveiller'],action:['#d64545','Hors norme']}[et];
      var editing=st.numEdit===sid+'|'+f.key;
      return{key:f.key,label:f.label,unit:unit,icon:f.kind==='count'?'list':isC?'waves':f.icon,isRange:f.kind==='range',isCount:f.kind==='count',isChoix:isC,notChoix:!isC,val:V_(v),
        hasDot:!!DOT,dot:DOT?DOT[0]:'transparent',dotTxt:DOT?DOT[1]:'',
        choix:isC?f.choix.map(function(c,i){var on=touched&&Math.round(v)===i+1;return{label:c,on:on,bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setVal(sid,f,i+1,1);}};}):[],
        pct:pc(v),loPct:pc(f.lo),hiPct:pc(f.hi),bandW:pc(f.hi)-pc(f.lo),minTxt:F_(f.min),maxTxt:F_(f.max),loTxt:f.lo<=f.min?'':F_(f.lo),hiTxt:f.hi>=f.max?'':F_(f.hi),zoneTxt:zone,
        pending:!touched,ok:touched&&!out,bad:touched&&!!out,out:touched&&!!out,badTxt:(isC?V_(v):out==='bas'?'Bas':'Élevé')+' · viser '+zone,valColor:touched?'var(--color-text)':'var(--color-neutral-500)',
        lastTxt:hasLast?V_(lv)+(unit?' '+unit:'')+' · '+lastRow.date:'aucun relevé précédent',
        minus:function(){bump(-1);},plus:function(){bump(1);},minusHold:function(){self.hold(function(){bump(-1);});},plusHold:function(){self.hold(function(){bump(1);});},
        // curseur : le doigt reste « attrapé » même s'il sort de la règle ; un seul rendu par image
        onRuler:function(e){if(e.type==='pointermove'&&!e.buttons)return;var el=e.currentTarget;if(e.type==='pointerdown'){try{el.setPointerCapture(e.pointerId);}catch(x){}}
          var r=el.getBoundingClientRect(),p=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));self._ruler={sid:sid,f:f,v:f.min+p*(f.max-f.min),inF:inF};
          if(!self._rulerRaf)self._rulerRaf=requestAnimationFrame(function(){var q=self._ruler;self._rulerRaf=null;if(!q)return;
            if(q.inF)self.setValRaw(q.sid,q.f,Math.min(q.f.max,Math.max(q.f.min,(Math.round(q.v*9/5+32)-32)*5/9)));else self.setVal(q.sid,q.f,q.v);});},
        // saisie au clavier
        editing:editing,notEditing:!editing,editVal:V_(v),editAria:'Saisir '+f.label+' au clavier',
        edit:function(){self.setState({numEdit:sid+'|'+f.key});setTimeout(function(){var el=document.querySelector('input[data-num="'+f.key+'"]');if(el){el.focus();el.select();}},0);},
        onNumKey:function(e){if(e.key==='Enter'){e.preventDefault();e.target.blur();}else if(e.key==='Escape'){self.setState({numEdit:null});}},
        onNumDone:function(e){if(self.state.numEdit!==sid+'|'+f.key)return;var t=String(e.target.value||'').trim().replace(',','.').replace(/[^\d.\-]/g,'');var n=parseFloat(t);
          if(t===''||!isFinite(n)){self.setState({numEdit:null});return;}if(inF)n=(n-32)*5/9;self.setValRaw(sid,f,n);},
        isTemp:isT,units:isT?[['c','°C'],['f','°F']].map(function(u){var on=(u[0]==='f')===inF;return{label:u[1],on:on,bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.tempF(u[0]==='f');}};}):[]};});
    var ck=st.checks[sid]||{};
    checks=T.checks.map(function(label,i){return{label:label,on:!!ck[i],box:ck[i]?'var(--color-text)':'transparent',toggle:function(){self.setState(function(s2){var o={};o[sid]=Object.assign({},s2.checks[sid]||{});o[sid][i]=!ck[i];return{checks:Object.assign({},s2.checks,o)};});}};});
    var pq=st.prods[sid]||{};
    prods=T.produits.map(function(p,i){var q=pq[i]||0;var set=function(n){self.setState(function(s2){var o={};o[sid]=Object.assign({},s2.prods[sid]||{});o[sid][i]=Math.max(0,+(n).toFixed(2));return{prods:Object.assign({},s2.prods,o)};});};return{nom:p[0],unite:p[1],qty:self.fmt(q,p[2]),minus:function(){set(q-p[2]);},plus:function(){set(q+p[2]);}};});
    if(s.interne){fields=[];checks=[];prods=[];}
    var nv=(st.niv||{})[s.id]||{};
    niveaux=(s.interne||!self.nivOk())?[]:produitsSite(s).map(function(p){var x=nv[p.nom]||{},bas=!!x.bas;
      return{nom:p.nom,unite:p.unite||'',val:x.q==null?'':fr(x.q),aria:'Quantité sur place : '+p.nom,basAria:p.nom+' : à réapprovisionner',bas:bas,basBg:bas?'var(--color-accent-900)':'transparent',basFg:bas?'#ffffff':'var(--color-text)',
        onVal:function(e){var t=String(e.target.value||'').trim().replace(',','.').replace(/[^\d.]/g,''),n=parseFloat(t);self.setNiv(s.id,p.nom,{q:t===''||!isFinite(n)?null:Math.round(n*100)/100});},
        toggleBas:function(){self.setNiv(s.id,p.nom,{bas:!bas});}};});
    var I=window.SAInsp,PTS=s.interne?[]:I.pointsDuType(bsel?bsel.code:s.type,REF.cat,T.checks,ouvrageInsp(s,bsel)),ps=(st.pts||{})[sid]||{},acts=(st.acts||{})[sid]||{},vv0={};
    Object.keys(tch).forEach(function(k){if(vals[k]!=null)vv0[k]=vals[k];});
    var items=I.itemsVisite({type_code:bsel?bsel.code:s.type,vals:vv0,touched:tch,points:ps,actions:acts},T,REF.cat),se=I.etatsSystemes(items);
    var sysL=I.SYSTEMES.filter(function(x){return x.code==='eau'?fields.length>0:PTS.some(function(p){return p.systeme_code===x.code;});});
    var steps=['start'].concat(sysL.map(function(x){return x.code;})).concat(['resume']),step=(st.step||{})[sid]||'start';if(steps.indexOf(step)<0)step='start';
    var PZB={ok:['solid var(--color-text)','transparent'],watch:['solid var(--color-text)','repeating-linear-gradient(135deg,var(--color-text) 0 1.5px,transparent 1.5px 4px)'],action:['solid var(--color-accent-900)','var(--color-accent-900)'],na:['dashed var(--color-neutral-500)','transparent']};
    var sysDone=function(c){return c==='eau'?fields.every(function(f){return!!tch[f.key];}):PTS.filter(function(p){return p.systeme_code===c;}).every(function(p){return ps[p.id]&&ps[p.id].etat;});};
    var nSysDone=sysL.filter(function(x){return sysDone(x.code);}).length,missing=PTS.filter(function(p){return p.obligatoire&&!(ps[p.id]&&ps[p.id].etat);});
    var sysRows=sysL.map(function(x){var e=se[x.code],d=sysDone(x.code),n=x.code==='eau'?fields.length:PTS.filter(function(p){return p.systeme_code===x.code;}).length;
      return{nom:x.nom,icone:x.icone,lib:d||e!=='na'?I.LIB[e]:'',pzBd:PZB[e][0],pzBg:d||e!=='na'?PZB[e][1]:'transparent',txt:d?'Fait · '+I.LIB[e]:'À faire · '+n+' point'+(n>1?'s':''),go:function(){self.setStep(sid,x.code);}};});
    var sysCur=I.SYSTEMES.filter(function(x){return x.code===step;})[0]||{};
    var sysPts=PTS.filter(function(p){return p.systeme_code===step;}).map(function(p){var x=ps[p.id]||{},yn=p.mode==='ouinon',bad=x.etat==='watch'||x.etat==='action';
      var O=yn?[['ok','Oui'],['action','Non']]:[['ok','Conforme'],['watch','À surveiller'],['action','Action']];
      return{libelle:p.libelle,req:!!p.obligatoire&&!x.etat,isMesure:p.mode==='mesure',unite:p.unite||'',valeur:x.valeur==null?'':String(x.valeur),bad:bad,note:x.note||'',wo:!!x.wo,woBg:x.wo?'var(--color-text)':'transparent',
        notePh:yn?'Note obligatoire : que manque-t-il ?':'Note (ce qui a été constaté, ce qui reste à faire)',thumbs:(x.photos||[]).map(function(src){return{src:src};}),
        opts:O.map(function(o){var on=x.etat===o[0];return{label:o[1],on:on,bg:on?(o[0]==='action'?'var(--color-accent-900)':'var(--color-text)'):'transparent',fg:on?'#ffffff':'var(--color-text)',go:function(){self.setPt(sid,p.id,{etat:on?null:o[0]});}};}),
        onNote:function(e){self.setPt(sid,p.id,{note:e.target.value});},onVal:function(e){self.setPt(sid,p.id,{valeur:e.target.value.replace(',','.')});},
        addPhoto:function(){self.ptPhoto(sid,p.id);},toggleWo:function(){self.setPt(sid,p.id,{wo:!x.wo});},retirer:function(){self.ptRetirer(s,bsel,sid,p);}};});
    sysCur=Object.assign({},sysCur,{edit:!!st.ptEdit,editLbl:st.ptEdit?'Terminer':'Modifier',editGo:function(){self.setState({ptEdit:!self.state.ptEdit});},
      addV:st.ptAdd||'',onAdd:function(e){self.setState({ptAdd:e.target.value});},add:function(){self.ptAjouter(s,bsel,step);},
      canAll:step!=='securite'&&sysPts.length>0,allOk:function(){self.setState(function(s2){var o=Object.assign({},s2.pts||{}),q=Object.assign({},o[sid]||{});PTS.filter(function(p){return p.systeme_code===step&&p.mode!=='ouinon';}).forEach(function(p){q[p.id]=Object.assign({},q[p.id]||{},{etat:'ok'});});o[sid]=q;return{pts:o};});}});
    var ACTS=['Chloration choc','Apport d’eau neuve','Signaler seulement'];
    fields.forEach(function(f){var src=(T.fields.filter(function(x){return x.key===f.key;})[0]||{}),L=Array.isArray(src.actions)&&src.actions.length?src.actions:ACTS;
      f.acts=L.map(function(a){var on=acts[f.key]===a;return{label:a,on:on,bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState(function(s2){var o=Object.assign({},s2.acts||{}),q=Object.assign({},o[sid]||{});q[f.key]=on?null:a;o[sid]=q;return{acts:o};});}};});});
    var si=steps.indexOf(step),nx=steps[si+1],nxS=I.SYSTEMES.filter(function(x){return x.code===nx;})[0];
    var nOut=fields.filter(function(f){return f.out;}).length,nT=fields.filter(function(f){return!f.pending;}).length,va=st.validated[sid];
    cur={isInterne:!!s.interne,isBassin:!s.interne,nom:s.nom,ville:s.ville,bassin:bsel?bsel.nom:s.bassin,hasBassins:bl.length>1,bassinChips:bl.length>1?bl.map(function(b){var on=b.id===bsel.id,k=s.id+'#'+b.id;return{label:b.nom+(st.validated[k]?' ✓':''),bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){var o={};o[s.id]=b.id;self.setState(function(s2){return{bassinSel:Object.assign({},s2.bassinSel||{},o)};});self.loadLast(k);}};}):[],contrat:s.contrat,hasContrat:!!s.contrat,typeLabel:s.interne?'Lieu de travail interne · aucun bassin':T.label+(s.type==='GEN'?' · valeurs par défaut':''),norme:s.interne?'Pas de relevé':T.norme,nFields:fields.length,nTouched:nT,nOut:nOut,hasOut:nOut>0,
      outBg:nOut?'var(--color-accent-900)':'transparent',outFg:nOut?'var(--color-bg)':'var(--color-text)',nChecks:checks.filter(function(c){return c.on;}).length,nChecksTotal:checks.length,
      isValidated:!!va,notValidated:!va,validAt:va,photoReq:T.photo,sid:sid,nSys:sysL.length,nSysDone:nSysDone,pct:sysL.length?nSysDone/sysL.length*100:0,reste:sysL.length-nSysDone?'reste '+(sysL.length-nSysDone)+' système'+(sysL.length-nSysDone>1?'s':''):'prêt à valider',syncTxt:st.sync[sid]==='ok'?'synchronisée avec le bureau':'en attente de réseau — sera envoyée automatiquement'};
    ph=st.photo[sid];phs=phListe(st.photoData[sid]);
    /* À faire sur ce site aujourd’hui : tous les travaux du jour à ce site (un site peut avoir un bon de travail ET une tâche planning) */
    var tds=self.jobs.filter(function(j){return j.site===cj.site&&j.todo&&!j.todo.vide;});if(cj.todo&&!cj.todo.vide&&tds.indexOf(cj)<0)tds.unshift(cj);
    cur.todos=tds.map(function(j){return todoView(j.todo,j.hl,self);});cur.hasTodos=cur.todos.length>0;
    cur._site=s;cur._T=T;cur._fields=fields;cur._checks=checks;cur._pts=PTS;cur._ps=ps;cur._acts=acts;cur._items=items;cur._missing=missing;
    var stepV={step:step,stStart:step==='start',stEau:step==='eau',stSys:step!=='start'&&step!=='eau'&&step!=='resume',stResume:step==='resume',notResume:step!=='resume',notStart:step!=='start',sysRows:sysRows,sysCur:sysCur,sysPts:sysPts,
      resumeTxt:I.resume(items),validateLbl:missing.length?(estSuperviseur(self.user)?'Valider et envoyer (accès superviseur)':missing.length+' point'+(missing.length>1?'s':'')+' à répondre'):'Valider et envoyer',
      nextLbl:step==='start'?'Continuer : '+(nxS?nxS.nom:'Résumé'):'Suivant : '+(nxS?nxS.nom:'Résumé'),stepNext:function(){self.setStep(sid,nx||'resume');},stepBack:function(){self.setStep(sid,steps[Math.max(0,si-1)]);}};
  }
  var punchOn=!!(this.punch&&cj&&(String(this.punch.siteId)===cj.site||cj.id==='punch'));
  var days=this.days.length?this.days:[{dow:JOURS[new Date().getDay()].slice(0,3),num:dnum(new Date()),title:'Aujourd’hui',items:[]}];
  var dsel=days[Math.min(st.planDay,days.length-1)];
  var recMap={};days.forEach(function(d){d.items.forEach(function(it){if(it[3]&&!recMap[it[1]+it[2]]){var s=siteById(it[1]);recMap[it[1]+it[2]]={nom:s?s.nom:'—',rec:it[3]+' · '+it[2]};}});});
  var segStyle=function(on){return{bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)'};};
  var tabOf={logistique:'today',hivernage:'today',hivForm:'today',punchedit:'temps',temps:'temps',punchform:'temps',stopform:'temps',today:'today',fiche:'fiche',planning:'planning',profil:'profil',soon:'demandes',demandes:'demandes'}[scr];
  var TABS=[['today','Aujourd’hui','home'],['temps','Temps','clock'],['fiche','Fiche','clipboard'],['planning','Planning','calendar'],['demandes','Demandes','message'],['profil','Profil','user']].filter(function(t){return affOk('onglet.'+t[0]);});

  var DT={mat:{label:'Matériel',icon:'package',sub:'Produits, pièces',chips:['Hypochlorite 20 L','Trousse DPD','Bicarbonate','Joint ou pièce','Autre']},
    ren:{label:'Renfort',icon:'users',sub:'Un collègue sur place',chips:['1 personne · 1 h','Demi-journée','Levée de couverture','Autre']},
    urg:{label:'Urgence',icon:'alert',sub:'Avis immédiat',chips:['Fuite importante','Bris de pompe','Déversement de produit','Blessure','Autre'],urgent:true}};
  var demTypes=Object.keys(DT).map(function(k){return Object.assign({},DT[k],{go:function(){self.setState({demande:k,demChip:null,demandeTxt:''});},bg:k==='urg'?'var(--color-accent-900)':(st.demande===k?'var(--color-accent-100)':'var(--color-bg)'),fg:k==='urg'?'#ffffff':'var(--color-text)'});});
  var cd=st.demande&&DT[st.demande];
  var composer=cd?Object.assign({},cd,{chips:cd.chips.map(function(c){return{label:c,go:function(){self.setState({demChip:c});},bg:st.demChip===c?'var(--color-text)':'transparent',fg:st.demChip===c?'var(--color-bg)':'var(--color-text)'};})}):{chips:[]};
  var demHist=this.dem.map(function(d){var t=new Date(d.created_at);return{type:d.type,texte:d.texte||d.motif||d.type,statut:d.statut,quand:t.getDate()+' '+MOIS[t.getMonth()].slice(0,4)+'. '+hhmm(t)};});

  var nw=new Date(),tIdx=(nw.getDay()+6)%7,vd=this.viewDays(),act=this.activeTask(vd),opsN=this.ops().length;
  var closedH=function(d){var s=0;(d.tasks||[]).forEach(function(t){s+=t.hrs||0;});return s;};
  var liveMin=act?minsFrom(act.start,hhmm(nw)):0,dayH=closedH(vd[tIdx])+liveMin/60,weekH=vd.reduce(function(s,d){return s+closedH(d);},0)+liveMin/60;
  var DL3=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],mon=mondayOf(new Date());
  var pn={active:!!act,idle:!act,hasPending:opsN>0,pendingTxt:opsN+' opération(s) de punch en attente d’envoi — rien n’est perdu',
    statusTxt:act?('Punché depuis '+act.start+' · '+fmtMin(liveMin)):'Aucun punch actif',title:act?act.lieu:'Prêt à puncher',dayTotal:fmtH(dayH),weekTotal:fmtH(weekH),
    openStart:function(){self.openPunchForm(null);},openStop:function(){self.openStopForm();},
    days:[]};
  /* Semaine affichée (cette semaine ou une semaine passée encore dans le délai de correction) */
  var CR=corrReg(this),tOff=st.tOff||0,twk=this.tWeek(),tMon=new Date(twk+'T12:00:00'),curW=tOff===0,todayIso=iso(nw);
  var minOff=CR.actif?-Math.round((mondayOf(nw)-mondayOf(addDays(nw,-CR.delai)))/(7*864e5)):0;
  if(!curW)this.loadFtWeek(twk);var tvd=curW?vd:this.viewDaysWk(twk),tLoad=!curW&&!this.ftOf(twk);
  pn.days=tvd.map(function(d,i){var dt=addDays(tMon,i),di=iso(dt),ok=self.corrOk(di),today=curW&&i===tIdx;
    return{label:DL3[i]+' '+dt.getDate(),total:di>todayIso?'':fmtH(closedH(d)+(today?liveMin/60:0)),bg:today?'var(--color-accent-100)':'transparent',canAdd:ok,add:function(){self.openPunchAdd(i,twk);},
      tasks:(d.tasks||[]).map(function(t){return{h:t.start+(t.end?' → '+t.end:' → en cours'),lieu:t.lieu,dur:t.active?fmtMin(minsFrom(t.start,hhmm(nw))):fmtH(t.hrs||0),
        pend:t.pendingValidation?'À valider':((t.hist&&t.hist.length)||t.correctedBy?'Corrigé':''),edit:function(){self.openPunchEdit(i,t,twk);}};})};});
  Object.assign(pn,{wkTitle:curW?'Cette semaine':(tOff===-1?'Semaine dernière':'Semaine du '+tMon.getDate()+' '+MOIS[tMon.getMonth()]),wkLoading:tLoad,
    canPrev:tOff>minOff,prev:function(){self.setState({tOff:tOff-1});},canNext:!curW,next:function(){self.setState({tOff:Math.min(0,tOff+1)});},
    wkTotal:curW?'':fmtH(tvd.reduce(function(s2,d){return s2+closedH(d);},0)),
    corrNote:!CR.actif?'Les corrections d’heures se font au bureau : appelez votre superviseur.':
      'Touchez un punch pour le corriger ou le supprimer, ou « + Oublié » pour ajouter un punch manqué'+(CR.delai?' (jusqu’à '+CR.delai+' jour'+(CR.delai>1?'s':'')+' en arrière)':' (aujourd’hui seulement)')+'. '+(CR.motif?'Le motif est demandé. ':'')+(CR.appro?'Chaque correction est soumise au superviseur.':'Chaque correction est gardée dans l’historique du bureau.')});
  var pq=norm(st.pf.q);
  var pfSites=REF.list.filter(function(s){return!pq||norm(s.nom+' '+s.ville).indexOf(pq)>=0;}).slice(0,pq?20:8).map(function(s){var on=st.pf.siteId===s.id;
    return{nom:s.nom,ville:s.ville||'—',bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.setState({pf:Object.assign({},st.pf,{siteId:s.id,lieu:s.nom})});}};});
  var pfJobs=jobs.filter(function(j){return!j.isDone;}).map(function(j){var on=st.pf.src&&String(j.id).split(':')[1]===st.pf.src.id;return{nom:j.nom,h:j.h||'',bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.openPunchForm(j);}};});
  var dpv=this.depunchVals(act);
  var pf={q:st.pf.q,onQ:function(e){self.setState({pf:Object.assign({},st.pf,{q:e.target.value})});},lieu:st.pf.lieu,onLieu:function(e){self.setState({pf:Object.assign({},st.pf,{lieu:e.target.value,siteId:null})});},
    odt:st.pf.odt,odtLbl:st.pf.odtReq?'N° de bon ou d’ODT (obligatoire)':'N° ODT (optionnel)',odtReqTxt:st.pf.odtReq?'Ce bon de travail n’a pas encore de numéro : entrez le numéro de bon ou d’ODT, il sera inscrit sur le bon.':'',onOdt:function(e){self.setState({pf:Object.assign({},st.pf,{odt:e.target.value})});},detail:st.pf.detail,onDetail:function(e){self.setState({pf:Object.assign({},st.pf,{detail:e.target.value})});},
    km:st.pf.km,onKm:function(e){self.setState({pf:Object.assign({},st.pf,{km:e.target.value})});},sites:pfSites,hasJobs:pfJobs.length>0,jobs:pfJobs,hasSource:!!st.pf.src,sourceLabel:st.pf.src?st.pf.src.label:'',
    willClose:!!act,closeTxt:act?(dpv.bloque?dpv.txt:'Le punch en cours « '+act.lieu+' » (depuis '+act.start+') sera terminé à '+hhmm(nw)+'.'+(dpv.txt?' '+dpv.txt:'')):'',
    bloque:dpv.bloque,voirTaches:dpv.voir,demanderOk:dpv.demander,demOkLbl:dpv.demLbl,hasSite:!!st.pf.siteId,siteNom:st.pf.siteId?(siteById(st.pf.siteId)||{}).nom:'',
    submitLbl:'Démarrer le punch',
    submit:function(){self.submitPunch();},cancel:function(){self.go('today');}};
  var lieux=[];(vd[tIdx].tasks||[]).forEach(function(t){if(t.lieu&&lieux.indexOf(t.lieu)<0)lieux.push(t.lieu);});
  var sf={total:fmtH(dayH),nPunchs:(vd[tIdx].tasks||[]).length,lieux:lieux.join(', ')||'—',km:st.sf.km,onKm:function(e){self.setState({sf:{km:e.target.value}});},
    hasWarn:!!dpv.txt,warn:dpv.txt,bloque:dpv.bloque,voirTaches:dpv.voir,demanderOk:dpv.demander,demOkLbl:dpv.demLbl,
    submitLbl:'Valider la journée',
    submit:function(){self.submitStop();},cancel:function(){self.go('today');}};

  // ---- Logistique
  var ls=this.logSiteObj(),sel=st.sortie,iq=norm(st.invQ),bon=this.curBon(),mine=norm(this.me.nom);
  var inventaire=this.inv.filter(function(p){return!iq||norm(p.nom).indexOf(iq)>=0||(sel[p.id]>0);}).map(function(p){var q=sel[p.id]||0,set=function(n){self.setState(function(s2){var o=Object.assign({},s2.sortie);o[p.id]=Math.max(0,n);return{sortie:o};});};
    return{nom:p.nom,unite:p.unite||'',qty:q,reste:p.qte==null?'—':fr(Math.round((Number(p.qte)-q)*100)/100),minus:function(){set(q-1);},plus:function(){set(q+1);}};});
  var sortieCount=this.inv.filter(function(p){return sel[p.id]>0;}).length;
  var bonList=this.bons.filter(function(b){return b.status!=='livre';}).map(function(b){var m=norm(b.technicien)===mine;return{_m:m,_d:b.date||'',no:blNo(b),client:b.client||'Client non précisé',sub:(b.date||'—')+(b.urgent?' · URGENT':'')+' · '+(m?'à vous':(b.technicien||'non assigné')),open:function(){self.openBon(b.id);}};})
    .sort(function(a,b){return(b._m-a._m)||a._d.localeCompare(b._d);});
  var logV={isLog:scr==='logistique',isSortie:st.logTab==='sortie',isBon:st.logTab==='bon',tabSortie:function(){self.setState({logTab:'sortie'});},tabBon:function(){self.setState({logTab:'bon'});},
    sortieTabBg:segStyle(st.logTab==='sortie').bg,sortieTabFg:segStyle(st.logTab==='sortie').fg,bonTabBg:segStyle(st.logTab==='bon').bg,bonTabFg:segStyle(st.logTab==='bon').fg,
    logSite:ls?ls.nom:'aucun site (pas de punch en cours)',inventaire:inventaire,noInv:!this.inv.length,sortieCount:sortieCount,saveSortie:function(){self.saveSortie();},invQ:st.invQ,onInvQ:function(e){self.setState({invQ:e.target.value});},
    soOdt:this.soOdtVal(),onSoOdt:function(e){self.setState({soOdt:e.target.value});},soLoc:st.soLoc||'',onSoLoc:function(e){self.setState({soLoc:e.target.value});},
    soAsk:!!(st.soAsk&&this.lastSortie),soAskTxt:this.lastSortie?('Sortie '+(this.lastSortie.no||'')+' enregistrée · '+this.lastSortie.items.length+' article(s)'+(this.lastSortie.site?' pour '+this.lastSortie.site.nom:'')):'',
    soAskGo:function(){self.newBonFromSortie();},soAskLater:function(){self.setState({soAsk:false});},
    noSigLbl:st.noSig?'Confirmer : livré sans signature':'Valider sans signature',validerSansSig:function(){self.validerSansSig();},
    bonPick:!bon,bonOpen:!!bon,bonList:bonList,noBons:!bonList.length,hasLastSortie:!!this.lastSortie,lastSortieTxt:this.lastSortie?(this.lastSortie.items.length+' article(s) · '+(this.lastSortie.site?this.lastSortie.site.nom:'hors site')):'',newBon:function(){self.newBonFromSortie();},
    bon:bon?{no:blNo(bon),client:bon.client||'—',addr:bon.adresse||''}:{},
    bonEnRouteOk:!!(bon&&bon.status!=='livre'&&bon.status!=='en_route'),bonEnRoute:!!(bon&&bon.status==='en_route'),enRoute:function(){self.enRoute();},bonBack:function(){self.setState({bonSel:null});self.loadLog();},
    bonItems:bon?(bon.items_liv||[]).filter(function(i){return i.item;}).map(function(i){return{nom:i.item,qty:i.qteLivree||i.qteSortie||'—',unite:i.unite||''};}):[],
    signer:st.signer,onSigner:function(e){self.setState({signer:e.target.value});},clearSig:function(){self.clearSig();},confirmSig:function(){self.confirmSig();},
    isSigned:!!(bon&&bon.status==='livre'&&!bon._noSig),isNoSig:!!(bon&&bon.status==='livre'&&bon._noSig),notSigned:!!(bon&&bon.status!=='livre'),signedBy:bon?(bon._signedBy||''):'',signedAt:bon?(bon._signedAt||''):'',
    bonsMoiTxt:this.bonsMoi?this.bonsMoi+' bon'+(this.bonsMoi>1?'s':'')+' à livrer':''};
  // ---- Hivernage
  var hs=this.hivSites(),rep=this.hivRep,sent=st.hivSent,y=String(new Date().getFullYear());
  var hivDone=function(s){var r=rep[s.id];return r?(r.date_inspection||''):(sent[s.id]&&String(sent[s.id]).slice(0,4)===y?sent[s.id]:'');};
  var hivDoneCount=hs.filter(function(s){return!!hivDone(s);}).length,hf=st.hivFilter;
  var HF=[['todo','À faire'],['done','Faits'],['all','Tous']];
  var hivSel=st.hivSel&&siteById(st.hivSel),H=window.SAHiv,hd=hivSel?this.hivCur(hivSel.id):null,hpg=hd?H.progress(hd):{done:0,total:0,pct:0};
  var hset=function(fn){return function(e){var v=e&&e.target?(e.target.type==='checkbox'?e.target.checked:e.target.value):e;self.hivSet(hivSel.id,function(d){fn(d,v);});};};
  var vue=this.hivVue(),nSecs=hd?H.sectionsDe(hd).length:0,pos=Math.max(0,Math.min(nSecs-1,st.hivPos||0));
  var hivV={isHiv:scr==='hivernage',isHivForm:scr==='hivForm'&&!!hivSel,hivDoneCount:hivDoneCount,hivTotalSites:hs.length,
    hivCells:hs.map(function(s){return{bg:hivDone(s)?'var(--color-accent-700)':'transparent'};}),
    hivFilters:HF.map(function(f,i){var on=hf===f[0];return{label:f[1],go:function(){self.setState({hivFilter:f[0]});},bl:i?'1px solid var(--color-divider)':'none',bg:segStyle(on).bg,fg:segStyle(on).fg};}),
    hivList:hs.filter(function(s){var d=!!hivDone(s);return hf==='all'||(hf==='done'?d:!d);}).map(function(s){var d=hivDone(s);return{nom:s.nom,ville:s.ville||'—',statutTxt:d?'Fait le '+d:(self.hivPrevu||{})[s.id]?'Prévu le '+((self.hivPrevu[s.id].date_inspection)||'—'):'À faire',icon:d?'check':'right',open:function(){self.setState({hivSel:s.id,screen:'hivForm',hivPos:0,hivOpen:{}});}};}),
    hivSite:hivSel?{nom:hivSel.nom,ville:hivSel.ville||'—'}:{},hivProgress:hpg.done,hivTotal:hpg.total,hivPct:hpg.pct+'%',
    hivCrit:hd&&H.critiquesManquants(hd).length?'Étape(s) critique(s) non cochée(s) : '+H.critiquesManquants(hd).map(function(x){return x.split('.')[0];}).join(', '):'',
    hivInfo:hd?H.INFO.filter(function(f){return f[0]!=='site'&&f[0]!=='date';}).map(function(f){return{l:f[1],type:f[2],v:hd.info[f[0]]||'',on:hset(function(d,v){d.info[f[0]]=v;})};}):[],
    hivEdit:!!st.hivEdit,hivNoEdit:!st.hivEdit,hivEditLbl:st.hivEdit?'Terminer les modifications':'Modifier la liste pour ce site',hivEditGo:function(){self.setState({hivEdit:!self.state.hivEdit});},
    hivRetirees:hivSel?adjDe(hivSel.id).filter(function(r){return r.domaine==='hiv'&&r.action==='exclure';}).map(function(r){return{l:H.libelleRef(r.ref,REF.gab),par:(r.par_nom||'')+(r.cree_le?' · '+String(r.cree_le).slice(0,10):''),remettre:function(){self.annulerAjust(r.id);self.hivReplan(hivSel.id);}};}):[],
    hivRetOk:!!(st.hivEdit&&hivSel&&adjDe(hivSel.id).some(function(r){return r.domaine==='hiv'&&r.action==='exclure';})),
    hivTypeNom:hd?H.typeDe(hd).nom:'',
    hivTypes:hd?H.TYPES.map(function(t){var on=H.typeDe(hd).code===t.code;return{l:t.nom,pr:on?'true':'false',bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',go:function(){self.hivSet(hivSel.id,function(d){d.type=t.code;});}};}):[],
    hivAutre:!!hd&&H.typeDe(hd).code==='autre',hivTypeAutre:hd?hd.type_nom:'',onHivTypeAutre:hset(function(d,v){d.type_nom=v;}),
    hivNewSec:{titre:(st.hivNewSec||{}).titre||'',t:(st.hivNewSec||{}).t||'',onTitre:function(e){self.setState({hivNewSec:Object.assign({},self.state.hivNewSec,{titre:e.target.value})});},
      onT:function(e){self.setState({hivNewSec:Object.assign({},self.state.hivNewSec,{t:e.target.value})});},add:function(){self.hivNouvelleSection(hivSel.id);}},
    hivNoTrav:hd?H.sectionsDe(hd).length+2:0,hivNoMat:hd?H.sectionsDe(hd).length+3:0,
    hivTravaux:hd?hd.travaux.map(function(w,i){var tg={lbl:'Fait',fw:'600',on:!!w.fait,box:w.fait?'var(--color-text)':'transparent',toggle:function(){self.hivSet(hivSel.id,function(d){d.travaux[i].fait=!d.travaux[i].fait;});}};
      return{t:w.t,duree:w.duree,note:w.note,onT:hset(function(d,v){d.travaux[i].t=v;}),onDuree:hset(function(d,v){d.travaux[i].duree=v;}),onNote:hset(function(d,v){d.travaux[i].note=v;}),tg:[tg],
        del:function(){self.hivSet(hivSel.id,function(d){d.travaux.splice(i,1);});}};}):[],
    addTravail:function(){self.hivSet(hivSel.id,function(d){d.travaux.push({t:'',fait:false,note:'',duree:''});});},
    hivMat:hd?hd.materiel.map(function(m,i){return{nom:m.nom,qte:m.qte,unite:m.unite,onNom:hset(function(d,v){d.materiel[i].nom=v;}),onQte:hset(function(d,v){d.materiel[i].qte=v;}),onUnite:hset(function(d,v){d.materiel[i].unite=v;}),
      del:function(){self.hivSet(hivSel.id,function(d){d.materiel.splice(i,1);});}};}):[],
    addMat:function(){self.hivSet(hivSel.id,function(d){d.materiel.push({nom:'',qte:'',unite:''});});},
    hivMatSugg:hd?H.matSugg(hd).map(function(v){return{v:v};}):[],
    hivVueOpts:HIV_VUE.map(function(g){return{l:g[1],opts:g[2].map(function(o,i){var on=vue[g[0]]===o[0];return{l:o[1],pr:on?'true':'false',bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg)':'var(--color-text)',
      bl:i?'none':'1.5px solid var(--color-text)',go:function(){var v=Object.assign({},vue);v[g[0]]=o[0];self.setHivVue(v);}};})};}),
    hivUne:!!hd&&vue.ordre==='une'&&!st.hivEdit,hivPosTxt:hd?'Section '+(pos+1)+' sur '+nSecs:'',hivPrevOk:pos>0,hivNextOk:pos<nSecs-1,
    hivPrev:function(){self.setState({hivPos:Math.max(0,pos-1)});window.scrollTo(0,0);},hivNext:function(){self.setState({hivPos:Math.min(nSecs-1,pos+1)});window.scrollTo(0,0);},
    hivSecs:hd?H.sectionsDe(hd).map(function(sc,si){var cases=sc.items.filter(function(it){return!H.choixDe(it);}),all=cases.length&&cases.every(function(it){return hd.c[it.k];});
      /* Par section : « Section faite » coche d'un coup les cases ordinaires ; les étapes critiques et à choix restent à faire une par une, toujours visibles */
      var ord=cases.filter(function(it){return!it.crit;}),ordAll=ord.length&&ord.every(function(it){return hd.c[it.k];}),ouvert=!!(st.hivOpen||{})[sc.id],secMode=vue.mode==='section'&&!st.hivEdit;
      var fait=sc.items.filter(function(it){return hd.c[it.k];}).length,nCrit=sc.items.filter(function(it){return it.crit||H.choixDe(it);}).length;
      var lab=function(it){return(sc.num&&it.n&&it.n!=='—'?it.n+'. ':'')+(vue.texte==='court'?H.court(it):it.t)+(it.b?' '+it.b:'')+(sc.col2?(it.g===2?' (pièce)':''):'');};
      return{titre:sc.no+'. '+sc.titre,vis:vue.ordre!=='une'||!!st.hivEdit||si===pos,modeSec:secMode,compte:fait+' / '+sc.items.length,
        secFaitLbl:ord.length?(ordAll?'Section faite ✓ — annuler':'Section faite'+(nCrit?' (sauf les étapes à cocher une à une)':'')):'',secFait:function(){self.hivSet(hivSel.id,function(d){ord.forEach(function(it){d.c[it.k]=!ordAll;});});},
        voirLbl:ouvert?'Replier':'Voir les '+sc.items.length+' étapes',voir:function(){var o=Object.assign({},self.state.hivOpen);o[sc.id]=!ouvert;self.setState({hivOpen:o});},
        allLbl:secMode?'':(cases.length?(all?'Tout décocher':'Tout cocher'):''),all:function(){self.hivSet(hivSel.id,function(d){cases.forEach(function(it){d.c[it.k]=!all;});});},
        canAdd:(!sc.commun&&!!sc.ob)||!!sc.libre,addV:(st.hivAdd||{})[sc.id]||'',onAdd:function(e){var o=Object.assign({},self.state.hivAdd);o[sc.id]=e.target.value;self.setState({hivAdd:o});},add:function(){self.hivAjouter(hivSel.id,sc);},
        edits:sc.items.map(function(it){return{label:(sc.num&&it.n&&it.n!=='—'?it.n+'. ':'')+it.t+(it.b?' '+it.b:''),aj:!!it.aj,retirer:function(){self.hivRetirer(hivSel.id,it);}};}),
        tips:!!sc.tips,isForm:sc.id==='form',items:sc.items.filter(function(it){return!secMode||ouvert||it.crit||H.choixDe(it);}).map(function(it){var on=!!hd.c[it.k],ch=H.choixDe(it),rep=H.reponse(hd,it);return{label:(it.crit&&secMode?'★ ':'')+lab(it),on:on,fw:it.crit?'600':'400',
          isCase:!ch,isChoix:!!ch,opts:(ch||[]).map(function(o){var sel=rep===o;return{l:o,bg:sel?'var(--color-text)':'transparent',fg:sel?'var(--color-bg)':'var(--color-text)',pr:sel?'true':'false',
            go:function(){self.hivSet(hivSel.id,function(d){d.c[it.k]=d.c[it.k]===o?false:o;});}};}),
          box:on?'var(--color-text)':'transparent',toggle:function(){self.hivSet(hivSel.id,function(d){d.c[it.k]=!d.c[it.k];});}};})};}):[],
    hivTips:(hd?H.planDe(hd).conseils:[]).map(function(t){return{t:t};}),hivAlerte:hd?H.planDe(hd).alerte:'',hivNoRem:(hd?H.sectionsDe(hd).length:8)+4,hivOuv:hd&&H.planDe(hd).ouvrages.length>1?H.planDe(hd).ouvrages.map(function(o){return o.nom;}).join(' · '):'',
    hivEmp:hd?hd.employes.map(function(e,i){var tg=function(key,lbl){return{lbl:lbl,fw:'400',on:!!e[key],box:e[key]?'var(--color-text)':'transparent',toggle:function(){self.hivSet(hivSel.id,function(d){d.employes[i][key]=!d.employes[i][key];});}};};
      return{nom:e.nom,onNom:hset(function(d,v){d.employes[i].nom=v;}),tg:[tg('formation','Formation complétée'),tg('demo','Démonstration réussie')],del:function(){self.hivSet(hivSel.id,function(d){d.employes.splice(i,1);});}};}):[],
    addEmp:function(){self.hivSet(hivSel.id,function(d){d.employes.push({nom:'',formation:false,demo:false});});},
    hivNoteTxt:hd?hd.remarques:'',onHivNote:hset(function(d,v){d.remarques=v;}),
    hivPhotoLbl:hivSel&&(st.hivPh[hivSel.id]||[]).length?'Photo · '+(st.hivPh[hivSel.id]||[]).length+' jointe(s) — en ajouter':'Ajouter une photo',
    hivPhoto:function(){var sid=hivSel.id;self.pickImage(function(data){var o={};o[sid]=(self.state.hivPh[sid]||[]).concat([{data:data,name:'Photo '+((self.state.hivPh[sid]||[]).length+1),addedBy:self.user.id,addedAt:new Date().toISOString()}]);self.setState(function(s2){return{hivPh:Object.assign({},s2.hivPh,o)};});self.persist();});},
    sendHiv:function(){self.sendHiv();}};
  // ---- Correction de punch
  var pe=st.pe,setPe=function(k){return function(e){var o={};o[k]=e.target.value;self.setState({pe:Object.assign({},st.pe,o,{confirm:false})});};};
  var peCR=corrReg(this),peSug=pe&&pe.isNew&&String(pe.lieu||'').trim().length>=2&&!pe.siteId?REF.list.filter(function(x){return norm(x.nom).indexOf(norm(pe.lieu))>=0;}).slice(0,5):[];
  var peV={isPunchEdit:scr==='punchedit'&&!!pe,pe:pe?{lieu:pe.lieu,start:pe.start,end:pe.end,active:pe.active,onLieu:function(e){self.setState({pe:Object.assign({},st.pe,{lieu:e.target.value,siteId:null,confirm:false})});},onStart:setPe('start'),onEnd:setPe('end'),
    titre:pe.isNew?'Ajouter un punch oublié':'Corriger un punch',jour:(function(){var d=new Date(jourDe(pe.wk||self.weekKey(),pe.dayIdx)+'T12:00:00');return JOURS[d.getDay()]+' '+d.getDate()+' '+MOIS[d.getMonth()];})(),
    motif:pe.motif||'',onMotif:setPe('motif'),motifLbl:peCR.motif?'Motif (obligatoire)':'Motif (facultatif)',canDel:!pe.isNew,
    avantTxt:pe.avant?'Avant : '+(pe.avant.start||'?')+' → '+(pe.avant.end||'en cours')+' · '+(pe.avant.lieu||''):'',
    sug:peSug.map(function(x){return{nom:x.nom,go:function(){self.setState({pe:Object.assign({},self.state.pe,{lieu:x.nom,siteId:x.id})});}};}),hasSug:peSug.length>0,
    apresTxt:peCR.appro?'La correction sera marquée « à valider » pour le superviseur. Le bureau voit l’heure d’avant, la nouvelle heure et le motif.':'Le bureau voit l’heure d’avant, la nouvelle heure et le motif.',
    delLabel:pe.confirm?'Confirmer la suppression':'Supprimer ce punch',save:function(){self.savePunchEdit();},del:function(){self.deletePunch();},cancel:function(){self.setState({pe:null,screen:'temps'});}}:{}};
  // ---- Photo jointe à une demande
  var CL={annonce:'Annonce',infolettre:'Infolettre',information:'Information',lettre:'Lettre',procedure:'Procédure'},cms=(this.comm||[]).slice().sort(function(a,b){return(b.epingle?1:0)-(a.epingle?1:0)||String(b.date_pub||'').localeCompare(String(a.date_pub||''));}),
    nUnread=cms.filter(function(c){return self.commUnread(c);}).length,cv=st.commId?cms.filter(function(c){return c.id===st.commId;})[0]:null;
  var commV={isComm:scr==='comm',isCommView:scr==='commView'&&!!cv,commUnread:nUnread,hasCommUnread:nUnread>0,commBanner:nUnread+' communication'+(nUnread>1?'s':'')+' à lire',goComm:function(){self.go('comm');},
    commNone:this.comm!==undefined&&this.comm!==null&&!cms.length,commLoading:!this.comm,
    commList:cms.map(function(c){var un=self.commUnread(c);return{titre:(c.epingle?'📌 ':'')+c.titre,sub:CL[c.type]+(c.reference?' · '+c.reference:'')+(c.type==='procedure'?' · version '+(c.version||1):'')+' · '+fd(c.date_pub),resume:c.resume||'',isNew:un,newLbl:c.confirmation?'À confirmer':'Nouveau',fw:un?700:400,
      open:function(){self.setState({commId:c.id});self.go('commView');if(!c.confirmation)self.commRead(c);}};}),
    cv:cv?{titre:cv.titre,meta:CL[cv.type]+(cv.reference?' · '+cv.reference:'')+(cv.type==='procedure'?' · version '+(cv.version||1):'')+' · '+fd(cv.date_pub)+(cv.auteur_nom?' · '+cv.auteur_nom:''),resume:cv.resume||'',hasResume:!!cv.resume,
      isNews:cv.type==='infolettre',notNews:cv.type!=='infolettre',contenu:cv.contenu||'',secs:(Array.isArray(cv.sections)?cv.sections:[]).filter(function(x){return String(x.texte||'').trim();}),
      mustConfirm:!!cv.confirmation&&self.commUnread(cv),confirmed:!!cv.confirmation&&!self.commUnread(cv),confLbl:cv.type==='procedure'?'J’ai lu et compris cette procédure':'J’ai lu',
      confirm:function(){self.commRead(cv);self.flash('Lecture confirmée — merci');self.update();}}:{},
    commBack:function(){self.go('comm');}};
  var demV={demPhotoLbl:st.demPhoto?'Photo jointe · retirer':'Joindre une photo',demPhotoBtn:function(){if(st.demPhoto)self.setState({demPhoto:null});else self.pickImage(function(d){self.setState({demPhoto:d});});}};
  var nowD=new Date(),sun=this.prefs.sun,big=this.prefs.big;
  return Object.assign(logV,hivV,peV,demV,commV,{
    rootRef:this.rootRef,contentRef:this.contentRef,sigRef:this.sigRef,
    toggleSun:function(){self.setPref('sun');},toggleBig:function(){self.setPref('big');},
    sunLabel:sun?'activé':'désactivé',sunBtnBg:sun?'var(--color-text)':'transparent',sunBtnFg:sun?'var(--color-bg)':'var(--color-text)',
    sunJustify:sun?'flex-end':'flex-start',sunTrack:sun?'var(--color-text)':'transparent',sunKnob:sun?'var(--color-bg)':'var(--color-text)',
    bigJustify:big?'flex-end':'flex-start',bigTrack:big?'var(--color-text)':'transparent',bigKnob:big?'var(--color-bg)':'var(--color-text)',
    hasToast:!!st.toast,toast:st.toast,headerTitle:scr==='today'?bonjour(this.user.prenom):(titles[scr]||'La Tournée'),
    syncLbl:(this.online&&this.sendErr)?'⚠ '+cap(this.sendErr):(this.online&&Object.keys(this.loadErr).length)?'⚠ Données incomplètes : '+Object.keys(this.loadErr).map(function(k){return self.loadErr[k];}).join(', '):this.online?((this.queueN+opsN)?(this.queueN+opsN)+' envoi(s) en attente':'Connecté · synchro '+(this.syncAt?hhmm(this.syncAt):'—')):'Hors-ligne · '+this.queueN+' fiche(s) en attente',
    isToday:scr==='today',isTemps:scr==='temps',isPunchForm:scr==='punchform',isStopForm:scr==='stopform',pn:pn,pf:pf,sf:sf,isFiche:scr==='fiche'&&!!cj,isFicheEmpty:scr==='fiche'&&!cj,isDem:scr==='demandes',isPlan:scr==='planning',isProfil:scr==='profil',isSoon:scr==='soon',soonTitle:st.soon,
    goToday:function(){self.closeFiche();},goFiche:function(){self.go('fiche');},goLog:function(){self.go('logistique');},goHiv:function(){self.go('hivernage');},goDemandes:function(){self.go('demandes');},demTypes:demTypes,hasComposer:!!cd,composer:composer,composerSite:cj?(cur.nom||'—'):'Aucun (hors site)',closeComposer:function(){self.setState({demande:null});},demandeTxt:st.demandeTxt,onDemTxt:function(e){self.setState({demandeTxt:e.target.value});},demHist:demHist,
    sendDemande:function(){if(!st.demande)return;var t=DT[st.demande],txt=[st.demChip,st.demandeTxt].filter(Boolean).join(' — ')||t.label,s=cj?(cur._site||siteById(cj.site)):null,now=new Date();
      var rec={_t:'demandes',id:self.user.id+'-'+now.getTime(),site_id:s?s.id:null,site_nom:s?s.nom:null,tech:self.user.id,tech_nom:self.me.nom,type:t.label,motif:st.demChip||null,texte:txt,statut:'Envoyée',photo:st.demPhoto||null};
      self.dem=[{type:t.label,texte:txt,statut:navigator.onLine?'Envoyée':'En attente de réseau',created_at:now.toISOString()}].concat(self.dem);self.setState({demande:null,demChip:null,demandeTxt:'',demPhoto:null});self.enqueue(rec);self.flash(t.urgent?'Urgence envoyée — appelez aussi le bureau':'Demande envoyée au bureau');},
    todayTxt:JOURS[nowD.getDay()]+' '+dnum(nowD)+' '+MOIS[nowD.getMonth()],
    jobs:jobs,jobCount:jobs.length,doneTxt:(function(n){return n+(n>1?' faits':' fait');})(jobs.filter(function(j){return j.isDone;}).length),emptyDay:!jobs.length&&!cj,
    hasPunch:!!cj,noPunch:!cj&&!!next,punchAt:cj&&this.punch?this.punch.start:'',
    punchLbl:punchOn?'Punché depuis '+this.punch.start:'Fiche ouverte · aucun punch actif',punchShort:punchOn?'Punché à '+this.punch.start:'Aucun punch actif',
    punchElapsed:(punchOn&&this.punch.start)?(function(){var p=self.punch.start.split(':'),m=(nowD.getHours()*60+nowD.getMinutes())-(+p[0]*60+ +p[1]);if(m<0)return'';return m>=60?Math.floor(m/60)+' h '+pad(m%60):m+' min';})():'',
    nextJob:next?{punchHere:function(){var jj=self.jobs.filter(function(x){return x.id===next.id;})[0];self.openPunchForm(jj);},nom:next.nom,h:next.h||'sans heure',ville:next.ville,punch:next.punch}:{},
    depunch:function(){self.closeFiche();},cur:cur,fields:fields,checks:checks,prods:prods,niveaux:niveaux,hasNiv:niveaux.length>0,stStart:false,stEau:false,stSys:false,stResume:false,notResume:true,sysRows:[],sysCur:{},sysPts:[],
    noteTxt:cj?(st.notes[cur.sid]||''):'',onNote:function(e){var v=e.target.value;if(!cj)return;self.setState(function(s2){var o={};o[cur.sid]=v;return{notes:Object.assign({},s2.notes,o)};});},
    takePhoto:function(){if(cj)self.pickPhoto(cur.sid);},importPhoto:function(){if(cj)self.pickPhoto(cur.sid,true);},
    photos:phs.map(function(src,i){return{src:src,n:i+1,del:function(){self.retirerPhoto(cur.sid,i);}};}),hasPhotos:phs.length>0,photoFull:phs.length>=PH_MAX,
    photoSub:phs.length?phs.length+' photo'+(phs.length>1?'s':'')+' · '+(phs.length>=PH_MAX?PH_MAX+' maximum':'jusqu’à '+PH_MAX)+(ph?' · dernière à '+ph:''):'Requise : '+(cur.photoReq||'')+' · jusqu’à '+PH_MAX+' photos',
    /* Refaire un test au même site sans dépuncher : la fiche validée est gardée (déjà envoyée), une nouvelle fiche vierge s'ouvre */
    nouvelleFiche:function(){if(!cj)return;var k=cur.sid,sk=cur._site.id;self.setState(function(s2){var o={};['vals','touched','checks','prods','photo','photoData','notes','pts','acts','step','validated'].forEach(function(n){var x=Object.assign({},s2[n]||{});delete x[k];if(n==='validated')delete x[sk];o[n]=x;});return o;});
      delete self.last[k];self.loadLast(k);self.flash('Nouvelle fiche — la précédente est gardée et envoyée au bureau');},
    validate:function(){if(!cj)return;var s=cur._site,T=cur._T,k=cur.sid,vv=st.vals[k]||{},tt=st.touched[k]||{},vout={},ch={},pr={};
      if(s.interne){self.flash('Bureau / entrepôt : aucun relevé à faire ici');return;}
      var I=window.SAInsp,ps=cur._ps,PTS=cur._pts,nPts=Object.keys(ps).filter(function(id){return ps[id]&&ps[id].etat;}).length;
      /* Accès superviseur (30/11/2026) : un superviseur ou un admin valide la fiche sans les points obligatoires ; ce qui est sauté est noté au rapport */
      var sup=estSuperviseur(self.user),saut=[];
      if(cur._missing.length&&sup)saut.push(cur._missing.length+' point'+(cur._missing.length>1?'s':'')+' obligatoire'+(cur._missing.length>1?'s':'')+' non répondu'+(cur._missing.length>1?'s':'')+' ('+cur._missing.map(function(p){return p.libelle;}).join(', ')+')');
      else if(cur._missing.length){self.flash(cur._missing.length+' point(s) obligatoire(s) à répondre : '+cur._missing.map(function(p){return p.libelle;}).join(', '));self.setStep(k,cur._missing[0].systeme_code);return;}
      var sansNote=PTS.filter(function(p){var x=ps[p.id];return p.mode==='ouinon'&&x&&x.etat==='action'&&!String(x.note||'').trim();});
      if(sansNote.length&&sup)saut.push('« Non » sans note ('+sansNote.map(function(p){return p.libelle;}).join(', ')+')');
      else if(sansNote.length){self.flash('« Non » exige une note : '+sansNote[0].libelle);self.setStep(k,sansNote[0].systeme_code);return;}
      if(!cur.nTouched&&!nPts&&!String(st.notes[k]||'').trim()&&sup)saut.push('aucune mesure');
      else if(!cur.nTouched&&!nPts&&!String(st.notes[k]||'').trim()){self.flash('Aucune mesure saisie — mesurez au moins une valeur, ou écrivez une note (ex. bassin fermé)');return;}
      Object.keys(tt).forEach(function(k){if(vv[k]!=null)vout[k]=vv[k];});
      PTS.forEach(function(p){ch[p.libelle]=!!(ps[p.id]&&ps[p.id].etat==='ok');});T.produits.forEach(function(p,i){var q=(st.prods[k]||{})[i]||0;if(q>0)pr[p[0]]=q;});
      var bs=s.bassins||[],b=bs.length>1?bs.filter(function(x){return k===s.id+'#'+x.id;})[0]:(bs[0]||null);
      var now=new Date(),rec={_sk:k,id:self.user.id+'-'+self.today+'-'+s.id+(bs.length>1&&b?'-'+b.id:'')+'-'+pad(now.getHours())+pad(now.getMinutes())+pad(now.getSeconds())+('00'+now.getMilliseconds()).slice(-3),site_id:s.id,site_nom:s.nom,tech:self.user.id,tech_nom:self.me.nom,date:self.today,heure:hhmm(now),type_code:b?b.code:s.type,bassin:b?b.nom:null,
        vals:vout,touched:tt,checks:ch,prods:pr,note:st.notes[k]||null,photo:phListe(st.photoData[k])[0]||null,hors_zone:cur.nOut};
      if(saut.length)rec.note='Accès superviseur — '+saut.join(' ; ')+(rec.note?' · '+rec.note:'');
      /* Visite par système : états des points, mesures prises, résumé ; bon de travail urgent créé pour les points cochés */
      var pout={},aout={},wos=[];PTS.forEach(function(p){var x=ps[p.id];if(!x||!x.etat)return;var o={etat:x.etat};if(x.note)o.note=x.note;if(x.valeur!=null&&x.valeur!=='')o.valeur=x.valeur;if(x.photos&&x.photos.length)o.photos=x.photos;
        if(x.wo&&(x.etat==='watch'||x.etat==='action')){o.wo_id='wo-insp-'+rec.id+'-'+p.id;wos.push({id:o.wo_id,client:s.nom,site:s.addr||s.nom,type:'réparation',priorite:'urgent',status:'ouvert',date:self.today,assigne:'',
          descr:'Inspection '+(b?b.nom+' · ':'')+I.NOM[p.systeme_code]+' : '+p.libelle+(x.note?' — '+x.note:''),created_by:self.user.id,created_at:now.toISOString(),updated_at:now.toISOString()});}
        pout[p.id]=o;});
      /* Photos supplémentaires de la fiche (sans migration : la colonne « photo » ne garde qu'une image) */
      var phx=phListe(st.photoData[k]).slice(1);if(phx.length)pout._fiche={photos:phx};
      cur._fields.forEach(function(f){if(f.out&&cur._acts[f.key])aout[f.key]=cur._acts[f.key];});
      Object.assign(rec,{points:pout,actions:aout,statut:'publiee',source:'terrain',resume:I.resume(cur._items),publiee_le:now.toISOString()});
      var va={};va[k]=hhmm(now);if(k!==s.id&&bs.every(function(x){var kk=s.id+'#'+x.id;return kk===k||st.validated[kk];}))va[s.id]=hhmm(now);self.setState(function(s2){return{validated:Object.assign({},s2.validated,va)};});self.enqueue(rec);wos.forEach(function(w){self.enqueue(Object.assign({_t:'workorders'},w));});
      /* Niveau des produits sur place : une ligne par produit vérifié (quantité notée ou « Bas »), une par jour, site, produit et technicien */
      if(self.nivOk()){var nvs=(st.niv||{})[s.id]||{};produitsSite(s).forEach(function(p){var x=nvs[p.nom];if(!x||(x.q==null&&!x.bas))return;
        self.enqueue({_t:'niveaux_produits',id:'niv-'+self.today+'-'+s.id+'-'+nivId(p.nom)+'-'+self.user.id,site_id:s.id,site_nom:s.nom,produit:p.nom,unite:p.unite||null,quantite:x.q==null?null:x.q,a_commander:!!x.bas,
          date:self.today,heure:hhmm(now),tech:self.user.id,tech_nom:self.me.nom,releve_id:rec.id,source:'terrain',updated_at:now.toISOString()});});}
      self.flash((saut.length?'Accès superviseur — ':'')+(navigator.onLine?'Fiche enregistrée':'Fiche enregistrée — sera envoyée au retour du réseau'));},
    planDays:days.map(function(d,i){return Object.assign({dow:d.dow,num:d.num,go:function(){self.setState({planDay:i});}},segStyle(st.planDay===i));}),
    planTitle:dsel.title,planItems:dsel.items.map(function(it){var s=siteById(it[1])||pseudoSite(it[1],'');var td=it[4]&&!it[4].vide?todoView(it[4],it[0],self):null;return{h:it[0]||'—',nom:s.nom,ville:s.ville,tache:it[2],rec:it[3],hasTodo:!!td,todo:td||{tasks:[]}};}),recurrences:Object.keys(recMap).map(function(k){return recMap[k];}),
    myWeek:this.hours==null?'—':fr(Math.round(this.hours*100)/100),me:this.me,queueLbl:this.queueN?this.queueN+' fiche(s) à envoyer':'Rien en attente',
    bureauTel:String(this.bureau||'').replace(/[^\d+]/g,''),logout:function(){jetonFin();localStorage.removeItem('sa_terrain_user');location.reload();},mdp:this.mdpVals(),rec:this.recVals(),
    nTabs:TABS.length,tabs:TABS.map(function(t){return{label:t[1],icon:t[2],go:function(){self.go(t[0]);},fg:tabOf===t[0]?'var(--color-text)':'var(--color-neutral-600)',fw:tabOf===t[0]?600:400,bar:tabOf===t[0]?'inset 0 3px 0 var(--color-text)':'none',dot:t[0]==='fiche'&&!!cj};})
  },stepV||{});};
/* Profil : l'employé change son propre mot de passe (RPC changer_mdp, demande le réseau). Champs gardés hors de state : jamais persistés. */
/* ---------- Récupérer une signature (Profil) ----------
   Chaque signature faite au doigt reste gardée dans ce téléphone (IndexedDB) environ 21 jours. Si elle a disparu du bon
   (bon réécrit par une vieille copie au bureau), on la choisit ici et on la remet sur le bon : elle est AJOUTÉE à ses photos,
   rien d'autre n'est modifié. */
Comp.prototype.recOpen=function(){var self=this;this.rec={busy:true,items:[],bons:[],sel:null,bon:'',nom:'',msg:''};this.update();
  Promise.all([PH.all(),get('bons_livraison?select=id,no_bon,client,date,status&order=date.desc&limit=40')]).then(function(r){var lim=Date.now()-22*864e5;
    self.rec.items=r[0].filter(function(x){return isPh(x.v)&&x.t>=lim;}).sort(function(a,b){return b.t-a.t;}).slice(0,40);self.rec.bons=r[1]||[];self.rec.busy=false;
    if(!self.rec.items.length)self.rec.msg='Aucune signature ni photo gardée sur ce téléphone.';self.update();})
  .catch(function(){self.rec.busy=false;self.rec.msg='Le réseau est requis pour récupérer une signature.';self.update();});};
Comp.prototype.recSend=function(){var self=this,R=this.rec;if(!R||R.busy)return;var it=R.items.filter(function(x){return x.k===R.sel;})[0],nom=String(R.nom||'').trim();
  if(!it){R.msg='Touchez la signature à remettre';this.update();return;}if(!R.bon){R.msg='Choisissez le bon de livraison';this.update();return;}if(!nom){R.msg='Inscrivez le nom du signataire';this.update();return;}
  R.busy=true;R.msg='';this.update();var q='bons_livraison?id=eq.'+encodeURIComponent(R.bon);
  get(q+'&select=photos').then(function(rows){if(!rows[0])throw new Error('bon introuvable');var have=rows[0].photos||[];
    if(have.some(function(h){return h&&h.data===it.v;}))return 'deja';
    var ph={data:it.v,name:'Signature — '+nom,addedBy:self.user.id,addedAt:new Date(it.t).toISOString(),recuperee:new Date().toISOString()};
    return fetch(SB+'/rest/v1/'+q,{method:'PATCH',headers:Object.assign({'Content-Type':'application/json',Prefer:'return=minimal'},H),body:JSON.stringify({photos:have.concat([ph]),updated_at:new Date().toISOString()})})
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);});})
  .then(function(x){var b=R.bons.filter(function(y){return y.id===R.bon;})[0]||{};self.rec=null;self.update();self.flash(x==='deja'?'Cette signature est déjà sur le bon '+(b.no_bon||''):'Signature remise sur le bon '+(b.no_bon||''));})
  .catch(function(e){R.busy=false;R.msg='Échec — rien n’a été modifié ('+(e&&e.message||'réseau')+')';self.update();});};
Comp.prototype.recVals=function(){var self=this,R=this.rec;if(!R)return{closed:true,isOpen:false,open:function(){self.recOpen();}};
  var fmt=function(t){var d=new Date(t);return d.toLocaleDateString('fr-CA',{day:'numeric',month:'short'})+' · '+hhmm(d);};
  return{closed:false,isOpen:true,busy:!!R.busy,
    items:R.items.map(function(x){var on=R.sel===x.k;return{src:x.v,when:fmt(x.t),bd:on?'3px solid var(--color-text)':'1px solid var(--color-divider)',pick:function(){R.sel=x.k;R.msg='';self.update();}};}),
    bons:R.bons.map(function(b){var on=R.bon===b.id;return{l:(b.no_bon||'')+' · '+(b.client||'')+(b.date?' · '+b.date:''),bg:on?'var(--color-text)':'transparent',fg:on?'var(--color-bg, #fff)':'var(--color-text)',pick:function(){R.bon=b.id;R.msg='';self.update();}};}),
    nom:R.nom||'',onNom:function(e){R.nom=e.target.value;},hasMsg:!!R.msg,msg:R.msg||'',label:R.busy?'Un instant…':'Remettre la signature sur le bon',
    send:function(){self.recSend();},cancel:function(){self.rec=null;self.update();}};};
Comp.prototype.mdpVals=function(){var self=this,m=this.mdp||{},on=navigator.onLine,set=function(k){return function(e){m[k]=e.target.value;self.mdp=m;};};
  return{closed:!m.open,isOpen:!!m.open,offline:!on,a:m.a||'',n:m.n||'',c:m.c||'',on_a:set('a'),on_n:set('n'),on_c:set('c'),hasErr:!!m.err,err:m.err||'',label:m.busy?'Enregistrement…':'Enregistrer',
    open:function(){self.mdp={open:true};self.update();},cancel:function(){self.mdp=null;self.update();},submit:function(){self.changerMdp();}};};
Comp.prototype.changerMdp=function(){var self=this,m=this.mdp||{},fail=function(t){m.err=t;m.busy=false;self.mdp=m;self.update();};if(m.busy)return;
  if(!navigator.onLine)return fail('Hors ligne : reconnectez-vous au réseau pour changer le mot de passe.');
  if(!m.a)return fail('Entrez votre mot de passe actuel.');if((m.n||'').length<8)return fail('Le nouveau mot de passe doit contenir au moins 8 caractères.');
  if(m.n!==m.c)return fail('La confirmation ne correspond pas.');if(m.n===m.a)return fail('Le nouveau mot de passe doit être différent de l’actuel.');
  m.busy=true;m.err='';this.update();
  fetch(SB+'/rest/v1/rpc/changer_mdp',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({p_id:this.user.id,p_ancien:m.a,p_nouveau:m.n})})
    .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});}).then(function(x){
      if(!x.ok)return fail((x.j&&x.j.message)||'Changement refusé par le serveur.');
      if(x.j!==true)return fail('Mot de passe actuel incorrect.');
      self.mdp=null;self.flash('Mot de passe changé');})
    .catch(function(){fail('Réseau indisponible — réessayez.');});};
Comp.prototype.update=function(){if(!this._host)return;SARender(document.getElementById('tpl'),this._host,this.vals());this.applyTheme();this.bindSig();};
/* Mot de bienvenue : « Bonjour Kaël » en tête de la tournée ; écran d'accueil au logo juste après la connexion */
function bonjour(p){var h=new Date().getHours();return(h<12?'Bonjour':h<18?'Bon après-midi':'Bonsoir')+(p?' '+p:'');}
function bienvenue(u){var f=false;try{f=localStorage.getItem('sa_terrain_bienvenue')==='1';localStorage.removeItem('sa_terrain_bienvenue');}catch(e){}if(!f)return;
  var lg=document.querySelector('#login .logo'),d=new Date(),el=document.createElement('div');el.id='welcome';el.setAttribute('role','status');
  el.innerHTML=(lg?'<img alt="Soucy Aquatik" src="'+lg.getAttribute('src')+'">':'')+'<h1></h1><div style="font-size:18px"></div><div style="font-size:15px;opacity:.85">Bonne journée sur la tournée !</div>';
  el.querySelector('h1').textContent='Bienvenue'+(u.prenom?', '+u.prenom:'')+'\u00a0!';el.querySelector('h1+div').textContent=JOURS[d.getDay()]+' '+d.getDate()+' '+MOIS[d.getMonth()];
  var bye=function(){el.style.opacity='0';setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},500);};el.addEventListener('click',bye);document.body.appendChild(el);setTimeout(bye,2600);}
Comp.prototype.mount=function(host){var self=this;this._host=host;this.update();bienvenue(this.user);
  if(window.SAGarde)SAGarde.init({dom:false,estSale:function(){return self.saisieEnCours();}});
  window.addEventListener('popstate',function(){self._arme=false;if(self.retour())self.armerRetour();});
  if(this.state.screen!=='today'||this.state.demande)this.armerRetour();
  if(this._recup&&this.saisieEnCours())this.flash('Saisie non envoyée retrouvée — vérifiez puis envoyez');
  /* Photos de la journée : remises en place depuis IndexedDB ; ménage des vieilles photos déjà envoyées */
  var st0={photoData:this.state.photoData,pts:this.state.pts};
  phIn(st0).then(function(){self.state=Object.assign({},self.state,{photoData:phFill(self.state.photoData||{}),pts:phFill(self.state.pts||{})});self.update();
    PH.purge(phRefs(jget('sa_terrain_queue',[]),phRefs(st0)));});
  window.addEventListener('online',function(){self.online=true;self.refresh();});window.addEventListener('offline',function(){self.online=false;self.update();});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')self.refresh();});
  setInterval(function(){if(document.visibilityState==='visible'){self.flush();self.flushOps();self.loadDem();self.loadPunch().then(function(){self.update();});}},60000);
  this.refresh();};

/* ---------- Connexion (même vérification serveur que SA Platform) ---------- */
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
  jetonConnexion(c.id,mdp).then(function(auth){var u={id:c.id,prenom:c.prenom,nom:c.nom,role:c.role,dept:c.dept,tel:c.tel,email:c.email||''};u.auth=auth||null;localStorage.setItem('sa_terrain_user',JSON.stringify(u));try{localStorage.setItem('sa_terrain_bienvenue','1');}catch(x){}location.reload();});}
function sessionExpiree(){if(sessionExpiree.vu||!jget(SES_KEY,null))return;sessionExpiree.vu=true;var u=jget(SES_KEY,null);showLogin('Session expirée — reconnectez-vous. Vos fiches en attente restent sur le téléphone.');document.getElementById('lu').value=u.id||'';}
/* Session expirée pendant que l'app est ouverte : l'écran de connexion revient, mais le formulaire du mot de passe temporaire
   avait été retiré au démarrage → avec un mot de passe temporaire, l'écran restait vide (cas réel du 2026-12-09). On le remet. */
var mdpFormGarde=null;
function showLogin(msg){var el=document.getElementById('login');el.style.display='flex';if(mdpFormGarde&&!document.getElementById('mdpForm')){var lf0=document.getElementById('loginForm');mdpFormGarde.style.display='none';lf0.parentNode.insertBefore(mdpFormGarde,lf0.nextSibling);}document.getElementById('loginForm').style.display='flex';if(msg)document.getElementById('le').textContent=msg;
  document.getElementById('loginForm').onsubmit=function(e){e.preventDefault();var u=document.getElementById('lu').value.trim().toLowerCase(),p=document.getElementById('lp').value,err=document.getElementById('le');err.textContent='Vérification…';
    fetch(SB+'/rest/v1/rpc/verifier_connexion',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({p_id:u,p_mdp:p})}).then(function(r){return r.json();}).then(function(rows){
      if(!Array.isArray(rows)||!rows.length){err.textContent='Identifiant ou mot de passe incorrect';return;}
      var c=rows[0];if(c.doit_changer_mdp){err.textContent='';choisirMdp(c,p,ouvrirSession);return;}
      ouvrirSession(c,p);
    }).catch(function(){err.textContent='Réseau indisponible — réessayez.';});};}
window.addEventListener('DOMContentLoaded',function(){
  /* Garde une copie de la page sur le téléphone : elle se rouvre même sans réseau (voir sw.js) */
  try{if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(function(){});}catch(e){}
  var user=jget('sa_terrain_user',null);
  if(!user){showLogin();return;}
  document.getElementById('login').style.display='none';var mf=document.getElementById('mdpForm');if(mf){mdpFormGarde=mf;mf.parentNode.removeChild(mf);}/* formulaire du mot de passe temporaire : retiré une fois connecté, gardé de côté pour une session expirée */
  var c=new Comp(user);window.__terrain=c;c.mount(document.getElementById('app'));
  /* Code QR d'un site → sa fiche directement (le lien est retiré de l'adresse pour ne pas la rouvrir à chaque visite) */
  var qs=(new URLSearchParams(location.search).get('site')||'').trim();
  if(qs){try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}c.setState({openJob:'qr:'+qs});c.go('fiche');c.loadLast(qs);}
});
})();
