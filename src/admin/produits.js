/* ═════════════ PRODUITS CHEZ LES CLIENTS — gestion manuelle (2026-12-07) ═════════════
   Demande de Charles : dans sa-admin, ajouter à la main un apport (livraison) ou un retrait de produit chez un client,
   actualiser une quantité, gérer les catégories et les produits ; et voir le récapitulatif dans la page d'un site.

   - Un mouvement manuel = une ligne de niveaux_produits (même table que sa-terrain, aucune migration) :
     quantite = NOUVEAU niveau sur place, source = 'apport' | 'retrait' | 'correction', note = « Apport de 20 L … ».
   - Catalogue (catégories, produits, unités, produits suivis en plus par site) : logistique_config, clé « produits_clients »
     { categories:[{id,nom}], produits:[{nom,unite,categorie}], sites:{<site_id>:[nom,…]} }.
     Sans catalogue enregistré : catégories par défaut + produits des types de bassin (catégorie devinée par le nom).
     sa-terrain lit sites[<site_id>] pour proposer aussi ces produits dans « Niveau des produits sur place ». */
var PC_KEY='produits_clients';LOGI_DEF[PC_KEY]={};
var PC_CATS=[{id:'desinfection',nom:'Désinfection'},{id:'equilibre',nom:'Équilibre de l’eau'},{id:'entretien',nom:'Entretien et nettoyage'},{id:'pieces',nom:'Pièces et accessoires'},{id:'autres',nom:'Autres'}];
var PC_SRC={apport:'Apport',retrait:'Retrait',correction:'Quantité actualisée'};
function pcDevine(nom){var n=norm(nom);
  if(/chlor|hypochlor|brome|trichlor|choc/.test(n)&&!/chlorure de calcium/.test(n))return'desinfection';
  if(/bicarbonate|acide|calcium|stabilis|ph |carbonate|alcalin/.test(n+' '))return'equilibre';
  if(/clarif|antimousse|nettoy|floc|algicide|enzym/.test(n))return'entretien';
  if(/buse|filtre|joint|piece|cartouche|panier/.test(n))return'pieces';
  return'autres';}
