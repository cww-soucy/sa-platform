-- MIGRATION 2026-11-30 — Sites sous contrat d'entretien (« sous gestion ») pour le mur de contrôle
--
-- Demande de Charles (30/11/2026) : le mur de contrôle n'affiche que les sites sous contrat d'entretien, plus ceux où
-- un employé est punché en ce moment. L'option se règle dans la fiche du site ou dans un bon de travail (sa-admin).
--
-- Ajoute sites.entretien (faux par défaut) et coche les 7 sites de la liste de Charles :
--   Résidence Desjardins, Complexe Locatif Cobalt, SWL, LAFOREST-QUÉBEC, La Plaza de l'Uniforme,
--   Complexe Locatif AULA, Complexe Aloha.
-- (« Plaza » = La Plaza de l'Uniforme ; « Plaza laval » n'est PAS coché — à cocher dans sa fiche au besoin.)
--
-- Sans cette migration, l'app fonctionne : le mur utilise cette même liste de départ, mais la case à cocher
-- n'apparaît pas (rien où l'enregistrer). Aucune nouvelle table : les droits et la RLS de « sites » s'appliquent.
-- Idempotent.

begin;

alter table public.sites add column if not exists entretien boolean not null default false;

comment on column public.sites.entretien is
  'Contrat d''entretien (site sous gestion) : toujours affiché au mur de contrôle de sa-admin';

update public.sites set entretien = true
 where id in ('msrd8b8hv28e','msrd426h3xi6','mwyxae4ogtfr','mwza1rzb9o12','mtd26pdofeth','msrdc3ajq2u1','msrddrw1gqxv')
   and entretien is distinct from true;

commit;

-- Vérification :
-- select nom from public.sites where entretien order by nom;
