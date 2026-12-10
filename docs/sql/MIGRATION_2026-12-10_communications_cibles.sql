-- 2026-12-10 — Communication (sa-admin) : envoyer une annonce / infolettre / procédure à une personne, à plusieurs
-- ou à un groupe (rôle, département) au lieu de toute l'équipe. sa-terrain n'affiche une communication qu'à ses destinataires.
--   cibles = null                                         → toute l'équipe (comme avant)
--   cibles = {"mode":"groupes","roles":[…],"depts":[…]}    → les rôles et départements cochés
--   cibles = {"mode":"personnes","uids":[…]}               → les personnes cochées
-- Table existante : droits et politiques inchangés. Sans cette colonne, l'app fonctionne (envoi à toute l'équipe seulement).
alter table public.communications add column if not exists cibles jsonb;
comment on column public.communications.cibles is 'Destinataires internes : null = toute l''équipe ; {mode:groupes,roles,depts} ou {mode:personnes,uids}';
notify pgrst, 'reload schema';