function pcNum(v){var n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)?n:null;}
function pcHeure(){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes());}
function pcId(){return'niv-man-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
/* Catalogue effectif : enregistré (logistique_config) complété des produits des types de bassin */
Comp.prototype.pcCat=function(){var raw=this.pcRaw&&typeof this.pcRaw==='object'?this.pcRaw:{},T=(this.D&&this.D.types)||{};
  var cats=Array.isArray(raw.categories)&&raw.categories.length?raw.categories.map(function(c){return{id:String(c.id),nom:String(c.nom||c.id)};}):JSON.parse(JSON.stringify(PC_CATS));
  var ids={};cats.forEach(function(c){ids[c.id]=1;});
  var prods=[],vu={};(Array.isArray(raw.produits)?raw.produits:[]).forEach(function(p){var k=String(p&&p.nom||'').trim();if(!k||vu[k.toLowerCase()])return;vu[k.toLowerCase()]=1;
    prods.push({nom:k,unite:String(p.unite||''),categorie:ids[p.categorie]?p.categorie:(ids.autres?'autres':cats[0].id),types:[]});});
  Object.keys(T).forEach(function(code){(T[code].produits||[]).forEach(function(p){var k=String(p[0]||'').trim();if(!k)return;var x=prods.filter(function(y){return y.nom.toLowerCase()===k.toLowerCase();})[0];
    if(!x){var g=pcDevine(k);x={nom:k,unite:p[1]||'',categorie:ids[g]?g:(ids.autres?'autres':cats[0].id),types:[]};prods.push(x);vu[k.toLowerCase()]=1;}if(!x.unite&&p[1])x.unite=p[1];if(x.types.indexOf(code)<0)x.types.push(code);});});
  var sites={};if(raw.sites&&typeof raw.sites==='object')Object.keys(raw.sites).forEach(function(k){if(Array.isArray(raw.sites[k]))sites[k]=raw.sites[k].map(String);});
  return{categories:cats,produits:prods,sites:sites};};
Comp.prototype.pcProd=function(nom){var k=String(nom||'').toLowerCase();return this.pcCat().produits.filter(function(p){return p.nom.toLowerCase()===k;})[0]||null;};
Comp.prototype.pcCatNom=function(nom){var p=this.pcProd(nom),C=this.pcCat().categories;var c=p&&C.filter(function(x){return x.id===p.categorie;})[0];return c?c.nom:'Autres';};
Comp.prototype.loadPc=function(force){var self=this;if(!force&&this.pcRaw!==undefined)return;this.pcRaw=null;
  get('logistique_config?select=*&id=eq.'+PC_KEY).then(function(r){self.pcRaw=(r&&r[0]&&r[0].value)||{};self.update();}).catch(function(){self.pcRaw={};self.update();});};
/* Produits suivis chez un site : types de ses bassins + ajoutés au catalogue pour ce site + déjà notés (terrain ou bureau) */
Comp.prototype.pcSuivis=function(site){var self=this,T=(this.D&&this.D.types)||{},out=[],vu={},C=this.pcCat();
  var add=function(nom,unite,origine){var k=String(nom||'').trim();if(!k||vu[k.toLowerCase()])return;vu[k.toLowerCase()]=1;var p=self.pcProd(k);out.push({nom:k,unite:unite||(p&&p.unite)||'',origine:origine});};
  var bs=(site.bassins||[]).filter(function(b){return b&&String(b.nom||'').trim();}),codes=bs.length?bs.map(function(b){return b.type_code&&T[b.type_code]?b.type_code:site.type;}):[site.type];
  codes.forEach(function(c){((T[c]||T.GEN||{}).produits||[]).forEach(function(p){add(p[0],p[1],'type');});});
  (C.sites[String(site.id)]||[]).forEach(function(n){add(n,'','site');});
  (Array.isArray(this.nivL)?this.nivL:[]).forEach(function(r){if(String(r.site_id)===String(site.id))add(r.produit,r.unite,'releve');});
  return out;};
Comp.prototype.pcDernier=function(siteId,produit){var k=String(produit||'').toLowerCase();
  return(Array.isArray(this.nivL)?this.nivL:[]).filter(function(r){return String(r.site_id)===String(siteId)&&String(r.produit||'').toLowerCase()===k;})
    .sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))||String(b.heure||'').localeCompare(String(a.heure||''))||String(b.created_at||'').localeCompare(String(a.created_at||''));})[0]||null;};

/* ---------- Dialogue « Ajouter ou retirer un produit » (pm) ---------- */
Comp.prototype.pmOpen=function(siteId,produit,mode){if(!this.nivL)this.loadNiv();this.loadPc();
  var D=this.D,s=D&&D.byId[siteId]?siteId:'';this.setState({pm:{site:s,produit:produit||'',mode:mode||'apport',q:'',bas:null,date:iso(new Date()),note:'',autre:'',busy:false}});};
Comp.prototype.pmMut=function(o){this.setState({pm:Object.assign({},this.state.pm,o)});};
Comp.prototype.pmCalc=function(pm){var der=pm.site&&pm.produit?this.pcDernier(pm.site,pm.produit):null,cur=der&&der.quantite!=null&&der.quantite!==''?+der.quantite:null,q=pcNum(pm.q),n=null,err='';
  if(q==null||q<0)err='Indiquez une quantité';
  else if(pm.mode==='apport')n=Math.round(((cur||0)+q)*100)/100;
  else if(pm.mode==='retrait'){if(cur==null)err='Niveau actuel inconnu : utilisez « Nouvelle quantité » pour noter ce qui reste';else n=Math.max(0,Math.round((cur-q)*100)/100);}
  else n=Math.round(q*100)/100;
  return{der:der,cur:cur,q:q,n:n,err:err};};
