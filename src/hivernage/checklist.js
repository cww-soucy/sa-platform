/* Liste de contrôle d'intervention « Hivernement » (type au choix : fermeture avec formation, complète, dormance, remise en service…) — partagée par sa-terrain et sa-admin.
   Aucune dépendance : intégrée telle quelle dans terrain.html / admin.html (build). Expose window.SAHiv (navigateur) ou module.exports (Node).
   Stockage : table rapports_hivernage (aucune colonne nouvelle). sections[0] porte la saisie complète dans `hivernement` ;
   chaque section garde aussi `title` + `items` lisibles (« ✔ … » / « ☐ … ») pour SA Platform et les anciens rapports. */
(function (root) {
  'use strict';
  var LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAF0AAABdCAMAAADwr5rxAAAABGdBTUEAALGPC/xhBQAAAAFzUkdCAK7OHOkAAAA/UExURQBIh////4Clw0N5pzZuoQBIhwBIh7PJ3W6ZvRJWkcDS4fH1+RBUj6G709Dd6R5gl2CPtZGxyzBqn+Hp8Q5UjwM7wskAAAAKdFJOU8H////Fk//5/cHnDczVAAADKUlEQVRo3u2Y6ZbbIAyFR6i1Gfbt/Z+1EuAttadxG6enp+bH2GHwh7i6Aicfw4Xt4+Om3/SbftNv+k2/6Tf9pt/0m37Tb/p/R0c0V9FN1Epp5a+hW1vor9D+CrrXpV6jvYKOql9dvRTE/cz8Hj3loWM5B5ZzIPgztO56EaBUpt4YW6bAPK27GhfFFeeguLilR9d7fYtE2hOeEdqJ1Nbfni6c4YXudQ3V062rAmU85/eYeeGDld1GYk0XsY8yQ7ArLU/UKjp6UPWgmLfQR7GskxW34kRWu+osx0wf13S1ovHqDipjlz5HQuiZvlEm9hHJVN8GdcKRwfUbnWYzcPIaHWEZkTnmnFQ4QTe5pVI4dkf1jmRcrpAR5tvaS6LpU/tMykqiVM5XS0ZEW+dAHTEoxfSkbUBbQydfxnM7sAlW2b5cL0crWyX6qCIOVfMi7dQ7HO52rzg90F15Nh3l9BV0YQ9DH779MR0PIx/CeEhHyGcnAt6BYC7jCMf0EQCfl6cyt3QL+lAZDwDjSTqfVhPdKNDp84hOy9Iw+RiFQOPRz8ddwtL7A49JFiz9d0U3DqgWjzxjCG17DaZM6wDt+Dloe41i1Vo/BP5ITayUSRqcOXZkADUk0H0iJ0Osz6/pXlPASP2e9khQAhc6we1XfnctpFCzMzYPPdBlW5rlQdusBujiH9CbHQNwoUzyj4/KNNlq94Yuq1pf0MlNihpAopNNr3yxphupdBN8Q9fwC7qHqVlahtunk7iQlVWPdNCCo9qjlw4asTaAMgHJo1t6hvq2GR/p5EQJ7cyZ6WU9h+5zk9ayJZgG5EY3bQBOE7mfdG/KpsNzdRKjZhdBk8hlrAJXVrFQY6dZfeuWJKFZ7wQNv0tXMO97mTC2llJLH2mla+0g+65WGbTS0GKzz1T8Ht2r5QUi8JsLFQs4EdteQsHmaFXiV2UCSz4NSX1N5zg/F6azZKRqPXF6rPbWZxrvNJ+X0Rk/Xkcn/JV0+nJ3JX2YdC87NfVoJTz9FfBvfZMv/+TvBOUNyhxNVN6jTHkRvfytrJZl9vLYsaaXt/r9FQq91+/lqTDL0/Qr2/cfwZfNOgkFMZkAAAAASUVORK5CYII=';
  /* Gabarit « Piscine » : le formulaire papier d’origine (clés p1-0… inchangées pour les rapports déjà faits) */
  var PISCINE = [
    { id: 'secu', titre: 'Sécurité et préparation', col: 'Vérification', commun: true, items: [
      { t: 'EPI portés par toute l’équipe (bottes, gants, lunettes, protection auditive si compresseur)' },
      { t: 'Alimentation électrique des pompes, chauffe-eau et système de traitement coupée et verrouillée' },
      { t: 'Zone de travail délimitée et accès public bloqué (cônes, ruban)' },
      { t: 'Plan du parc revu : emplacement des valves, drains, écumoires et salle mécanique' },
      { t: 'Matériel et antigel biodégradable en quantité suffisante sur place (voir section 8)' },
      { t: 'Météo vérifiée : travaux prévus dans une fenêtre sans gel ni pluie battante' }] },
    { id: 'p1', titre: 'Phase 1 — Vidange', col: 'Tâche', num: true, items: [
      { n: '1', t: 'Vidanger le bassin au complet (section « Vidange du bassin »)', crit: true },
      { n: '14', t: 'Ouvrir toutes les vannes de vidange de la salle mécanique' },
      { n: '15', t: 'Vidanger les filtres (bouchon au bas du filtre), remettre les bouchons, valves à 50 %' },
      { n: '16', t: 'Vidanger les chauffe-eau et/ou thermopompes (protéger de la neige et de la glace si extérieur)' },
      { n: '17', t: 'Vidanger les tamis de pompes (retirer les bouchons de drainage)' },
      { n: '20', t: 'Vidanger les produits chimiques des réservoirs (niveau le plus bas possible)' },
      { n: '21', t: 'Rincer les conduites d’injection en pompant de l’eau, puis vidanger. Démonter injecteurs et les ranger' },
      { n: '22', t: 'Dévisser les clapets anti-retour à la sortie des pompes pour évacuer l’eau de la colonne' }] },
    { id: 'p2', titre: 'Phase 2 — Retrait et démontage', col: 'Tâche', num: true, items: [
      { n: '2', t: 'Retirer les boules et anneaux de serrage des retours d’eau' },
      { n: '3', t: 'Retirer grilles de drain de fond, paniers d’écumoires, bouchons de bronze de prise d’aspiration (et vase communicant)' },
      { n: '4', t: 'Enlever toutes les échelles, équipements de plage, lumières et les remiser' },
      { n: '23', t: 'Débrancher et démonter le système de traitement automatisé. Sondes ORP, pH et conductivité dans un liquide de remisage' },
      { n: '24', t: 'Isoler, drainer et retirer le double clapet DAR, réducteur de pression et anti-bélier (si présents) hors du gel' }] },
    { id: 'p3', titre: 'Phase 3 — Protection des conduits et antigel', col: 'Tâche', num: true, items: [
      { n: '5', t: 'Aspirer l’eau des conduits vers la salle mécanique (aspirateur de chantier) ou souffler à l’air comprimé' },
      { n: '6', t: 'Ajouter l’antigel biodégradable : drain de fond, retour d’eau, écumoire, aspirateur, vase communicant et conduit de lumière' },
      { n: '7', t: 'Installer les bouchons expansibles dans les drains de fond' },
      { n: '8', t: 'Installer bouchons filetés 1 ½ po NPT sur sorties de retour et conduits de lumière' },
      { n: '9', t: 'Installer bouchons filetés 2 po NPT sur les prises d’aspiration (si présentes)' },
      { n: '10', t: 'Installer bouchons filetés 1 ½ po NPT dans les deux ouvertures au fond de chaque écumoire (voir schéma)' },
      { n: '11', t: 'Installer les ensembles protecteurs en styromousse à l’intérieur des écumoires' },
      { n: '12', t: 'Mettre les ensembles de styromousse dans la réserve de drain de fond.', b: 'VALIDER l’étanchéité et le bon fonctionnement du clapet de tige hydrostatique', crit: true }] },
    { id: 'p4', titre: 'Phase 4 — Remise d’eau contrôlée', col: 'Tâche', num: true, items: [
      { n: '13', t: 'Remettre de l’eau dans le bassin jusqu’à 16 po sous les retours.', b: 'Vitesse de remplissage : 1 po/heure', crit: true },
      { n: '18', t: 'Remettre les bouchons de drainage sur les tamis et remplir de lubrifiant (Lubrigel) jusqu’au niveau des joints mécaniques' },
      { n: '19', t: 'Installer le couvercle sur chaque tamis (éviter l’évaporation de l’antigel)' }] },
    { id: 'p5', titre: 'Phase 5 — Vérifications finales', col: 'Vérification', num: true, items: [
      { n: '25', t: 'Revérifier tout le système : aucune valve oubliée ouverte ou fermée à tort. La plupart des valves ouvertes sont à 50 %', crit: true },
      { n: '—', t: 'Tuyauterie vide ou avec antigel, selon la configuration. Aucun point bas où l’eau peut stagner' },
      { n: '—', t: 'Bouchons de 1 ½ po et 2 po installés et serrés, téflon sur les filets' },
      { n: '—', t: 'Équipements remisés (échelles, lumières, pièces) et identifiés pour le printemps' },
      { n: '—', t: 'Système de traitement remisé, sondes dans liquide de remisage' },
      { n: '—', t: 'Photos prises : salle mécanique, valves, bouchons, niveau d’eau du bassin' },
      { n: '—', t: 'Zone nettoyée, matériel rangé, aucun déchet chimique laissé sur place' }] },
    { id: 'mat', titre: 'Matériel et pièces', col: 'Matériel', col2: 'Pièces de rechange', commun: true, items: [
      { t: 'Antigel biodégradable' }, { t: 'Pinces et tournevis divers' }, { t: 'Téflon' }, { t: 'Pompe à puisard et boyau' },
      { t: 'Ensembles styromousse (écumoires et drains de fond)' }, { t: 'Corde pour fichier (lumières)' }, { t: 'Aspirateur de chantier (shop-vac)' },
      { t: 'Clapet de tige hydrostatique (si piscine l’exige)', g: 2 }, { t: 'Bouchons 1 ½ po NPT', g: 2 }, { t: 'Bouchons 2 po NPT', g: 2 },
      { t: 'Bouchons expansibles (drains de fond)', g: 2 }, { t: 'Lubrigel (lubrifiant tamis de pompes)', g: 2 }, { t: 'Couvercles de tamis', g: 2 }, { t: 'Bouchons de drainage de tamis', g: 2 }] },
    { id: 'form', titre: 'Formation des employés', col: 'Sujet de formation', commun: true, items: [
      { t: 'Séquence complète de l’hivernement (phases 1 à 5) et logique de l’ordre des étapes' },
      { t: 'Identification des valves : celles qui se ferment et celles qui restent à 50 %' },
      { t: 'Installation des bouchons filetés et expansibles, dont les bouchons 1 ½ po et 2 po' },
      { t: 'Clapet de tige hydrostatique : test d’étanchéité et de fonctionnement' },
      { t: 'Remise d’eau à 1 po/heure et contrôle du niveau de 16 po' },
      { t: 'Manipulation sécuritaire de l’antigel, des produits chimiques et de l’air comprimé' },
      { t: 'Démonstration pratique réalisée sur le site, avec évaluation des participants' }] }
  ];
  var INFO = [['date', 'Date', 'date'], ['site', 'Site', 'text'], ['heure_debut', 'Heure début', 'time'], ['heure_fin', 'Heure fin', 'time'],
    ['chef', 'Chef d’équipe', 'text'], ['temperature', 'Température', 'text'], ['equipe', 'Équipe présente', 'text', true], ['bassins', 'Bassin(s) / autres équipements', 'text', true]];
  var TIPS = ['L’idée de base d’un hivernement est d’éviter que les tuyaux gèlent et se cassent, et que le gel du sol soulève la piscine.',
    'Selon la configuration, il n’est pas nécessaire de remplir toute la tuyauterie d’antigel. Dès qu’on voit l’antigel sortir à l’autre extrémité de la conduite soufflée, on peut arrêter et mettre les bouchons.'];
  var ALERTE = 'L’HIVERNEMENT N’EST PAS UNE COURSE. UNE MAUVAISE EXÉCUTION PEUT AVOIR DES CONSÉQUENCES DE PLUSIEURS MILLIERS DE DOLLARS.';
  var TITRE = 'Hivernement';

  /* Sections communes à tous les ouvrages (fusionnées quand un site en a plusieurs) : mêmes libellés que la piscine quand c’est la même vérification */
  var SECU_EXT = function (plan) {
    return { id: 'secu', titre: 'Sécurité et préparation', col: 'Vérification', commun: true, items: [
      { t: PISCINE[0].items[0].t },
      { t: 'Alimentation électrique des pompes, du contrôleur et du système de traitement coupée et verrouillée' },
      { t: PISCINE[0].items[2].t },
      { t: plan },
      { t: PISCINE[0].items[5].t }] };
  };
  /* PREMIER JET (2026-10-22) à valider par Soucy Aquatik — modifiable dans sa-admin › Hivernage › Gabarits */
  var JEUXDEAU = [
    SECU_EXT('Plan du site revu : bassin d’équilibre, salle mécanique, collecteurs, valves et lignes d’alimentation de chaque jeu'),
    { id: 'p1', titre: 'Phase 1 — Arrêt et isolement', col: 'Tâche', num: true, items: [
      { n: '1', t: 'Mettre le contrôleur des jeux (séquenceur) hors service et désactiver le bouton d’activation ou le détecteur' },
      { n: '2', t: 'Fermer l’entrée d’eau potable et la valve d’appoint du bassin d’équilibre', crit: true },
      { n: '3', t: 'Isoler, drainer et retirer le dispositif antirefoulement (DAR) et le réducteur de pression, puis les ranger hors du gel', crit: true },
      { n: '4', t: 'Couper et cadenasser les pompes, le système UV et le contrôleur de chimie' }] },
    { id: 'p2', titre: 'Phase 2 — Vidange', col: 'Tâche', num: true, items: [
      { n: '5', t: 'Vidanger le bassin d’équilibre au complet (pompe submersible) et retirer les débris et le sable' },
      { n: '6', t: 'Ouvrir les drains bas des collecteurs et toutes les valves (manuelles et solénoïdes) des jeux' },
      { n: '7', t: 'Vidanger les filtres, les tamis de pompes, la chambre UV et l’échangeur (retirer les bouchons de drainage)' },
      { n: '8', t: 'Retirer la lampe UV et le manchon de quartz (si présents) et les ranger hors du gel' },
      { n: '9', t: 'Vidanger les réservoirs de produits chimiques, rincer les conduites d’injection. Sondes ORP et pH dans un liquide de remisage' }] },
    { id: 'p3', titre: 'Phase 3 — Purge des conduites', col: 'Tâche', num: true, items: [
      { n: '10', t: 'Souffler chaque ligne de jeu à l’air comprimé, une à la fois, jusqu’à ce qu’il ne sorte plus que de l’air.', b: 'Respecter la pression maximale du fabricant', crit: true },
      { n: '11', t: 'Souffler les conduites des drains de surface vers le bassin d’équilibre' },
      { n: '12', t: 'Ajouter de l’antigel biodégradable dans les siphons et les points bas qui ne se vident pas' },
      { n: '13', t: 'Laisser les valves des collecteurs dans la position d’hiver prévue (ouvertes ou à 50 %)' }] },
    { id: 'p4', titre: 'Phase 4 — Protection des équipements de surface', col: 'Tâche', num: true, items: [
      { n: '14', t: 'Retirer ou capuchonner les buses et gicleurs démontables, les ranger identifiés pour le printemps' },
      { n: '15', t: 'Couvrir les drains de surface (sable, feuilles, débris)' },
      { n: '16', t: 'Refermer et verrouiller les trappes du bassin d’équilibre et de la chambre des valves' },
      { n: '17', t: 'Installer l’affiche « Jeux d’eau fermés pour l’hiver »' }] },
    { id: 'p5', titre: 'Phase 5 — Vérifications finales', col: 'Vérification', num: true, items: [
      { n: '18', t: 'Revérifier tout le système : eau potable fermée, aucune ligne pleine, valves dans la position d’hiver', crit: true },
      { n: '—', t: 'Contrôleur programmé hors saison, disjoncteurs identifiés' },
      { n: '—', t: 'Photos prises : salle mécanique, collecteurs, bassin d’équilibre vide, valves' },
      { n: '—', t: PISCINE[5].items[6].t }] },
    { id: 'mat', titre: 'Matériel et pièces', col: 'Matériel', col2: 'Pièces de rechange', commun: true, items: [
      { t: 'Compresseur, boyaux et raccords de soufflage' }, { t: 'Pompe à puisard et boyau' }, { t: 'Antigel biodégradable' }, { t: 'Pinces et tournevis divers' }, { t: 'Téflon' },
      { t: 'Capuchons de buses', g: 2 }, { t: 'Couvercles de drains de surface', g: 2 }, { t: 'Joints et bouchons de drainage', g: 2 }] },
    { id: 'form', titre: 'Formation des employés', col: 'Sujet de formation', commun: true, items: [
      { t: 'Séquence complète de l’hivernement des jeux d’eau (phases 1 à 5)' },
      { t: 'Identification des lignes de chaque jeu et des valves du collecteur' },
      { t: 'Soufflage sécuritaire à l’air comprimé (pression, protection des yeux et des oreilles)' },
      { t: PISCINE[7].items[6].t }] }
  ];
  var FONTAINE = [
    SECU_EXT('Plan du site revu : bassin ou vasque, réservoir, salle mécanique, valves et alimentation des buses'),
    { id: 'p1', titre: 'Phase 1 — Arrêt et isolement', col: 'Tâche', num: true, items: [
      { n: '1', t: 'Arrêter les pompes, l’éclairage et la minuterie, puis couper et cadenasser l’alimentation électrique' },
      { n: '2', t: 'Fermer l’appoint d’eau automatique (flotteur ou solénoïde) et l’entrée d’eau potable', crit: true },
      { n: '3', t: 'Isoler, drainer et retirer le dispositif antirefoulement (DAR) et le ranger hors du gel', crit: true }] },
    { id: 'p2', titre: 'Phase 2 — Vidange et nettoyage', col: 'Tâche', num: true, items: [
      { n: '4', t: 'Vidanger le bassin (ou la vasque) et le réservoir au complet' },
      { n: '5', t: 'Nettoyer le fond et les parois : débris, algues et dépôts de calcaire' },
      { n: '6', t: 'Vidanger les pompes, les filtres et les tamis (retirer les bouchons de drainage)' },
      { n: '7', t: 'Retirer la pompe submersible (si présente), la nettoyer et la remiser selon les directives du fabricant' },
      { n: '8', t: 'Vidanger les réservoirs de produits chimiques et rincer les conduites d’injection (si présents)' }] },
    { id: 'p3', titre: 'Phase 3 — Démontage et purge', col: 'Tâche', num: true, items: [
      { n: '9', t: 'Retirer les buses et les jets, les nettoyer et les ranger identifiés pour le printemps' },
      { n: '10', t: 'Souffler à l’air comprimé chaque conduite d’alimentation des buses jusqu’à ce qu’il ne sorte plus que de l’air', crit: true },
      { n: '11', t: 'Retirer les luminaires submersibles ou vérifier leur étanchéité selon le fabricant' },
      { n: '12', t: 'Ajouter de l’antigel biodégradable dans les siphons et les points bas qui ne se vident pas' }] },
    { id: 'p4', titre: 'Phase 4 — Protection', col: 'Tâche', num: true, items: [
      { n: '13', t: 'Installer les bouchons sur les sorties de buses et sur l’appoint d’eau' },
      { n: '14', t: 'Laisser le drain du bassin ouvert (eau de pluie et de fonte) ou installer la couverture d’hiver, selon la fontaine' },
      { n: '15', t: 'Protéger les éléments décoratifs (housse, panneaux) contre le gel et la neige' }] },
    { id: 'p5', titre: 'Phase 5 — Vérifications finales', col: 'Vérification', num: true, items: [
      { n: '16', t: 'Revérifier tout le système : eau fermée, aucune conduite pleine, valves dans la position d’hiver', crit: true },
      { n: '—', t: 'Photos prises : salle mécanique, valves, bassin vide, buses remisées' },
      { n: '—', t: PISCINE[5].items[6].t }] },
    { id: 'mat', titre: 'Matériel et pièces', col: 'Matériel', col2: 'Pièces de rechange', commun: true, items: [
      { t: 'Compresseur, boyaux et raccords de soufflage' }, { t: 'Pompe à puisard et boyau' }, { t: 'Antigel biodégradable' }, { t: 'Pinces et tournevis divers' }, { t: 'Téflon' },
      { t: 'Bouchons de sorties de buses', g: 2 }, { t: 'Joints de buses et de luminaires', g: 2 }] },
    { id: 'form', titre: 'Formation des employés', col: 'Sujet de formation', commun: true, items: [
      { t: 'Séquence complète de l’hivernement de la fontaine (phases 1 à 5)' },
      { t: 'Démontage, nettoyage et remisage des buses et de la pompe' },
      { t: 'Soufflage sécuritaire à l’air comprimé (pression, protection des yeux et des oreilles)' },
      { t: PISCINE[7].items[6].t }] }
  ];
  /* types : codes de types_bassin et valeurs de bassin.type qui prennent ce gabarit par défaut */
  var GABARITS = [
    { code: 'piscine', nom: 'Piscine', types: ['piscine', 'RE', 'ME', 'PA', 'GEN'], sections: PISCINE, conseils: TIPS, alerte: ALERTE, ordre: 1 },
    { code: 'jeuxdeau', nom: 'Jeux d’eau', types: ['jeuxdeau', 'JE'], sections: JEUXDEAU, ordre: 2, alerte: ALERTE,
      conseils: ['Une ligne de jeu qui garde de l’eau peut éclater au premier gel : on souffle jusqu’à ce qu’il ne sorte plus que de l’air, une ligne à la fois.'] },
    { code: 'fontaine', nom: 'Fontaine', types: ['fontaine', 'FO'], sections: FONTAINE, ordre: 3, alerte: ALERTE,
      conseils: ['Les buses, la pompe submersible et les luminaires se remisent selon les directives de leur fabricant : vérifier la fiche de la fontaine.'] }
  ];
  /* Modèles d’inspection personnalisée (« genre » insp) : mêmes sections et étapes que les gabarits d’hivernage,
     rangés dans gabarits_hivernage avec types = ['_insp'] (jamais pris pour un bassin). Chaque point se répond Conforme / À corriger / S.O. */
  var INSP = '_insp', REP_INSP = ['Conforme', 'À corriger', 'S.O.'];
  var pt = function (t, crit) { var o = { t: t, choix: REP_INSP.slice() }; if (crit) o.crit = true; return o; };
  var MODELES_INSP = [
    { code: 'insp-apres-chantier', nom: 'Inspection après chantier', types: [INSP], ordre: 1, conseils: [], alerte: '', sections: [
      { id: 'site', titre: 'Site et sécurité', col: 'Point inspecté', items: [pt('Chantier nettoyé : débris, matériaux et outils retirés'), pt('Clôtures, portes et accès sécurisés remis en place', true),
        pt('Affichage réglementaire en place (profondeur, règlements, capacité)'), pt('Équipements de sauvetage et trousse de premiers soins présents')] },
      { id: 'bassin', titre: 'Bassin et surfaces', col: 'Point inspecté', items: [pt('Revêtement ou peinture sans défaut (fissures, bulles, plis, coulisses)'), pt('Céramique et joints complets, sans arête coupante'),
        pt('Margelles et plage intactes, bien fixées'), pt('Lignes et marquages conformes'), pt('Échelles, mains courantes et ancrages serrés'),
        pt('Grilles de drains de fond en place et vissées', true), pt('Retours d’eau, écumoires et prises d’aspiration installés')] },
      { id: 'meca', titre: 'Mécanique et circulation', col: 'Point inspecté', items: [pt('Pompes en fonction, sans fuite ni bruit anormal'), pt('Filtres : pression normale, lavage fait'),
        pt('Tuyauterie et valves sans fuite, identifiées'), pt('Traitement et dosage en fonction, sondes calibrées'), pt('Chauffage ou thermopompe fonctionnel')] },
      { id: 'elec', titre: 'Électricité et éclairage', col: 'Point inspecté', items: [pt('Éclairage subaquatique fonctionnel'), pt('Disjoncteurs et panneaux identifiés'), pt('Disjoncteur de fuite à la terre (DDFT) testé', true)] },
      { id: 'eau', titre: 'Eau', col: 'Point inspecté', items: [pt('Bassin rempli au niveau d’opération'), pt('Analyse d’eau dans les normes (pH, chlore)')] },
      { id: 'remise', titre: 'Documentation et remise au client', col: 'Point inspecté', items: [pt('Manuels, garanties et fiches techniques remis'), pt('Formation de l’opérateur faite'),
        pt('Clés, codes et accès remis'), pt('Liste des déficiences transmise au client')] }] }
  ];
  /* Opérations liées à un bon de travail (menu « Opérations » de la page d’un site) : mêmes listes que les modèles d’inspection
     (genre insp, rangées dans gabarits_hivernage), marquées types ['_insp', '_op']. Chaque étape se répond Fait / À reprendre / S.O.
     wo = type du bon de travail lié ; quand = moment de l’année ; PREMIER JET à faire valider par Soucy Aquatik. */
  var OP = '_op', REP_OP = ['Fait', 'À reprendre', 'S.O.'];
  var et = function (t, crit) { var o = { t: t, choix: REP_OP.slice() }; if (crit) o.crit = true; return o; };
  var SEC = function (id, titre, items) { return { id: id, titre: titre, col: 'Étape', items: items }; };
  var MODELES_OP = [
    { code: 'op-ouverture', nom: 'Ouverture du bassin (printemps)', types: [INSP, OP], ordre: 101, wo: 'miseeneau', icone: 'sun', quand: 'Printemps, en préventif',
      desc: 'Remise en service après l’hiver : bouchons retirés, mécanique redémarrée, eau équilibrée avant l’ouverture au public.',
      alerte: 'Comparer les bouchons et pièces retirés avec la liste d’hivernement du site : chaque bouchon posé à l’automne doit être retiré.', conseils: [], sections: [
      SEC('prep', 'Préparation et sécurité', [et('Bon de travail, ODT et liste d’hivernement de l’automne en main'), et('Équipements cadenassés avant les travaux', true),
        et('Eau et débris retirés de la couverture d’hiver'), et('Couverture retirée, nettoyée, séchée et rangée')]),
      SEC('bassin', 'Bassin et surfaces', [et('Bouchons d’hivernage retirés des retours, écumoires et prises (nombre comparé à la liste d’automne)', true),
        et('Grilles de drains de fond en place et vissées', true), et('Revêtement, céramique et joints inspectés (dommages du gel)'),
        et('Échelles, mains courantes et équipements de plage réinstallés et serrés'), et('Ligne de flottaison nettoyée')]),
      SEC('meca', 'Mécanique et circulation', [et('Bouchons de vidange des pompes, préfiltres, manomètres et sondes réinstallés'), et('Filtres vérifiés : média ou cartouches en place'),
        et('Valves rouvertes selon le schéma de la salle mécanique'), et('Bassin rempli au niveau d’opération'), et('Pompes amorcées, aucune fuite ni bruit anormal', true),
        et('Lavage à contre-courant ou rinçage du filtre fait'), et('Chauffage, thermopompe ou échangeur remis en service'), et('Dosage automatique remis en service, sondes pH et ORP calibrées')]),
      SEC('elec', 'Électricité', [et('Alimentation rétablie, panneaux identifiés'), et('Disjoncteur de fuite à la terre (DDFT) testé', true), et('Éclairage subaquatique testé'),
        et('Bouton d’arrêt d’urgence testé', true)]),
      SEC('eau', 'Eau', [et('Analyse de départ : pH, chlore, alcalinité, dureté calcique (stabilisant si extérieur)'), et('Traitement de choc et équilibrage faits'),
        et('Circulation continue au moins 24 h avant l’ouverture'), et('Analyse de contrôle dans les normes avant l’ouverture au public', true)]),
      SEC('remise', 'Sécurité et remise au client', [et('Affichage réglementaire en place (profondeur, règlements, capacité)'), et('Équipement de sauvetage et trousse de premiers soins présents'),
        et('Registre RQEP prêt pour la saison'), et('Déficiences notées et transmises au client'), et('Photo d’ensemble du bassin prise')])] },
    { code: 'op-livraison', nom: 'Livraison et mise en eau d’un bassin', types: [INSP, OP], ordre: 102, wo: 'installation', icone: 'truck', quand: 'À la livraison',
      desc: 'Spa ou bassin neuf : vérification du site, réception sans dommage, installation, première mise en eau et remise au client.', alerte: '', conseils: [], sections: [
      SEC('avant', 'Avant la livraison', [et('Rendez-vous confirmé avec le client'), et('Accès mesuré : largeur des passages, pente, obstacles'),
        et('Base ou dalle de niveau, capacité portante vérifiée'), et('Alimentation électrique dédiée prête (faite par un électricien)', true)]),
      SEC('reception', 'Réception', [et('Inspection visuelle à l’arrivée, photos prises'), et('Numéros de série notés'), et('Dommages de transport notés au bon et au transporteur')]),
      SEC('install', 'Installation', [et('Bassin positionné et mis à niveau'), et('Raccords hydrauliques serrés, joints en place'), et('Raccordement électrique vérifié, DDFT testé', true)]),
      SEC('eau', 'Mise en eau', [et('Bassin rincé puis rempli au niveau'), et('Air purgé des pompes et des jets'), et('Démarrage : aucune fuite', true), et('Chauffage en marche, consigne réglée'),
        et('Analyse et équilibrage de l’eau, désinfectant ajouté')]),
      SEC('remise', 'Remise au client', [et('Formation : utilisation, entretien, sécurité'), et('Couvercle et sangles de sécurité installés'), et('Manuels et garanties remis, garantie enregistrée'),
        et('Client a signé le bon de livraison')])] },
    { code: 'op-jeux-ouverture', nom: 'Mise en service des jeux d’eau', types: [INSP, OP], ordre: 103, wo: 'miseeneau', icone: 'waves', quand: 'Printemps',
      desc: 'Remise en marche des jeux d’eau : lignes rincées, buses et contrôleur vérifiés, désinfection et surface sécuritaire.', alerte: '', conseils: [], sections: [
      SEC('prep', 'Préparation', [et('Équipements cadenassés avant les travaux', true), et('Protections d’hiver et bouchons retirés'), et('Buses et gicleurs réinstallés, sans débris')]),
      SEC('meca', 'Mécanique et contrôle', [et('Lignes rincées une à une'), et('Réservoir et filtration nettoyés et en marche'), et('Désinfection (chlore ou UV) en service', true),
        et('Contrôleur : heures et séquences programmées'), et('Bouton ou détecteur d’activation testé')]),
      SEC('site', 'Aire de jeux', [et('Surface antidérapante sans défaut, drains dégagés'), et('Analyse d’eau dans les normes', true), et('Affichage des règlements en place')])] },
    { code: 'op-vidange', nom: 'Vidange et nettoyage de bassin', types: [INSP, OP], ordre: 104, wo: 'entretien', icone: 'cycle', quand: 'Au besoin',
      desc: 'Vidange complète : autorisations, protection contre le soulèvement, nettoyage, inspection et remplissage.', alerte: 'Bassin creusé : vérifier la nappe phréatique et la soupape hydrostatique avant de vider.', conseils: [], sections: [
      SEC('avant', 'Avant de vider', [et('Autorisation de rejet de la municipalité obtenue', true), et('Eau déchlorée avant le rejet'), et('Nappe phréatique et soupape hydrostatique vérifiées', true),
        et('Équipements arrêtés et cadenassés', true)]),
      SEC('travaux', 'Nettoyage et inspection', [et('Bassin vidé, débris retirés'), et('Surfaces lavées (lavage acide si prévu)'), et('Revêtement, céramique et joints inspectés, déficiences photographiées'),
        et('Réparations mineures faites ou notées au bon')]),
      SEC('remplir', 'Remplissage', [et('Bassin rempli, équipements remis en marche'), et('Équilibrage de l’eau fait'), et('Analyse de contrôle dans les normes', true)])] },
    { code: 'op-equipement', nom: 'Remplacement d’un équipement', types: [INSP, OP], ordre: 105, wo: 'reparation', icone: 'wrench', quand: 'Au besoin',
      desc: 'Pompe, filtre, chauffe-eau ou doseur : retrait sécuritaire, installation, essais et mise à jour de la fiche du site.', alerte: '', conseils: [], sections: [
      SEC('avant', 'Préparation', [et('Pièce reçue conforme au bon (modèle, puissance, raccords)'), et('Équipement cadenassé, valves fermées', true)]),
      SEC('travaux', 'Remplacement', [et('Ancien équipement retiré, photo prise'), et('Nouvel équipement installé et fixé'), et('Raccords serrés, aucune fuite', true),
        et('Raccordement électrique vérifié')]),
      SEC('essais', 'Essais et suivi', [et('Démarrage et essai de fonctionnement'), et('Réglages notés (pression, débit, consigne)'), et('Ancien équipement récupéré ou éliminé'),
        et('Fiche du site mise à jour (modèle, numéro de série, date)')])] }
  ];
  function estInsp(g) { return !!(g && (g.types || []).indexOf(INSP) >= 0); }
  function estOp(g) { return !!(g && (g.types || []).indexOf(OP) >= 0); }
  function estOpD(d) { return !!(d && d.genre === 'insp' && ((d.plan && d.plan.op) || /^op-/.test(String(d.modele || '')))); }
  /* Modèles d’inspection en service : ceux de la base (types ['_insp']) remplacent ou complètent les modèles intégrés */
  function modelesInsp(rows, avecOps) {
    var b = (rows || []).filter(function (r) { return r && estInsp(r) && Array.isArray(r.sections) && r.sections.length; }), out = [];
    MODELES_INSP.concat(MODELES_OP).forEach(function (m) { if (!b.some(function (r) { return r.code === m.code; })) out.push(m); });
    return out.concat(b.filter(function (r) { return r.actif !== false; })).filter(function (m) { return avecOps || !estOp(m); }).sort(function (a, c) { return (a.ordre || 0) - (c.ordre || 0); });
  }
  /* Menu des opérations : modèles marqués « _op » (intégrés, ou ceux de la base qui les remplacent) */
  function modelesOp(rows) {
    /* la table n’a pas de colonnes pour le bon lié, l’icône et la description : on les reprend du modèle intégré du même code */
    return modelesInsp(rows, true).filter(estOp).map(function (m) {
      var i = MODELES_OP.filter(function (x) { return x.code === m.code; })[0] || {};
      return Object.assign({ wo: i.wo || 'autre', icone: i.icone || 'clipboard', quand: i.quand || '', desc: i.desc || '' }, m);
    });
  }
  /* Plan d’une inspection : les sections du modèle telles quelles (clés « section-étape »), plus les sections propres au site */
  function planInsp(m, adj) {
    var corps = (m && m.sections || []).map(function (s) {
      var o = { id: s.id, sid: s.id, titre: s.titre, col: s.col || 'Point inspecté', ob: '', items: s.items.map(function (it, j) { var ref = s.id + '-' + iid(it, j); return Object.assign(copie(it), { k: ref, ref: ref, gref: m.code + ':' + ref, ob: '' }); }) };
      if (s.col2) o.col2 = s.col2; if (s.num) o.num = true; if (s.commun) o.commun = true; return o;
    }).filter(function (s) { return s.items.length; });
    corps.forEach(function (s, i) { s.no = i + 2; });
    return { v: 1, genre: 'insp', op: estOp(m), modele: m ? m.code : '', ouvrages: [], sections: corps, conseils: (m && m.conseils) || [], alerte: (m && m.alerte) || '' };
  }
  function copie(x) { return JSON.parse(JSON.stringify(x)); }
  /* Gabarits en service : table gabarits_hivernage si elle est remplie, sinon ceux ci-dessus */
  function gabarits(rows) {
    var g = (rows || []).filter(function (r) { return r && r.actif !== false && !estInsp(r) && Array.isArray(r.sections) && r.sections.length; });
    return (g.length ? g : GABARITS).slice().sort(function (a, b) { return (a.ordre || 0) - (b.ordre || 0); });
  }
  /* Gabarit d’un ouvrage (bassin de sites.bassins) : choix de la fiche (hiv.gabarit), sinon son type, sinon son nom */
  function gabaritDe(b, liste) {
    liste = gabarits(liste); b = b || {};
    var cfg = b.hiv || {}, par = function (c) { return liste.filter(function (g) { return g.code === c; })[0] || null; };
    if (cfg.gabarit === 'aucun') return null;
    if (cfg.gabarit && par(cfg.gabarit)) return par(cfg.gabarit);
    /* type de relevé propre au bassin, puis sa nature (piscine, jeux d’eau, fontaine…), puis son nom, puis le type de relevé du site */
    var de = function (t) { return t ? liste.filter(function (g) { return (g.types || []).indexOf(t) >= 0; })[0] || null : null; }, nom = String(b.nom || '');
    return de(b.type_code) || (b.type !== 'autre' && de(b.type)) || (/fontaine/i.test(nom) && par('fontaine')) || (/jeux? d.?eaux?/i.test(nom) && par('jeuxdeau'))
      || de(b.code) || par('piscine') || liste[0] || null;
  }
  /* Liste de contrôle d’un site : sections communes fusionnées (une fois), puis les phases de chaque ouvrage.
     Un seul ouvrage : clés « p1-0 » comme avant ; plusieurs : « <id ouvrage>:p1-0 ». Retraits (hiv.exclus) et ajouts (hiv.ajouts) de la fiche de l’ouvrage. */
  /* Ajustements d’un site (table ouvrage_ajustements, faits sur le terrain ou au bureau) appliqués à ses bassins :
     hiv.exclus / insp.exclus (réf. retirées) et hiv.ajouts (étapes ajoutées). bassin_id vide = tout le site. */
  var LIBRE = 'libre:';
  function estLibre(r) { return String(r && r.section || '').indexOf(LIBRE) === 0; }
  /* Sections libres d’un site : une ligne d’ouvrage_ajustements par étape (domaine hiv, action ajouter, section « libre:Titre ») */
  function sectionsLibres(adj) {
    var out = [];
    (adj || []).filter(function (r) { return r && r.actif !== false && r.domaine === 'hiv' && r.action === 'ajouter' && estLibre(r) && String(r.texte || '').trim(); })
      .sort(function (a, b) { return String(a.cree_le || '').localeCompare(String(b.cree_le || '')); })
      .forEach(function (r) {
        var titre = String(r.section).slice(LIBRE.length).trim() || 'Travaux propres au site', s = out.filter(function (x) { return x.titre === titre; })[0];
        if (!s) { s = { titre: titre, cle: titre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site', items: [] }; out.push(s); }
        s.items.push({ id: r.id, t: String(r.texte).trim(), crit: !!r.crit });
      });
    return out;
  }
  function avecAjustements(bassins, adj) {
    var act = (adj || []).filter(function (r) { return r && r.actif !== false; });
    return (bassins || []).map(function (b, i) {
      var id = String(b.id || 'b' + i), mine = act.filter(function (r) { return !r.bassin_id || String(r.bassin_id) === id; });
      var ex = function (dom) { return mine.filter(function (r) { return r.domaine === dom && r.action === 'exclure'; }).map(function (r) { return r.ref; }); };
      return Object.assign({}, b, { id: id,
        hiv: Object.assign({}, b.hiv, { exclus: ex('hiv'), ajouts: mine.filter(function (r) { return r.domaine === 'hiv' && r.action === 'ajouter' && r.bassin_id && !estLibre(r); })
          .map(function (r) { return { id: r.id, t: r.texte, section: r.section, crit: !!r.crit }; }) }),
        insp: Object.assign({}, b.insp, { exclus: ex('insp') }) });
    });
  }
  /* Liste de contrôle d’un site : sections communes fusionnées (une fois), puis les phases de chaque ouvrage.
     Un seul ouvrage : clés « p1-0 » comme avant ; plusieurs : « <id ouvrage>:p1-0 ». Chaque case garde sa référence de gabarit
     (gref « jeuxdeau:p1-0 », celle des retraits) et son ouvrage (ob ; vide pour une section commune au site). */
  /* Identifiant d’une case dans son gabarit : `id` (posé par l’éditeur de sa-admin, stable quand on déplace ou supprime une étape),
     sinon sa position — les deux sont identiques pour les gabarits d’origine, donc les retraits et rapports existants restent valides. */
  function iid(it, j) { return it && it.id != null && it.id !== '' ? String(it.id) : String(j); }
  /* Étape à choix multiple : `choix` = au moins deux réponses ; la réponse choisie est gardée dans d.c[k] (texte) au lieu de true */
  function choixDe(it) { return it && Array.isArray(it.choix) && it.choix.length > 1 ? it.choix : null; }
  function reponse(d, it) { var v = d && d.c ? d.c[it.k] : null; return typeof v === 'string' ? v : ''; }
  function planSite(bassins, rows, libres) {
    var liste = gabarits(rows), ouv = [];
    (bassins || []).forEach(function (b, i) { if (!b || !String(b.nom || '').trim()) return; var g = gabaritDe(b, liste); if (g) ouv.push({ id: String(b.id || 'b' + i), nom: String(b.nom).trim(), g: g, cfg: b.hiv || {} }); });
    if (!(bassins || []).length) ouv.push({ id: '', nom: '', g: gabaritDe({}, liste), cfg: {} });
    var multi = ouv.length > 1, tete = [], corps = [], fin = [], conseils = [], alerte = '', premier = {};
    var exclu = function (o, gref) { return (o.cfg.exclus || []).indexOf(gref) >= 0; };
    var fusion = function (dest, s, o) {
      var cur = dest.filter(function (x) { return x.id === s.id; })[0];
      if (!cur) { cur = { id: s.id, titre: s.titre, col: s.col, col2: s.col2, num: s.num, commun: true, ob: '', items: [] }; if (s.types && s.types.length) cur.types = s.types.slice(); dest.push(cur); }
      s.items.forEach(function (it, j) {
        var ref = s.id + '-' + iid(it, j), gref = o.g.code + ':' + ref, k = (premier[s.id] !== o.g.code ? o.g.code + ':' : '') + ref, ex = exclu(o, gref);
        var deja = cur.items.filter(function (x) { return x.t === it.t && !!x.b === !!it.b; })[0];
        if (deja) { if (!ex) deja._garde = true; if (deja.grefs.indexOf(gref) < 0) deja.grefs.push(gref); return; }
        cur.items.push(Object.assign(copie(it), { k: k, ref: ref, gref: gref, grefs: [gref], ob: '', _garde: !ex }));
      });
    };
    ouv.forEach(function (o) {
      var secs = o.g.sections || [], pre = multi ? o.id + ':' : '', suf = multi ? ' — ' + o.nom : '';
      var iCorps = secs.map(function (s) { return !s.commun; }).indexOf(true);
      secs.forEach(function (s, si) {
        if (s.commun) { if (!premier[s.id]) premier[s.id] = o.g.code; fusion(iCorps < 0 || si < iCorps ? tete : fin, s, o); return; }
        var its = [];
        s.items.forEach(function (it, j) { var ref = s.id + '-' + iid(it, j), gref = o.g.code + ':' + ref; if (!exclu(o, gref)) its.push(Object.assign(copie(it), { k: pre + ref, ref: ref, gref: gref, ob: o.id }, multi ? { o: o.nom } : {})); });
        corps.push(Object.assign({ id: pre + s.id, sid: s.id, titre: s.titre + suf, col: s.col, col2: s.col2, num: s.num, ob: o.id, items: its }, s.types && s.types.length ? { types: s.types.slice() } : {}));
      });
      (o.cfg.ajouts || []).forEach(function (a) {
        if (!a || !String(a.t || '').trim()) return;
        var cible = corps.filter(function (x) { return x.ob === o.id && x.sid === a.section; })[0] || corps.filter(function (x) { return x.ob === o.id; }).slice(-1)[0];
        var it = Object.assign({ n: '—', t: String(a.t).trim(), crit: !!a.crit, k: pre + 'aj-' + a.id, ref: 'aj-' + a.id, aj: a.id, ob: o.id }, multi ? { o: o.nom } : {});
        if (cible) cible.items.push(it); else corps.push({ id: pre + 'aj', sid: 'aj', titre: 'Étapes propres au site' + suf, col: 'Tâche', num: true, ob: o.id, items: [it] });
      });
      (o.g.conseils || []).forEach(function (t) { if (conseils.indexOf(t) < 0) conseils.push(t); });
      if (!alerte && o.g.alerte) alerte = o.g.alerte;
    });
    /* Sections propres au site (ouvrage_ajustements section « libre:Titre ») : après les phases, avant le matériel et la formation */
    (libres || []).forEach(function (l) {
      corps.push({ id: 'lib-' + l.cle, sid: 'libre', libre: l.titre, titre: l.titre, col: 'Tâche', ob: '', items: l.items.map(function (a) { return { t: a.t, crit: !!a.crit, k: 'lib-' + a.id, ref: 'lib-' + a.id, aj: a.id, ob: '' }; }) });
    });
    var secs = tete.concat(corps, fin).map(function (s) { s.items = s.items.filter(function (it) { var g = it._garde !== false; delete it._garde; return g; }); return s; })
      .filter(function (s) { return s.items.length; });
    var dernier = corps.filter(function (s) { return s.items.length; }).slice(-1)[0];
    secs.forEach(function (s, i) { s.no = i + 2; s.tips = !!dernier && s.id === dernier.id; });
    return { v: 1, ouvrages: ouv.filter(function (o) { return o.id; }).map(function (o) { return { id: o.id, nom: o.nom, gabarit: o.g.code }; }), sections: secs, conseils: conseils, alerte: alerte };
  }
  /* Libellé d’une case retirée (gref « jeuxdeau:p1-0 »), pour la liste « Retirées pour ce site » */
  function libelleRef(gref, rows) {
    var p = String(gref || '').split(':'), g = gabarits(rows).filter(function (x) { return x.code === p[0]; })[0], m = /^(.*)-([^-]+)$/.exec(p[1] || '');
    var s = g && m && (g.sections || []).filter(function (x) { return x.id === m[1]; })[0], it = s && s.items.filter(function (x, j) { return iid(x, j) === m[2]; })[0];
    return it ? (it.n && it.n !== '—' ? it.n + '. ' : '') + it.t + (it.b ? ' ' + it.b : '') : String(gref || '');
  }
  /* Édition d’un gabarit dans sa-admin, en texte : « ## Titre [commun] », puis une ligne par case :
     « 12. Étape », « — Étape » (sans numéro), « - Vérification », « * Pièce de rechange ». « **texte** » = en gras ; « ! » à la fin = étape critique. */
  function versTexte(secs) {
    return (secs || []).map(function (s) {
      return '## ' + s.titre + (s.commun ? ' [commun]' : '') + (s.types && s.types.length ? ' [types: ' + s.types.join(', ') + ']' : '') + '\n' + s.items.map(function (it) {
        var p = it.g === 2 ? '* ' : it.n === '—' ? '— ' : it.n ? it.n + '. ' : '- ';
        return p + it.t + (it.b ? ' **' + it.b + '**' : '') + (it.crit ? ' !' : '');
      }).join('\n');
    }).join('\n\n');
  }
  function deTexte(txt, ancien) {
    var secs = [], cur = null, vus = {};
    var idDe = function (titre) {
      var a = (ancien || []).filter(function (s) { return s.titre === titre; })[0], id = a ? a.id : /formation/i.test(titre) ? 'form' : /mat[ée]riel/i.test(titre) ? 'mat' : /s[ée]curit[ée]/i.test(titre) ? 'secu' : '';
      if (!id || vus[id]) { var n = 1; while (vus['s' + n]) n++; id = 's' + n; }
      vus[id] = 1; return id;
    };
    String(txt || '').split(/\r?\n/).forEach(function (l) {
      l = l.trim(); if (!l) return;
      var h = /^#+\s*(.+)$/.exec(l);
      if (h) {
        var tt = h[1], com = false, ty = null, m2;
        while ((m2 = /\s*\[(commun|types?\s*:\s*([^\]]*))\]\s*$/i.exec(tt))) {
          if (/^commun$/i.test(m2[1])) com = true; else ty = String(m2[2] || '').split(/[,\s]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
          tt = tt.slice(0, m2.index).trim();
        }
        cur = { id: idDe(tt), titre: tt, commun: com, items: [] }; if (ty && ty.length) cur.types = ty; secs.push(cur); return;
      }
      if (!cur) { cur = { id: idDe('Étapes'), titre: 'Étapes', items: [] }; secs.push(cur); }
      var it = {}, m;
      if ((m = /^(\d+)[.)]\s+(.*)$/.exec(l))) { it.n = m[1]; l = m[2]; }
      else if ((m = /^—\s*(.*)$/.exec(l))) { it.n = '—'; l = m[1]; }
      else if ((m = /^\*\s+(.*)$/.exec(l))) { it.g = 2; l = m[1]; }
      else if ((m = /^[-•]\s*(.*)$/.exec(l))) l = m[1];
      if (/\s!$/.test(l) || l === '!') { it.crit = true; l = l.replace(/\s*!$/, ''); }
      if ((m = /^(.*?)\s*\*\*(.+)\*\*$/.exec(l))) { l = m[1]; it.b = m[2]; }
      it.t = l.trim(); if (it.t) cur.items.push(it);
    });
    return secs.filter(function (s) { return s.items.length; }).map(function (s) {
      var num = s.items.some(function (it) { return it.n; }), deux = s.items.some(function (it) { return it.g === 2; });
      var a = (ancien || []).filter(function (x) { return x.id === s.id; })[0], o = { id: s.id, titre: s.titre };
      o.col = a && a.col ? a.col : s.id === 'form' ? 'Sujet de formation' : deux ? 'Matériel' : num ? 'Tâche' : 'Vérification';
      if (deux) o.col2 = a && a.col2 ? a.col2 : 'Pièces de rechange';
      if (num) o.num = true; if (s.commun) o.commun = true; if (s.types) o.types = s.types;
      o.items = s.items.map(function (it) { var x = {}; ['n', 't', 'b', 'crit', 'g', 'court'].forEach(function (k) { if (it[k] != null) x[k] = it[k]; }); return x; });
      return o;
    });
  }
  /* Site sans bassin déclaré : un seul ouvrage, du type de relevé du site */
  function planPourSite(site, rows, adj) {
    site = site || {};
    var bs = (site.bassins || []).filter(function (b) { return b && String(b.nom || '').trim(); });
    return planSite(avecAjustements(bs.length ? bs : [{ id: '', nom: site.nom || 'Site', type_code: site.type || '' }], adj), rows, sectionsLibres(adj));
  }
  /* Plan par défaut (anciens rapports et brouillons sans plan) : la piscine, telle que le formulaire papier */
  var DEFAUT = planSite([], GABARITS);
  var SECTIONS = DEFAUT.sections;
  function planDe(d) { return d && d.plan && Array.isArray(d.plan.sections) ? d.plan : DEFAUT; }
  /* Type d’hivernement : choisi à la création, il donne le titre du rapport et les sections retenues.
     formation = la section « Formation des employés » est faite ; une section de gabarit marquée [types: …] ne sert qu’à ces types. */
  var TYPES = [
    { code: 'formation', nom: 'Fermeture avec formation', formation: true },
    { code: 'complete', nom: 'Fermeture complète', formation: false },
    { code: 'dormance', nom: 'Mise en dormance (fermeture partielle)', formation: false },
    { code: 'remise', nom: 'Remise en service (ouverture)', formation: false },
    { code: 'autre', nom: 'Autre (préciser)', formation: true }
  ];
  function estInspD(d) { return !!(d && d.genre === 'insp'); }
  function titreDe(d) { return estOpD(d) ? 'Opération' : estInspD(d) ? 'Inspection' : TITRE; }
  function typeDe(d) {
    if (estInspD(d)) return { code: estOpD(d) ? 'op' : 'insp', nom: String(d.modele_nom || '').trim() || (estOpD(d) ? 'Opération' : 'Inspection personnalisée'), formation: true };
    var c = d && d.type, t = TYPES.filter(function (x) { return x.code === c; })[0] || TYPES[0];
    var nom = t.code === 'autre' ? String(d.type_nom || '').trim() || 'Intervention' : t.nom;
    return { code: t.code, nom: nom, formation: d && typeof d.formation === 'boolean' ? d.formation : t.formation };
  }
  /* Sections faites pour ce type, numérotées pour l’affichage (le plan figé du brouillon reste entier) */
  function sectionsDe(d) {
    var t = typeDe(d), P = planDe(d), garde = P.sections.filter(function (s) {
      if ((s.sid || s.id) === 'form' && !t.formation) return false;
      return !(s.types && s.types.length) || s.types.indexOf(t.code) >= 0;
    });
    var aConseil = garde.some(function (s) { return s.tips; }), dernier = garde.filter(function (s) { return !s.commun; }).slice(-1)[0];
    return garde.map(function (s, i) { return Object.assign({}, s, { no: i + 2, tips: aConseil ? !!s.tips : !!dernier && s === dernier }); });
  }
  function travauxDe(d) { return (d.travaux || []).filter(function (x) { return String(x.t || '').trim(); }); }
  function materielDe(d) { return (d.materiel || []).filter(function (x) { return String(x.nom || '').trim(); }); }
  /* Numéros des sections qui suivent la liste : travaux sur mesure et matériel (s’il y en a), remarques, validation */
  function numeros(d) {
    var n = sectionsDe(d).length + 2, o = {};
    if (travauxDe(d).length) o.travaux = n++;
    if (materielDe(d).length) o.materiel = n++;
    o.remarques = n++; o.validation = n; return o;
  }
  /* Suggestions pour « Matériel et produits utilisés » : la section Matériel du plan, puis les produits courants */
  var PRODUITS = ['Antigel biodégradable', 'Chlore granulaire', 'Produit d’hivernage (algicide d’hiver)', 'Liquide de remisage des sondes', 'Téflon', 'Bouchons d’hivernage'];
  function matSugg(d) {
    var out = [];
    planDe(d).sections.forEach(function (s) { if ((s.sid || s.id) === 'mat') s.items.forEach(function (it) { out.push(it.t); }); });
    PRODUITS.forEach(function (t) { out.push(t); });
    return out.filter(function (t, i) { return out.indexOf(t) === i; });
  }
  function qteTxt(m) { return (m.qte !== '' && m.qte != null ? m.qte + (m.unite ? ' ' + m.unite : '') : '') ; }

  function blank(o) {
    o = o || {};
    return { v: 1, info: { date: o.date || '', site: o.site || '', heure_debut: '', heure_fin: '', chef: o.chef || '', temperature: '', equipe: '', bassins: '' },
      type: o.type || 'formation', type_nom: o.type_nom || '', travaux: [], materiel: [], genre: o.genre || '', modele: o.modele || '', modele_nom: o.modele_nom || '',
      c: {}, notes: {}, employes: [], remarques: '', responsable: o.responsable == null ? 'Maxime' : o.responsable, courriel: o.courriel || '', envois: [], plan: o.plan || null };
  }
  function norm(d) {
    var b = blank(); d = d || {};
    var o = { v: 1, info: Object.assign(b.info, d.info || {}), type: d.type || 'formation', type_nom: d.type_nom || '', genre: d.genre || '', modele: d.modele || '', modele_nom: d.modele_nom || '',
      travaux: (d.travaux || []).map(function (x) { return { t: x.t || '', fait: !!x.fait, note: x.note || '', duree: x.duree == null ? '' : String(x.duree) }; }),
      materiel: (d.materiel || []).map(function (x) { return { nom: x.nom || '', qte: x.qte == null ? '' : String(x.qte), unite: x.unite || '' }; }),
      c: Object.assign({}, d.c || {}), notes: Object.assign({}, d.notes || {}), employes: (d.employes || []).map(function (e) { return { nom: e.nom || '', formation: !!e.formation, demo: !!e.demo }; }),
      remarques: d.remarques || '', responsable: d.responsable == null ? b.responsable : d.responsable, courriel: d.courriel || '', envois: (d.envois || []).slice(), plan: d.plan && Array.isArray(d.plan.sections) ? d.plan : null };
    if (typeof d.formation === 'boolean') o.formation = d.formation;
    return o;
  }
  /* Un rapport d'hivernage est-il une liste de contrôle « Hivernement » ? */
  function isChecklist(r) { return !!(r && Array.isArray(r.sections) && r.sections[0] && r.sections[0].hivernement); }
  function fromReport(r) { return isChecklist(r) ? norm(r.sections[0].hivernement) : null; }
  function photosOf(r) { return isChecklist(r) ? (r.sections[0].photos || []) : []; }

  /* Points à corriger d’une inspection : réponse « À corriger » (ou « non conforme »), avec la note du point */
  function aCorriger(d) {
    d = norm(d); var out = [];
    sectionsDe(d).forEach(function (s) { s.items.forEach(function (it) { var r = reponse(d, it); if (/corriger|reprendre|non.conforme/i.test(r)) out.push({ k: it.k, section: s.titre, t: label(it), note: d.notes[it.k] || '', crit: !!it.crit }); }); });
    return out;
  }
  /* Avancement : toutes les cases, comme le formulaire papier (formation des employés nommés comprise) */
  function progress(d) {
    d = norm(d); var total = 0, done = 0;
    sectionsDe(d).forEach(function (s) { s.items.forEach(function (it) { total++; if (d.c[it.k]) done++; }); });
    if (typeDe(d).formation) d.employes.forEach(function (e) { if (!String(e.nom).trim()) return; total += 2; if (e.formation) done++; if (e.demo) done++; });
    travauxDe(d).forEach(function (x) { total++; if (x.fait) done++; });
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  /* Libellé court pour le chantier (sa-terrain, « Texte court ») : `court` du gabarit, sinon le début de l’étape
     jusqu’à la première précision (« (… », « : », « . », « — » ; jamais à une virgule, qui porte souvent l’action), s’il reste assez de texte. Le rapport garde toujours le texte complet. */
  function court(it) {
    if (it && String(it.court || '').trim()) return String(it.court).trim();
    var t = String(it && it.t || ''), m = /\s*(\(|:\s|\.\s|\s—\s|;\s)/.exec(t.slice(15));
    return m ? t.slice(0, 15 + m.index).trim() : t;
  }
  function label(it) { return it.t + (it.b ? ' ' + it.b : ''); }
  function labelRep(d, it) { var r = reponse(d, it); return label(it) + (r ? ' : ' + r : ''); }
  function manquants(d) {
    d = norm(d); var out = [];
    sectionsDe(d).forEach(function (s) { if (s.id === 'mat') return; s.items.forEach(function (it) { if (!d.c[it.k]) out.push((it.n && it.n !== '—' ? it.n + '. ' : '') + label(it)); }); });
    travauxDe(d).forEach(function (x) { if (!x.fait) out.push('Travaux : ' + x.t); });
    return out;
  }
  function critiquesManquants(d) {
    d = norm(d); var out = [];
    sectionsDe(d).forEach(function (s) { s.items.forEach(function (it) { if (it.crit && !d.c[it.k]) out.push((it.o ? it.o + ' ' : '') + (it.n && it.n !== '—' ? it.n : '★') + '. ' + label(it)); }); });
    return out;
  }

  /* Ligne de rapports_hivernage (sans id / created_*) à partir de la saisie */
  function toReport(d, base, photos) {
    d = norm(d); var p = progress(d), i = d.info, b = base || {};
    var s0 = { id: 'hivernement', title: (estOpD(d) ? 'Opération — ' : estInspD(d) ? 'Inspection — ' : 'Liste de contrôle d’hivernement — ') + typeDe(d).nom, tag: critiquesManquants(d).length ? 'urgent' : '',
      items: ['Avancement : ' + p.done + ' / ' + p.total + ' cases (' + p.pct + ' %)'].concat(INFO.filter(function (f) { return i[f[0]]; }).map(function (f) { return f[1] + ' : ' + i[f[0]]; })),
      photos: photos || [], hivernement: d };
    var T = typeDe(d), SD = sectionsDe(d), N = SD.length;
    var secs = [s0].concat(SD.map(function (s) {
      return { id: 'hv-' + s.id, title: s.no + '. ' + s.titre, tag: '', photos: [], items: s.items.map(function (it) { return (d.c[it.k] ? '✔ ' : '☐ ') + (it.n && it.n !== '—' ? it.n + '. ' : '') + labelRep(d, it); }) };
    }));
    var tr = travauxDe(d), mt = materielDe(d);
    if (tr.length) secs.push({ id: 'hv-travaux', title: numeros(d).travaux + '. Travaux sur mesure', tag: '', photos: [], items: tr.map(function (x) { return (x.fait ? '✔ ' : '☐ ') + x.t + (x.duree ? ' (' + x.duree + ' h)' : '') + (x.note ? ' — ' + x.note : ''); }) });
    if (mt.length) secs.push({ id: 'hv-materiel', title: numeros(d).materiel + '. Matériel et produits utilisés', tag: '', photos: [], items: mt.map(function (m) { return m.nom + (qteTxt(m) ? ' : ' + qteTxt(m) : ''); }) });
    var emp = T.formation ? d.employes.filter(function (e) { return String(e.nom).trim(); }) : [];
    if (emp.length) secs.push({ id: 'hv-employes', title: 'Employés formés', tag: '', photos: [], items: emp.map(function (e) { return e.nom + ' — formation ' + (e.formation ? 'complétée' : 'non complétée') + ', démonstration ' + (e.demo ? 'réussie' : 'non réussie'); }) });
    return Object.assign({}, b, { site_id: b.site_id || '', site_nom: i.site || b.site_nom || '', client: b.client || '', objet: estInspD(d) ? T.nom : TITRE + ' — ' + T.nom.toLowerCase(),
      titre: titreDe(d) + ' — ' + (i.site || b.site_nom || ''), sous_titre: (estInspD(d) && !estOpD(d) ? 'Rapport d’inspection · ' : 'Liste de contrôle d’intervention · ') + T.nom, date_rapport: b.date_rapport || i.date || '', date_inspection: i.date || b.date_inspection || '',
      prepare_par: b.prepare_par || 'Soucy Aquatik', technicien: i.chef || b.technicien || '', sections: secs, plan: b.plan || [], suivi: b.suivi || [], timeline: b.timeline || { q1: '', q2: '', q3: '', q4: '' },
      callout: d.remarques || '', signataire_sa: i.chef || '', signataire_client: d.responsable || '' });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var CSS = ':root{--bleu:#1B4F8C;--bleu-med:#2E6DA4;--bleu-clair:#E8EEF7;--vert:#1a7a4a;--rouge:#8b1a1a;--grey:#5A6270;--line:#C5CFDD;--ink:#1d2330}*{box-sizing:border-box}'
    + 'body{font-family:"Segoe UI",Arial,Helvetica,sans-serif;color:var(--ink);margin:0;background:#f3f5f9;font-size:14px;line-height:1.4}'
    + '.page{max-width:880px;margin:24px auto;background:#fff;padding:0 0 36px;box-shadow:0 2px 10px rgba(0,0,0,.08)}'
    + 'header.top{display:flex;justify-content:space-between;align-items:center;background:var(--bleu);color:#fff;padding:16px 28px}header.top h1{margin:0;font-size:22px;letter-spacing:.3px}header.top .sub{font-size:13px;opacity:.9;margin-top:2px}header.top img{height:64px;width:64px;display:block}'
    + '.body{padding:0 28px}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0 6px}.kpi{border:1px solid var(--line);border-top:4px solid var(--bleu);padding:10px 12px}.kpi .val{font-size:22px;font-weight:700;color:var(--bleu)}.kpi .lbl{font-size:12px;color:var(--grey);text-transform:uppercase;letter-spacing:.5px}'
    + 'h2{background:var(--bleu);color:#fff;font-size:13.5px;text-transform:uppercase;letter-spacing:.6px;padding:7px 10px;margin:22px 0 8px;border-radius:3px}'
    + '.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px}.field{display:flex;align-items:baseline;gap:6px;border-bottom:1px solid var(--line);padding:4px 0}.field label{font-weight:600;white-space:nowrap;color:var(--grey)}.field span{flex:1;padding:2px 4px;min-height:1.4em}.wide{grid-column:span 2}'
    + 'table{width:100%;border-collapse:collapse;margin-bottom:4px}th,td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}th{background:var(--bleu-clair);color:var(--bleu);font-size:12.5px}'
    + 'td.cb,th.cb{width:44px;text-align:center}td.num{width:52px;text-align:center;color:var(--grey);font-weight:600}.box{display:inline-block;width:18px;height:18px;border:1.5px solid var(--bleu);border-radius:3px;line-height:15px;font-size:14px;font-weight:700;color:#fff;text-align:center}.box.on{background:var(--bleu)}'
    + 'tr.done td{color:#7a8190}.critical td.t{font-weight:700;color:var(--rouge)}tr.done.critical td.t{color:#7a8190}'
    + '.alert{border:2px solid var(--rouge);background:#fbeaea;color:#5c1510;padding:10px 12px;font-weight:700;margin:14px 0;border-radius:3px}.tip{border-left:4px solid var(--bleu-med);background:#f4f7fb;padding:8px 12px;margin:10px 0}.tip strong{color:var(--bleu)}ul.clean{margin:4px 0 0 18px;padding:0}ul.clean li{margin:3px 0}'
    + '.note{font-size:12.5px;color:var(--rouge);margin-top:2px}.notes{min-height:70px;white-space:pre-wrap}.sign-row{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:16px}.sign-box{border:1px solid var(--line);height:70px;padding:6px 8px;font-size:12px;color:var(--grey)}.sign-box b{display:block;color:var(--ink);font-size:13px;margin-top:4px}'
    + '.photos{display:flex;flex-wrap:wrap;gap:8px}.photos img{max-width:200px;max-height:160px;border:1px solid var(--line)}.foot{color:var(--grey);font-size:11px;margin-top:14px}'
    + '@media print{body{background:#fff;font-size:11.5px}.page{box-shadow:none;margin:0;padding:0 0 12px;max-width:none}header.top,h2,th,.box.on,.kpi{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{break-after:avoid}table,tr,.sign-row,.tip,.alert{break-inside:avoid}}'
    + '@media (max-width:600px){.info-grid,.sign-row,.kpis{grid-template-columns:1fr}.wide{grid-column:auto}}';

  /* Ancien document (présentation du formulaire papier) : gardé pour le rapport d’inspection */
  function htmlClassique(d, opts) {
    d = norm(d); opts = opts || {}; var p = progress(d), i = d.info, E = esc, T = typeDe(d), NO = numeros(d);
    var box = function (on) { return '<span class="box' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>'; };
    var row = function (it, withNum) { var on = !!d.c[it.k]; return '<tr class="' + (on ? 'done' : '') + (it.crit ? ' critical' : '') + '"><td class="cb">' + box(on) + '</td>' + (withNum ? '<td class="num">' + E(it.n) + '</td>' : '') + '<td class="t">' + E(it.t) + (it.b ? ' <strong>' + E(it.b) + '</strong>' : '') + (d.notes[it.k] ? '<div class="note">' + E(d.notes[it.k]) + '</div>' : '') + (choixDe(it) ? ' — <strong>' + (reponse(d, it) ? E(reponse(d, it)) : '____') + '</strong> <span class="choix">(' + E(choixDe(it).join(' / ')) + ')</span>' : '') + '</td></tr>'; };
    var h = '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + E(titreDe(d) + ' — ' + (i.site || '')) + '</title><style>' + CSS + '</style></head><body><div class="page">'
      + '<header class="top"><div><h1>' + E(titreDe(d) + ' — ' + (i.site || '')) + '</h1><div class="sub">' + (estInspD(d) && !estOpD(d) ? 'Rapport d’inspection · ' : 'Liste de contrôle d’intervention · ') + E(T.nom) + '</div></div><img src="' + LOGO + '" alt="Soucy Aquatik"></header><div class="body">'
      + (estInspD(d) ? (function () { var ac = aCorriger(d), conf = 0; sectionsDe(d).forEach(function (s) { s.items.forEach(function (it) { if (reponse(d, it) === 'Conforme' || reponse(d, it) === 'Fait' || (!choixDe(it) && d.c[it.k])) conf++; }); }); var OPd = estOpD(d);
          return '<div class="kpis"><div class="kpi"><div class="val">' + p.total + '</div><div class="lbl">' + (OPd ? 'Étapes' : 'Points inspectés') + '</div></div><div class="kpi"><div class="val">' + conf + '</div><div class="lbl">' + (OPd ? 'Faites' : 'Conformes') + '</div></div><div class="kpi"><div class="val">' + ac.length + '</div><div class="lbl">' + (OPd ? 'À reprendre' : 'À corriger') + '</div></div></div>'
            + (ac.length ? '<div class="alert">Déficiences à corriger :<ul class="clean">' + ac.map(function (x) { return '<li>' + E(x.section + ' — ' + x.t) + (x.note ? ' : ' + E(x.note) : '') + '</li>'; }).join('') + '</ul></div>' : ''); })()
        : '<div class="kpis"><div class="kpi"><div class="val">' + p.total + '</div><div class="lbl">Cases au total</div></div><div class="kpi"><div class="val">' + p.done + '</div><div class="lbl">Cases cochées</div></div><div class="kpi"><div class="val">' + p.pct + ' %</div><div class="lbl">Avancement</div></div></div>')
      + '<h2>1. Informations générales</h2><div class="info-grid">' + INFO.map(function (f) { return '<div class="field' + (f[3] ? ' wide' : '') + '"><label>' + E(f[1]) + ' :</label><span>' + E(i[f[0]]) + '</span></div>'; }).join('') + '</div>';
    var P = planDe(d);
    sectionsDe(d).forEach(function (s) {
      h += '<h2>' + s.no + '. ' + E(s.titre) + '</h2>';
      if (s.col2) {
        var a = s.items.filter(function (it) { return it.g !== 2; }), b = s.items.filter(function (it) { return it.g === 2; }), n = Math.max(a.length, b.length), r = '';
        for (var j = 0; j < n; j++) r += '<tr>' + [a[j], b[j]].map(function (it) { return it ? '<td class="cb">' + box(!!d.c[it.k]) + '</td><td>' + E(it.t) + '</td>' : '<td class="cb"></td><td></td>'; }).join('') + '</tr>';
        h += '<table><tr><th class="cb">✔</th><th>' + E(s.col) + '</th><th class="cb">✔</th><th>' + E(s.col2) + '</th></tr>' + r + '</table>';
      } else h += '<table><tr><th class="cb">✔</th>' + (s.num ? '<th class="num">#</th>' : '') + '<th>' + E(s.col) + '</th></tr>' + s.items.map(function (it) { return row(it, s.num); }).join('') + '</table>';
      if (s.tips) h += (P.conseils.length ? '<div class="tip"><strong>Bon à savoir :</strong><ul class="clean">' + P.conseils.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul></div>' : '') + (P.alerte ? '<div class="alert">' + E(P.alerte) + '</div>' : '');
      if (s.id === 'form') {
        var emp = d.employes.filter(function (e) { return String(e.nom).trim(); });
        while (emp.length < (opts.blankRows == null ? 2 : opts.blankRows)) emp.push(null);
        h += '<table style="margin-top:12px;"><tr><th>Employé (nom)</th><th style="width:150px;">Formation complétée</th><th style="width:150px;">Démonstration réussie</th></tr>'
          + emp.map(function (e) { return '<tr><td style="height:30px;">' + E(e ? e.nom : '') + '</td><td>' + box(!!(e && e.formation)) + '</td><td>' + box(!!(e && e.demo)) + '</td></tr>'; }).join('') + '</table>';
      }
    });
    var tr = travauxDe(d), mt = materielDe(d);
    if (tr.length) h += '<h2>' + NO.travaux + '. Travaux sur mesure</h2><table><tr><th class="cb">✔</th><th>Travaux</th><th style="width:80px;">Heures</th><th>Note</th></tr>'
      + tr.map(function (x) { return '<tr class="' + (x.fait ? 'done' : '') + '"><td class="cb">' + box(x.fait) + '</td><td class="t">' + E(x.t) + '</td><td>' + E(x.duree) + '</td><td>' + E(x.note) + '</td></tr>'; }).join('') + '</table>';
    if (mt.length) h += '<h2>' + NO.materiel + '. Matériel et produits utilisés</h2><table><tr><th>Matériel ou produit</th><th style="width:160px;">Quantité</th></tr>'
      + mt.map(function (m) { return '<tr><td>' + E(m.nom) + '</td><td>' + E(qteTxt(m)) + '</td></tr>'; }).join('') + '</table>';
    var ph = (opts.photos || []).filter(function (x) { return x && /^data:image|^https?:/.test(x.data || x.url || ''); });
    h += '<h2>' + NO.remarques + '. Remarques et anomalies</h2><table><tr><td class="notes">' + E(d.remarques) + '</td></tr></table>'
      + (ph.length ? '<div class="photos">' + ph.map(function (x) { return '<img src="' + E(x.data || x.url) + '" alt="' + E(x.name || 'Photo') + '">'; }).join('') + '</div>' : '')
      + '<h2>' + NO.validation + '. Validation</h2><div class="sign-row"><div class="sign-box">Chef d’équipe — Signature et date<b>' + E(i.chef) + '</b></div><div class="sign-box">Responsable' + (d.responsable ? ' (' + E(d.responsable) + ')' : '') + ' — Signature et date</div></div>'
      + '<div class="foot">Soucy Aquatik · liste de contrôle générée par SA Platform</div></div></div></body></html>';
    return h;
  }

  /* ---------- Rapport imprimable d’hivernement (DA validée, maquette « C », novembre 2026) ----------
     Page Letter 816 × 1056 px : photo de tête, bloc titre bleu, rangée d’infos, étapes + matériel, remarques, signatures.
     Polices locales (/fonts/, gardées par le service worker pour l’impression hors ligne). */
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function dateLongue(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? Number(m[3]) + (m[3] === '01' ? 'er' : '') + ' ' + MOIS[Number(m[2]) - 1] + ' ' + m[1] : String(iso || '');
  }
  function minutes(h) { var m = /^(\d{1,2})\s*[:h]\s*(\d{2})/.exec(String(h || '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
  /* Durée entre l’heure de début et l’heure de fin (« 3 h 45 min », « 56 min ») ; passe minuit au besoin */
  function duree(debut, fin) {
    var a = minutes(debut), b = minutes(fin); if (a == null || b == null) return '';
    var n = b - a; if (n < 0) n += 24 * 60; if (!n) return '';
    var h = Math.floor(n / 60), m = n % 60;
    return h ? h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m + ' min' : '') : m + ' min';
  }
  function heureTxt(h) { var n = minutes(h); return n == null ? String(h || '').trim() : (Math.floor(n / 60) < 10 ? '0' : '') + Math.floor(n / 60) + ':' + (n % 60 < 10 ? '0' : '') + n % 60; }
  /* Unités : « 1 1/2" », « 1 1/2 pouce », « 1 1/12 po » (faute de frappe courante) → « 1 ½ po » ; « 4L » → « 4 L » */
  function unites(s) {
    return String(s == null ? '' : s)
      .replace(/(\d)\s*[- ]\s*1\/12(?!\d)/g, '$1 ½').replace(/(\d)\s*[- ]\s*1\/2(?!\d)/g, '$1 ½').replace(/(\d)\s*[- ]\s*1\/4(?!\d)/g, '$1 ¼').replace(/(\d)\s*[- ]\s*3\/4(?!\d)/g, '$1 ¾')
      .replace(/(^|[^\d\/])1\/2(?![\d\/])/g, '$1½').replace(/(^|[^\d\/])1\/4(?![\d\/])/g, '$1¼').replace(/(^|[^\d\/])3\/4(?![\d\/])/g, '$1¾')
      .replace(/([\d½¼¾])\s*(?:"|''|”|po\b\.?|pouces?\b)/g, '$1 po')
      .replace(/(\d)\s?(L|ml|mL|kg|lb|gal)\b/g, '$1 $2');
  }
  /* Texte libre : espaces, unités, majuscule en début de phrase et de ligne, point final */
  function propre(s, point) {
    var t = unites(String(s == null ? '' : s).replace(/(\w)'(?=\w)/g, '$1’').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim());
    t = t.replace(/(^|[.!?]\s+|\n)([a-zà-ÿ])/g, function (x, a, c) { return a + c.toUpperCase(); });
    if (point) t = t.split('\n').map(function (l) { return l && !/[.!?:…)]$/.test(l) ? l + '.' : l; }).join('\n');
    return t;
  }
  /* Température saisie « 8 », « 8C », « 8 c » → « 8 °C » */
  function tempTxt(s) { var t = String(s || '').trim(), m = /^(-?\d+(?:[.,]\d+)?)\s*°?\s*c?$/i.exec(t); return m ? m[1].replace('.', ',') + ' °C' : propre(t); }
  /* Quantité affichée : le nombre seul quand l’unité est « unité(s) » */
  function qteCourte(m) { var q = String(m.qte == null ? '' : m.qte).trim(), u = String(m.unite || '').trim(); if (!q) return ''; return /^unit[ée]s?$/i.test(u) || !u ? q : unites(q + ' ' + u); }
  function fontesCss() {
    var base = '';
    try { if (root && root.location && /^https?:/.test(root.location.protocol)) base = root.location.origin; } catch (e) { /* hors navigateur */ }
    return [['Inter', 400, 'inter-400'], ['Inter', 500, 'inter-500'], ['Inter', 600, 'inter-600'], ['Inter', 700, 'inter-700'],
      ['Barlow Condensed', 600, 'barlow-condensed-600'], ['Barlow Condensed', 700, 'barlow-condensed-700']].map(function (f) {
      return '@font-face{font-family:"' + f[0] + '";font-style:normal;font-weight:' + f[1] + ';font-display:block;src:url("' + base + '/fonts/' + f[2] + '.woff2") format("woff2")}';
    }).join('');
  }
  var CSS_HIV = ':root{--bleu:#1B4F8C;--vert:#1a7a4a;--ink:#1d2330;--gris:#6b7380;--filet:#dfe4eb}*{box-sizing:border-box;margin:0;padding:0}'
    + '@page{size:letter;margin:48px 0 40px}@page:first{margin:0}'
    + 'html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:var(--ink);font-size:11px;line-height:1.45;background:#e9edf2}'
    + 'h1,h2{font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;font-weight:700}'
    + '.page{width:816px;min-height:1056px;margin:24px auto;background:#fff;display:flex;flex-direction:column}'
    + '.tete{height:290px;position:relative;background:var(--bleu);overflow:hidden}.tete.sans{height:180px}.tete .ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
    + '.tete .logo{position:absolute;left:40px;top:24px;width:60px;height:60px;display:block}'
    + '.titre{margin:-48px 40px 0;background:var(--bleu);color:#fff;border-radius:2px;padding:14px 18px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;position:relative}'
    + '.titre .k{font-size:10px;color:#dbe5f2}.titre h1{font-size:34px;line-height:1.05;margin-top:2px}.titre .d{text-align:right;white-space:nowrap}.titre .d b{font-size:13px;display:block;font-weight:600}.titre .d span{font-size:10px;color:#dbe5f2}'
    + '.corps{padding:0 40px;flex:1;display:flex;flex-direction:column}'
    + '.infos{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--filet);border-bottom:1px solid var(--filet);margin-top:14px}'
    + '.infos div{padding:9px 12px 10px;border-left:1px solid var(--filet);font-size:9.5px;color:var(--gris)}.infos div:first-child{border-left:0;padding-left:0}.infos b{display:block;color:var(--ink);font-size:11px;font-weight:600;margin-top:2px}'
    + 'h2{color:var(--bleu);font-size:17px;border-bottom:2px solid var(--bleu);padding-bottom:3px;margin:16px 0 2px;break-after:avoid}h2 small{font-family:Inter,Arial,sans-serif;font-weight:400;font-size:10px;color:var(--gris);margin-left:4px}'
    + '.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}'
    + 'h3{font-size:9px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--gris);margin:9px 0 1px;break-after:avoid}'
    + '.r{display:flex;gap:9px;align-items:flex-start;padding:4px 0;border-bottom:1px solid var(--filet);break-inside:avoid}'
    + '.bx{width:13px;height:13px;border-radius:2px;border:1.5px solid var(--bleu);flex:none;margin-top:1px;display:flex;align-items:center;justify-content:center}.bx.on{background:var(--bleu)}.bx svg{width:9px;height:9px;display:block}'
    + '.r .n{display:block;font-size:9.5px;color:var(--gris)}.r.non span{color:var(--gris)}'
    + '.m{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid var(--filet);break-inside:avoid}.m b{font-weight:600;white-space:nowrap;text-align:right}.vide{color:var(--gris);padding:4px 0}'
    + '.rem p{margin-top:6px;white-space:pre-line;break-inside:avoid}'
    + '.photos{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.photos img{width:100%;height:120px;object-fit:cover;border-radius:2px;display:block;break-inside:avoid}'
    + '.bas{margin-top:auto;break-inside:avoid}.sign{display:grid;grid-template-columns:1fr 1fr;gap:28px;padding-top:24px}.sign div{font-size:9.5px;color:var(--gris)}.sign b{display:block;min-height:18px;color:var(--ink);font-size:11px;font-weight:600}.sign i{display:block;border-top:1px solid var(--ink);margin:3px 0 8px}'
    + '.pied{font-size:9px;color:var(--gris);padding:10px 0 22px}'
    + '@media print{body{background:#fff}.page{margin:0;min-height:1056px}}'
    + '@media screen and (max-width:700px){.page{width:auto;margin:0}.infos,.photos{grid-template-columns:1fr 1fr}.cols{grid-template-columns:1fr}}';
  var COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

  /* Document autonome d’hivernement : impression (PDF) et pièce jointe envoyée au client */
  function htmlHiv(d, opts) {
    d = norm(d); opts = opts || {}; var i = d.info, E = esc, T = typeDe(d);
    var site = propre(i.site), debut = heureTxt(i.heure_debut), fin = heureTxt(i.heure_fin), du = duree(i.heure_debut, i.heure_fin);
    var heures = debut && fin ? debut + ' à ' + fin + (du ? ' (' + du + ')' : '') : debut || fin;
    var ph = (opts.photos || []).filter(function (x) { return x && /^data:image|^https?:/.test(x.data || x.url || ''); }), tete = ph[0];
    var box = function (on) { return '<span class="bx' + (on ? ' on' : '') + '">' + (on ? COCHE : '') + '</span>'; };
    /* Étapes : chaque section du plan (sous-titre s’il y en a plusieurs), puis les travaux sur mesure et la formation */
    var groupes = sectionsDe(d).filter(function (s) { return (s.sid || s.id) !== 'form'; }).map(function (s) {
      return { titre: s.titre, lignes: s.items.map(function (it) {
        var r = reponse(d, it), note = d.notes[it.k];
        return { on: !!d.c[it.k], t: propre(label(it)), rep: r, note: note ? propre(note, true) : '' };
      }) };
    });
    var tr = travauxDe(d);
    if (tr.length) groupes.push({ titre: 'Travaux sur mesure', lignes: tr.map(function (x) { return { on: x.fait, t: propre(x.t) + (x.note ? ' : ' + propre(x.note).replace(/^./, function (c) { return c.toLowerCase(); }) : '') + (x.duree ? ' (' + String(x.duree).replace('.', ',') + ' h)' : '') }; }) });
    if (T.formation) {
      var emp = d.employes.filter(function (e) { return String(e.nom).trim(); }), sf = sectionsDe(d).filter(function (s) { return (s.sid || s.id) === 'form'; })[0];
      var lf = (sf ? sf.items.map(function (it) { return { on: !!d.c[it.k], t: propre(label(it)) }; }) : [])
        .concat(emp.map(function (e) { return { on: e.formation && e.demo, t: propre(e.nom) + ' : formation ' + (e.formation ? 'complétée' : 'non complétée') + ', démonstration ' + (e.demo ? 'réussie' : 'non réussie') }; }));
      if (lf.length) groupes.push({ titre: sf ? sf.titre : 'Formation des employés', lignes: lf });
    }
    var toutes = groupes.reduce(function (a, g) { return a.concat(g.lignes); }, []), faites = toutes.filter(function (l) { return l.on; }).length;
    var etapes = groupes.map(function (g) {
      return (groupes.length > 1 ? '<h3>' + E(g.titre) + '</h3>' : '') + g.lignes.map(function (l) {
        return '<div class="r' + (l.on ? '' : ' non') + '">' + box(l.on) + '<span>' + E(l.t) + (l.rep ? ' : <b>' + E(l.rep) + '</b>' : '') + (l.note ? '<span class="n">' + E(l.note) + '</span>' : '') + '</span></div>';
      }).join('');
    }).join('') || '<div class="vide">Aucune étape au plan.</div>';
    var mt = materielDe(d).map(function (m) { return '<div class="m"><span>' + E(propre(m.nom)) + '</span><b>' + E(qteCourte(m)) + '</b></div>'; }).join('') || '<div class="vide">Aucun matériel inscrit.</div>';
    var rem = propre(d.remarques, true);
    var resp = String(d.responsable || '').trim();
    var h = '<!DOCTYPE html><html lang="fr-CA"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + E(TITRE + ' — ' + site) + '</title><style>' + fontesCss() + CSS_HIV + '</style></head><body><div class="page">'
      + '<div class="tete' + (tete ? '' : ' sans') + '">' + (tete ? '<img class="ph" src="' + E(tete.data || tete.url) + '" alt="">' : '') + '<img class="logo" src="' + LOGO + '" alt="Soucy Aquatik"></div>'
      + '<div class="titre"><div><div class="k">' + E(TITRE + ' · ' + T.nom.charAt(0).toLowerCase() + T.nom.slice(1)) + '</div><h1>' + E(site || 'Site') + '</h1></div>'
      + '<div class="d"><b>' + E(dateLongue(i.date)) + '</b><span>' + E(heures) + '</span></div></div>'
      + '<div class="corps"><div class="infos"><div>Chef d’équipe<b>' + E(propre(i.chef) || '—') + '</b></div><div>Équipe présente<b>' + E(propre(i.equipe) || '—') + '</b></div>'
      + '<div>Température<b>' + E(tempTxt(i.temperature) || '—') + '</b></div><div>Bassin<b>' + E(propre(i.bassins) || '—') + '</b></div></div>'
      + '<div class="cols"><div><h2>Étapes réalisées <small>' + faites + ' sur ' + toutes.length + '</small></h2>' + etapes + '</div><div><h2>Matériel utilisé</h2>' + mt + '</div></div>'
      + '<div class="rem"><h2>Remarques et anomalies</h2><p>' + (rem ? E(rem) : 'Aucune remarque.') + '</p></div>'
      + (ph.length > 1 ? '<div class="photos">' + ph.slice(1).map(function (x) { return '<img src="' + E(x.data || x.url) + '" alt="' + E(x.name || 'Photo') + '">'; }).join('') + '</div>' : '')
      + '<div class="bas"><div class="sign"><div><b>' + E(propre(i.chef)) + '</b><i></i>Chef d’équipe — signature et date</div><div><b></b><i></i>Responsable' + (resp ? ' (' + E(resp) + ')' : '') + ' — signature et date</div></div>'
      + '<div class="pied">Soucy Aquatik · liste de contrôle générée par SA Platform</div></div></div></div></body></html>';
    return h;
  }
  /* Document imprimable : nouvelle DA pour l’hivernement, présentation classique pour l’inspection */
  function html(d, opts) { return estInspD(d) ? htmlClassique(d, opts) : htmlHiv(d, opts); }

  /* Corps du courriel au client */
  function texte(d) {
    d = norm(d); var p = progress(d), i = d.info, m = manquants(d);
    var T = typeDe(d), mt = materielDe(d);
    if (estInspD(d)) {
      var ac = aCorriger(d);
      return 'Bonjour,\n\nVoici le rapport d’inspection (' + T.nom.toLowerCase() + ')' + (i.site ? ' de ' + i.site : '') + (i.date ? ', réalisée le ' + i.date : '') + '.\n\n'
        + (ac.length ? 'Déficiences à corriger :\n' + ac.map(function (x) { return '• ' + x.section + ' — ' + x.t + (x.note ? ' : ' + x.note : ''); }).join('\n') + '\n' : 'Aucune déficience relevée.\n')
        + (d.remarques ? '\nRemarques : ' + d.remarques + '\n' : '') + '\nLe rapport complet est joint à ce courriel.\n\nSoucy Aquatik';
    }
    return 'Bonjour,\n\nVoici la liste de contrôle de l’hivernement' + (i.site ? ' de ' + i.site : '') + ' (' + T.nom.toLowerCase() + ')' + (i.date ? ' réalisé le ' + i.date : '') + '.\n\n'
      + 'Avancement : ' + p.done + ' / ' + p.total + ' cases cochées (' + p.pct + ' %).\n'
      + (m.length ? '\nÉtapes non cochées :\n' + m.slice(0, 15).map(function (x) { return '• ' + x; }).join('\n') + (m.length > 15 ? '\n• … et ' + (m.length - 15) + ' autre(s)' : '') + '\n' : '\nToutes les étapes de l’hivernement ont été réalisées.\n')
      + (mt.length ? '\nMatériel et produits utilisés :\n' + mt.map(function (m) { return '• ' + m.nom + (qteTxt(m) ? ' : ' + qteTxt(m) : ''); }).join('\n') + '\n' : '')
      + (d.remarques ? '\nRemarques : ' + d.remarques + '\n' : '')
      + '\nLa liste de contrôle complète est jointe à ce courriel.\n\nSoucy Aquatik';
  }
  function fichier(d) { d = norm(d); return ((estOpD(d) ? 'Operation ' : estInspD(d) ? 'Inspection ' : 'Hivernement ') + (d.info.site || '') + ' ' + (d.info.date || '')).trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '') + '.html'; }

  var api = { SECTIONS: SECTIONS, GABARITS: GABARITS, DEFAUT: DEFAUT, gabarits: gabarits, gabaritDe: gabaritDe, planSite: planSite, planPourSite: planPourSite, avecAjustements: avecAjustements, libelleRef: libelleRef, iid: iid, choixDe: choixDe, reponse: reponse, planDe: planDe, versTexte: versTexte, deTexte: deTexte, INFO: INFO, TYPES: TYPES, typeDe: typeDe, sectionsDe: sectionsDe, sectionsLibres: sectionsLibres, LIBRE: LIBRE, numeros: numeros, travauxDe: travauxDe, materielDe: materielDe, matSugg: matSugg, court: court, MODELES_INSP: MODELES_INSP, INSP: INSP, REP_INSP: REP_INSP, estInsp: estInsp, estInspD: estInspD, modelesInsp: modelesInsp,
    MODELES_OP: MODELES_OP, OP: OP, REP_OP: REP_OP, estOp: estOp, estOpD: estOpD, modelesOp: modelesOp, planInsp: planInsp, aCorriger: aCorriger, titreDe: titreDe, TIPS: TIPS, ALERTE: ALERTE, LOGO: LOGO, blank: blank, norm: norm, isChecklist: isChecklist, fromReport: fromReport, photosOf: photosOf,
    progress: progress, manquants: manquants, critiquesManquants: critiquesManquants, toReport: toReport, html: html, htmlClassique: htmlClassique, htmlHiv: htmlHiv, fontesCss: fontesCss, duree: duree, unites: unites, propre: propre, dateLongue: dateLongue, texte: texte, fichier: fichier };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SAHiv = api;
})(typeof window !== 'undefined' ? window : this);
