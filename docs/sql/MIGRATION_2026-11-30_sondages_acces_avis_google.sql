-- sa-admin › Sondages clients (30/11/2026)
--  1) Un admin, superadmin ou superviseur CONNECTÉ (jeton Supabase Auth) gère les sondages sans saisir la clé :
--     sondages_liste / sondage_stats / sondage_enregistrer acceptent soit la clé (page stats-sondages.html, inchangée),
--     soit un jeton dont sa_role() est 'admin' (superadmin inclus) ou 'superviseur'.
--  2) Colonne sondages.avis_google : lien vers la fiche d'avis Google affiché à TOUS les répondants (page sondage).
--     Lecture publique comme le reste d'un sondage actif (politique sondages_select_actif existante).
--  3) Personnalisation par sondage : sondages.config (intro, texte/aide/options des questions, questions masquées,
--     questions ajoutées) et sondage_reponses.extra (réponses aux questions ajoutées).
-- Additif : aucune réponse ni aucun sondage n'est modifié. À coller dans le SQL Editor (projet ldqvdiaewvhnukuaxdmc).

alter table public.sondages add column if not exists avis_google text;
alter table public.sondages add column if not exists config jsonb;
alter table public.sondage_reponses add column if not exists extra jsonb;
-- Fiche Google de Soucy Aquatik pour les sondages existants (modifiable ensuite dans sa-admin, sondage par sondage)
update public.sondages set avis_google = 'https://www.google.com/maps/search/?api=1&query=Soucy+Aquatik+3605+Bd+Wilfrid-Hamel+Quebec' where avis_google is null;

-- Accès : un jeton admin/superviseur OU la clé existante. La clé est relue dans l'ancienne sondage_stats (pour ne pas
-- la recopier dans le dépôt) et figée dans sa_sondage_acces ; sondage_stats est réécrite juste après.
-- Relancer la migration est sans effet sur cette étape (sa_sondage_acces déjà là).
do $do$
declare v_cle text := substring(pg_get_functiondef('public.sondage_stats(text,text)'::regprocedure) from 'distinct from ''([^'']+)''');
begin
  if to_regprocedure('public.sa_sondage_acces(text)') is not null then return; end if;
  if v_cle is null then raise exception 'clé des sondages introuvable : migration annulée'; end if;
  execute format($f$create or replace function public.sa_sondage_acces(p_cle text) returns boolean
    language sql stable security definer set search_path to 'public' as
    $b$ select coalesce((select public.sa_role()) in ('admin','superviseur'), false) or p_cle is not distinct from %L $b$ $f$, v_cle);
end $do$;
revoke execute on function public.sa_sondage_acces(text) from public;
grant execute on function public.sa_sondage_acces(text) to anon, authenticated, service_role;

create or replace function public.sondage_stats(p_slug text, p_cle text)
returns setof public.sondage_reponses
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.sa_sondage_acces(p_cle) then raise exception 'accès refusé'; end if;
  return query select * from public.sondage_reponses where sondage_slug = p_slug order by created_at desc;
end; $$;

drop function if exists public.sondages_liste(text);
create function public.sondages_liste(p_cle text default null)
returns table(slug text, titre text, client text, actif boolean, created_at timestamptz, reponses bigint, avis_google text, config jsonb)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.sa_sondage_acces(p_cle) then raise exception 'accès refusé'; end if;
  return query select s.slug, s.titre, s.client, s.actif, s.created_at,
    (select count(*) from public.sondage_reponses r where r.sondage_slug = s.slug), s.avis_google, s.config
    from public.sondages s order by s.created_at desc;
end; $$;

drop function if exists public.sondage_enregistrer(text, text, text, text, boolean);
drop function if exists public.sondage_enregistrer(text, text, text, text, boolean, text);
drop function if exists public.sondage_enregistrer(text, text, text, text, boolean, text, jsonb);
-- p_config null = personnalisation inchangée
create function public.sondage_enregistrer(p_cle text, p_slug text, p_titre text, p_client text, p_actif boolean, p_avis_google text default null, p_config jsonb default null)
returns public.sondages
language plpgsql security definer set search_path to 'public' as $$
declare r public.sondages;
begin
  if not public.sa_sondage_acces(p_cle) then raise exception 'accès refusé'; end if;
  if coalesce(trim(p_slug), '') = '' or coalesce(trim(p_titre), '') = '' then raise exception 'titre requis'; end if;
  if nullif(trim(coalesce(p_avis_google, '')), '') is not null and trim(p_avis_google) !~* '^https://' then raise exception 'lien d''avis invalide'; end if;
  insert into public.sondages(slug, titre, client, actif, avis_google, config)
    values (trim(p_slug), trim(p_titre), nullif(trim(coalesce(p_client, '')), ''), coalesce(p_actif, true), nullif(trim(coalesce(p_avis_google, '')), ''), p_config)
  on conflict (slug) do update set titre = excluded.titre, client = excluded.client, actif = excluded.actif, avis_google = excluded.avis_google,
    config = coalesce(p_config, sondages.config)
  returning * into r;
  return r;
end; $$;

revoke execute on function public.sondage_stats(text, text), public.sondages_liste(text),
  public.sondage_enregistrer(text, text, text, text, boolean, text, jsonb) from public;
grant execute on function public.sondage_stats(text, text), public.sondages_liste(text),
  public.sondage_enregistrer(text, text, text, text, boolean, text, jsonb) to anon, authenticated, service_role;

-- Vérification :
--   select column_name from information_schema.columns where table_name = 'sondages' and column_name = 'avis_google';  -- 1 ligne
--   select public.sa_sondage_acces(null);  -- false dans le SQL Editor (pas de jeton)

-- Retour arrière (remet l'accès par clé seule ; la colonne avis_google peut rester) :
--   réappliquer MIGRATION_2026-10-14_sondages_admin.sql après
--   drop function public.sondages_liste(text); drop function public.sondage_enregistrer(text,text,text,text,boolean,text,jsonb);
--   puis recréer sondage_stats avec « if p_cle is distinct from '<clé>' » et drop function public.sa_sondage_acces(text);