Comp.prototype.pmSave=function(){var self=this,pm=this.state.pm,D=this.D;if(!pm||pm.busy)return;var site=D.byId[pm.site];
  if(!site){this.flash('Choisissez un client / site');return;}var nom=pm.produit==='__autre'?String(pm.autre||'').trim():pm.produit;if(!nom){this.flash('Choisissez un produit');return;}
  var c=this.pmCalc(Object.assign({},pm,{produit:nom}));if(c.err){this.flash(c.err);return;}
  var p=this.pcProd(nom),unite=(c.der&&c.der.unite)||(p&&p.unite)||'',u=unite?' '+unite:'',f=function(x){return String(x).replace('.',',');};
  var bas=pm.bas!=null?!!pm.bas:(pm.mode==='apport'?false:!!(c.der&&c.der.a_commander));
  var txt=pm.mode==='apport'?'Apport de '+f(c.q)+u:pm.mode==='retrait'?'Retrait de '+f(c.q)+u:'Quantité actualisée à '+f(c.n)+u;
  if(c.cur!=null&&pm.mode!=='correction')txt+=' ('+f(c.cur)+' → '+f(c.n)+u+')';else if(c.cur!=null)txt+=' (avant : '+f(c.cur)+u+')';
  var note=String(pm.note||'').trim(),me=(this.user.prenom+' '+this.user.nom).trim();
  var row={id:pcId(),site_id:site.id,site_nom:site.nom,produit:nom,unite:unite||null,quantite:c.n,a_commander:bas,note:txt+(note?' — '+note:''),date:pm.date||iso(new Date()),heure:pcHeure(),
    tech:this.user.id,tech_nom:me,releve_id:null,source:pm.mode,updated_at:nowIso()};
  this.pmMut({busy:true});
  /* produit hors liste de ce site : on l'ajoute aux produits suivis du site (sa-terrain le proposera aussi) */
  var suivi=this.pcSuivis(site).some(function(x){return x.nom.toLowerCase()===nom.toLowerCase();}),pre=suivi?Promise.resolve():this.pcSave(function(v){v.sites=v.sites||{};var L=v.sites[site.id]=(v.sites[site.id]||[]);if(L.indexOf(nom)<0)L.push(nom);
    if(!(v.produits||[]).some(function(x){return String(x.nom).toLowerCase()===nom.toLowerCase();})){v.produits=v.produits||[];v.produits.push({nom:nom,unite:unite,categorie:p?p.categorie:pcDevine(nom)});}}).catch(function(){});
  pre.then(function(){return postRows('niveaux_produits',[row]);}).then(function(){auditT(self,'CREATION','niveaux_produits',row.id,{site:site.nom,produit:nom,mouvement:pm.mode,quantite:c.q,niveau:c.n});
      (Array.isArray(self.nivL)?self.nivL:(self.nivL=[])).unshift(row);self.setState({pm:null});self.flash(PC_SRC[pm.mode]+' enregistré — '+nom+' : '+f(c.n)+u+' sur place');})
    .catch(function(e){self.pmMut({busy:false});self.flash(/HTTP (404|400)/.test(String(e&&e.message))?'La base n’a pas encore la table des niveaux (migration du 30 novembre à appliquer).':'Échec — rien n’a été enregistré : '+netMsg(e));});};
/* Annuler un mouvement fait au bureau (les relevés du terrain restent : on les corrige par « Nouvelle quantité ») */
Comp.prototype.pcAnnuler=function(id){var self=this,r=(Array.isArray(this.nivL)?this.nivL:[]).filter(function(x){return x.id===id;})[0];if(!r)return;
  if(!window.confirm('Annuler ce mouvement ?\n'+(r.note||r.produit)))return;
  rest('DELETE','niveaux_produits?id=eq.'+encodeURIComponent(id),null,'return=minimal').then(function(){auditT(self,'SUPPRESSION','niveaux_produits',id,{produit:r.produit,site:r.site_nom});
    self.nivL=self.nivL.filter(function(x){return x.id!==id;});self.flash('Mouvement annulé');self.update();}).catch(function(e){self.flash('Échec : '+netMsg(e));});};

