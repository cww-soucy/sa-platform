-- MIGRATION 2026-11-30 — Niveau des produits sur place chez les clients (base du futur suivi de réapprovisionnement)
--
-- Demande de Charles (30/11/2026) : à la fin de la fiche de relevés, le technicien note ce qui reste chez le client
-- (bidons, sacs, chaudières) et touche « Bas » s'il faut en livrer. sa-admin › Matériel › Produits chez les clients
-- montre le dernier niveau connu de chaque produit de chaque site.
--
-- Une ligne par produit vérifié, par jour, par site et par technicien (id = niv-<date>-<site>-<produit>-<tech>) :
-- refaire la fiche le même jour remplace la ligne au lieu d'en ajouter une. L'historique (une ligne par visite)
-- servira au module de réapprovisionnement : consommation entre deux visites, date de livraison prévue.
--
-- Sans cette migration, l'app fonctionne : la section est cachée dans sa-terrain et sa-admin affiche un message.
-- Idempotent. Prérequis : public.sa_role() et public.sa_compte() (SECURISATION_ETAPE3_PREPARATION.sql, déjà en production).

begin;

create table if not exists public.niveaux_produits (
  id text primary key,
  site_id text not null,
  site_nom text,
  bassin_id text,                                  -- réservé : null = tout le site (le stock est commun aux bassins)
  produit text not null,                           -- nom du produit tel qu'au type de bassin (types_bassin.produits)
  unite text,                                      -- L, kg, u…
  quantite numeric,                                -- quantité restante sur place ; null = non mesurée (seulement « Bas »)
  a_commander boolean not null default false,      -- « Bas » touché par le technicien : à réapprovisionner
  note text,
  date date not null,
  heure text,
  tech text,                                       -- identifiant SA du technicien (comptes.id)
  tech_nom text,
  releve_id text,                                  -- fiche de relevés (releves.id) qui a noté ce niveau
  source text not null default 'terrain',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists niveaux_produits_site_produit on public.niveaux_produits (site_id, produit, date desc);
create index if not exists niveaux_produits_date on public.niveaux_produits (date desc);

alter table public.niveaux_produits enable row level security;

-- Droits : connecté et fonctions serveur seulement (pas anon).
grant select, insert, update, delete on public.niveaux_produits to authenticated;
grant select, insert, update, delete on public.niveaux_produits to service_role;

-- Politiques (comme releves) : lecture par l'équipe ; le technicien écrit SES lignes ; admin et superviseur : tout.
drop policy if exists niv_lecture on public.niveaux_produits;
drop policy if exists niv_ajout on public.niveaux_produits;
drop policy if exists niv_modif on public.niveaux_produits;
drop policy if exists niv_suppr on public.niveaux_produits;
create policy niv_lecture on public.niveaux_produits for select to authenticated
  using ((select public.sa_role()) is not null);
create policy niv_ajout on public.niveaux_produits for insert to authenticated
  with check (tech = (select public.sa_compte()) and (select public.sa_role()) is not null or (select public.sa_role()) in ('admin','superviseur'));
create policy niv_modif on public.niveaux_produits for update to authenticated
  using (tech = (select public.sa_compte()) and (select public.sa_role()) is not null or (select public.sa_role()) in ('admin','superviseur'))
  with check (tech = (select public.sa_compte()) and (select public.sa_role()) is not null or (select public.sa_role()) in ('admin','superviseur'));
create policy niv_suppr on public.niveaux_produits for delete to authenticated
  using ((select public.sa_role()) in ('admin','superviseur'));

commit;

notify pgrst, 'reload schema';

-- Vérification :
--   select count(*) from public.niveaux_produits;                                   -- 0, sans erreur
--   select policyname from pg_policies where tablename = 'niveaux_produits';        -- 4 politiques niv_*
--
-- Retour arrière (efface les niveaux notés) :
--   drop table if exists public.niveaux_produits;
--   notify pgrst, 'reload schema';