/* ---------- Catalogue : catégories et produits (pc) ---------- */
Comp.prototype.pcSave=function(fn){var self=this;return this.mutCfg(PC_KEY,function(v){v=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
    if(!Array.isArray(v.categories)||!v.categories.length){var C=self.pcCat();v.categories=C.categories;v.produits=C.produits.map(function(p){return{nom:p.nom,unite:p.unite,categorie:p.categorie};});}
    fn(v);return v;}).then(function(r){var row=Array.isArray(r)?r[0]:r;if(row&&row.value)self.pcRaw=row.value;else self.loadPc(true);self.update();return r;});};
Comp.prototype.pcOpen=function(){this.loadPc();var C=this.pcCat();this.setState({pcat:{cats:C.categories.map(function(c){return{id:c.id,nom:c.nom};}),
  prods:C.produits.map(function(p){return{nom:p.nom,unite:p.unite,categorie:p.categorie,types:p.types.slice(),neuf:false};}),nCat:'',busy:false}});};
Comp.prototype.pcMut=function(fn){var t=JSON.parse(JSON.stringify(this.state.pcat));fn(t);this.setState({pcat:t});};
Comp.prototype.pcCatSave=function(){var self=this,t=this.state.pcat;if(!t||t.busy)return;var err='',vu={};
  var cats=t.cats.map(function(c){return{id:c.id,nom:String(c.nom).trim()};});cats.forEach(function(c){if(!c.nom)err=err||'Une catégorie n’a pas de nom';});
  var prods=t.prods.filter(function(p){return String(p.nom).trim();}).map(function(p){var k=String(p.nom).trim();if(vu[k.toLowerCase()])err=err||'Produit en double : '+k;vu[k.toLowerCase()]=1;
    return{nom:k,unite:String(p.unite||'').trim(),categorie:cats.some(function(c){return c.id===p.categorie;})?p.categorie:cats[0].id};});
  if(!cats.length)err='Gardez au moins une catégorie';if(err){this.flash(err);return;}
  this.pcMut(function(x){x.busy=true;});
  this.pcSave(function(v){v.categories=cats;v.produits=prods;}).then(function(){auditT(self,'MODIFICATION','logistique_config',PC_KEY,{categories:cats.length,produits:prods.length});self.setState({pcat:null});self.flash('Catalogue des produits enregistré');})
    .catch(function(e){self.pcMut(function(x){x.busy=false;});self.flash('Échec — rien n’a été modifié : '+netMsg(e));});};
/* Produit suivi en plus chez un site (hors types de bassin) : ajouter / retirer */
Comp.prototype.pcSuivi=function(site,nom,on){var self=this;if(!nom)return;
  this.pcSave(function(v){v.sites=v.sites||{};var L=(v.sites[site.id]||[]).filter(function(x){return String(x).toLowerCase()!==nom.toLowerCase();});if(on)L.push(nom);v.sites[site.id]=L;})
    .then(function(){auditT(self,'MODIFICATION','logistique_config',PC_KEY,{site:site.nom,produit:nom,suivi:on});self.setState({pcAdd:''});self.flash(on?nom+' ajouté aux produits suivis de '+site.nom:nom+' retiré des produits suivis');})
    .catch(function(e){self.flash('Échec : '+netMsg(e));});};

Comp.prototype.pcVals=function(){var self=this,st=this.state,D=this.D,o={pmOpen:false,pcatOpen:false};if(!D)return o;
  if(st.pm){var pm=st.pm,site=D.byId[pm.site],C=this.pcCat(),suivis=site?this.pcSuivis(site):[],nomS={};suivis.forEach(function(x){nomS[x.nom.toLowerCase()]=1;});
    var catN={};C.categories.forEach(function(c){catN[c.id]=c.nom;});
    var nom=pm.produit==='__autre'?String(pm.autre||'').trim():pm.produit,c=this.pmCalc(Object.assign({},pm,{produit:nom})),p=this.pcProd(nom),unite=(c.der&&c.der.unite)||(p&&p.unite)||'';
    var sites=D.sites.filter(function(s){return!s.interne;}).slice().sort(function(a,b){return a.nom.localeCompare(b.nom,'fr');});
    var prodOpts=[{v:'',l:'— Choisir un produit —',sel:!pm.produit}].concat(suivis.map(function(x){return{v:x.nom,l:x.nom+(x.unite?' ('+x.unite+')':'')+' · suivi ici',sel:pm.produit===x.nom};}),
      C.produits.filter(function(x){return!nomS[x.nom.toLowerCase()];}).map(function(x){return{v:x.nom,l:x.nom+(x.unite?' ('+x.unite+')':'')+' · '+(catN[x.categorie]||'Autres'),sel:pm.produit===x.nom};}),[{v:'__autre',l:'+ Autre produit (nouveau)…',sel:pm.produit==='__autre'}]);
    var basAuto=pm.mode==='apport'?false:!!(c.der&&c.der.a_commander),bas=pm.bas!=null?!!pm.bas:basAuto,f=function(x){return nivQ(x,unite);};
    o=Object.assign(o,{pmOpen:true,pmTitle:'Ajouter ou retirer un produit',pmSites:[{v:'',l:'— Choisir un client / site —',sel:!pm.site}].concat(sites.map(function(s){return{v:s.id,l:s.nom,sel:s.id===pm.site};})),
      onPmSite:function(e){self.pmMut({site:e.target.value});},pmProds:prodOpts,onPmProd:function(e){self.pmMut({produit:e.target.value,bas:null});},
      pmAutre:pm.produit==='__autre',pmAutreV:pm.autre,onPmAutre:function(e){self.pmMut({autre:e.target.value});},
      pmModes:[['apport','+ Apport (livraison)'],['retrait','− Retrait'],['correction','= Nouvelle quantité']].map(function(m){return Object.assign({label:m[1],go:function(){self.pmMut({mode:m[0],bas:null});}},segS(pm.mode===m[0]));}),
      pmQLbl:pm.mode==='apport'?'Quantité apportée'+(unite?' ('+unite+')':''):pm.mode==='retrait'?'Quantité retirée'+(unite?' ('+unite+')':''):'Quantité sur place maintenant'+(unite?' ('+unite+')':''),
      pmQ:pm.q,onPmQ:function(e){self.pmMut({q:e.target.value});},pmDate:pm.date,onPmDate:function(e){self.pmMut({date:e.target.value});},pmNote:pm.note,onPmNote:function(e){self.pmMut({note:e.target.value});},
      pmBas:bas,onPmBas:function(e){self.pmMut({bas:e.target.checked});},
      pmActuel:!site||!nom?'Choisissez le client et le produit.':c.der?'Niveau actuel : '+(c.cur==null?'non mesuré':f(c.cur))+(c.der.a_commander?' · marqué « Bas »':'')+' — noté le '+fdate(c.der.date)+(c.der.tech_nom?' par '+c.der.tech_nom:''):'Aucun niveau noté pour ce produit chez ce client.',
      pmApres:c.n!=null&&site&&nom?'Après ce mouvement : '+f(c.n)+' sur place'+(bas?' · à réapprovisionner':''):(c.err&&pm.q!==''?c.err:''),
      pmSaveLbl:pm.busy?'Enregistrement…':'Enregistrer',pmSave:function(){self.pmSave();},pmClose:function(){self.setState({pm:null});},pmCloseBg:function(e){if(e.target===e.currentTarget)self.setState({pm:null});}});}
  if(st.pcat){var t=st.pcat,nP={};t.prods.forEach(function(p){nP[p.categorie]=(nP[p.categorie]||0)+1;});
    o=Object.assign(o,{pcatOpen:true,pcatTitle:'Catégories et produits chez les clients',
      pcatCats:t.cats.map(function(c,i){return{nom:c.nom,aria:'Nom de la catégorie '+(i+1),n:(nP[c.id]||0)+' produit(s)',on:function(e){var v=e.target.value;self.pcMut(function(x){x.cats[i].nom=v;});},
        del:function(){if(nP[c.id]){self.flash('Déplacez d’abord les produits de « '+c.nom+' » dans une autre catégorie');return;}self.pcMut(function(x){x.cats.splice(i,1);});}};}),
      pcatNCat:t.nCat,onPcatNCat:function(e){var v=e.target.value;self.pcMut(function(x){x.nCat=v;});},
      pcatAddCat:function(){var n=String(t.nCat||'').trim();if(!n){self.flash('Nom de la catégorie ?');return;}if(t.cats.some(function(c){return c.nom.toLowerCase()===n.toLowerCase();})){self.flash('Cette catégorie existe déjà');return;}
        self.pcMut(function(x){x.cats.push({id:'cat-'+Date.now().toString(36),nom:n});x.nCat='';});},
      pcatProds:t.prods.map(function(p,i){return{nom:p.nom,neuf:p.neuf,fixe:!p.neuf,unite:p.unite,orig:p.types.length?'Types de bassin : '+p.types.join(', '):p.neuf?'Nouveau':'Ajouté au catalogue',
        onNom:function(e){var v=e.target.value;self.pcMut(function(x){x.prods[i].nom=v;});},onUnite:function(e){var v=e.target.value;self.pcMut(function(x){x.prods[i].unite=v;});},
        cats:t.cats.map(function(c){return{v:c.id,l:c.nom,sel:c.id===p.categorie};}),onCat:function(e){var v=e.target.value;self.pcMut(function(x){x.prods[i].categorie=v;});},
        aria:p.nom||'nouveau produit',peutSuppr:!p.types.length,del:function(){self.pcMut(function(x){x.prods.splice(i,1);});}};}),
      pcatAddProd:function(){self.pcMut(function(x){x.prods.push({nom:'',unite:'L',categorie:(x.cats[0]||{}).id,types:[],neuf:true});});},
      pcatSaveLbl:t.busy?'Enregistrement…':'Enregistrer le catalogue',pcatSave:function(){self.pcCatSave();},pcatClose:function(){self.setState({pcat:null});},pcatCloseBg:function(e){if(e.target===e.currentTarget)self.setState({pcat:null});}});}
  return o;};

/* ---------- Page d'un site › onglet « Produits chez le client » : récapitulatif + accès direct ---------- */
Comp.prototype.pcSiteVals=function(site){var self=this;if(!this.nivL)this.loadNiv();this.loadPc();
  var L=Array.isArray(this.nivL)?this.nivL:[],suivis=this.pcSuivis(site),C=this.pcCat(),catN={};C.categories.forEach(function(c){catN[c.id]=c.nom;});
  var extra=(C.sites[String(site.id)]||[]).map(function(x){return x.toLowerCase();});
  var rows=suivis.map(function(x){var d=self.pcDernier(site.id,x.nom),q=d&&d.quantite!=null&&d.quantite!==''?+d.quantite:null,u=(d&&d.unite)||x.unite,p=self.pcProd(x.nom);
    return{produit:x.nom,cat:catN[p&&p.categorie]||'Autres',qte:d?nivQ(q,u):'—',bas:!!(d&&d.a_commander),etat:d&&d.a_commander?'À livrer':'',fw:d&&d.a_commander?700:400,
      date:d?fdate(d.date)+(d.heure?' · '+d.heure:''):'jamais noté',par:d?(d.tech_nom||d.tech||'')+(d.source&&d.source!=='terrain'?' · '+(PC_SRC[d.source]||'bureau'):''):'',
      ajuster:function(){self.pmOpen(site.id,x.nom,'apport');},aria:'Ajuster : '+x.nom,
      retirable:extra.indexOf(x.nom.toLowerCase())>=0&&x.origine==='site',retirer:function(){self.pcSuivi(site,x.nom,false);}};})
    .sort(function(a,b){return(b.bas-a.bas)||a.cat.localeCompare(b.cat,'fr')||a.produit.localeCompare(b.produit,'fr');});
  var hist=L.filter(function(r){return String(r.site_id)===String(site.id);}).sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))||String(b.heure||'').localeCompare(String(a.heure||''));}).slice(0,12)
    .map(function(r){var man=r.source&&r.source!=='terrain';return{date:fdate(r.date)+(r.heure?' · '+r.heure:''),produit:r.produit,quoi:man?(r.note||PC_SRC[r.source]||'Bureau'):'Relevé terrain : '+nivQ(r.quantite==null||r.quantite===''?null:+r.quantite,r.unite)+(r.a_commander?' · Bas':''),
      par:r.tech_nom||r.tech||'',man:man,annuler:function(){self.pcAnnuler(r.id);},aria:'Annuler le mouvement du '+fdate(r.date)+' : '+r.produit};});
  var nomS={};suivis.forEach(function(x){nomS[x.nom.toLowerCase()]=1;});
  var nBas=rows.filter(function(r){return r.bas;}).length,derD=L.filter(function(r){return String(r.site_id)===String(site.id);}).reduce(function(m,r){return r.date>m?r.date:m;},'');
  return{rows:rows,none:!rows.length,hasRows:rows.length>0,hist:hist,noHist:!hist.length,hasHist:hist.length>0,
    resume:rows.length+' produit'+(rows.length>1?'s':'')+' suivi'+(rows.length>1?'s':'')+(nBas?' · '+nBas+' à livrer':' · rien à livrer')+(derD?' · dernier relevé le '+fdate(derD):''),alerte:nBas>0,
    err:this.nivL==='err'?this.nivErr:'',
    ajout:function(){self.pmOpen(site.id,'','apport');},retrait:function(){self.pmOpen(site.id,'','retrait');},
    voirTout:function(){self.go('niveaux',{nivQ:site.nom,nivVue:'site',nivBas:false,nivCat:''});},catalogue:function(){self.pcOpen();},
    addOpts:[{v:'',l:'Suivre un autre produit ici…',sel:!self.state.pcAdd}].concat(C.produits.filter(function(p){return!nomS[p.nom.toLowerCase()];}).map(function(p){return{v:p.nom,l:p.nom+' · '+(catN[p.categorie]||'Autres'),sel:self.state.pcAdd===p.nom};})),
    onAdd:function(e){var v=e.target.value;if(v)self.pcSuivi(site,v,true);}};};

/* ---------- Réapprovisionnement dans Monitoring et au mur de contrôle (Charles, 07/12) ----------
   Clients ayant au moins un produit « Bas » (dernier niveau connu), avec la livraison cédulée s'il y en a une :
   bon de livraison pas encore livré pour ce client (même nom ou même adresse), sinon bon de travail de livraison à venir. */
Comp.prototype.reapproList=function(){var self=this,D=this.D;if(!D)return null;
  if(!this.nivL||(Array.isArray(this.nivL)&&this._nivAt&&Date.now()-this._nivAt>300000)){this._nivAt=Date.now();this.loadNiv(!!this.nivL);}
  if(!this._nivAt)this._nivAt=Date.now();
  if(!Array.isArray(this.nivL))return null;if(this.docs&&this.docs.bl===undefined)this.loadDocs('bl');
  var today=iso(new Date()),BL=Array.isArray(this.docs&&this.docs.bl)?this.docs.bl:[],nm=this.names();
  var M=nivModele(this.nivL,D.byId||{});
  return M.sites.filter(function(x){return x.nBas>0;}).map(function(x){var s=D.byId[x.id]||{nom:x.nom},kn=norm(s.nom),ka=norm(s.addr);
    var bl=BL.filter(function(b){return b.status!=='livre'&&((kn&&norm(b.client)===kn)||(ka&&norm(b.adresse)===ka));}).sort(function(a,b){return String(a.date||'9').localeCompare(String(b.date||'9'));})[0];
    var wo=!bl&&(D.wo||[]).filter(function(w){return w.date>=today&&!woDone(w.status)&&norm(w.client)===kn&&/livr|reappro|r.approvision/i.test(norm(w.type+' '+w.descr));}).sort(function(a,b){return String(a.date).localeCompare(String(b.date));})[0];
    var ced=bl?{date:bl.date||'',txt:'Livraison cédulée'+(bl.date?' le '+fdate(bl.date):' (sans date)')+' · '+blNoTxt(bl)+(String(bl.technicien||'').trim()?' · '+bl.technicien:''),retard:!!(bl.date&&bl.date<today),open:function(){self.openDoc('bl',bl.id);}}
      :wo?{date:wo.date,txt:'Bon de travail de livraison le '+fdate(wo.date)+(wo.assigne?' · '+splitIds(wo.assigne).map(function(i){return nm[i]||i;}).join(', '):''),retard:false,open:function(){self.go('operations');}}:null;
    var bas=x.items.filter(function(i){return i.bas;});
    return{id:x.id,nom:x.nom,n:bas.length,produits:bas.map(function(i){return i.produit+(i.q!=null?' ('+nivQ(i.q,i.unite)+')':'');}).join(', '),ced:ced,date:x.date};})
    .sort(function(a,b){return(a.ced?1:0)-(b.ced?1:0)||b.n-a.n||a.nom.localeCompare(b.nom,'fr');});};
Comp.prototype.reapproVals=function(){var self=this,st=this.state;if(st.mod!=='monitoring'&&!st.monWall)return{reapOn:false,wallReap:[],reapBySite:{}};
  var L=this.reapproList();if(!L)return{reapOn:false,wallReap:[],reapBySite:{}};
  var nP=L.reduce(function(t,x){return t+x.n;},0),nC=L.filter(function(x){return x.ced;}).length,by={};
  var rows=L.map(function(x){by[x.id]=x;return{nom:x.nom,produits:x.produits,n:x.n+' produit'+(x.n>1?'s':'')+' à livrer',ced:x.ced?x.ced.txt+(x.ced.retard?' · en retard':''):'Aucune livraison cédulée',hasCed:!!x.ced,noCed:!x.ced,
    bd:x.ced?'1px solid var(--color-divider)':'2px solid var(--color-accent-900)',go:function(){self.setState({monWall:false});self.go('niveaux',{nivQ:x.nom,nivVue:'site',nivBas:true,nivCat:''});},
    voirCed:function(){if(x.ced)x.ced.open();},aria:'Voir la livraison cédulée pour '+x.nom};});
  return{reapOn:true,reapRows:rows,reapNone:!rows.length,reapResume:rows.length?nP+' produit'+(nP>1?'s':'')+' à livrer chez '+rows.length+' client'+(rows.length>1?'s':'')+' · '+nC+' livraison'+(nC>1?'s':'')+' cédulée'+(nC>1?'s':''):'Rien à réapprovisionner pour l’instant',
    reapGo:function(){self.go('niveaux',{nivBas:true,nivVue:'site',nivQ:'',nivCat:''});},
    reapKpi:{l:'Produits à livrer',v:String(nP),s:rows.length?rows.length+' client(s) · '+nC+' livraison(s) cédulée(s)':'chez les clients',hot:rows.length>nC},
    wallReap:rows.map(function(r){var id=Object.keys(by).filter(function(k){return by[k].nom===r.nom;})[0];return Object.assign({},r,{bd2:r.hasCed?'rgba(255,255,255,.2)':'#e74c3c',cedFg:r.hasCed?'rgba(255,255,255,.85)':'#ff8a80',ouvrir:function(){if(id)popLien(self,'site='+encodeURIComponent(id));}});}),wallReapNone:!rows.length,reapBySite:by};};
